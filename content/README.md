# 题库内容目录（content/）· 题库编辑者唯一写入点

> 数据契约：`schema.json`；`scripts/build-content.py` 会直接按它做结构校验。任何字段增减或结构变化必须先改契约并经 owner 评审（前后端共用）。
> 生成物：`pc/content.js` 由 `scripts/build-content.py` 编译产生，**禁止手改**。

## 目录结构

```
content/
├── schema.json        数据契约（字段、类型、数量上下限；构建脚本直接消费）
├── grade-1.json … grade-6.json   每年级一份数据（题库编辑者只改这些）
└── README.md          本文件
```

## 年级文件字段速查

| 字段 | 类型 | 说明 |
|---|---|---|
| id / name / en / icon / tint | 基础信息 | 年级编号(1–6)、中文名、英文标识、emoji、主题色 |
| level | 0–2 | 旧版难度索引，每两个年级共用一档（1–2→0、3–4→1、5–6→2），供干扰项/拼词补位；且必须满足 `level == (id-1)//2`（由构建脚本跨字段校验） |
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

## 校验分两层（`scripts/build-content.py --check`）

**第 1 层 · schema 结构校验**：直接按 `schema.json` 校验字段类型、必填字段、
未知字段（`additionalProperties:false`）、数组/字符串数量上下限、`tint` 与
`scenes` 的 `pattern`、`a` 取值范围等。字段增减或结构调整必须先改 `schema.json`。

**第 2 层 · Python 跨字段 / 交叉校验**（schema 表达不了的规则）：

- `id == 年级编号`；`level == (id-1)//2`；年级恰好 6 个。
- `scenes` 引用的 id 必须存在于 `learn.js` 的 SCENES 表。
- **R8 先学后玩覆盖（fail）**：本年级 `words` 每个词都必须能被启用 `scenes`
  的场景词表覆盖，否则「先学」阶段学不到该词，直接报错。
- 词条英文 / emoji 同年级唯一（fail）；语法题挖空句含 `___`、4 个选项互不相同。
- **R9 一致性告警（warning，不阻断 CI）**：同年级中文重复、跨年级 emoji 重复。
- **R25 语法答案下标分布（fail，与 R8 同级）**：各年级语法题 `a` 必须覆盖多个下标，
  且任一下标不超过 `题数//4+1` 次（题库按 `a = i % 4` 轮转排布，其余选项相对顺序不变）；
  全 0 或严重偏斜直接构建失败。
- 生成 `pc/content.js` 为确定性输出（同一输入永远同一字节），保证可重复构建。

> 当前题库语法题答案下标已按 `a = i % 4` 轮转（R25 收口），分布均衡，构建不再告警；
> 新增语法题请保持该排布，否则构建 fail。
