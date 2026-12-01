# 英语冒险岛 · English Quest

面向小学阶段的英语学习游戏：先按年级「学单词 / 语法 / 句子」，再进入闯关冒险；用艾宾浩斯记忆安排复习与错题重出；在线版本支持昵称、积分排行与同年级实时对战。

- **终端**：极光盒子 5Pro（Android TV / 遥控器 D-pad）、Win11 PC 浏览器（可断点调试）、手机横屏、在线多人
- **线上站点**：随每次发布变化，不在此固化；部署后由 `scripts/deploy-workbuddy.sh` 写入 `.github/last-deploy-link.txt`（gitignore），或用技能动作 `/english-quest 状态` 查询。
  - App 内置浏览器打开后无法复制地址？线上站顶栏有 **🔗 按钮**：弹出系统分享面板，可选「在浏览器中打开」或复制链接。
  - 发布脚本同时生成 `线上入口-二维码.png`（gitignore），用系统相机扫码即可在系统浏览器打开。- **代码仓库**：<https://github.com/jalousiex/english-study>
  复制用：`https://github.com/jalousiex/english-study`
- **技术栈**：原生 JavaScript + 零 npm 依赖的 Node 单端口服务 + SSE 实时推送 + PWA + Android WebView 壳

---

## 目录结构

```
english-study/
├── README.md                  本文件：项目总览、快速开始、目录导航
├── AGENTS.md                  智能体开发说明书（硬约束 H1–H13 / 开放区 O1–O12）
├── .gitignore
├── index.html                 离线 / 手机 / 电视单文件版（内联全部模块，无外链）
├── docs/
│   ├── 多人协作约定与目录说明.md   协作模式、角色权限、变更流程
│   ├── 发布与验收记录.md           线上地址、测试与截图验收、实测基线
│   └── 运维说明.txt               Node / Bun / Python 组件实测数据与部署步骤
├── pc/                        PC 调试版主源码（F2 面板 / F12 / window.EQ）
│   ├── index.html  style.css  game.js  content.js  memory.js  learn.js  online.js
│   ├── debug.js  debug.css  server.js  start-pc.bat
│   └── build-tv.py  build-online.py      构建脚本
├── online/                    在线完整版：零依赖 Node 服务端 + PWA
│   ├── server.js  content.js  package.json
│   └── public/  index.html  manifest.json  sw.js  icon.svg
├── tv-app/                    Android TV WebView 壳（D-pad 转发、系统 TTS、语音识别）
│   └── app/src/main/  AndroidManifest.xml  java/.../MainActivity.java  assets/index.html
└── deploy/                    老电脑轻量部署包（标准组件，非 exe）
    ├── app/                   online/ 的发布快照，可独立解压运行
    ├── start-windows.bat  start-linux.sh  start-python-static.*
    ├── english-quest.service  Caddyfile
    └── 运维说明.txt
```

> `deploy/app/` 是 `online/` 的发布快照，用于让部署包自包含。修改服务端时以 `online/` 为准，并同步到 `deploy/app/`。
> `index.html`、`online/public/index.html`、`tv-app/app/src/main/assets/index.html` 均由 `pc/` 下的构建脚本生成，但为「开箱即用」一并纳入版本控制。

---

## 快速开始

### 1. 离线单文件版（最快）

直接双击根目录 `index.html`，或用任意静态服务器打开。包含记忆、学堂、6 种玩法、PWA，探测不到后端时自动隐藏在线入口，退化为单机版。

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
python3 pc/build-tv.py       # 生成根目录 index.html，并同步到 tv-app/app/src/main/assets/
python3 pc/build-online.py   # 生成 online/public/index.html（自包含 + PWA 注入）
```

---

## 需求池

- 需求 / 问题统一记录在仓库里标题以「需求池」开头的 Issue（用 `gh api` 按标题查，文档里不写死编号），不在团队空间或项目网盘另存副本。
- 发起人可在 Issue 正文按格式追加一行：`- [ ] R编号 | 需求描述 | P0/P1/P2 | 验收标准（可选）`。
- 其他人没有正文编辑权限也没关系，直接在 Issue 评论区按同样格式留言即可。
- 查看待处理需求：`/english-quest 刷新需求`（只列不做）；处理一条：`/english-quest 处理需求 R编号`；手动追加：`/english-quest 新需求 <描述>`。
- **不建定时任务**：项目决定只在发起人的主动会话里手动触发技能，避免每次定时运行产生新的任务实例。

## 自动部署（main）

- `.github/workflows/main.yml`：`push`/合并到 `main` 时自动重建产物、校验源码与产物一致、跑 JS 语法检查和后端接口冒烟，并打包 `online/` 与 `deploy/` 作为 Actions 产物。
- 若仓库 Secret 配置了 `DEPLOY_WEBHOOK`，验证通过后会自动 POST 该钩子触发真实部署；未配置则跳过并给出提示，不会静默失败。
- WorkBuddy 托管发布依赖沙箱内部运行时与鉴权代理，GitHub 托管 runner 无法直接调用。仓库提供 `scripts/deploy-workbuddy.sh`：只有 `main` 出现新提交时才拉取、重建、发布并做线上自检。触发方式：在主动会话里手动 `/english-quest 发布`（不建定时任务）。
- 发布状态记录在 `.github/last-deployed-sha`，发布链接记录在 `.github/last-deploy-link.txt`（均已 gitignore，是线上地址的唯一存放处）。

---

## 内容与规则

`content.js` 为前后端共用内容库：小学 **1–6 年级**，每年级 12 个单词、8 道语法题、知识点与 6 个情景句；**学习与对战严格限制在所选年级内**。

根目录 `AGENTS.md` 是给后续 AI 智能体的开发说明书：`H1–H13` 是用户明确拍板或纠正过的硬约束（不得推翻，要改先确认），`O1–O12` 是开放区（可自主决定，但需在交付说明写明取舍与理由）。**改动需求、部署形态、产物形态前请先读它。**

---

## 载体分工（单一权威源，减少多处同步）

同一份内容**只在一个地方维护**，其余地方只放链接，不放副本。

| 载体 | 唯一职责 | 放什么 | 不放什么 |
|---|---|---|---|
| **Git · 本仓库**（权威源） | 代码与规范文档 | 全部源码、构建脚本、`AGENTS.md`、`README.md`、`docs/` 全部规范文档 | 大体积二进制成品、验收截图 |
| **团队空间「李家」/「英语冒险岛」** | 家人可看的成品与入口 | 导航链接（本仓库 / 线上站点）、部署包 zip、验收截图 | 源码、`AGENTS.md`、说明书、协作约定、验收记录正文（都在 Git） |
| **WorkBuddy 项目「英语冒险岛」** | 协作上下文 | 项目指令、连接器、Skill、成员 | 任何文件副本 |

- 规范文档（说明书 / 协作约定 / 验收记录 / 运维说明）**只在 Git 改并 push**；团队空间用链接指向这里。
- 交付包、截图这类**不可从 Git 派生的成品**放团队空间，供家人直接下载。
- 详见 `docs/多人协作约定与目录说明.md`。硬约束变更必须先经项目发起人确认并同步 `AGENTS.md`；开放区改动可直接提交，但需写明理由。

---

## 验证

每次合并到 `main` 由 GitHub Actions 自动重建并冒烟；历史验收数据见 `docs/发布与验收记录.md`，以最新一次记录为准。
## 数据与提交注意

- `data/db.json`、日志、`.env`、token、构建产物 `*.zip` / `*.apk` 均**不要**提交（见 `.gitignore`）。
- PWA / Service Worker 需要 HTTPS 或 `localhost`；局域网 `http://192.168.x.x` 下可玩，但装不了桌面图标。
