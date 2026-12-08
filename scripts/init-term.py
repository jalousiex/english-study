#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""英语冒险岛 · 按学期初始化（课本词 + 离线语音）

用法：
  python3 scripts/init-term.py --book g5-t1            # 只报告该册状态
  python3 scripts/init-term.py --book g5-t1 --gen      # 补生成缺失语音 + 标定新增条目
  python3 scripts/init-term.py --book g5-t1 --check    # CI：缺语音则退出码 1

「按学期初始化」= 以 catalog.json 的一册为单位，把该册全部核心词汇纳入
学堂学习词表（由 build-content.py 编译进 content.js，运行时无需操作），
并按需补齐该册课本词的离线预生成语音。其余册不初始化也能玩：朗读走
三级降级（在线 /api/tts → 本地预生成 → 系统 TTS），不猜词、不编造例句。

与前端学堂「🔄 初始化本学期」是同一册 id：前者管离线语音包，后者管本机
学习进度（localStorage eq_learn_term_v1），互不依赖。
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import textbook_corpus as tc  # noqa: E402


def main():
    args = sys.argv[1:]
    if "--book" not in args or args.index("--book") + 1 >= len(args):
        sys.exit("用法: python3 scripts/init-term.py --book g5-t1 [--gen|--check]")
    book_id = args[args.index("--book") + 1]
    do_gen = "--gen" in args
    check = "--check" in args

    catalog, books = tc.load_and_validate()
    item = next((b for b in books if b["meta"]["id"] == book_id), None)
    if not item:
        sys.exit("未知分册 %s（可用：%s）" % (
            book_id, ", ".join(b["meta"]["id"] for b in books)))
    b, data = item["meta"], item["data"]
    ranks = tc.load_highfreq()

    core = [e for e in data["entries"] if e["kind"] == "core"]
    speak = [e for e in core if tc.SPEAKABLE_RE.fullmatch(e["w"].strip())]
    high = sum(1 for e in core if 0 < tc.freq_rank(e["w"], ranks) <= tc.HIGHFREQ_TOP)
    texts = sorted({e["w"].strip() for e in speak})

    voice_dir = os.path.join(tc.ROOT, "voice")
    mf_path = os.path.join(voice_dir, "manifest.json")
    mf = json.load(open(mf_path, encoding="utf-8")) if os.path.isfile(mf_path) else {"items": {}}
    items = mf.get("items", {})

    def covered():
        return [t for t in texts
                if t in items and os.path.isfile(os.path.join(voice_dir, items[t]["file"]))]

    have = covered()
    missing = [t for t in texts if t not in have]

    print("=== 按学期初始化 · %s（%s / %s）===" % (book_id, b["termName"], b["semester"]))
    print("课本词条：核心 %d + 专有名词 %d = %d" %
          (len(core), data["stats"]["properNoun"], data["stats"]["total"]))
    print("学堂词表：%d 条（全部核心词汇，高频 %d 条；不受 24 词上限约束）" % (len(core), high))
    print("需离线语音：%d 条（可朗读词形；另 %d 条词形特殊，朗读走三级降级）" %
          (len(texts), len(core) - len(speak)))
    print("已覆盖 %d / %d，缺失 %d" % (len(have), len(texts), len(missing)))
    if missing:
        print("缺失示例：%s%s" % (", ".join(missing[:12]), " ..." if len(missing) > 12 else ""))

    if do_gen:
        if not missing:
            print("无缺失，跳过生成。")
        else:
            print("\n>>> 生成离线语音：node scripts/gen-voice.js --book %s" % book_id)
            subprocess.run(["node", os.path.join(HERE, "gen-voice.js"),
                            "--book", book_id], check=True)
            print("\n>>> 逐条响度标定（--only-new，与既有语音对齐）")
            subprocess.run([sys.executable, os.path.join(HERE, "calibrate-voice.py"),
                            "--only-new"], check=True)
            mf = json.load(open(mf_path, encoding="utf-8"))
            items = mf.get("items", {})
            have = covered()
            missing = [t for t in texts if t not in have]
            print("\n生成后覆盖：%d / %d，仍缺 %d" % (len(have), len(texts), len(missing)))

    if check and missing:
        print("\n--check 未通过：仍有 %d 条课本词缺离线语音" % len(missing))
        sys.exit(1)
    if check:
        print("\n--check 通过：该册课本词离线语音齐全。")


if __name__ == "__main__":
    main()
