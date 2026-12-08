#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""英语冒险岛 · 教材语料层（模块）

职责：
  1. 加载 / 校验 ``content/textbooks/`` 下的版本目录与分册语料；
  2. 从课本书后单词表 Markdown 导入结构化 JSON（一次性数据工具）；
  3. 把教材语料编译成可内联进 ``pc/content.js`` 的精简数据。

设计要点（详见 docs/题库-教材语料设计.md）：
  * 教材语料**不改动** ``content/schema.json`` 与 ``grade-N.json``：原有题库是
    「自建词句」（sourceType=legacy），课本词表是独立一层（sourceType=textbook），
    两者在运行时按年级合并成词池，来源可查。
  * 地区标签可选，默认武汉；region -> editions -> books 三级，未来追加版本
    只需在 catalog.json 增加条目 + 放一份分册 JSON，无需改任何代码。
  * 只有「可出题」的课本词才合并进闯关词池；看图识词（依赖真实 emoji）仍
    只用原有题库词，避免课本占位图标毁掉该玩法。

本模块被 scripts/build-content.py 与 scripts/build-textbook-corpus.py 共用，
不依赖第三方库，CI 免安装。
"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TB_DIR = os.path.join(ROOT, "content", "textbooks")
CATALOG_PATH = os.path.join(TB_DIR, "catalog.json")
SCHEMA_PATH = os.path.join(TB_DIR, "schema.json")
# 通用英语高频词表（公开词频数据，来源见 content/textbooks/README.md）。
# 只用于给课本词打「高频」排名、决定学堂学习顺序与标记，不生成任何内容。
HIGHFREQ_PATH = os.path.join(TB_DIR, "highfreq-en.txt")
HIGHFREQ_TOP = 3000          # rank <= 3000 视为高频，词卡上标「高频 ★」
_HIGHFREQ_CACHE = None

# 课本占位词卡：无真实图片 emoji / 无例句。
# 用 📚（书本）——项目里已验证该字形在 Win11 / Chromium / 电视 WebView 可正常显示；
# 早期用 📖（打开的书）在部分字体缺字形，会渲染成 112px 的「带 X 方框」，故改。
# 看图识词按「是否来自课本词池」排除，不依赖该 emoji 的具体值。
TEXTBOOK_EMOJI = "📚"
# 功能词 / 缩写 / 短语词性：这些词不适合做「看图识词 / 字母拼词」的词卡，
# 仍完整保留在课本词表里供查阅与朗读。
FUNCTION_POS = {
    "art.", "prep.", "conj.", "pron.", "int.", "num.", "adv.",
    "phr.", "phr.v.", "aux.", "v.aux.", "art", "prep", "conj", "pron", "adv",
}
# 只收纯小写字母、3–14 字符的单词：自动排除 a (an) / be (am, is, are) 之类
# 带括号变体、短语（含空格）、连字符复合词、缩写（OK/TV/PE/Ms）与星期月份等
# 首字母大写词条；拼词题按小写口径（R42）也不会出现怪字符槽位。
PLAYABLE_RE = re.compile(r"^[a-z]{3,14}$")
GRADE_IDS = (1, 2, 3, 4, 5, 6)
# 可朗读词形：允许空格短语 / 连字符 / 撇号，但不含括号变体、斜杠、数字。
# 用于离线语音生成；不满足的词条仍完整保留在课本词表与学堂学习卡里，
# 朗读时走既有三级降级（在线 /api/tts → 系统 TTS）。
SPEAKABLE_RE = re.compile(r"^[A-Za-z][A-Za-z '\-]{0,39}$")


def load_highfreq():
    """读通用英语高频词表，返回 {word: rank(1-based)}。"""
    global _HIGHFREQ_CACHE
    if _HIGHFREQ_CACHE is not None:
        return _HIGHFREQ_CACHE
    if not os.path.isfile(HIGHFREQ_PATH):
        fail(HIGHFREQ_PATH, "高频词表缺失（学堂词序依据，见 content/textbooks/README.md）")
    ranks = {}
    with open(HIGHFREQ_PATH, encoding="utf-8") as f:
        for line in f:
            w = line.strip().lower()
            if w and re.fullmatch(r"[a-z]+", w) and w not in ranks:
                ranks[w] = len(ranks) + 1
    if len(ranks) < 1000:
        fail(HIGHFREQ_PATH, "高频词表条数异常（%d）" % len(ranks))
    _HIGHFREQ_CACHE = ranks
    return ranks


def freq_rank(w, ranks):
    """只对纯小写单词查排名；短语 / 括号变体 / 大写开头不虚报高频。"""
    s = w.strip()
    if not re.fullmatch(r"[a-z]{2,20}", s):
        return 0
    return ranks.get(s, 0)


def fail(where, msg):
    sys.exit("教材语料校验失败 %s: %s" % (where, msg))


# ---------------------------------------------------------------------------
# draft-07 子集校验（与 build-content.py 的 check_schema 同口径，独立实现避免
# 构建脚本反向依赖；两份 schema 都是本项目自定义的最小子集）
# ---------------------------------------------------------------------------
def check_schema(node, schema, where):
    t = schema.get("type")
    if t == "object":
        if not isinstance(node, dict):
            fail(where, "应为对象")
        for k in schema.get("required", []):
            if k not in node:
                fail(where, "缺必填字段 %s" % k)
        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            extra = set(node) - set(props)
            if extra:
                fail(where, "多余字段（additionalProperties:false）: %s" % ", ".join(sorted(extra)))
        for k, sub in props.items():
            if k in node:
                check_schema(node[k], sub, "%s.%s" % (where, k))
    elif t == "array":
        if not isinstance(node, list):
            fail(where, "应为数组")
        if "minItems" in schema and len(node) < schema["minItems"]:
            fail(where, "元素数量少于 %d" % schema["minItems"])
        if "maxItems" in schema and len(node) > schema["maxItems"]:
            fail(where, "元素数量多于 %d" % schema["maxItems"])
        item = schema.get("items")
        if item:
            for i, x in enumerate(node):
                check_schema(x, item, "%s[%d]" % (where, i))
    elif t == "string":
        if not isinstance(node, str):
            fail(where, "应为字符串")
        if "minLength" in schema and len(node) < schema["minLength"]:
            fail(where, "字符串长度少于 %d" % schema["minLength"])
        if "pattern" in schema and not re.search(schema["pattern"], node):
            fail(where, "不匹配 pattern %s，当前 %r" % (schema["pattern"], node))
    elif t == "integer":
        if not isinstance(node, int) or isinstance(node, bool):
            fail(where, "应为整数")
        if "minimum" in schema and node < schema["minimum"]:
            fail(where, "小于最小值 %s" % schema["minimum"])
        if "maximum" in schema and node > schema["maximum"]:
            fail(where, "大于最大值 %s" % schema["maximum"])
    elif t == "boolean":
        if not isinstance(node, bool):
            fail(where, "应为布尔值")


def _load(path):
    if not os.path.isfile(path):
        fail(path, "文件缺失")
    with open(path, encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError as e:
            fail(path, "JSON 语法错误：%s" % e)


# ---------------------------------------------------------------------------
# 加载 + 校验
# ---------------------------------------------------------------------------
def load_and_validate():
    """返回 (catalog, books)。books 为按 catalog 顺序展开的分册数据列表。"""
    schema = _load(SCHEMA_PATH)
    catalog = _load(CATALOG_PATH)
    check_schema(catalog, schema["catalog"], "catalog.json")

    region_ids, edition_ids, book_ids = set(), set(), set()
    books = []
    files_seen = set()
    for r in catalog["regions"]:
        if r["id"] in region_ids:
            fail("catalog.json", "地区 id 重复: %s" % r["id"])
        region_ids.add(r["id"])
        for ed in r["editions"]:
            if ed["id"] in edition_ids:
                fail("catalog.json", "版本 id 重复: %s" % ed["id"])
            edition_ids.add(ed["id"])
            if ed["startGrade"] not in GRADE_IDS:
                fail("catalog.json", "startGrade 越界: %s" % ed["startGrade"])
            for b in ed["books"]:
                if b["id"] in book_ids:
                    fail("catalog.json", "分册 id 重复: %s" % b["id"])
                book_ids.add(b["id"])
                if b["grade"] not in GRADE_IDS:
                    fail("catalog.json", "%s grade 越界: %s" % (b["id"], b["grade"]))
                if b["term"] not in (1, 2):
                    fail("catalog.json", "%s term 只能是 1(上册)/2(下册)" % b["id"])
                if b["file"] in files_seen:
                    fail("catalog.json", "分册 file 重复: %s" % b["file"])
                files_seen.add(b["file"])
                path = os.path.join(TB_DIR, b["file"])
                data = _load(path)
                check_schema(data, schema["book"], b["file"])
                # 目录项与分册自身的身份字段必须一致（避免两边漂移）
                for k in ("id", "grade", "term", "termName", "semester",
                          "sourceType", "sourceFile", "sourceFileId"):
                    if data[k] != b[k]:
                        fail(b["file"], "%s 与 catalog.json 不一致（%r != %r）" % (k, data[k], b[k]))
                if data["region"] != r["name"] or data["edition"] != ed["id"]:
                    fail(b["file"], "region/edition 与 catalog.json 不一致")
                # 词条统计自洽
                core = sum(1 for e in data["entries"] if e["kind"] == "core")
                prop = sum(1 for e in data["entries"] if e["kind"] == "properNoun")
                if data["stats"] != {"core": core, "properNoun": prop, "total": len(data["entries"])}:
                    fail(b["file"], "stats 与 entries 实际条数不一致：%r vs core=%d proper=%d total=%d"
                         % (data["stats"], core, prop, len(data["entries"])))
                seen = set()
                for i, e in enumerate(data["entries"]):
                    key = (e["kind"], e["w"].lower())
                    if key in seen:
                        fail(b["file"], "entries[%d] 同册重复词条: %s" % (i, e["w"]))
                    seen.add(key)
                books.append({"region": r, "edition": ed, "meta": b, "data": data})
    if not books:
        fail("catalog.json", "没有任何分册")
    if catalog["defaultRegion"] not in {r["name"] for r in catalog["regions"]}:
        fail("catalog.json", "defaultRegion 必须指向 regions[].name 之一")
    return catalog, books


# ---------------------------------------------------------------------------
# Markdown 导入（课本书后 Vocabulary + Proper nouns）
# ---------------------------------------------------------------------------
def parse_markdown(path, meta, region_name, edition_id):
    """把一份教材单词表 Markdown 解析成分册 JSON（不含 stats，由调用方补）。"""
    with open(path, encoding="utf-8") as f:
        lines = f.read().splitlines()

    section = None          # "core" / "properNoun"
    letter = ""
    entries = []
    declared = None
    for raw in lines:
        line = raw.strip()
        m = re.match(r"\*\*词条统计\*\*：核心词汇\s*(\d+)\s*条，专有名词\s*(\d+)\s*条，合计\s*(\d+)\s*条", line)
        if m:
            declared = (int(m.group(1)), int(m.group(2)), int(m.group(3)))
        if re.match(r"^##\s*一[、.]", line):
            section = "core"
            continue
        if re.match(r"^##\s*二[、.]", line) or (line.startswith("##") and "专有名词" in line):
            section = "properNoun"
            continue
        if line.startswith("### "):
            letter = line[4:].strip()
            continue
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if all(re.fullmatch(r":?-{2,}:?", c) for c in cells):
            continue                                   # 分隔行
        if cells[0] in ("单词", "专有名词"):
            continue                                   # 表头
        if section == "core":
            if len(cells) != 4:
                fail(os.path.basename(path), "核心词汇表格列数异常(%d): %s" % (len(cells), line))
            entries.append({"w": cells[0], "ipa": cells[1], "pos": cells[2],
                            "zh": cells[3], "kind": "core", "letter": letter})
        elif section == "properNoun":
            if len(cells) != 3:
                fail(os.path.basename(path), "专有名词表格列数异常(%d): %s" % (len(cells), line))
            entries.append({"w": cells[0], "ipa": cells[1], "pos": "",
                            "zh": cells[2], "kind": "properNoun", "letter": letter})

    core = sum(1 for e in entries if e["kind"] == "core")
    prop = len(entries) - core
    if not entries:
        fail(os.path.basename(path), "未解析到任何词条")
    if declared and declared != (core, prop, len(entries)):
        fail(os.path.basename(path), "解析条数 %s 与文末统计 %s 不一致" % ((core, prop, len(entries)), declared))

    out = {
        "id": meta["id"], "region": region_name, "edition": edition_id,
        "grade": meta["grade"], "term": meta["term"],
        "termName": meta["termName"], "semester": meta["semester"],
        "sourceType": meta["sourceType"], "sourceFile": meta["sourceFile"],
        "sourceFileId": meta["sourceFileId"],
        "stats": {"core": core, "properNoun": prop, "total": len(entries)},
        "entries": entries,
    }
    return out, (core, prop, len(entries))


def import_from(source_dir):
    """按 catalog.json 的 sourceFile 从 source_dir 找 Markdown，生成全部分册 JSON。"""
    schema = _load(SCHEMA_PATH)
    catalog = _load(CATALOG_PATH)
    check_schema(catalog, schema["catalog"], "catalog.json")
    made = []
    for r in catalog["regions"]:
        for ed in r["editions"]:
            for b in ed["books"]:
                name = b["sourceFile"]
                candidates = [os.path.join(source_dir, name)]
                if os.path.isdir(source_dir):
                    candidates += [os.path.join(source_dir, f) for f in os.listdir(source_dir)
                                   if f.endswith(name) or name in f]
                src = next((p for p in candidates if os.path.isfile(p)), None)
                if not src:
                    fail(source_dir, "找不到 %s 对应的 Markdown" % name)
                data, counts = parse_markdown(src, b, r["name"], ed["id"])
                check_schema(data, schema["book"], b["file"])
                dst = os.path.join(TB_DIR, b["file"])
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                with open(dst, "w", encoding="utf-8", newline="\n") as f:
                    json.dump(data, f, ensure_ascii=False, indent=2)
                    f.write("\n")
                made.append((b["id"], counts, os.path.relpath(dst, ROOT)))
    return made


# ---------------------------------------------------------------------------
# 编译：生成可内联进 pc/content.js 的精简数据
# ---------------------------------------------------------------------------
def _short_zh(zh):
    """游戏题面用的主释义：去括号说明、取第一个分号/逗号前的义项。"""
    s = re.sub(r"[（(][^）)]*[）)]", "", zh or "")
    s = re.split(r"[；;，,]", s)[0]
    return re.sub(r"[。.！!\s、]+$", "", s.strip()).strip()


def is_playable(e):
    """课本词能否进入闯关词池：纯字母单词、有简洁中文释义、非功能词。"""
    if e["kind"] != "core":
        return False
    w = e["w"].strip()
    if not PLAYABLE_RE.fullmatch(w):
        return False
    pos = e.get("pos") or ""
    tags = {p.strip() for p in re.split(r"[&/、,，]", pos) if p.strip()}
    # 只要词性里含功能词成分就排除（如 prep. & adv. / adj. & pron.），
    # 保留纯 n. / v. / adj. 及其组合。
    if tags & FUNCTION_POS:
        return False
    zh = _short_zh(e["zh"])
    if not zh or len(zh) > 12:
        return False
    return True


def compile_for_content(grades, catalog, books):
    """返回可直接 json.dumps 进 content.js 的 TEXTBOOK 对象。

    grades: build-content.py 已校验的 6 份 grade-N.json（用于 legacy 去重）。
    """
    legacy_by_grade = {}
    for g in grades:
        legacy_by_grade[g["id"]] = {w[0].lower(): w for w in g["words"]}

    regions, book_rows, entries, index = [], [], [], {}
    playable_by_grade = {str(i): [] for i in GRADE_IDS}
    ranks = load_highfreq()
    learn_by_book = {}
    for item in books:
        r, ed, b, data = item["region"], item["edition"], item["meta"], item["data"]
        book_rows.append({
            "id": b["id"], "region": r["name"], "edition": ed["id"],
            "regionId": r["id"], "grade": b["grade"], "term": b["term"],
            "termName": b["termName"], "semester": b["semester"],
            "sourceType": b["sourceType"], "sourceFile": b["sourceFile"],
            "sourceFileId": b["sourceFileId"], "stats": data["stats"],
        })
        for e in data["entries"]:
            key = e["w"].lower()
            rank = freq_rank(e["w"], ranks)
            # 学堂词表纳入全部核心词汇（944 条），保证「至少大部分进学堂」；
            # 高频只决定学习顺序与「高频 ★」标记，不做硬性筛除。
            learnable = e["kind"] == "core"
            row = {
                "w": e["w"], "ipa": e["ipa"], "pos": e["pos"],
                "zh": e["zh"], "zhShort": _short_zh(e["zh"]),
                "kind": e["kind"], "letter": e["letter"], "book": b["id"],
                "playable": is_playable(e),
                "learnable": learnable,
                "speakable": bool(SPEAKABLE_RE.fullmatch(e["w"].strip())),
                "freqRank": rank,
                "highFreq": bool(rank and rank <= HIGHFREQ_TOP),
            }
            entries.append(row)
            if learnable:
                learn_by_book[b["id"]] = learn_by_book.get(b["id"], 0) + 1
            # 索引保留首次出现的册；同词跨册复现记入 alsoInBooks
            if key not in index:
                index[key] = {
                    "w": e["w"], "book": b["id"], "grade": b["grade"], "term": b["term"],
                    "termName": b["termName"], "semester": b["semester"],
                    "region": r["name"], "edition": ed["id"], "editionName": ed["name"],
                    "kind": e["kind"], "ipa": e["ipa"], "pos": e["pos"],
                    "zh": e["zh"], "zhShort": row["zhShort"],
                    "sourceFile": b["sourceFile"], "sourceFileId": b["sourceFileId"],
                    "alsoInBooks": [],
                }
            else:
                if b["id"] not in index[key]["alsoInBooks"]:
                    index[key]["alsoInBooks"].append(b["id"])

    # 按年级生成课本补充词池（五元组，与 legacy 同形）
    seen_by_grade = {i: set(legacy_by_grade[i]) for i in GRADE_IDS}
    for e in entries:
        if not e["playable"]:
            continue
        gid = next((b["grade"] for b in book_rows if b["id"] == e["book"]), None)
        key = e["w"].lower()
        if gid is None or key in seen_by_grade[gid]:
            continue
        seen_by_grade[gid].add(key)
        playable_by_grade[str(gid)].append([
            e["w"], e["zhShort"] or e["zh"], TEXTBOOK_EMOJI, e["ipa"], ""
        ])

    for r in catalog["regions"]:
        regions.append({
            "id": r["id"], "name": r["name"], "optional": r.get("optional", True),
            "editions": [{
                "id": ed["id"], "name": ed["name"], "publisher": ed["publisher"],
                "editor": ed["editor"], "startGrade": ed["startGrade"],
                "books": [b["id"] for b in ed["books"]],
            } for ed in r["editions"]],
        })

    # 同一英文词可能跨册 / 跨版本复现：补全地区与版本列表，供运行时过滤
    book_by_id = {b["id"]: b for b in book_rows}
    for v in index.values():
        ids = [v["book"]] + v["alsoInBooks"]
        v["regions"] = sorted({book_by_id[i]["region"] for i in ids})
        v["editions"] = sorted({book_by_id[i]["edition"] for i in ids})

    # 标记 legacy 词是否同时出现在课本词表中（来源区分的关键）
    legacy_hits = {}
    for gid, mapping in legacy_by_grade.items():
        for k in mapping:
            if k in index:
                legacy_hits[k] = index[k]["book"]

    # 生成物只保留「一份」词条数据：index / legacyHits 在 content.js 里由
    # entries 运行时构建，避免 1022 条长元数据重复内联（电视端是单文件 HTML）。
    # 每册学堂词表必须覆盖该册全部核心词汇（不因高频筛选丢词）
    for b in book_rows:
        want = b["stats"]["core"]
        if learn_by_book.get(b["id"], 0) != want:
            fail(b["id"], "学堂词表 %d 条 != 核心词汇 %d 条" % (learn_by_book.get(b["id"], 0), want))
    high_freq_n = sum(1 for e in entries if e["highFreq"])
    if not high_freq_n:
        fail("highfreq-en.txt", "没有任何课本词命中高频表，词表与课本语料不匹配")

    payload = {
        "version": 1,
        "defaultRegion": catalog["defaultRegion"],
        "regions": regions,
        "books": book_rows,
        "entries": entries,
        "playableByGrade": playable_by_grade,
        "textbookEmoji": TEXTBOOK_EMOJI,
        "stats": {
            "books": len(book_rows),
            "entries": len(entries),
            "core": sum(1 for e in entries if e["kind"] == "core"),
            "properNoun": sum(1 for e in entries if e["kind"] == "properNoun"),
            "playable": sum(1 for e in entries if e["playable"]),
            "poolAdded": sum(len(v) for v in playable_by_grade.values()),
            "legacyOverlap": len(legacy_hits),
            "learnable": sum(1 for e in entries if e["learnable"]),
            "speakable": sum(1 for e in entries if e["speakable"]),
            "highFreq": high_freq_n,
            "highFreqTop": HIGHFREQ_TOP,
        },
        "learnByBook": learn_by_book,
    }
    payload["corpusVersion"] = hashlib.sha1(
        json.dumps({"books": book_rows, "entries": entries},
                   ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()[:10]
    return payload


def stats_line(tb):
    s = tb["stats"]
    return ("教材语料：%d 册 / %d 条（核心 %d + 专有名词 %d）· 可出题 %d · 实际并入词池 %d · 与原题库重叠 %d · 学堂词 %d（高频 %d / 可朗读 %d）· corpusVersion=%s"
            % (s["books"], s["entries"], s["core"], s["properNoun"], s["playable"],
               s["poolAdded"], s["legacyOverlap"], s["learnable"], s["highFreq"],
               s["speakable"], tb["corpusVersion"]))
