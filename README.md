# 英语冒险岛 · English Quest

面向小学阶段的英语学习游戏：先按年级「学单词 / 语法 / 句子」，再进入闯关冒险；用艾宾浩斯记忆安排复习与错题重出；在线版本支持昵称、积分排行与同年级实时对战。

- **终端**：极光盒子 5Pro（Android TV / 遥控器 D-pad）、Win11 PC 浏览器（可断点调试）、手机横屏、在线多人
- **线上站点**：随每次发布变化，不写进任何文档或指令；发布时新地址在会话中直接打印，状态文件 `.github/last-deploy-link.txt`（gitignore，只留最新）与 `/english-quest 状态` 供复查。
  - App 内置浏览器打开后无法复制地址？线上站顶栏有 **🔗 按钮**：弹出系统分享面板，可选「在浏览器中打开」或复制链接。
- **代码仓库**：<https://github.com/jalousiex/english-study>
- **技术栈**：原生 JavaScript + 零 npm 依赖的 Node 单端口服务 + SSE 实时推送 + PWA + Android WebView 壳

---

## 目录结构

```
english-study/
├── README.md                  本文件：项目总览、快速开始、目录导航
├── AGENTS.md                  智能体开发说明书（硬约束 / 开放区清单）
├── .gitignore
├── content/                   题库数据层（题库编辑者唯一写入点）
│   ├── grade-1.json … grade-6.json   每年级一份数据
│   ├── schema.json            数据契约（字段/类型/数量上下限）
│   └── README.md              题库编辑指引
├── docs/
│   ├── 多人协作约定与目录说明.md   协作模式、角色权限、变更流程
│   ├── 发布与验收记录.md           线上地址、测试与截图验收、实测基线
│   └── 运维说明.txt               Node / Bun / Python 组件实测数据与部署步骤
├── pc/                        PC 调试版主源码（F2 面板 / F12 / window.EQ）
│   ├── index.html  style.css  game.js  memory.js  learn.js  online.js
│   ├── core/quiz.js           纯逻辑层：出题 / 计分 / 工具函数（不碰 DOM、存储、音频）
│   ├── debug.js  debug.css  server.js  start-pc.bat
│   └── build-tv.py  build-online.py      构建脚本
├── online/                    在线完整版：零依赖 Node 服务端 + PWA
│   ├── server.js  package.json
│   └── public/  manifest.json  sw.js  icon.svg
├── scripts/
│   └── build-content.py       题库校验 + 编译（生成 pc/content.js）
├── tv-app/                    Android TV WebView 壳（D-pad 转发、系统 TTS、语音识别）
│   └── app/src/main/  AndroidManifest.xml  java/.../MainActivity.java
└── deploy/                    老电脑轻量部署包（标准组件，非 exe）
    ├── start-windows.bat  start-linux.sh  start-python-static.*
    ├── english-quest.service  Caddyfile
    └── 运维说明.txt
```

> **生成产物不入库**：根目录 `index.html`、`pc/content.js`、`online/content.js`、`online/public/index.html`、`tv-app/app/src/main/assets/index.html`、`deploy/app/` 均由构建脚本生成（已 gitignore），克隆后先跑一次构建即可获得；`deploy/app/` 快照由发布脚本 / CI 打包时现拷。

---

## 快速开始

**前置要求**：构建题库与产物需要 **Python 3**（`scripts/build-content.py`、`pc/build-*.py`，只用标准库，无需 pip 安装）；运行 PC 调试版与在线完整版需要 **Node.js 18+**（`node server.js`，零 npm 依赖，无需 `npm install`）。

Windows 下用 winget 安装（Win11 自带 winget，PowerShell 执行）：

```powershell
winget install Python.Python.3
winget install OpenJS.NodeJS.LTS
```

电视端另需 Android Studio。离线单文件版只需任意现代浏览器，无额外前置。

### 0. 克隆后先构建（第一次必做）

仓库只存源码，**运行用的 HTML / content.js 都不入库**，克隆下来是不存在的。一条命令全部生成：

```bash
python3 pc/build-online.py   # 自动先校验编译题库，再生成单文件版 + 在线版
```

| 产物（已 gitignore） | 生成方式 | 用途 |
|---|---|---|
| 根目录 `index.html` | `pc/build-tv.py`（`build-online.py` 自动调用） | 离线单文件版 / 电视 WebView 内嵌页源 |
| `tv-app/app/src/main/assets/index.html` | 同上 | 电视壳内嵌页 |
| `pc/content.js` | `scripts/build-content.py` | PC 调试版读取题库 |
| `online/content.js`、`online/public/index.html` | `pc/build-online.py` | 在线版运行与托管部署 |
| `deploy/app/`（部署快照） | 发布脚本 / CI 打包时现拷，或手动 `bash scripts/deploy-workbuddy.sh` 前由脚本生成 | 老电脑部署包 |

只改题库：`python3 scripts/build-content.py`（加 `--check` 只校验）。改了 `pc/` 源码：重跑 `python3 pc/build-online.py`。下面各节默认这一步已完成。

### 1. 离线单文件版（最快）

双击第 0 步生成的根目录 `index.html`，或用任意静态服务器打开。包含记忆、学堂、6 种玩法、PWA，探测不到后端时自动隐藏在线入口，退化为单机版。

### 2. PC 调试版（Win11）

```bash
cd pc
node server.js          # 或双击 start-pc.bat
```

浏览器打开后按 **F2** 打开调试面板（切年级 / 切玩法 / 时间旅行 / 记忆状态），**F12** 可断点，控制台用 `window.EQ` 查看内部状态。

### 3. 在线完整版（昵称 / 排行 / 实时对战）

```bash
cd online
PORT=3000 node server.js
```

访问 `http://localhost:3000`。服务监听 `PORT` 与 `0.0.0.0`，单端口同时提供静态站、13 个 REST 接口与 SSE 对战流；新增无密码用户名登录，界面显示「昵称（用户名）」。数据写入 `online/data/db.json`（已 gitignore，复制即备份，程序目录需写权限）。

### 4. 老电脑部署

见 `deploy/` 与 `docs/运维说明.txt`：Win 用 `start-windows.bat`，Linux 用 `start-linux.sh`，可选 `english-quest.service` 开机自启、`Caddyfile` 反代自动 HTTPS。实测空闲内存：Node 22 约 52.6 MB、Bun 1.4 约 40.6 MB、Python 组件 20–44 MB。

### 5. 电视端

用 Android Studio 打开 `tv-app/`，按 1920×1080 / 10-foot UI / D-pad 焦点导航设计。遥控器麦克风只能拿到系统语音识别后的**文本**，不含原始音频。

---

## 构建脚本

```bash
python3 scripts/build-content.py   # 校验题库契约并生成 pc/content.js（--check 只校验不写文件）
python3 pc/build-tv.py             # 生成根目录 index.html，并同步到 tv-app/app/src/main/assets/
python3 pc/build-online.py         # 生成 online/public/index.html（自包含 + PWA 注入；自动先编译题库）
```

克隆仓库后先跑一次 `python3 pc/build-online.py` 即可得到全部运行产物。

---

## 需求池

- 需求 / 问题统一记录在仓库里标题以「需求池」开头的 Issue（用 `gh api` 按标题查，文档里不写死编号），不另存副本。
- 发起人可在 Issue 正文按格式追加一行：`- [ ] R编号 | 需求描述 | P0/P1/P2 | 验收标准（可选）`。
- 其他人没有正文编辑权限也没关系，直接在 Issue 评论区按同样格式留言即可。
- 查看待处理需求：`/english-quest 刷新需求`（只列不做）；处理一条：`/english-quest 处理需求 R编号`；手动追加：`/english-quest 新需求 <描述>`。
- **不建定时任务**：项目决定只在发起人的主动会话里手动触发技能，避免每次定时运行产生新的任务实例。
- **PR 不逐次提交都提**：紧相关的日常改动合并成一个 PR，独立功能/需求单独一个；`main` 由发起人合并。
- **能力只引用不创建**：需要技能 / 专家 / 连接器时由智能体明确列出、发起人添加引用，智能体不自建。

## 自动部署（发布闸门）

- `.github/workflows/main.yml`：`main` 合并与 PR 都会跑 **题库契约校验 → 从源码重建产物 → JS 语法检查 → 后端接口冒烟**，并打包 `online/` 与 `deploy/` 作为 Actions 产物；产物不入库，以构建结果为准（不再做产物 diff 一致性检查）。
- **发布闸门**：外部部署钩子只在推送 `v*` tag 或手动 `workflow_dispatch` 时触发——合并 `main` 只做验证，避免并行开发中半成品上线；回滚 = 重新部署上一个 tag。
- WorkBuddy 托管发布依赖沙箱内部运行时与鉴权代理，GitHub 托管 runner 无法直接调用。仓库提供 `scripts/deploy-workbuddy.sh`：只有 `main` 出现新提交时才拉取、重建、发布并做线上自检（幂等）。触发方式：在主动会话里手动 `/english-quest 发布`（不建定时任务）；建议发布前先给 `main` 打 `v*` tag。
- 发布状态记录在 `.github/last-deployed-sha`，最新发布链接记录在 `.github/last-deploy-link.txt`（均已 gitignore、只留最新）；新地址在发布会话中打印，不写进任何文档或指令。

---

## 内容与规则

题库数据在 `content/grade-1..6.json`（前后端共用，由 `scripts/build-content.py` 编译为 `pc/content.js`，带 `contentVersion` 内容哈希；`/api/health` 会返回该版本，前后端不一致时前端提示刷新）：小学 **1–6 年级**，每年级 12 个单词、8 道语法题、知识点与 6 个情景句；**学习与对战严格限制在所选年级内**。加题库/改词条只改 JSON 并跑校验编译，契约见 `content/schema.json`，指引见 `content/README.md`。出题与计分公式在 `pc/core/quiz.js`（纯逻辑层，改计分规则只动这一个文件）。

根目录 `AGENTS.md` 是给后续 AI 智能体的开发说明书：**硬约束**是发起人明确拍板或纠正过的决定（不得推翻，要改先确认），**开放区**可自主决定，但需在交付说明写明取舍与理由。**改动需求、部署形态、产物形态、PR 拆分粒度、能力引用前请先读它。**

---

## 载体分工（单一权威源，减少多处同步）

同一份内容**只在一个地方维护**，其余地方只放链接，不放副本。

| 载体 | 唯一职责 | 放什么 | 不放什么 |
|---|---|---|---|
| **Git · 本仓库**（唯一权威源） | 代码与一切需协作的内容 | 全部源码、构建脚本、`AGENTS.md`、`README.md`、`docs/` 全部规范文档、部署配置；交付包/截图归档随 Actions artifact 或按 tag 归档 | — |
| **WorkBuddy 项目「英语冒险岛」** | 协作上下文 + 描述性内容 | 项目指令、连接器、Skill、成员；资料库放需求说明书、架构设计思路、讨论记录 | 任何可执行的代码/指令副本、易变链接与状态 |

- 规范文档（说明书 / 协作约定 / 验收记录 / 运维说明）只在 Git 改并 push。
- 详见 `docs/多人协作约定与目录说明.md`。硬约束变更必须先经项目发起人确认并同步 `AGENTS.md`；开放区改动可直接提交，但需写明理由。

---

## 验证

每次合并到 `main` 由 GitHub Actions 自动重建并冒烟；历史验收数据见 `docs/发布与验收记录.md`，以最新一次记录为准。
## 数据与提交注意

- `data/db.json`、日志、`.env`、token、构建产物 `*.zip` / `*.apk` 均**不要**提交（见 `.gitignore`）。
- PWA / Service Worker 需要 HTTPS 或 `localhost`；局域网 `http://192.168.x.x` 下可玩，但装不了桌面图标。
