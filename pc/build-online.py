#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建「在线版」发布目录 /workspace/online。

1. 先调用 build-tv.py 生成自包含单文件页面（与手机/电视版同源）
2. 注入 PWA manifest 与 Service Worker 注册
3. 复制 content.js 到 online/ 供 server.js require（前后端共用题库）
用法： python build-online.py
"""
import os
import sys
import shutil
import subprocess

PC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(PC)
ONLINE = os.path.join(ROOT, "online")
PUBLIC = os.path.join(ONLINE, "public")

subprocess.check_call([sys.executable, os.path.join(PC, "build-tv.py")], cwd=PC)

html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
html = html.replace("<title>英语冒险岛</title>", "<title>英语冒险岛 · 在线版</title>")
head = ('<link rel="manifest" href="manifest.json">\n'
        '<meta name="description" content="小学英语学习游戏：分年级单词、语法、常用句，'
        '艾宾浩斯记忆复习，多人积分排行与实时对战">\n')
html = html.replace("</head>", head + "</head>", 1)
sw = ('<script>if("serviceWorker" in navigator && location.protocol!=="file:"){'
      'addEventListener("load",function(){navigator.serviceWorker.register("sw.js")'
      '.catch(function(){})})}</script>\n')
html = html.replace("</body>", sw + "</body>", 1)

os.makedirs(PUBLIC, exist_ok=True)
with open(os.path.join(PUBLIC, "index.html"), "w", encoding="utf-8") as f:
    f.write(html)
shutil.copy(os.path.join(PC, "content.js"), os.path.join(ONLINE, "content.js"))

# 预生成语音：复制 voice/ 到 public/voice/，前端按 manifest.json 查表播放。
# 缺失时前端会自动降级到 /api/tts 与系统 TTS，不影响功能，所以这里只告警不失败。
VOICE = os.path.join(ROOT, "voice")
if os.path.isdir(VOICE):
    dst = os.path.join(PUBLIC, "voice")
    shutil.rmtree(dst, ignore_errors=True)
    shutil.copytree(VOICE, dst)
    n = len([f for f in os.listdir(dst) if f.endswith(".mp3")])
    print("复制 %d 个预生成语音 -> %s" % (n, dst))
else:
    print("提示：未找到 voice/ 目录，跳过预生成语音（先跑 node scripts/gen-voice.js）")

assert "<script src=" not in html and 'rel="manifest"' in html, "在线版构建异常"
assert "root.CONTENT = data" in html and "var NET" in html, "模块未内联"
print("生成 %s (%d 字符)" % (os.path.join(PUBLIC, "index.html"), len(html)))
print("复制 %s" % os.path.join(ONLINE, "content.js"))
print("完成：在线版发布目录就绪")
