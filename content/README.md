# 题库内容目录（content/）· 题库编辑者唯一写入点

> 数据契约：`schema.json`。任何字段增减或结构变化必须先改契约并经 owner 评审（前后端共用）。
> 生成物：`pc/content.js` 由 `scripts/build-content.py` 编译产生，**禁止手改**。

## 目录结构

```
content/
├── schema.json        数据契约（字段、类型、数量上下限）
├── grade-1.json … grade-6.json   每年级一份数据（题库编辑者只改这些）
└── README.md          本文件
```

## 年级文件字段速查

| 字段 | 类型 | 说明 |
|---|---|---|
| id / name / en / icon / tint | 基础信息 | 年级编号(1–6)、中文名、英文标识、emoji、主题色 |
| level | 0–2 | 旧版难度索引，每两个年级共用一档（1–2→0、3–4→1、5–6→2），供干扰项/拼词补位 |
| topic / goals | 文案 | 年级主题一句话、学习目标 |
| scenes | id 数组 | 启用的学堂场景 id，必须存在于 `pc/learn.js` 的 `SCENES` 表 |
| words | 五元组数组 | `[英文, 中文, emoji, 音标, 例句]`，基线每年级 12 个 |
| grammar | 对象数组 | `q`（挖空句 `___`）、`options`(4 项互不相同)、`a`(0–3)、`zh`、`tip`，基线 8 道 |
| notes | 对象数组 | 知识点卡片 `title/body/eg`，至少 1 条 |
| sentences | 对象数组 | `en/zh/tip`，基线 6 句 |

## 编辑流程（题库编辑者照此操作，不需要碰任何代码）

1. 只改 `content/grade-N.json`（改哪个年级就开哪个文件）。
2. 运行校验 + 编译：
   ```bash
   python3 scripts/build-content.py      # 校验全部年级 → 重新生成 pc/content.js
   ```
3. 校验不通过按报错修 JSON；通过后再跑 `python3 pc/build-online.py` 重建页面产物。
4. 提交：`git add content/ pc/content.js` → 功能分支 → PR（不要提交任何生成 HTML）。

## 校验器额外强制（除 schema 外）

- id 全局唯一；level 满足 `level == (id-1)//2`；年级恰好 6 个。
- 词条英文不重复；语法题 4 个选项互不相同、答案下标有效。
- `scenes` 引用的 id 必须存在于 `learn.js` 的 SCENES 表。
- 生成 `pc/content.js` 为确定性输出（同一输入永远同一字节），保证可重复构建。
