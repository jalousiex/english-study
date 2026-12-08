#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""教材语料层 CLI：从课本 Markdown 导入 / 校验 / 查看统计。

用法：
  python3 scripts/build-textbook-corpus.py --import /abs/path/to/markdown目录
      按 catalog.json 的 sourceFile 逐册解析课本书后单词表，生成
      content/textbooks/<edition>/gN-tM.json。原始数据只存在于项目资料库，
      本工具是「把原始素材变成可编译题库输入」的一次性入口。

  python3 scripts/build-textbook-corpus.py --check
      校验 catalog.json 与全部分册 JSON 的结构、身份一致性、条数自洽；
      CI 与 build-content.py 共用同一套规则（见 scripts/textbook_corpus.py）。

  python3 scripts/build-textbook-corpus.py
      等同于 --check，并打印语料统计（册数 / 词条 / 可出题 / 与原题库重叠）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import textbook_corpus as tc  # noqa: E402


def _grades():
    out = []
    for n in tc.GRADE_IDS:
        with open(os.path.join(tc.ROOT, "content", "grade-%d.json" % n), encoding="utf-8") as f:
            out.append(json.load(f))
    return out


def main():
    args = sys.argv[1:]
    if "--import" in args:
        i = args.index("--import")
        if i + 1 >= len(args):
            sys.exit("用法: python3 scripts/build-textbook-corpus.py --import <markdown目录>")
        made = tc.import_from(args[i + 1])
        for bid, counts, path in made:
            print("导入 %-6s -> %s（核心 %d / 专有名词 %d / 合计 %d）"
                  % (bid, path, counts[0], counts[1], counts[2]))
        print("共导入 %d 册；请再跑一次 --check 校验。" % len(made))
        return

    catalog, books = tc.load_and_validate()
    print("校验通过：%d 个地区 / %d 个分册" % (len(catalog["regions"]), len(books)))
    for b in books:
        m, d = b["meta"], b["data"]
        print("  %-6s %-8s %-7s 核心 %3d / 专有名词 %2d / 合计 %3d · 资料库 %s"
              % (m["id"], m["termName"], m["semester"], d["stats"]["core"],
                 d["stats"]["properNoun"], d["stats"]["total"], m["sourceFileId"]))
    tb = tc.compile_for_content(_grades(), catalog, books)
    print(tc.stats_line(tb))
    for n in tc.GRADE_IDS:
        print("  年级 %d 词池补充：legacy %2d + 课本 %3d = %3d"
              % (n, len(_grades()[n - 1]["words"]),
                 len(tb["playableByGrade"][str(n)]),
                 len(_grades()[n - 1]["words"]) + len(tb["playableByGrade"][str(n)])))


if __name__ == "__main__":
    main()
