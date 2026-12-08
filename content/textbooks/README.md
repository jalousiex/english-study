# 教材语料层（content/textbooks/）

> 课本单词表的**结构化编译输入**。与 `content/grade-N.json`（项目自建题库）
> 相互独立、互不覆盖；两者在 `pc/content.js` 里按年级合并成游戏词池，
> 并通过 `CONTENT.sourceOf()` 区分来源。设计说明见 `docs/题库-教材语料设计.md`。

## 目录结构

```
content/textbooks/
├── catalog.json            版本目录：regions → editions → books（地区标签可选，默认武汉）
├── schema.json             本层唯一数据契约（catalog + book 两套）
├── README.md               本文件
└── wuhan-joinin-2024/      一个版本一个目录
    ├── g3-t1.json          三年级上册 2024 秋
    ├── g3-t2.json          三年级下册 2025 春
    ├── g4-t1.json          四年级上册 2025 秋
    ├── g4-t2.json          四年级下册 2026 春
    └── g5-t1.json          五年级上册 2026 秋
```

**原始素材（5 份 Markdown）只归档在项目资料库**
`英语冒险岛-教材原始素材/武汉-外研版刘兆义-三起点2024新版/`；
每册 JSON 的 `sourceFileId` 记录对应资料的 `file_id`，便于溯源。
Git 里不再复制一份原始 Markdown。

## 字段速查

| 位置 | 字段 | 说明 |
|---|---|---|
| catalog | `defaultRegion` | 默认地区，当前 `武汉` |
| catalog | `regions[].optional` | 地区标签是否可选，当前 `true` |
| catalog | `editions[]` | 版本：`id / name / publisher / editor / startGrade / books[]` |
| catalog | `books[]` | 分册：`id(gN-tM) / grade / term / termName / semester / file / sourceType / sourceFile / sourceFileId` |
| 分册 | `stats` | `core / properNoun / total`，必须与 `entries` 实际条数一致 |
| 分册 | `entries[]` | `w / ipa / pos / zh / kind / letter`，保留课本原样（短语、括号变体都保留） |

`kind`：`core` 核心词汇、`properNoun` 专有名词。
`letter`：课本原书字母分组（专有名词区为 `Names` 等子分组）。

## 编辑流程

### 1）从课本 Markdown 重新导入（原始素材有更新时）

```bash
python3 scripts/build-textbook-corpus.py --import /abs/path/to/教材Markdown目录
python3 scripts/build-textbook-corpus.py --check
```

工具按 `catalog.json` 的 `sourceFile` 逐册找文件（兼容带时间戳前缀的附件名），
解析「一、核心词汇」四列表与「二、专有名词」三列表，
并**与 Markdown 文末的「词条统计」行逐册核对**，不一致直接失败。

### 2）只改某册词条

直接编辑对应 `gN-tM.json`，保持 `stats` 与 `entries` 一致，然后：

```bash
python3 scripts/build-textbook-corpus.py --check   # 校验本层契约
python3 scripts/build-content.py                   # 校验全部 + 重新生成 pc/content.js
python3 pc/build-online.py                         # 重建在线版 / 电视单文件版
```

### 3）新增地区或版本（未来）

1. 在 `catalog.json` 的 `regions[] / editions[]` 下追加条目，
   新 `books[]` 指向新目录下的分册 JSON；
2. 新建 `content/textbooks/<新版本id>/gN-tM.json`，字段照 `schema.json`；
3. 把原始 Markdown 归档到项目资料库，并把 `sourceFileId` 填进 catalog；
4. 跑上面第 2 步的校验与构建。

**不需要改任何 JS / Python 代码**：`CONTENT.wordsFor(grade,{region,edition})`
与 `CONTENT.sourceOf()` 已支持多地区 / 多版本过滤。

## 哪些词会进闯关题库

不是所有课本词都适合做游戏词卡。编译脚本 `scripts/textbook_corpus.py` 的
`is_playable()` 会过滤，规则确定性、可复现：

- 只收 `core`，专有名词只作课本词表查阅与朗读；
- 只收 `^[a-z]{3,14}$` 纯小写字母词（排除短语、括号变体、连字符词、缩写、
  首字母大写的星期月份、2 字母词）；
- 词性含 `art. / prep. / conj. / pron. / int. / num. / adv. / phr.` 等功能词成分则排除；
- 中文主释义（去括号说明、取第一个分号前义项）必须存在且 ≤ 12 字。

被过滤的词**不会丢失**，仍完整保留在 `TEXTBOOK.entries` 里，
学堂「📚 课本词表」板块可查、可朗读。

`看图识词（pick）` 只用原题库词（课本词用 📚 占位图标，不能当图片题干）；
听音辨义 / 字母拼词 / 口语跟读使用合并后的大词池。

## 注意

- **不要手改** `pc/content.js`、`online/content.js` 和任何构建出的 HTML；
- 本层 `schema.json` 与 `content/schema.json` 是**两份独立契约**，
  改本层不会影响年级题库的结构校验（R8 场景覆盖 / R9 emoji 唯一 / R25 语法轮转）；
- `grade-1/2/6` 与五下暂无课本素材，词池保持自建题库，不猜词；
- 新增课本词没有预生成真人语音，在线版走 `/api/tts`，离线版走系统 TTS。
