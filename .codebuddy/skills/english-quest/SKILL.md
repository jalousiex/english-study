---
name: english-quest
description: 英语冒险岛项目的构建、发布、验收、需求池处理与 GitHub 协作手册。当在本项目内需要生成单文件版/在线版、启动本地或在线服务、发布托管站、跑验收测试、推送 GitHub、刷新/处理需求池 Issue、查询线上状态时使用。项目决策与硬约束见根目录 AGENTS.md，本文件只讲「怎么做」。
version: 2.0.0
level: project
---

# 英语冒险岛 · 操作手册

> 只讲「怎么做」。「做什么 / 不做什么」的唯一权威是仓库根目录 `AGENTS.md`，动手前先读它。
> **本文件不写易变实例**（托管链接、commit 号、PR 号、测试计数）。要查当前值用「状态」动作。

## 目录速查

| 路径 | 作用 |
|---|---|
| `pc/` | **唯一源码**（拆分版：index.html/style.css/game.js/content.js/memory.js/learn.js/online.js） |
| `index.html` | 单文件版产物（手机 / 电视 / 离线），由脚本生成，勿手改 |
| `online/` | 在线服务端 + PWA 发布目录（`server.js` 单端口 + REST API + SSE） |
| `tv-app/` | Android WebView 壳（D-pad + 系统 TTS + SpeechRecognizer） |
| `deploy/` | 老电脑部署包 + 一键脚本 + systemd + Caddyfile |
| `docs/` | 协作约定、验收记录、运维说明 |
| `scripts/` | 协作与部署脚本（随 Git 版本化，禁止放凭据） |
| `.codebuddy/agents/requirement-handler.md` | 需求处理专家：可由本技能「处理需求」动作派发 |
| `.github/workflows/` | 合并到 `main` 的自动验证与部署动作 |

## 手动动作（智能体按参数执行）

调用方式：用户说「刷新需求」「发布」「看状态」等，或用 `/english-quest <动作>`。

| 动作 | 做什么 | 前置条件 |
|---|---|---|
| `状态` | 汇总线上链接、部署版本、`main` 最新提交、需求池待处理项 | 只读 |
| `刷新需求` | 拉取需求池 Issue 正文 + 全部评论，列出未处理需求（按优先级排序），**只列不做** | GitHub token |
| `处理需求 [R编号]` | 处理一条需求：功能分支 → 改 `pc/` → 重建 → 验证 → PR → 回写 Issue | GitHub token；无编号时取优先级最高的一条 |
| `发布` | 把 `main` 最新提交部署到 WorkBuddy 托管并自检（幂等） | 发布脚本可用 |
| `验收` | 跑后端冒烟 + 构建一致性检查 | 无 |
| `新需求 <描述>` | 按格式把需求追加到需求池 Issue | GitHub token |

### `状态` 执行步骤

1. 读 `.github/last-deploy-link.txt` 与 `.github/last-deployed-sha`（gitignore，由发布脚本写入）。
2. `gh api repos/<owner>/<repo>/git/ref/heads/main --jq .object.sha` 取远端 `main`（仓库地址从 `git remote get-url origin` 读取，不写死）。
3. 找需求池 Issue（方法见「GitHub 协作」），统计正文 `- [ ]` 行数与评论中未回复的 `R编号 |` 行。
4. 可选 `curl` 线上 `/api/health` 确认存活。
5. 以表格输出：线上链接、部署版本 vs `main`、需求池待处理数。缺数据写「未部署过」或「读取失败」，不要编造。

### `刷新需求` 执行步骤

1. 读取需求池 Issue 正文和评论。
2. 候选 = 正文 `- [ ]` 行 + 评论中 `R编号 | 描述 | P0/P1/P2` 行；跳过含 `⏸` 的和已回复「已处理 → PR #」的评论。
3. 按 P0 → P1 → P2 输出表格：编号、描述、优先级、来源（正文 / @评论者）。**不改代码、不开 PR**，等用户选择。

### `处理需求` 执行步骤

1. 先完成「刷新需求」的读取与排序，确定目标条目。
2. 读 `AGENTS.md`。涉及硬约束变更、发布形态、费用或需拍板的事项：**不实施**，在 Issue 留言 `⏸ 待确认：原因`，结束。
3. 建分支 `req/R编号`，只改 `pc/` 源码；`python3 pc/build-online.py` 重建；`node --check` 三个 JS；本地起服务做 `/api/health` 冒烟。
4. push 分支 → 开 PR 到 `main`（标题含需求编号，正文写改动 / 验证 / 取舍）→ **不合并**，等发起人评审。
5. 回写：正文条目改 `[x]` 并追加 `→ PR #编号`；评论来源在原评论下回复「✅ 已处理 → PR #编号」，并在正文追加完成记录。
6. 缺 GitHub token 时：实现留本地，明确输出「未推送 / 未回写 Issue」。

### `发布` 执行步骤

1. 运行 `bash scripts/deploy-workbuddy.sh`（比较 `origin/main` 与上次部署 sha → 无新提交直接退出；有则 pull、重建、同步 `deploy/app/`、发布、校验线上、写回状态文件）。
2. **把脚本输出的 shareLink 直接在会话中打印给用户**（这是新地址的唯一交付方式）。失败时如实报告失败阶段，不要盲目重试。
3. 不把链接写进 `AGENTS.md`、`README.md`、`docs/`、技能或资料库 MD；状态文件 `.github/last-deploy-link.txt` 由脚本覆盖为最新一条即可。

## 构建（改完 pc/ 必做）

```bash
cd /workspace
python3 pc/build-tv.py       # 生成单文件版：index.html + tv-app/assets/index.html
python3 pc/build-online.py   # 先调 build-tv.py，再生成 online/public/index.html + 复制 content.js
```

脚本自带断言自检（无外链、脚本顺序、关键节点、无调试残留）。**断言失败说明源码被改坏，先修源码，不要绕过断言。**

## 本地运行

```bash
# PC 调试版（Win11）：双击 deploy/start-windows.bat，或
cd /workspace/pc && python3 -m http.server 8080     # F2 面板 / F12 断点 / window.EQ

# 在线服务端（零依赖 Node，单端口，PORT 环境变量）
cd /workspace && node online/server.js
```

数据落在 `online/data/db.json`（原子写），复制即备份；已 gitignore。

## 验收要点

- **API**：`/api/health`、用户名登录 → 建房间 → SSE 快照 → 分年级排行榜。
- **视觉**：磨砂反馈弹窗、手机横屏铺满、角落旋转与全屏按钮（无覆盖层）、学堂三板块。
- **产物**：`index.html` 无外链、无调试残留；在线版含 manifest/SW 注册。
- 历史结果以 `docs/发布与验收记录.md` 最新记录为准，不在本文件固化测试数。

## GitHub 协作

- 权威源见 `git remote get-url origin`。token 只走环境变量（`GH_TOKEN` 或 `EQ_GH_TOKEN`），输出脱敏，不写入任何文件。
- **需求池 Issue 编号不写死**：`gh api repos/<owner>/<repo>/issues --jq '.[] | select(.title|startswith("需求池")) | .number'`；查不到就提示用户创建。
- 协作流程：功能分支 → PR → 发起人合并 `main`；Actions 自动验证；在发起人的主动会话里用「发布」动作完成托管发布（**不建定时任务**，只在用户主动触发时运行）。
- **PR 粒度（H14）**：不逐次提交都提 PR。紧相关的日常文档/配置改动合并成一个 PR；独立功能、独立需求才单独拆 PR。一条需求对应一个 PR，`处理需求` 仍按此执行。
- 硬约束变更先问项目发起人；开放区改动交付时写明理由。
- 归档分工（H12/H16，2026-12-03 更新）：Git 存代码、智能体指令、规范及一切需协作内容（交付包/截图归档走 CI artifact 或 tag）；**团队空间已弃用，不放任何东西**；个人空间不再使用；资料库只放需求说明书 / 架构设计思路 / 讨论记录 / 全局会话指令这类描述性内容。
- **能力只引用不创建（H15）**：会话中若需要技能 / 专家 / 连接器，只明确列出名称与用途并请求发起人添加引用；智能体不得自行创建或声称已挂载。当前项目用到：`english-quest`（技能）、`requirement-handler`（专家）；GitHub 走环境变量 PAT，无平台连接器。
