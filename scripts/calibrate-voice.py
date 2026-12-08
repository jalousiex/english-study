#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""语音响度标定：逐条实测 RMS，把补偿增益写进 voice/manifest.json。

为什么需要它：
  实测发现同一音源内部电平差异也很大（有道真人 apple RMS=0.120、cat=0.054），
  「按音源给固定增益」几乎无效——差异仅从 68.9% 降到 63.4%。
  必须逐条实测，把每条音频拉到同一目标 RMS，才能真正做到音量一致。

用法：
  python3 scripts/calibrate-voice.py             # 标定全部并写回 manifest
  python3 scripts/calibrate-voice.py --only-new  # 只标定新增条目（音量与老条目对齐，diff 最小）
  python3 scripts/calibrate-voice.py --check     # 只报告，不写回
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE = os.path.join(ROOT, "voice")
MANIFEST = os.path.join(VOICE, "manifest.json")
TARGET_RMS = 0.13    # 统一目标 RMS（R34：0.085 → 0.13，与 pc/game.js 的 VOICE_TARGET_RMS 同步）
MAX_GAIN = 6.0       # 补偿上限（R34：4.0 → 6.0，0.13 目标下 43 条需 >4 倍才达标；实测无削波）
MIN_GAIN = 0.25
# R39：整体再大 20% 由前端总线增益（1.2 → 1.44）+ 末端软限幅完成；逐条 manifest 不变。

CHECK_ONLY = "--check" in sys.argv
ONLY_NEW = "--only-new" in sys.argv


def main():
    mf = json.load(open(MANIFEST, encoding="utf-8"))
    items = mf["items"]
    # R53：按册补语音时只标定新增条目，避免把 616 条老音频的 rms/gain 全量重写
    targets = {t: v for t, v in items.items()
               if not ONLY_NEW or "rms" not in v or "gain" not in v}
    print("待标定 %d 条（manifest 共 %d 条%s）" % (
        len(targets), len(items), " · 仅新增" if ONLY_NEW else ""))

    # 用 file:// 加载，避免依赖后端
    url = "file://" + os.path.join(ROOT, "index.html")
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required",
                                    "--allow-file-access-from-files"])
        pg = b.new_page()
        pg.goto(url, wait_until="load")
        pg.wait_for_timeout(800)

        # 一次性把结果算完，避免逐条往返
        files = {t: v["file"] for t, v in targets.items()}
        result = pg.evaluate(
            """async (args) => {
              const {files, target, maxG, minG} = args;
              const AC = window.AudioContext || window.webkitAudioContext;
              const ctx = new AC();
              const out = {};
              for (const [text, file] of Object.entries(files)) {
                try {
                  const r = await fetch('voice/' + file);
                  if (!r.ok) { out[text] = {err: 'HTTP ' + r.status}; continue; }
                  const buf = await ctx.decodeAudioData(await r.arrayBuffer());
                  const d = buf.getChannelData(0);
                  let peak = 0, sum = 0;
                  for (let i = 0; i < d.length; i++) {
                    const v = Math.abs(d[i]);
                    if (v > peak) peak = v;
                    sum += d[i] * d[i];
                  }
                  const rms = Math.sqrt(sum / Math.max(1, d.length));
                  const gain = rms > 0 ? Math.min(maxG, Math.max(minG, target / rms)) : 1.0;
                  out[text] = {rms: +rms.toFixed(5), peak: +peak.toFixed(4),
                               gain: +gain.toFixed(4), dur: +buf.duration.toFixed(2)};
                } catch (e) { out[text] = {err: String(e.message || e)}; }
              }
              return out;
            }""",
            {"files": files, "target": TARGET_RMS, "maxG": MAX_GAIN, "minG": MIN_GAIN},
        )
        b.close()

    errs = {t: v for t, v in result.items() if "err" in v}
    good = {t: v for t, v in result.items() if "err" not in v}
    print("成功 %d 条，失败 %d 条" % (len(good), len(errs)))
    if errs:
        for t, v in list(errs.items())[:10]:
            print("  ✗ %s — %s" % (t[:40], v["err"]))

    rms_all = [v["rms"] for v in good.values()]
    if rms_all:
        print("原始 RMS: %.4f ~ %.4f（差异 %.1f%%）" % (
            min(rms_all), max(rms_all), (max(rms_all) - min(rms_all)) / max(rms_all) * 100))
        out_rms = [v["rms"] * v["gain"] for v in good.values()]
        print("标定后 RMS: %.4f ~ %.4f（差异 %.1f%%）" % (
            min(out_rms), max(out_rms), (max(out_rms) - min(out_rms)) / max(out_rms) * 100))
        gains = [v["gain"] for v in good.values()]
        print("增益范围: %.2f ~ %.2f" % (min(gains), max(gains)))
        clipped = [t for t, v in good.items() if v["peak"] * v["gain"] > 1.0]
        print("可能削波 %d 条（压缩器会兜住）" % len(clipped))

    if CHECK_ONLY:
        print("\n--check 模式，未写回")
        return

    for t, v in good.items():
        items[t]["rms"] = v["rms"]
        items[t]["gain"] = v["gain"]
    mf["loudness"] = {"targetRms": TARGET_RMS, "maxGain": MAX_GAIN,
                      "calibratedAt": __import__("datetime").datetime.now().isoformat()}
    json.dump(mf, open(MANIFEST, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("\n已写回 %s" % MANIFEST)


if __name__ == "__main__":
    main()
