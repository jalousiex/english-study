# 题库内容目录（content/）· 题库编辑者唯一写入点

> 数据契约：`schema.json`；`scripts/build-content.py` 会直接按它做结构校验。任何字段增减或结构变化必须先改契约并经 owner 评审（前后端共用）。
> 生成物：`pc/content.js` 由 `scripts/build-content.py` 编译产生，**禁止手改**。
> 教材语料层是**另一份独立契约**（`textbooks/schema.json`），见 `textbooks/README.md`；
> 改教材词表不需要动这里的 `grade-N.json`。

## 目录结构

```
content/
├── schema.json        年级题库数据契约（字段、类型、数量上下限；构建脚本直接消费）
├── grade-1.json … grade-6.json   每年级一份数据（题库编辑者只改这些）
├── textbooks/         教材语料层：版本目录 + 5 册课本单词表（独立契约）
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
   python3 scripts/build-content.py      # 校验全部年级 + 教材语料 → 重新生成 pc/content.js
   ```
   只改教材词表时可单独跑 `python3 scripts/build-textbook-corpus.py --check`。
3. 校验不通过按报错修 JSON；通过后再跑 `python3 pc/build-online.py` 重建页面产物。
4. 提交：`git add content/` → 功能分支 → PR（`pc/content.js` 已 gitignore，不要提交任何生成 HTML）。

## 教材词表怎么改

**不要**把课本单词直接塞进 `grade-N.json`：那里每年级上限 24 词、词条必须带
唯一 emoji 与例句，且 R8 要求每个词都被学堂场景覆盖，944 个课本词会直接让构建失败。
正确做法见 `textbooks/README.md`：改 `content/textbooks/` 下的分册 JSON，
由 `scripts/build-content.py` 编译进 `pc/content.js`。

> **口径澄清（R53）**：这里的「每年级 24 词」只是**自建题库 `grade-N.json`**
> 的上限，服务于 R8 / R9 / 干扰项合法性，**不是学堂容量上限**。课本词走独立
> 教材语料层，学堂「📚 课本词 · 按学期」按册纳入全部核心词汇（944 条），
> 不受该上限约束，也无需改这份契约。

## R54 年级结构：课本年级 + 并列「🧩 拓展词库」（发起人 2026-12-09 拍板）

**六份 `grade-N.json` 与 `schema.json` 一份不改、一份不删**，改的只是编译产物里的「可见年级集合」与取词规则：

| 可见年级 | 词池 | 说明 |
|---|---|---|
| 三年级 / 四年级 / 五年级 | **只出本年级教材词** | 自建词整批搬走；课本词无真实 emoji，故这三个年级**剔除「看图识词」题型** |
| 🧩 拓展词库（`id=7`，虚拟） | **全部自建词**（141 条原始 → 按英文去重 131） | 跨年级汇总、带真实 emoji 与例句，可出全部词模式；`online:false`，仅单机练习 |

- 一、二、六年级数据保留（服务端积分分片 / 老账号 `grade` 兼容），但**退出可见年级列表**；`CONTENT.NAMES` 仍是六项。
- 在线端年级面板只列 `ONLINE_GRADES`（当前 3/4/5）；服务端对 `grade=7` 显式返回 `grade_offline_only`，避免产生第 7 个年级分片。
- `GRADE_CHOICES` 由**教材册实际覆盖的年级**自动生成：未来补录一 / 二 / 六年级或其它地区教材，加数据 + 重跑构建即可，不用改代码。
- 相关 API：`GRADE_CHOICES` / `ONLINE_GRADES` / `TEXTBOOK_GRADES` / `EXTRA` / `EXTRA_ID` / `isExtra()` / `isTextbookGrade()`；`wordsFor(id,{requireEmoji:true})` 在课本年级返回空数组，前端题型池据此剔除 `pick`。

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

**第 3 层 · 教材语料层校验**（`scripts/textbook_corpus.py`，由 `build-content.py` 调用）：

- `catalog.json` 与分册 JSON 按 `textbooks/schema.json` 分别做结构校验；
- region / edition / book id 唯一，`grade / term` 合法，目录项与分册身份字段一致；
- `stats` 与 `entries` 实际条数一致，同册无重复词条；
- 从课本 Markdown 导入时与文末「词条统计」行逐册核对；
- 生成物确定性（同一输入永远同一字节）；`contentVersion` 现同时覆盖题库与教材语料。

> 教材词表**不参与** R8 / R9 / R25（课本词不进 `grade-N.json`），
> 因此不会影响上面的年级题库校验。
