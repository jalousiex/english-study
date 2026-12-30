#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""题库内容校验 + 编译：content/grade-*.json -> pc/content.js

题库编辑者只改 content/grade-N.json；本脚本按 content/schema.json 结构契约
+ content/README.md 编辑约定校验，不依赖第三方库，CI 免安装：
  1) 用 schema.json 做结构校验（类型 / 必填 / 未知字段 / 数量上下限 / 格式）
  2) Python 跨字段与交叉规则：id、level、scenes⊆learn.js、词条英文/中文/emoji
     同年级唯一、语法挖空句与选项互异，以及 R8「先学后玩」场景词覆盖（fail）
  3) R9 一致性告警（warning，不阻断 CI）：同年级中文重复、跨年级 emoji 重复、
     语法答案下标分布过于集中（当前题库 a 全为 0 的历史数据）
  4) 确定性编译生成 pc/content.js（同一输入永远同一字节），供前端内联与后端 require

用法： python3 scripts/build-content.py            # 校验并生成 pc/content.js
      python3 scripts/build-content.py --check     # 只校验，不写文件（CI 用）
"""
import collections
import hashlib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import textbook_corpus  # 教材语料层：加载 / 校验 / 编译（无第三方依赖）

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.path.join(ROOT, "content")
OUT = os.path.join(ROOT, "pc", "content.js")
SCHEMA_PATH = os.path.join(CONTENT_DIR, "schema.json")

GRADE_IDS = list(range(1, 7))


def err(path, msg):
    sys.exit("校验失败 %s: %s" % (path, msg))


def warn(path, msg):
    print("校验警告 %s: %s" % (path, msg), file=sys.stderr)


def load_grade(n):
    path = os.path.join(CONTENT_DIR, "grade-%d.json" % n)
    if not os.path.isfile(path):
        err(path, "文件缺失（必须恰好 6 份 grade-1..6.json）")
    with open(path, encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError as e:
            err(path, "JSON 语法错误：%s" % e)


def load_schema():
    with open(SCHEMA_PATH, encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError as e:
            err("schema.json", "JSON 语法错误：%s" % e)


def check_schema(node, schema, where):
    """按 content/schema.json 的 draft-07 子集递归校验结构；失败沿用 err()。

    支持本 schema 用到的关键字：type / required / additionalProperties /
    properties / items / minItems / maxItems / minLength / maxLength /
    minimum / maximum / pattern。bool 是 int 子类，integer 判定需排除 bool。
    """
    t = schema.get("type")
    if t == "object":
        if not isinstance(node, dict):
            err(where, "应为对象")
        for k in schema.get("required", []):
            if k not in node:
                err(where, "缺必填字段 %s" % k)
        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            extra = set(node) - set(props)
            if extra:
                err(where, "多余字段（additionalProperties:false）: %s" % ", ".join(sorted(extra)))
        for k, sub in props.items():
            if k in node:
                check_schema(node[k], sub, "%s.%s" % (where, k))
    elif t == "array":
        if not isinstance(node, list):
            err(where, "应为数组")
        if "minItems" in schema and len(node) < schema["minItems"]:
            err(where, "元素数量少于 %d" % schema["minItems"])
        if "maxItems" in schema and len(node) > schema["maxItems"]:
            err(where, "元素数量多于 %d" % schema["maxItems"])
        item = schema.get("items")
        if item:
            for i, x in enumerate(node):
                check_schema(x, item, "%s[%d]" % (where, i))
    elif t == "string":
        if not isinstance(node, str):
            err(where, "应为字符串")
        if "minLength" in schema and len(node) < schema["minLength"]:
            err(where, "字符串长度少于 %d" % schema["minLength"])
        if "maxLength" in schema and len(node) > schema["maxLength"]:
            err(where, "字符串长度大于 %d" % schema["maxLength"])
        if "pattern" in schema and not re.search(schema["pattern"], node):
            err(where, "不匹配 pattern %s，当前 %r" % (schema["pattern"], node))
    elif t == "integer":
        if not isinstance(node, int) or isinstance(node, bool):
            err(where, "应为整数")
        if "minimum" in schema and node < schema["minimum"]:
            err(where, "小于最小值 %s" % schema["minimum"])
        if "maximum" in schema and node > schema["maximum"]:
            err(where, "大于最大值 %s" % schema["maximum"])


def scene_ids_from_learn():
    """解析 pc/learn.js 的 SCENES：返回 {scene_id: set(words)}。

    正则从每个 ``{ id:"..."`` 块非贪婪匹配到该块的 ``words:[...]``；words 是
    扁平字符串数组且 dialog 在其后，``[^\\]]*`` 正好停在 words 的 ``]``。
    先按 ``var SCENES = [`` 起始标记与数组结束标记截出 SCENES 块，再用两种
    互相独立的方式计数自检：场景 id 声明数 vs 成功解析出 words 的场景数；
    任一对不上说明正则失配或存在重复 id，直接报错。不写死场景总数，任意
    场景数量的基线（含 main 的少量场景与未来增补）都能跑，不会因加场景误挂。
    """
    src = open(os.path.join(ROOT, "pc", "learn.js"), encoding="utf-8").read()
    pattern = r'\{\s*id:\s*"([a-z][a-z0-9-]*)"[\s\S]*?words:\s*\[([^\]]*)\]'
    start = src.find("var SCENES = [")
    if start < 0:
        err("pc/learn.js", "找不到 var SCENES = [")
    end = src.find("\n  ];", start)
    if end < 0:
        err("pc/learn.js", "找不到 SCENES 数组结束标记")
    block = src[start:end]

    declared = re.findall(r'\{\s*id:\s*"([a-z][a-z0-9-]*)"', block)
    pairs = re.findall(pattern, block)
    scenes = {sid: set(re.findall(r'"([^"]+)"', part)) for sid, part in pairs}

    if not declared:
        err("pc/learn.js", "SCENES 未解析到任何场景声明")
    if len(declared) != len(pairs):
        err("pc/learn.js", "SCENES 场景声明 %d 个，成功解析 %d 个（正则可能失配）"
            % (len(declared), len(pairs)))
    if len(pairs) != len(scenes):
        err("pc/learn.js", "SCENES 存在重复场景 id")
    return scenes


def validate(g, n, scene_words):
    """按 content/schema.json 结构契约 + content/README.md 编辑约定校验单个年级。"""
    path = "grade-%d.json" % n
    check_schema(g, load_schema(), path)

    if g["id"] != n:
        err(path, "id 必须为 %d，当前 %r" % (n, g["id"]))
    if g["level"] != (n - 1) // 2:
        err(path, "level 必须为 %d（每两个年级共用一个难度档），当前 %r" % ((n - 1) // 2, g["level"]))

    scenes = g["scenes"]
    unknown = [s for s in scenes if s not in scene_words]
    if unknown:
        err(path, "scenes 引用了 learn.js 中不存在的场景: %s" % ", ".join(unknown))

    words = g["words"]
    seen = set()
    seen_zh = set()
    emojis = {}
    for w in words:
        if w[0].lower() in seen:
            err(path, "词条英文重复: %s" % w[0])
        seen.add(w[0].lower())
        if w[1] in seen_zh:
            warn(path, "同年级中文重复: %s（%s）" % (w[1], w[0]))
        seen_zh.add(w[1])
        if w[2] in emojis:
            err(path, "同年级 emoji 重复: %s（%s / %s）" % (w[2], emojis[w[2]], w[0]))
        emojis[w[2]] = w[0]

    # R8：先学后玩覆盖（fail）。每个词条必须能被本年级启用场景的词表覆盖，
    # 否则「先学」阶段学不到该词却能进「后玩」词池。R22 后 6 年级覆盖 100%。
    covered = set()
    for s in scenes:
        covered |= scene_words[s]
    missing = [w[0] for w in words if w[0] not in covered]
    if missing:
        err(path, "场景未覆盖词条（先学后玩无法学到）: %s" % ", ".join(missing))

    grammar = g["grammar"]
    for i, q in enumerate(grammar):
        if "___" not in q["q"]:
            err(path, "grammar[%d].q 挖空句必须包含 ___" % i)
        opts = q["options"]
        if len(set(opts)) != len(opts):
            err(path, "grammar[%d].options 4 个选项必须互不相同" % i)

    # R25：语法答案下标分布校验（fail，与 R8 场景覆盖同级）。
    # 要求 0-3 均衡：题库按 a=i%4 排布（正确项轮转位置，其余选项相对顺序不变），
    # 每年级各下标出现次数极差不超过 1；全 0 或严重偏斜直接构建失败。
    dist = collections.Counter(q["a"] for q in grammar)
    if len(dist) < 2:
        err(path, "语法答案下标分布过于集中（全为同一值）: %s（应按 a=i%%4 轮转）" % dict(sorted(dist.items())))
    else:
        cap = len(grammar) // 4 + 1
        if max(dist.values()) > cap:
            err(path, "语法答案下标分布不均衡: %s（某下标超过 %d 次，应按 a=i%%4 轮转）"
                % (dict(sorted(dist.items())), cap))


def validate_runtime_pool(tb, tb_grades):
    """R82：校验课本年级运行时出题池 wordsFor() 与编译池 / 先学后玩词表一致。

    运行时 wordsFor(n) 会拿 TB_INDEX（词条首次出现册）过滤 playableByGrade[n]；
    若某词先出现在其它地区/版本册中，或词形不在该年级学堂词表里，编译池里的词
    会在运行时被静默丢掉，造成「先学（学堂）」与「后玩（闯关）」断链。
    按运行时同一口径复算并 fail，防止未来增补教材时静默回归。
    """
    books = {b["id"]: b for b in tb["books"]}
    default_region = tb["defaultRegion"]
    index = {}
    for e in tb["entries"]:
        index.setdefault(e["w"].lower(), e["book"])
    for n in tb_grades:
        where = "wordsFor(%d)" % n
        compiled = tb["playableByGrade"].get(str(n)) or []
        if not compiled:
            err(where, "课本年级运行时词池为空")
        grade_learn = {e["w"].lower() for e in tb["entries"]
                       if e["learnable"] and books.get(e["book"], {}).get("grade") == n}
        seen, runtime, dropped = set(), [], []
        for w in compiled:
            k = w[0].lower()
            if k in seen:
                err(where, "词池英文重复: %s" % w[0])
            seen.add(k)
            book_id = index.get(k)
            if not book_id or books.get(book_id, {}).get("region") != default_region:
                dropped.append(w[0])
                continue
            runtime.append(w)
            if k not in grade_learn:
                err(where, "先学后玩断链：出题词不在该年级学堂词表: %s" % w[0])
        if not runtime:
            err(where, "默认地区过滤后运行时词池为空")
        if dropped:
            err(where, "编译池词条被运行时主来源地区过滤丢弃: %s" % ", ".join(dropped[:10]))
        print("R82 运行时池一致：年级 %d 共 %d 词，全部可在学堂学到" % (n, len(runtime)))


TEMPLATE = '''/* ============================================================
   英语冒险岛 · 小学分年级内容库  content.js
   ------------------------------------------------------------
   【生成文件 · 禁止手改】由 scripts/build-content.py 从
   content/grade-1..6.json 编译产生；改题库请编辑 JSON 后重新生成。
   UMD：浏览器里挂到 window.CONTENT；Node 里 module.exports。
   前端（PC 调试版 / 电视单文件版 / 联网版）与后端 server.js 共用
   同一份数据，保证「学习、闯关、对战」都严格限定在所选年级。
   数据契约与字段说明见 content/schema.json 与 content/README.md。
   教材语料（课本单词表）由 content/textbooks/ 编译内联，契约见
   content/textbooks/schema.json；GRADES 仍是「自建题库」（sourceType=legacy），
   learnWords 按册给出按高频排序的学堂词表（全部核心词汇，不设数量上限）。

   R54 年级结构（发起人 2026-12-09 拍板）：可见年级只有「有教材素材的年级 +
   一个并列的 🧩 拓展词库」。GRADES 六份数据全部保留（服务端分片 / 老数据兼容），
   但前端只展示 GRADE_CHOICES；有教材的年级只出课本词，141 条自建词整批
   归入 EXTRA（id=7，虚拟年级，不参与在线积分 / 双榜 / 对战）。
   ============================================================ */
(function (root, factory) {
  var data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.CONTENT = data;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var GRADES = %(grades)s;
  var TEXTBOOK = %(textbook)s;
  /* R54：教材素材覆盖的年级（当前 3/4/5）→ 可见年级；EXTRA 为并列的虚拟年级。
     六份 grade-N.json 数据一份不删，1/2/6 只是不在 GRADE_CHOICES 里。 */
  var EXTRA = %(extra)s;
  var EXTRA_ID = 7;
  var GRADE_CHOICES = %(grade_choices)s;
  var ONLINE_GRADES = %(online_grades)s;
  var TEXTBOOK_GRADES = %(textbook_grades)s;

  /* 索引在运行时由词条表构建，避免同一份元数据在生成物里重复内联 */
  var LEGACY = {}, BOOK_BY_ID = {}, EDITION_BY_ID = {}, TB_INDEX = {};
  GRADES.forEach(function (g) {
    g.words.forEach(function (w) { LEGACY[String(w[0]).toLowerCase()] = 1; });
  });
  TEXTBOOK.books.forEach(function (b) { BOOK_BY_ID[b.id] = b; });
  TEXTBOOK.regions.forEach(function (r) {
    r.editions.forEach(function (e) { EDITION_BY_ID[e.id] = e; });
  });
  /* 同词跨册复现：首次出现的册为主来源，其余记入 alsoInBooks */
  TEXTBOOK.entries.forEach(function (e) {
    var k = String(e.w).toLowerCase();
    if (!TB_INDEX[k]) {
      TB_INDEX[k] = { w: e.w, book: e.book, kind: e.kind, ipa: e.ipa,
                      pos: e.pos, zh: e.zh, zhShort: e.zhShort, alsoInBooks: [] };
    } else if (TB_INDEX[k].book !== e.book && TB_INDEX[k].alsoInBooks.indexOf(e.book) < 0) {
      TB_INDEX[k].alsoInBooks.push(e.book);
    }
  });

  function byId(id) {
    for (var i = 0; i < GRADES.length; i++) if (GRADES[i].id === +id) return GRADES[i];
    if (+id === EXTRA_ID) return EXTRA;   /* R54：拓展词库是并列年级，不静默兜底成一年级 */
    return GRADES[0];
  }
  function isExtra(id) { return +id === EXTRA_ID; }
  function isTextbookGrade(id) { return TEXTBOOK_GRADES.indexOf(+id) >= 0; }

  /* R54 词池分家（发起人 2026-12-09 拍板）：
       EXTRA(7)        -> 全部自建词（真 emoji + 例句），跨年级汇总、按英文去重；
       TEXTBOOK_GRADES -> 只出课本词；requireEmoji 时返回空数组（看图识词在
                          这些年级由前端题型池剔除，不抛错、不出空题）；
       1/2/6           -> 保留原行为，仅供服务端老数据兼容，前端不可达。
     region / edition 可选，缺省用 defaultRegion；未来增版本只需传参，不改代码。 */
  function wordsFor(id, opts) {
    var n = +id, o = opts || {};
    if (n === EXTRA_ID) return EXTRA.words.slice();
    var g = byId(n), onlyTB = isTextbookGrade(n);
    if (o.requireEmoji) return onlyTB ? [] : g.words.slice();
    var region = o.region || TEXTBOOK.defaultRegion;
    var wanted = {};
    TEXTBOOK.books.forEach(function (b) {
      if ((!region || b.region === region) && (!o.edition || b.edition === o.edition)) wanted[b.id] = 1;
    });
    var pool = TEXTBOOK.playableByGrade[String(n)] || [], extra = [];
    for (var i = 0; i < pool.length; i++) {
      var w = pool[i], k = String(w[0]).toLowerCase(), meta = TB_INDEX[k];
      if (meta && !wanted[meta.book]) continue;
      extra.push(w);
    }
    return onlyTB ? extra : g.words.concat(extra);
  }
  function allWords() {
    var out = [];
    GRADE_CHOICES.forEach(function (n) { wordsFor(n).forEach(function (w) { out.push(w); }); });
    return out;
  }
  function wordMap() {
    var m = {};
    allWords().forEach(function (w) { m[w[0]] = w; });
    return m;
  }

  /* 来源区分：textbook（课本词表）/ textbook+legacy（两边都有）/ legacy（仅自建）/ null */
  function sourceOf(en) {
    var k = String(en || "").toLowerCase();
    var has = Object.prototype.hasOwnProperty.call(TB_INDEX, k);
    var tb = has ? TB_INDEX[k] : null, lg = !!LEGACY[k];
    if (!tb) return lg ? { sourceType: "legacy", legacy: true } : null;
    var b = BOOK_BY_ID[tb.book] || {}, ed = EDITION_BY_ID[b.edition] || {};
    return {
      sourceType: lg ? "textbook+legacy" : "textbook", legacy: lg,
      region: b.region, edition: b.edition, editionName: ed.name || "",
      book: tb.book, grade: b.grade, term: b.term, termName: b.termName,
      semester: b.semester, kind: tb.kind, ipa: tb.ipa, pos: tb.pos,
      zh: tb.zh, zhShort: tb.zhShort, sourceFile: b.sourceFile,
      sourceFileId: b.sourceFileId, alsoInBooks: tb.alsoInBooks
    };
  }
  /* 学堂「课本词表」用：按年级取册、按册取词条（含完整释义与词性） */
  function textbookBooks(grade) {
    return TEXTBOOK.books.filter(function (b) { return !grade || b.grade === +grade; });
  }
  function textbookEntries(bookId, kind) {
    if (!bookId) return TEXTBOOK.entries.slice();
    return TEXTBOOK.entries.filter(function (e) {
      return e.book === bookId && (!kind || e.kind === kind);
    });
  }
  /* 学堂「按学期学」词表：纳入该册全部核心词汇，按通用英语高频排名升序
     （高频先学），无排名的按课本原字母序排在后面；highFreqOnly 可只看高频。
     排序用原始序号兜底，避免老 WebView 的 sort 不稳定打乱课本顺序。 */
  function learnWords(bookId, opts) {
    var o = opts || {}, out = [];
    TEXTBOOK.entries.forEach(function (e) {
      if ((bookId && e.book !== bookId) || !e.learnable) return;
      if (o.highFreqOnly && !e.highFreq) return;
      out.push({ w: e.w, ipa: e.ipa, pos: e.pos, zh: e.zh,
                 zhShort: e.zhShort, kind: e.kind, letter: e.letter,
                 book: e.book, playable: e.playable, speakable: e.speakable,
                 freqRank: e.freqRank, highFreq: e.highFreq, _i: out.length });
    });
    out.sort(function (a, b) {
      var ra = a.freqRank || 1e9, rb = b.freqRank || 1e9;
      return (ra - rb) || (a._i - b._i);
    });
    return out;
  }

  return {
    version: 1,
    contentVersion: "%(cver)s",   /* 题库 + 教材语料的内容哈希，服务端据此提示客户端刷新 */
    corpusVersion: TEXTBOOK.corpusVersion,
    GRADES: GRADES,
    TEXTBOOK: TEXTBOOK,
    /* R54：可见年级 / 拓展词库 / 在线可选年级（服务端分片与双榜仍用 GRADES 六项） */
    EXTRA: EXTRA,
    EXTRA_ID: EXTRA_ID,
    GRADE_CHOICES: GRADE_CHOICES,
    ONLINE_GRADES: ONLINE_GRADES,
    TEXTBOOK_GRADES: TEXTBOOK_GRADES,
    isExtra: isExtra,
    isTextbookGrade: isTextbookGrade,
    NAMES: GRADES.map(function (g) { return g.name; }),
    byId: byId,
    wordsFor: wordsFor,
    allWords: allWords,
    wordMap: wordMap,
    sourceOf: sourceOf,
    textbookBooks: textbookBooks,
    textbookEntries: textbookEntries,
    learnWords: learnWords,
    /* 年级 -> 旧版难度索引，用于 WORDS[level] 干扰项与拼词补位 */
    levelOf: function (id) { return byId(id).level; }
  };
});
'''


def main():
    only_check = "--check" in sys.argv
    scene_words = scene_ids_from_learn()
    grades = [load_grade(n) for n in GRADE_IDS]
    for n, g in zip(GRADE_IDS, grades):
        validate(g, n, scene_words)

    # R9 跨年级 emoji 重复：仅统计「同一 emoji 被不同英文词共用」的组；同一
    # 英文词螺旋复现（如 grade-1/2 的 red 都用 🔴）属正常，不计入。年级隔离下
    # 是否算 bug 需产品决策，且题库数据禁改，因此只 warn 不 fail（实测 5 组）。
    emoji_words = {}
    for n, g in zip(GRADE_IDS, grades):
        for w in g["words"]:
            emoji_words.setdefault(w[2], {}).setdefault(w[0], set()).add(n)
    dup = []
    for e, by_word in sorted(emoji_words.items()):
        if len(by_word) > 1:
            detail = ", ".join("%s(grade-%s)" % (word, "/".join(map(str, sorted(ns))))
                               for word, ns in sorted(by_word.items()))
            dup.append("%s %s" % (e, detail))
    if dup:
        warn("跨年级", "emoji 被不同英文词共用 %d 组（年级隔离下是否算 bug 需产品决策，不阻断）: %s"
             % (len(dup), " | ".join(dup)))

    # 教材语料层：独立校验后编译内联；contentVersion 同时覆盖题库与教材语料，
    # 任一处内容变化都会让服务端提示客户端刷新。
    catalog, tb_books = textbook_corpus.load_and_validate()
    tb = textbook_corpus.compile_for_content(grades, catalog, tb_books)

    # ---- R54 年级结构（发起人 2026-12-09 拍板）--------------------------
    # 有教材素材的年级 = 可见年级；六份 grade-N.json 数据一份不删，1/2/6 仅退出
    # 可见列表。自建词整批归入并列的虚拟年级 EXTRA（按英文去重，避免同局重复出题）。
    tb_grades = sorted({int(b["grade"]) for b in tb["books"]})
    validate_runtime_pool(tb, tb_grades)   # R82：运行时 wordsFor 一致性与先学后玩断链
    seen_words, legacy_words = set(), []
    for g in grades:
        for w in g["words"]:
            k = w[0].lower()
            if k in seen_words:
                continue
            seen_words.add(k)
            legacy_words.append(w)
    scene_ids = []
    for g in grades:
        for sid in g["scenes"]:
            if sid not in scene_ids:
                scene_ids.append(sid)
    extra = {
        "id": 7, "name": "🧩 拓展词库", "en": "EXTRA WORDS", "icon": "🧩",
        "tint": "#b58bff", "level": grades[4]["level"],
        "topic": "课本外补充词", "goals": [], "notes": [], "grammar": [],
        "sentences": [], "scenes": scene_ids, "words": legacy_words,
        "sourceType": "legacy", "virtual": True, "online": False,
        "note": "并列虚拟年级：整批自建词跨年级汇总，仅单机练习，不参与积分/双榜/对战",
    }
    grade_choices = tb_grades + [7]
    online_grades = list(tb_grades)

    canonical = json.dumps({"grades": grades, "textbook": tb,
                            "extra": extra, "grade_choices": grade_choices,
                            "online_grades": online_grades},
                           ensure_ascii=False, sort_keys=True).encode("utf-8")
    cver = hashlib.sha1(canonical).hexdigest()[:10]
    payload = ",\n".join(
        "    /* ================= %s ================= */\n    %s" % (
            g["name"], json.dumps(g, ensure_ascii=False, indent=2, sort_keys=False).replace("\n", "\n    "))
        for g in grades)
    tb_js = json.dumps(tb, ensure_ascii=False, sort_keys=False, separators=(",", ":"))
    js = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    out = TEMPLATE % {"grades": "[\n" + payload + "\n  ]", "textbook": tb_js,
                      "cver": cver, "extra": js(extra),
                      "grade_choices": js(grade_choices),
                      "online_grades": js(online_grades),
                      "textbook_grades": js(tb_grades)}
    out = out.replace("\n    [\n", "    [\n")  # 收紧首行缩进
    if only_check:
        print("校验通过：6 个年级，%d 词 / %d 语法题 / %d 情景句，contentVersion=%s（未写文件）" % (
            sum(len(g["words"]) for g in grades),
            sum(len(g["grammar"]) for g in grades),
            sum(len(g["sentences"]) for g in grades), cver))
        print("R54 年级结构：可见 %s · 拓展词库 %d 词（原始 %d 条，去重 %d 条）· 在线可选 %s" % (
            grade_choices, len(legacy_words), sum(len(g["words"]) for g in grades),
            sum(len(g["words"]) for g in grades) - len(legacy_words), online_grades))
        print(textbook_corpus.stats_line(tb))
        return
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    print("校验通过并生成 %s（%d 字符，contentVersion=%s）" % (os.path.relpath(OUT, ROOT), len(out), cver))
    print(textbook_corpus.stats_line(tb))


if __name__ == "__main__":
    main()
