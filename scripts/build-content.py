#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""题库内容校验 + 编译：content/grade-*.json -> pc/content.js

题库编辑者只改 content/grade-N.json；本脚本负责：
  1) 按 content/README.md 的契约逐项校验（不依赖第三方库，CI 免安装）
  2) 交叉校验 scenes 引用必须存在于 pc/learn.js 的 SCENES 表
  3) 同年级 emoji 唯一性（看图识词按 emoji 文本判正确项，重复会出现两个正确答案）
  4) 确定性编译生成 pc/content.js（同一输入永远同一字节），供前端内联与后端 require

用法： python3 scripts/build-content.py            # 校验并生成 pc/content.js
      python3 scripts/build-content.py --check     # 只校验，不写文件（CI 用）
"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.path.join(ROOT, "content")
OUT = os.path.join(ROOT, "pc", "content.js")

GRADE_IDS = list(range(1, 7))
WORD_MIN, WORD_MAX = 8, 24
GRAMMAR_MIN, GRAMMAR_MAX = 4, 32
SENT_MIN, SENT_MAX = 4, 12
WORD_FIELDS = 5  # en, zh, emoji, ipa, sentence


def err(path, msg):
    sys.exit("校验失败 %s: %s" % (path, msg))


def load_grade(n):
    path = os.path.join(CONTENT_DIR, "grade-%d.json" % n)
    if not os.path.isfile(path):
        err(path, "文件缺失（必须恰好 6 份 grade-1..6.json）")
    with open(path, encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError as e:
            err(path, "JSON 语法错误：%s" % e)


def scene_ids_from_learn():
    src = open(os.path.join(ROOT, "pc", "learn.js"), encoding="utf-8").read()
    return set(re.findall(r'\{\s*id:\s*"([a-z][a-z0-9-]*)"', src))


def validate(g, n, known_scenes):
    path = "grade-%d.json" % n
    if g.get("id") != n:
        err(path, "id 必须为 %d，当前 %r" % (n, g.get("id")))
    for k, types in (("name", str), ("en", str), ("icon", str), ("topic", str)):
        if not isinstance(g.get(k), types) or not g.get(k):
            err(path, "字段 %s 必须为非空字符串" % k)
    if not re.match(r"^#[0-9a-fA-F]{6}$", g.get("tint", "")):
        err(path, "tint 必须为 6 位 hex 颜色")
    if g.get("level") != (n - 1) // 2:
        err(path, "level 必须为 %d（每两个年级共用一个难度档），当前 %r" % ((n - 1) // 2, g.get("level")))
    if not (isinstance(g.get("goals"), list) and 1 <= len(g["goals"]) <= 6
            and all(isinstance(x, str) and x for x in g["goals"])):
        err(path, "goals 必须为 1–6 条非空字符串")

    scenes = g.get("scenes")
    if not (isinstance(scenes, list) and scenes
            and all(isinstance(s, str) and re.match(r"^[a-z][a-z0-9-]*$", s) for s in scenes)):
        err(path, "scenes 必须为非空 id 数组")
    unknown = [s for s in scenes if s not in known_scenes]
    if unknown:
        err(path, "scenes 引用了 learn.js 中不存在的场景: %s" % ", ".join(unknown))

    words = g.get("words")
    if not (isinstance(words, list) and WORD_MIN <= len(words) <= WORD_MAX):
        err(path, "words 数量须在 %d–%d，当前 %s" % (WORD_MIN, WORD_MAX, len(words) if isinstance(words, list) else "?"))
    seen = set()
    emojis = {}
    for w in words:
        if not (isinstance(w, list) and len(w) == WORD_FIELDS and all(isinstance(x, str) and x for x in w)):
            err(path, "词条必须是 %d 元非空字符串数组: %r" % (WORD_FIELDS, w))
        if w[0].lower() in seen:
            err(path, "词条英文重复: %s" % w[0])
        seen.add(w[0].lower())
        if w[2] in emojis:
            err(path, "同年级 emoji 重复: %s（%s / %s）" % (w[2], emojis[w[2]], w[0]))
        emojis[w[2]] = w[0]

    grammar = g.get("grammar")
    if not (isinstance(grammar, list) and GRAMMAR_MIN <= len(grammar) <= GRAMMAR_MAX):
        err(path, "grammar 数量须在 %d–%d，当前 %s" % (GRAMMAR_MIN, GRAMMAR_MAX, len(grammar) if isinstance(grammar, list) else "?"))
    for i, q in enumerate(grammar):
        if not isinstance(q, dict):
            err(path, "grammar[%d] 必须为对象" % i)
        missing = {"q", "options", "a", "zh", "tip"} - set(q)
        if missing:
            err(path, "grammar[%d] 缺字段: %s" % (i, ",".join(sorted(missing))))
        extra = set(q) - {"q", "options", "a", "zh", "tip"}
        if extra:
            err(path, "grammar[%d] 多余字段（如需扩展先改 schema）: %s" % (i, ",".join(sorted(extra))))
        if "___" not in q["q"]:
            err(path, "grammar[%d].q 挖空句必须包含 ___" % i)
        opts = q["options"]
        if not (isinstance(opts, list) and len(opts) == 4 and len(set(opts)) == 4
                and all(isinstance(o, str) and o for o in opts)):
            err(path, "grammar[%d].options 必须为 4 个互不相同的非空字符串" % i)
        if not isinstance(q["a"], int) or not 0 <= q["a"] <= 3:
            err(path, "grammar[%d].a 必须为 0–3 的整数" % i)
        for k in ("zh", "tip"):
            if not isinstance(q[k], str) or not q[k]:
                err(path, "grammar[%d].%s 必须为非空字符串" % (i, k))

    notes = g.get("notes")
    if not (isinstance(notes, list) and notes):
        err(path, "notes 至少 1 条")
    for i, nt in enumerate(notes):
        if not isinstance(nt, dict) or not all(isinstance(nt.get(k), str) and nt[k] for k in ("title", "body")):
            err(path, "notes[%d] 需要 title/body 非空字符串" % i)
        if not (isinstance(nt.get("eg"), list) and nt["eg"] and all(isinstance(x, str) and x for x in nt["eg"])):
            err(path, "notes[%d].eg 必须为非空例句数组" % i)

    sents = g.get("sentences")
    if not (isinstance(sents, list) and SENT_MIN <= len(sents) <= SENT_MAX):
        err(path, "sentences 数量须在 %d–%d，当前 %s" % (SENT_MIN, SENT_MAX, len(sents) if isinstance(sents, list) else "?"))
    for i, s in enumerate(sents):
        if not isinstance(s, dict) or not all(isinstance(s.get(k), str) and s[k] for k in ("en", "zh", "tip")):
            err(path, "sentences[%d] 需要 en/zh/tip 非空字符串" % i)


TEMPLATE = '''/* ============================================================
   英语冒险岛 · 小学分年级内容库  content.js
   ------------------------------------------------------------
   【生成文件 · 禁止手改】由 scripts/build-content.py 从
   content/grade-1..6.json 编译产生；改题库请编辑 JSON 后重新生成。
   UMD：浏览器里挂到 window.CONTENT；Node 里 module.exports。
   前端（PC 调试版 / 电视单文件版 / 联网版）与后端 server.js 共用
   同一份数据，保证「学习、闯关、对战」都严格限定在所选年级。
   数据契约与字段说明见 content/schema.json 与 content/README.md。
   ============================================================ */
(function (root, factory) {
  var data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.CONTENT = data;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var GRADES = %(grades)s;

  function byId(id) {
    for (var i = 0; i < GRADES.length; i++) if (GRADES[i].id === +id) return GRADES[i];
    return GRADES[0];
  }
  function allWords() {
    var out = [];
    GRADES.forEach(function (g) { g.words.forEach(function (w) { out.push(w); }); });
    return out;
  }
  function wordMap() {
    var m = {};
    allWords().forEach(function (w) { m[w[0]] = w; });
    return m;
  }

  return {
    version: 1,
    contentVersion: "%(cver)s",   /* 内容哈希（题库 JSON 的 sha1 前 10 位），服务端据此提示客户端刷新 */
    GRADES: GRADES,
    NAMES: GRADES.map(function (g) { return g.name; }),
    byId: byId,
    allWords: allWords,
    wordMap: wordMap,
    /* 年级 -> 旧版难度索引，用于 WORDS[level] 干扰项与拼词补位 */
    levelOf: function (id) { return byId(id).level; }
  };
});
'''


def main():
    only_check = "--check" in sys.argv
    known_scenes = scene_ids_from_learn()
    grades = [load_grade(n) for n in GRADE_IDS]
    for n, g in zip(GRADE_IDS, grades):
        validate(g, n, known_scenes)

    canonical = json.dumps(grades, ensure_ascii=False, sort_keys=True).encode("utf-8")
    cver = hashlib.sha1(canonical).hexdigest()[:10]
    payload = ",\n".join(
        "    /* ================= %s ================= */\n    %s" % (
            g["name"], json.dumps(g, ensure_ascii=False, indent=2, sort_keys=False).replace("\n", "\n    "))
        for g in grades)
    out = TEMPLATE % {"grades": "[\n" + payload + "\n  ]", "cver": cver}
    out = out.replace("\n    [\n", "    [\n")  # 收紧首行缩进
    if only_check:
        print("校验通过：6 个年级，%d 词 / %d 语法题 / %d 情景句，contentVersion=%s（未写文件）" % (
            sum(len(g["words"]) for g in grades),
            sum(len(g["grammar"]) for g in grades),
            sum(len(g["sentences"]) for g in grades), cver))
        return
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    print("校验通过并生成 %s（%d 字符，contentVersion=%s）" % (os.path.relpath(OUT, ROOT), len(out), cver))


if __name__ == "__main__":
    main()
