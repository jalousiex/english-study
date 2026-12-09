#!/usr/bin/env node
/* ============================================================
   英语冒险岛 · 语音预生成（增量）
   ------------------------------------------------------------
   为什么要预生成而不是实时调用：
     · 全站英语文本只有几百条，一次性生成后永久可用，零额度消耗
     · 预生成后前端播本地文件：无网络依赖、无首包延迟、离线可用
     · 所有音频同一条链路产出 + 前端响度归一化 → 音量必然一致

   增量机制（核心）：
     缓存键 = sha1(音源 + 音色 + 语速 + 文本)
     文件名 = <键前12位>.mp3   → 文本/音色/语速任一变化，文件名必然变化
     manifest.json 记录 文本 → 文件名 映射，前端按文本查表
     每次运行只生成「manifest 里没有」或「键不匹配」的条目，
     并删除已不再被引用的孤儿音频文件。
     改一个句子 → 只有那一条重新生成，其余全部命中缓存。
     真人录音缺失而走 TTS 兜底的条目，manifest 记兜底源的文件名，
     同时记下规划键（plannedKey），下次跑仍视为命中，避免反复重生成。

   音源（--source）：
     youdao   有道 dictvoice 真人录音（免费免 key），仅覆盖单词与短句，
              长句返回 500，脚本会自动跳过并交给 tts 音源。
     libre    LibreTTS（Azure Neural 音色转接，免费免 key，CORS 全开）。
     doubao   豆包语音合成（需 VOLC_APPID / VOLC_TOKEN 环境变量）。
              官方计费文档：20000 字符试用额度，有效期半年。

   R53：课本词表词条也进入预生成语音，支持按学期（册）初始化：
     node scripts/gen-voice.js --book g5-t1        # 只生成五年级上册课本词（增量）
     node scripts/gen-voice.js --textbook-only     # 只生成全部课本词
     node scripts/gen-voice.js --book g5-t1 --check# 只报告缺多少，不请求不写回
   清理孤儿音频始终用「全量文本」，按册生成不会误删其它册已生成的音频。

   用法：
     node scripts/gen-voice.js                 # 增量生成（默认）
     node scripts/gen-voice.js --dry-run       # 只报告要生成什么，不实际请求
     node scripts/gen-voice.js --force         # 忽略缓存，全部重新生成
     node scripts/gen-voice.js --limit 20      # 最多生成 20 条（试跑）
     node scripts/gen-voice.js --voice en-US-AnaNeural
     node scripts/gen-voice.js --words-only    # 只生成单词（走有道真人录音）
   ============================================================ */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const https = require("https");
const http = require("http");

const ROOT = path.dirname(__dirname);
const OUT_DIR = path.join(ROOT, "voice");
const MANIFEST = path.join(OUT_DIR, "manifest.json");

/* ---------------- 参数 ---------------- */
const argv = process.argv.slice(2);
const hasFlag = (f) => argv.includes(f);
const getOpt = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };

const DRY_RUN = hasFlag("--dry-run");
const FORCE = hasFlag("--force");
const WORDS_ONLY = hasFlag("--words-only");
const SENTENCES_ONLY = hasFlag("--sentences-only");
const LIMIT = Number(getOpt("--limit", "0")) || 0;
const SOURCE = getOpt("--source", "libre");
const VOICE = getOpt("--voice", "en-US-AvaNeural");
const BOOK = getOpt("--book", "");            // R53：只初始化某一册
const TEXTBOOK_ONLY = hasFlag("--textbook-only");
const CHECK_ONLY = hasFlag("--check");

/* 单词判定：与 pc/game.js 中 speak() 的正则保持一致 */
const WORD_RE = /^[A-Za-z][A-Za-z'-]{0,28}$/;

/* ---------------- 抽取全部英语文本 ---------------- */
function collectTexts() {
  const CONTENT = require(path.join(ROOT, "pc", "content.js"));
  const texts = new Set();

  CONTENT.GRADES.forEach((g) => {
    (g.words || []).forEach((w) => {
      texts.add(w[0]);                                  // 单词
      if (w[4]) texts.add(w[4]);                         // 单词例句
    });
    (g.sentences || []).forEach((s) => { if (s && s.en) texts.add(s.en); });   // 常用句型
    (g.notes || []).forEach((n) => (n.eg || []).forEach((e) => texts.add(e))); // 语法例句
    (g.grammar || []).forEach((t) => {                   // 语法题干与选项
      if (t.q) texts.add(t.q);
      (t.options || []).forEach((o) => { if (o) texts.add(o); });
    });
  });

  /* learn.js 里的 SCENES（场景对话）不在 content.js，需要单独解析 */
  const learnSrc = fs.readFileSync(path.join(ROOT, "pc", "learn.js"), "utf8");
  const m = learnSrc.match(/var SCENES = \[([\s\S]*?)\n  \];/);
  if (m) {
    const body = m[1];
    /* dialog:[["en","zh"],["en","zh"]] —— 只取英文部分 */
    const dialogRe = /dialog:\s*\[\s*((?:\[\s*"[^"]*"\s*,\s*"[^"]*"\s*\]\s*,?\s*)+)\]/g;
    let dm;
    while ((dm = dialogRe.exec(body))) {
      const pairRe = /\[\s*"([^"]*)"\s*,\s*"[^"]*"\s*\]/g;
      let pm;
      while ((pm = pairRe.exec(dm[1]))) texts.add(pm[1]);
    }
    /* scene.en 是纯标题（如 FOOD & BREAKFAST），不朗读，跳过 */
  }

  return [...texts].map((t) => String(t).trim()).filter(Boolean);
}

/* R53：课本词表词条 -> 待生成文本 + 所属册。
   只生成「学堂词（全部核心词汇）且词形可朗读」的条目；专有名词、括号变体、
   含斜杠 / 数字的词形不生成离线音频（仍完整保留在词表，朗读走三级降级）。
   同词跨册复现按首次出现的册记录，便于按册统计与溯源。 */
function textbookTexts() {
  const CONTENT = require(path.join(ROOT, "pc", "content.js"));
  const out = [], seen = new Set();
  const entries = (CONTENT.TEXTBOOK && CONTENT.TEXTBOOK.entries) || [];
  entries.forEach((e) => {
    if (!e.learnable || !e.speakable) return;
    const t = String(e.w).trim();
    if (!t) return;
    /* 按 (文本, 册) 去重而不是按文本全局去重：同一词跨册螺旋复现时，
       --book 初始化某一册仍必须把它算进这一册，否则会被首册"抢走"。 */
    const k = t + "\u0000" + e.book;
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ text: t, book: e.book });
  });
  return out;
}

/* ---------------- 缓存键 ---------------- */
function cacheKey(text, source, voice, rate) {
  return crypto.createHash("sha1").update([source, voice, rate, text].join("\u0000")).digest("hex");
}

/* ---------------- HTTP 工具 ---------------- */
function fetchBuffer(url, { timeout = 30000, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith("http:") ? http : https;
    const req = mod.get(url, { headers: { "User-Agent": "Mozilla/5.0", ...headers } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return fetchBuffer(new URL(res.headers.location, url).toString(), { timeout, headers })
          .then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error("HTTP " + res.statusCode));
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks)));
    });
    req.setTimeout(timeout, () => { req.destroy(new Error("timeout " + timeout + "ms")); });
    req.on("error", reject);
  });
}

function postJson(url, payload, { timeout = 30000, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const data = Buffer.from(JSON.stringify(payload));
    const u = new URL(url);
    const mod = u.protocol === "http:" ? http : https;
    const req = mod.request(u, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": data.length,
        "User-Agent": "Mozilla/5.0",
        ...headers,
      },
    }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        if (res.statusCode !== 200) return reject(new Error("HTTP " + res.statusCode + " " + buf.toString("utf8").slice(0, 200)));
        resolve(buf);
      });
    });
    req.setTimeout(timeout, () => { req.destroy(new Error("timeout " + timeout + "ms")); });
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

/* ---------------- 各音源实现 ---------------- */

/* 有道 dictvoice：真人录音，免费免 key。长句会返回 500，抛出后交给下一个音源。 */
async function synthYoudao(text) {
  const url = "https://dict.youdao.com/dictvoice?audio=" + encodeURIComponent(text) + "&type=2";
  const buf = await fetchBuffer(url, { timeout: 20000 });
  if (buf.length < 600) throw new Error("有道返回音频过小");
  return buf;
}

/* LibreTTS：Azure Neural 音色转接，免费免 key，CORS 全开。 */
async function synthLibre(text, voice) {
  const url = "https://libretts.is-an.org/api/tts?t=" + encodeURIComponent(text) + "&v=" + encodeURIComponent(voice);
  const buf = await fetchBuffer(url, { timeout: 40000 });
  if (buf.length < 600) throw new Error("LibreTTS 返回音频过小");
  return buf;
}

/* 豆包语音合成：需要 VOLC_APPID + VOLC_TOKEN。
   官方计费文档 https://www.volcengine.cn/docs/6561/1359369
   试用额度 20000 字符 / 半年。 */
async function synthDoubao(text, voice) {
  const appid = process.env.VOLC_APPID, token = process.env.VOLC_TOKEN;
  if (!appid || !token) throw new Error("缺少 VOLC_APPID / VOLC_TOKEN 环境变量");
  const cluster = process.env.VOLC_CLUSTER || "volcano_tts";
  const buf = await postJson("https://openspeech.bytedance.com/api/v1/tts", {
    app: { appid, token, cluster },
    user: { uid: "english-quest" },
    audio: { voice_type: voice, encoding: "mp3", speed_ratio: 1.0 },
    request: { reqid: crypto.randomUUID(), text, text_type: "plain", operation: "query" },
  }, { headers: { Authorization: "Bearer;" + token } });
  const obj = JSON.parse(buf.toString("utf8"));
  if (!obj || obj.code !== 3000 || !obj.data) {
    throw new Error("豆包返回异常: " + (obj && obj.message ? obj.message : buf.toString("utf8").slice(0, 160)));
  }
  return Buffer.from(obj.data, "base64");
}

/* ---------------- 响度标定 ----------------
   实测发现：同一音源内部电平差异也很大（有道真人 apple RMS=0.120、cat=0.054），
   所以「按音源给固定增益」几乎无效（实测差异仅从 68.9% 降到 63.4%）。
   正确做法：逐条实测 RMS，把补偿系数写进 manifest，前端按条应用，
   把所有语音拉到同一目标电平。 */
const TARGET_RMS = 0.085;      /* 统一目标 RMS */
const MAX_GAIN = 4.0;          /* 补偿上限，防止把极安静音频的底噪放大 */

/* 计算 16-bit PCM 的 RMS。mp3 需先解码，这里用 ffprobe/ffmpeg 不可靠，
   改为在 Node 里用纯 JS 解码 mp3 代价过高；
   折中方案：标定放在浏览器端做（AudioContext.decodeAudioData 可用），
   脚本只负责生成音频，标定由 scripts/calibrate-voice.js 在无头浏览器里跑。 */
function rmsOfFloat32(samples) {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / Math.max(1, samples.length));
}

function gainFor(rms) {
  if (!(rms > 0)) return 1.0;
  return Math.min(MAX_GAIN, Math.max(0.25, TARGET_RMS / rms));
}

/* ---------------- 主流程 ---------------- */
async function main() {
  const legacyTexts = collectTexts();
  const tbList = textbookTexts();
  const textBook = {};
  tbList.forEach((x) => { if (!textBook[x.text]) textBook[x.text] = x.book; });
  /* 全量文本 = 自建题库 + 课本词；pruneOrphans 始终用它，
     所以 --book 只生成一册时不会把其它册已生成的音频当孤儿删掉。 */
  const texts = [...new Set(legacyTexts.concat(tbList.map((x) => x.text)))];
  const words = texts.filter((t) => WORD_RE.test(t));
  const sentences = texts.filter((t) => !WORD_RE.test(t));

  let todo = texts;
  if (WORDS_ONLY) todo = words;
  if (SENTENCES_ONLY) todo = sentences;
  if (TEXTBOOK_ONLY) todo = tbList.map((x) => x.text);
  if (BOOK) {
    const bookSet = new Set(tbList.filter((x) => x.book === BOOK).map((x) => x.text));
    if (!bookSet.size) {
      console.error("未知分册 %s（可用：%s）", BOOK,
        [...new Set(tbList.map((x) => x.book))].join(", "));
      process.exit(2);
    }
    todo = todo.filter((t) => bookSet.has(t));
  }
  todo = [...new Set(todo)];      // 跨册复现的词在同一册只生成一次

  console.log("英语文本总计 %d 条（自建 %d / 课本词 %d；单词 %d / 句子短语 %d）",
    texts.length, legacyTexts.length, tbList.length, words.length, sentences.length);
  if (BOOK) console.log("按学期初始化：%s · 本册待检查 %d 条", BOOK, todo.length);

  /* 读现有 manifest */
  let manifest = { version: 1, source: SOURCE, voice: VOICE, items: {} };
  if (fs.existsSync(MANIFEST)) {
    try { manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")); } catch (e) { console.warn("manifest 解析失败，重建"); }
  }
  if (!manifest.items) manifest.items = {};

  /* 判断每条是否需要生成 */
  const RATE = "1.0";
  const plan = [];
  for (const text of todo) {
    const isWord = WORD_RE.test(text);
    /* 单词优先走有道真人录音；句子走所选 TTS 音源。
       但当 --source youdao 时全部走有道（长句会自动失败并被跳过）。 */
    const source = SOURCE === "youdao" ? "youdao" : (isWord ? "youdao" : SOURCE);
    const voice = source === "youdao" ? "youdao-us" : VOICE;
    const key = cacheKey(text, source, voice, RATE);
    const file = key.slice(0, 12) + ".mp3";
    const cur = manifest.items[text];
    const cachedPath = cur && cur.file ? path.join(OUT_DIR, cur.file) : null;
    const fileExists = cachedPath ? fs.existsSync(cachedPath) : false;
    /* 规划键命中：新条目写入时记 plannedKey，兜底条目也能按原规划键命中。 */
    const keyHit = cur && cur.plannedKey === key && fileExists;
    /* 历史兜底条目兼容：manifest 里只有兜底源的文件名，没有 plannedKey。
       只要音源/音色仍是当前配置且音频在，就视为有意兜底，不重复生成。 */
    const fallbackHit = cur && cur.note && /TTS\s*兜底/.test(cur.note)
      && cur.source === SOURCE && cur.voice === VOICE && fileExists;
    if (!FORCE && fileExists && (keyHit || fallbackHit || (cur && cur.file === file))) {
      continue;   // 命中缓存，跳过
    }
    plan.push({ text, source, voice, key, file, isWord });
  }

  console.log("需生成 %d 条，命中缓存 %d 条", plan.length, todo.length - plan.length);
  if (CHECK_ONLY) {
    console.log("--check：只报告，不请求、不写回（缺失 %d 条）", plan.length);
    const perBook = {};
    plan.forEach((p) => { const b = textBook[p.text] || "自建"; perBook[b] = (perBook[b] || 0) + 1; });
    console.log("缺失按册：", JSON.stringify(perBook));
    return;
  }
  if (!plan.length) {
    console.log("全部命中缓存，无需生成");
    /* 仍要清理孤儿文件 */
    pruneOrphans(manifest, texts);
    return;
  }
  if (DRY_RUN) {
    console.log("\n--- dry-run 预览（前 30 条） ---");
    plan.slice(0, 30).forEach((p) => console.log("  [%s] %s", p.source, p.text));
    if (plan.length > 30) console.log("  ... 另有 %d 条", plan.length - 30);
    const bySource = {};
    plan.forEach((p) => { bySource[p.source] = (bySource[p.source] || 0) + 1; });
    console.log("\n按音源：", JSON.stringify(bySource));
    return;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const list = LIMIT ? plan.slice(0, LIMIT) : plan;
  let ok = 0, failed = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    const tag = String(i + 1).padStart(String(list.length).length) + "/" + list.length;
    try {
      let buf;
      if (p.source === "youdao") buf = await synthYoudao(p.text);
      else if (p.source === "doubao") buf = await synthDoubao(p.text, p.voice);
      else buf = await synthLibre(p.text, p.voice);

      fs.writeFileSync(path.join(OUT_DIR, p.file), buf);
      manifest.items[p.text] = {
        file: p.file, source: p.source, voice: p.voice, plannedKey: p.key,
        bytes: buf.length, at: new Date().toISOString(),
        ...(textBook[p.text] ? { book: textBook[p.text] } : {}),
      };
      ok++;
      console.log("  ✓ %s [%s] %s (%d KB)", tag, p.source, p.text.slice(0, 46), Math.round(buf.length / 1024));
    } catch (e) {
      /* 真人录音没有该词（语法题里的错误拼写干扰项，如 bananases / bookes），
         自动改用 TTS 兜底，保证点喇叭不会哑。 */
      const altSource = p.source === "youdao" ? SOURCE : null;
      let salvaged = false;
      if (altSource && altSource !== "youdao") {
        try {
          const altVoice = VOICE;
          const altKey = cacheKey(p.text, altSource, altVoice, RATE);
          const altFile = altKey.slice(0, 12) + ".mp3";
          const buf = altSource === "doubao"
            ? await synthDoubao(p.text, altVoice)
            : await synthLibre(p.text, altVoice);
          fs.writeFileSync(path.join(OUT_DIR, altFile), buf);
          manifest.items[p.text] = {
            file: altFile, source: altSource, voice: altVoice, plannedKey: p.key,
            bytes: buf.length, at: new Date().toISOString(),
            note: "真人录音缺失，改为 TTS 兜底",
            ...(textBook[p.text] ? { book: textBook[p.text] } : {}),
          };
          ok++; salvaged = true;
          console.log("  ✓ %s [%s→%s] %s (%d KB)", tag, p.source, altSource, p.text.slice(0, 40), Math.round(buf.length / 1024));
        } catch (e2) {
          failed.push({ text: p.text, source: altSource, err: e2.message });
        }
      }
      if (!salvaged && !altSource) failed.push({ text: p.text, source: p.source, err: e.message });
      if (!salvaged && altSource) { /* 已在上面记录 */ }
      else if (!salvaged) console.log("  ✗ %s [%s] %s — %s", tag, p.source, p.text.slice(0, 46), e.message);
    }
  }

  /* 写回 manifest（保持稳定排序，便于 diff） */
  const sorted = {};
  Object.keys(manifest.items).sort().forEach((k) => { sorted[k] = manifest.items[k]; });
  manifest.items = sorted;
  manifest.source = SOURCE;
  manifest.voice = VOICE;
  manifest.updatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));

  console.log("\n完成：成功 %d 条，失败 %d 条", ok, failed.length);
  if (failed.length) {
    console.log("失败清单（下次运行会重试）：");
    failed.slice(0, 40).forEach((f) => console.log("  [%s] %s — %s", f.source, f.text, f.err));
  }
  const byBook = {};
  Object.keys(manifest.items).forEach((t) => {
    const b = manifest.items[t].book;
    if (b) byBook[b] = (byBook[b] || 0) + 1;
  });
  console.log("课本词离线语音按册：", JSON.stringify(byBook));
  pruneOrphans(manifest, texts);
}

/* 删除已不在内容库里的孤儿音频 */
function pruneOrphans(manifest, texts) {
  const valid = new Set(texts);
  let removed = 0;
  for (const text of Object.keys(manifest.items)) {
    if (!valid.has(text)) {
      const f = path.join(OUT_DIR, manifest.items[text].file);
      if (fs.existsSync(f)) { try { fs.unlinkSync(f); removed++; } catch (e) {} }
      delete manifest.items[text];
    }
  }
  /* 清掉 manifest 里没记录但目录里存在的文件 */
  if (fs.existsSync(OUT_DIR)) {
    const known = new Set(Object.values(manifest.items).map((v) => v.file));
    fs.readdirSync(OUT_DIR).forEach((f) => {
      if (f.endsWith(".mp3") && !known.has(f)) {
        try { fs.unlinkSync(path.join(OUT_DIR, f)); removed++; } catch (e) {}
      }
    });
  }
  if (removed) {
    console.log("清理孤儿音频 %d 个", removed);
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
  }
}

main().catch((e) => { console.error("生成失败：", e.message); process.exit(1); });
