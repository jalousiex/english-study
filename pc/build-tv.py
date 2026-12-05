#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 PC 调试源码内联成「单文件版」（手机 / 电视盒子 / 离线可用）。

PC 调试版（本目录）是唯一源码，以下产物由脚本生成，三端不分叉：
  /workspace/index.html                              <- 可直接双击 / 传手机打开
  /workspace/tv-app/app/src/main/assets/index.html   <- Android 壳工程内嵌页面
  /workspace/online/public/index.html                <- 在线版页面（另见 build-online.py）

联网层 online.js 会自己探测 /api/health：探测不到就隐藏全部在线入口，
因此同一份单文件在离线手机、电视盒子、在线网站上都能正常运行。
用法： python build-tv.py
"""
import os
import re
import shutil
import subprocess
import sys

PC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(PC)

# 0) 先编译题库：content/grade-*.json -> pc/content.js（生成文件，禁止手改）
subprocess.check_call([sys.executable, os.path.join(ROOT, "scripts", "build-content.py")], cwd=ROOT)

html = open(os.path.join(PC, "index.html"), encoding="utf-8").read()
css = open(os.path.join(PC, "style.css"), encoding="utf-8").read()
contentjs = open(os.path.join(PC, "content.js"), encoding="utf-8").read()
corejs = open(os.path.join(PC, "core", "quiz.js"), encoding="utf-8").read()
memjs = open(os.path.join(PC, "memory.js"), encoding="utf-8").read()
learnjs = open(os.path.join(PC, "learn.js"), encoding="utf-8").read()
gamejs = open(os.path.join(PC, "game.js"), encoding="utf-8").read()
onlinejs = open(os.path.join(PC, "online.js"), encoding="utf-8").read()

# 1) 清除 PC 调试专用内容
html = re.sub(r"<!-- PC DEBUG HTML START -->.*?<!-- PC DEBUG HTML END -->", "", html, flags=re.S)
html = re.sub(r"<!-- 开发源码：.*?-->", "", html, flags=re.S)
html = html.replace('<link rel="stylesheet" href="debug.css">', "")
html = html.replace('<script src="debug.js"></script>', "")
html = html.replace("<title>英语冒险岛 · PC 调试版</title>", "<title>英语冒险岛</title>")

# 2) 内联 CSS / JS（顺序：content → core/quiz → memory → learn → game → online）
html = html.replace('<link rel="stylesheet" href="style.css">', "<style>\n" + css + "\n</style>")
inline = lambda src, code: ("<script>\n" + code + "\n</script>")
html = html.replace('<script src="content.js"></script>', inline("content.js", contentjs))
html = html.replace('<script src="core/quiz.js"></script>', inline("core/quiz.js", corejs))
html = html.replace('<script src="memory.js"></script>', inline("memory.js", memjs))
html = html.replace('<script src="learn.js"></script>', inline("learn.js", learnjs))
html = html.replace('<script src="game.js"></script>', inline("game.js", gamejs))
html = html.replace('<script src="online.js"></script>', inline("online.js", onlinejs))

# 3) 生成结果自检
assert "eq-debug" not in html, "调试面板节点未清理"
assert "debug.js" not in html and "debug.css" not in html, "调试资源引用未清理"
assert "window.EQ" not in html, "调试 API 被误内联"
assert "<script src=" not in html, "仍有外部脚本引用"
assert '<link rel="stylesheet" href=' not in html, "仍有外部样式引用"
assert "rotate-hint" not in html and "rot-skip" not in html, "旧的竖屏覆盖层未清理"
assert "<style>" in html and "<script>" in html, "源码未正确内联"
assert "root.CONTENT = data" in html, "分年级内容库未内联"
assert "function makeTextDeckFrom" in html, "纯逻辑层 core/quiz 未内联"
assert "var MEM" in html and "eq_memory_v2" in html, "艾宾浩斯记忆模块未内联"
assert "var LEARN" in html and "eq_learn_v1" in html, "单词学堂模块未内联"
assert "var NET" in html and "eq_net_user_v1" in html, "联网层未内联"
assert 'id="scr-memory"' in html and 'id="scr-learn"' in html, "页面缺失"
assert 'id="scr-lobby"' in html and 'id="scr-battle"' in html, "在线页面缺失"
assert 'id="btn-rotate"' in html, "角落旋转开关缺失"
assert 'id="btn-fullscreen"' in html, "角落全屏按钮缺失"
assert 'id="btn-share"' in html, "角落分享按钮缺失"
assert 'id="deploy-stamp"' in html, "角落部署戳缺失"
assert 'id="scr-login"' in html and "/api/user/login" in html, "无密码登录页缺失"
assert 'width=device-width' in html, "viewport 未适配手机"
order = [html.index("root.CONTENT = data"), html.index("function makeTextDeckFrom"),
         html.index("var MEM"), html.index("var LEARN"), html.index("const WORDS"), html.index("var NET")]
assert order == sorted(order), "脚本顺序必须为 content → core/quiz → memory → learn → game → online"

outputs = [
    os.path.join(ROOT, "index.html"),
    os.path.join(ROOT, "tv-app", "app", "src", "main", "assets", "index.html"),
]
for p in outputs:
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(html)
    print("生成 %s  (%d 字符)" % (p, len(html)))

# 预生成语音：前端用相对路径 "voice/manifest.json" 查表，
# 所以 voice/ 必须与 index.html 同级。单文件版无法内联 mp3（体积太大），
# 因此这里把目录同步到每个产物旁边。缺失时前端自动降级到系统 TTS，只告警不失败。
VOICE = os.path.join(ROOT, "voice")
if os.path.isdir(VOICE):
    for p in outputs:
        dst = os.path.join(os.path.dirname(p), "voice")
        if os.path.abspath(dst) == os.path.abspath(VOICE):
            continue
        shutil.rmtree(dst, ignore_errors=True)
        shutil.copytree(VOICE, dst)
        print("同步语音 -> %s" % dst)
else:
    print("提示：未找到 voice/ 目录，跳过预生成语音（先跑 node scripts/gen-voice.js）")

print("完成：PC 源码 -> 手机 / 电视单文件版")
