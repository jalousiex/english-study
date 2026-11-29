---
name: english-quest
description: 英语冒险岛项目的构建、发布、验收与推送操作手册。当在本项目内需要生成单文件版/在线版、启动本地或在线服务、发布托管站、跑验收测试或推送 GitHub 时使用。项目决策与硬约束见根目录 AGENTS.md，本文件只讲「怎么做」。
version: 1.0.0
level: project
---

# 英语冒险岛 · 操作手册

> 只讲「怎么做」。「做什么 / 不做什么」的唯一权威是仓库根目录 `AGENTS.md`，动手前先读它。

## 目录速查

| 路径 | 作用 |
|---|---|
| `pc/` | **唯一源码**（拆分版：index.html/style.css/game.js/content.js/memory.js/learn.js/online.js） |
| `index.html` | 单文件版产物（手机 / 电视 / 离线），由脚本生成，勿手改 |
| `online/` | 在线服务端 + PWA 发布目录（`server.js` 单端口 + 11 API + SSE） |
| `tv-app/` | Android WebView 壳（D-pad + 系统 TTS + SpeechRecognizer） |
| `deploy/` | 老电脑部署包 + 一键脚本 + systemd + Caddyfile |
| `docs/` | 协作约定、验收记录、运维说明 |

## 构建（改完 pc/ 必做）

```bash
cd /workspace
python3 pc/build-tv.py       # 生成单文件版：/workspace/index.html + tv-app/assets/index.html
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

## 发布托管站

```bash
node /root/.codebuddy/skills/sites/scripts/publish.js --dir /workspace/online --language node
```

线上地址：`https://af406c47867a9ef0a.app.workbuddy.host/?sharecode=VGLZGUF7RD`
数据落在 `online/data/db.json`（原子写）；复制该文件即备份。

## 验收要点

- **API**：`/api/health`、注册 → 建房间 → SSE 快照 → 分年级排行榜。
- **视觉**：磨砂反馈弹窗、手机横屏铺满、角落旋转按钮（无覆盖层）、学堂三板块。
- **产物**：`index.html` 无外链、无调试残留；在线版含 manifest/SW 注册。
- 历史结果见 `docs/发布与验收记录.md`：后端 48/48、PC 44/44、离线 15/15、在线 16/16、SSE 6/6。

## 推送 GitHub

权威源 `https://github.com/jalousiex/english-study`（main）。token 只走环境变量，输出脱敏：

```bash
git -C /workspace add -A && git -C /workspace commit -m "描述"
GIT_TERMINAL_PROMPT=0 git -C /workspace -c credential.helper= \
  push "https://oauth2:${EQ_GH_TOKEN}@github.com/jalousiex/english-study.git" main:main
```

- 硬约束变更先问项目发起人；开放区改动交付时写明理由。
- 归档分工：Git 存源码与规范，团队空间存成品与导航，个人空间不再使用（H12）。
