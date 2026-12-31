#!/usr/bin/env node
/* ============================================================
   英语冒险岛 · 在线版服务端  server.js
   ------------------------------------------------------------
   零依赖，单端口 HTTP 服务：
     · 静态托管 public/（PWA，可添加到手机桌面）
   · 用户：用户名+4/6位数字密码登录 / 改昵称头像年级 / 积分累计
   · 排行榜：分年级、总榜 / 月榜 / 周榜 / 日榜、我的名次
     · 实时对战：房间 + SSE 推送 + 服务端权威同题竞速结算
     · 数据持久化到 data/db.json（原子写）
   监听 PORT 环境变量并绑定 0.0.0.0，供发布平台反代。
   ============================================================ */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const https = require("https");

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const TTS_DIR = path.join(DATA_DIR, "tts");          // 服务端语音缓存（运行时生成，持久化）
const CONTENT = require(path.join(ROOT, "content.js"));
const battle = require("./core/battle.js");
const rules = require("./core/rules.js");
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".webmanifest": "application/manifest+json; charset=utf-8"
};

/* ---------------- 持久化 ---------------- */
let DB = { users: {}, updatedAt: 0 };
try {
  if (fs.existsSync(DB_FILE)) DB = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
} catch (e) { console.error("[db] 读取失败，使用空库:", e.message); }
if (!DB.users) DB.users = {};

let saveTimer = null;
function saveDB() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = DB_FILE + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(DB, null, 1), "utf8");
      fs.renameSync(tmp, DB_FILE);
    } catch (e) { console.error("[db] 写入失败:", e.message); }
  }, 250);
}
function saveNow() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = DB_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(DB, null, 1), "utf8");
    fs.renameSync(tmp, DB_FILE);
  } catch (e) { console.error("[db] 写入失败:", e.message); }
}

/* ---------------- 工具 ---------------- */
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function clean(s, max) { return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max || 40); }
function weekKey(d) {
  const t = new Date(d); const day = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - day); t.setUTCHours(0, 0, 0, 0);
  return t.toISOString().slice(0, 10);
}
function monthKey(d) { return new Date(d).toISOString().slice(0, 7); }
function dayKey(d) { return new Date(d).toISOString().slice(0, 10); }
const PB_SALT = "eq-pass-v1";
/* R81：passHash 升级 scrypt（随机盐 + 慢派生），兼容老 sha256 并惰性迁移。
   格式：scrypt$<N>$<saltHex>$<derivedHex>；老格式为 64 位 sha256 hex。 */
const SCRYPT_N = 16384, SCRYPT_R = 8, SCRYPT_P = 1, SCRYPT_LEN = 32;
const LEGACY_HASH_RE = /^[0-9a-f]{64}$/;
function legacyPassHash(username, pass) {
  return crypto.createHash("sha256").update(PB_SALT + "|" + username + "|" + String(pass)).digest("hex");
}
function passHash(username, pass) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(pass), PB_SALT + "|" + username + "|" + salt,
    SCRYPT_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P }).toString("hex");
  return "scrypt$" + SCRYPT_N + "$" + salt + "$" + derived;
}
function passVerify(username, pass, stored) {
  if (typeof stored !== "string" || !stored) return { ok: false, legacy: false };
  if (stored.startsWith("scrypt$")) {
    const p = stored.split("$");
    if (p.length !== 4) return { ok: false, legacy: false };
    const N = Number(p[1]), salt = p[2], want = p[3];
    if (!(N > 0 && (N & (N - 1)) === 0 && N <= 65536) ||
        !/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{64}$/.test(want)) return { ok: false, legacy: false };
    const got = crypto.scryptSync(String(pass), PB_SALT + "|" + username + "|" + salt,
      SCRYPT_LEN, { N, r: SCRYPT_R, p: SCRYPT_P }).toString("hex");
    return { ok: hashEquals(got, want), legacy: false };
  }
  if (LEGACY_HASH_RE.test(stored)) {
    return { ok: hashEquals(legacyPassHash(username, pass), stored), legacy: true };
  }
  return { ok: false, legacy: false };
}
/* R81：登录接口按 IP 滑动窗口限速；反代下同源 IP 共享计数，阈值留足家庭正常使用 */
const LOGIN_LIMIT = {
  user:  { window: 60 * 1000, max: 30 },
  admin: { window: 60 * 1000, max: 10 }
};
const LOGIN_HITS = new Map();
function rateLimited(req, kind) {
  const cfg = LOGIN_LIMIT[kind], ip = (req.socket && req.socket.remoteAddress) || "unknown";
  const key = kind + "|" + ip, now = Date.now(), cutoff = now - cfg.window;
  let hits = (LOGIN_HITS.get(key) || []).filter(t => t > cutoff);
  if (hits.length >= cfg.max) {
    LOGIN_HITS.set(key, hits);
    return Math.max(1, Math.ceil((hits[0] + cfg.window - now) / 1000));
  }
  hits.push(now); LOGIN_HITS.set(key, hits);
  if (LOGIN_HITS.size > 200) {
    for (const [k, v] of LOGIN_HITS) {
      const fresh = v.filter(t => t > cutoff);
      if (fresh.length) LOGIN_HITS.set(k, fresh); else LOGIN_HITS.delete(k);
    }
  }
  return 0;
}
function passOK(p) { return typeof p === "string" && /^\d{4}$|^\d{6}$/.test(p); }
function newToken() { return crypto.randomBytes(16).toString("hex"); }
function uidOK(u) { return typeof u === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(u); }
function nowWeek() { return weekKey(Date.now()); }
/* 无密码账号：用户名是唯一登录名（大小写不敏感），2–16 位字母/数字/下划线/汉字 */
function normUsername(s) { return clean(s, 20).toLowerCase(); }
function usernameOK(s) { return typeof s === "string" && /^[a-z0-9_\u4e00-\u9fa5]{2,16}$/.test(s); }
function userByUsername(name) {
  return Object.keys(DB.users).map(k => DB.users[k]).find(u => u.username === name) || null;
}
function uidForUsername(name) {
  return "u_" + crypto.createHash("sha256").update(name).digest("hex").slice(0, 20);
}
function displayName(u) {
  return (u && u.nick ? u.nick : "小探险家") + (u && u.username ? "（" + u.username + "）" : "");
}

/* ---------------- 会话 token：库里只存哈希 ---------------- */
/* 明文 token 仅在登录/改密/注册的响应里出现一次；db.json 泄露也不会
   直接拿到可冒充的 token。前端零改动：同源 fetch / EventSource 自动带 cookie。 */
function tokHash(t) {
  return crypto.createHash("sha256").update(PB_SALT + "|session|" + String(t)).digest("hex");
}
function hashEquals(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  try { return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex")); } catch (e) { return false; }
}
function sessionCookie(raw) {
  return "eqtok=" + raw + "; HttpOnly; SameSite=Strict; Path=/";
}
/* ---- R68：内置管理员（发起人拍板「简单内置一个 admin」）----
   admin 不进 DB.users，不占排行榜名额；用内置密码换短时令牌，令牌只在内存。
   做账号清理 / 积分重置两件事，所有动作写 data/admin-log.jsonl。 */
const ADMIN_NAME = "admin";
const ADMIN_PASS = process.env.ADMIN_PASS || "eqadmin2026";   /* 内置固定口令，可用环境变量覆盖 */
const ADMIN_LOG = path.join(DATA_DIR, "admin-log.jsonl");
const ADMIN_TOKENS = new Map();          /* token -> 过期时间戳；进程重启即失效，需重新登录 */
const ADMIN_TTL = 2 * 60 * 60 * 1000;    /* 2 小时 */
function adminNewToken() {
  const t = crypto.randomBytes(24).toString("hex");
  ADMIN_TOKENS.set(t, Date.now() + ADMIN_TTL);
  return t;
}
function adminTokenOK(raw) {
  if (!raw) return false;
  const exp = ADMIN_TOKENS.get(raw);
  if (!exp) return false;
  if (exp < Date.now()) { ADMIN_TOKENS.delete(raw); return false; }
  return true;
}
function isAdminReq(req, body) {
  return tokenCandidates(req, body).some(adminTokenOK);
}
function adminLog(action, targetUid, extra) {
  try {
    const rec = { at: new Date().toISOString(), action: action, target: targetUid || "" };
    if (extra) Object.assign(rec, extra);
    fs.appendFileSync(ADMIN_LOG, JSON.stringify(rec) + "\n", "utf8");
  } catch (e) { console.error("[admin] 日志写入失败:", e.message); }
}

/* token 候选：cookie eqtok 优先，body.token / X-EQ-Token 作可选兜底 */
function tokenCandidates(req, body) {
  const out = [];
  const cookie = (req.headers && req.headers.cookie) || "";
  const re = /(?:^|;\s*)eqtok=([^;\s]+)/g;
  let m;
  while ((m = re.exec(cookie))) out.push(clean(decodeURIComponent(m[1]), 64));
  if (body && body.token) out.push(clean(body.token, 64));
  const hdr = req.headers && req.headers["x-eq-token"];
  if (hdr) out.push(clean(hdr, 64));
  return out.filter(Boolean);
}
/* 按 token 反查用户；旧版明文 sessionToken 在此就地升级为哈希并删除明文 */
function userByToken(raw) {
  if (!raw) return null;
  const h = tokHash(raw);
  const users = Object.keys(DB.users).map(k => DB.users[k]);
  for (const u of users) {
    if (u.disabled) continue;   /* R68：软删账号不再认其 token */
    if (hashEquals(u.sessionTokenHash, h)) return u;
    if (u.sessionToken && u.sessionToken === raw) {   /* 旧明文迁移，保留一版 */
      u.sessionTokenHash = h;
      delete u.sessionToken;
      saveNow();
      return u;
    }
  }
  return null;
}
function uidFromToken(req, body) {
  for (const raw of tokenCandidates(req, body)) {
    const u = userByToken(raw);
    if (u) return u.uid;
  }
  return "";
}
/* 写操作鉴权：claim 的 uid 必须能被某个有效 token 反查得到，否则返回 null */
function authUid(req, body) {
  const claimed = clean(body && body.uid, 64);
  if (!uidOK(claimed) || !DB.users[claimed]) return null;
  for (const raw of tokenCandidates(req, body)) {
    const u = userByToken(raw);
    if (u && u.uid === claimed && !u.disabled) return claimed;
  }
  return null;
}

function makeUser(uid, body) {
  const avatars = ["🐱", "🐶", "🐼", "🦊", "🐯", "🦄", "🐸", "🐧", "🚀", "⭐"];
  const name = usernameOK(normUsername(body.username)) ? normUsername(body.username) : "";
  return {
    uid,
    username: name,
    nick: clean(body.nick, 12) || "小探险家",
    avatar: avatars.indexOf(body.avatar) >= 0 ? body.avatar : avatars[Math.floor(Math.random() * avatars.length)],
    grade: CONTENT.byId(body.grade).id,
    passHash: passOK(body.pass) ? passHash(name, body.pass) : "",   // 空=老账号无密码，可直接登录并引导补设
    totalScore: 0,
    weekScore: 0, weekKey: nowWeek(),
    monthScore: 0, monthKey: monthKey(Date.now()),
    dayScore: 0, dayKey: dayKey(Date.now()),
    best: 0, plays: 0, wins: 0, battles: 0, correct: 0, answered: 0,
    /* R47：积分按年级分片存储——每个年级独立四周期；顶层字段只作老数据迁移源，迁移后冻结 */
    scoresByGrade: {},
    legacyScoreMigrated: false,
    createdAt: Date.now(), updatedAt: Date.now(), lastReportAt: 0
  };
}
/* R47：年级分片。缺片自动建；周期键轮转按分片各自处理 */
function gradeShard(u, g) {
  if (!u.scoresByGrade) u.scoresByGrade = {};
  if (!u.scoresByGrade[g]) u.scoresByGrade[g] = {
    total: 0,
    week: 0, weekKey: nowWeek(),
    month: 0, monthKey: monthKey(Date.now()),
    day: 0, dayKey: dayKey(Date.now()),
    best: 0, plays: 0, wins: 0, battles: 0, correct: 0, answered: 0
  };
  return u.scoresByGrade[g];
}
function refreshShardPeriods(s) {
  let changed = false;
  if (s.weekKey !== nowWeek()) { s.weekKey = nowWeek(); s.week = 0; changed = true; }
  if (s.monthKey !== monthKey(Date.now())) { s.monthKey = monthKey(Date.now()); s.month = 0; changed = true; }
  if (s.dayKey !== dayKey(Date.now())) { s.dayKey = dayKey(Date.now()); s.day = 0; changed = true; }
  return changed;
}
/* R69：跨年级总积分与各年级明细——只读汇总，供 HUD「总积分」与独立统计页展示。
   口径：各年级分片 total 之和；不读写、不影响任何计分逻辑。 */
function allScoreOf(u) {
  let sum = 0; const detail = {};
  const m = (u && u.scoresByGrade) || {};
  Object.keys(m).forEach(k => {
    const v = (m[k] && m[k].total) || 0;
    detail[k] = v; sum += v;
  });
  return { all: sum, byGrade: detail };
}
/* R47：老数据一次性迁移——历史积分无法按年级拆分，默认整体迁入用户当前年级分片（口径已在 PR 写明）。
   迁移后顶层 totalScore 等字段冻结，仅作遗留兼容，不再读写计分。 */
function migrateScores(u) {
  /* 评审修复：去掉 `!u.scoresByGrade` 提前返回——真实老用户记录里没有该字段，
     原守卫会让老数据永远跳过迁移；分片由 gradeShard 自动创建 */
  if (u.legacyScoreMigrated) return;
  const had = (u.totalScore || 0) > 0 || (u.plays || 0) > 0 || (u.battles || 0) > 0 || (u.best || 0) > 0;
  if (had) {
    const s = gradeShard(u, u.grade);
    s.total += u.totalScore || 0;
    if (u.weekKey === nowWeek()) s.week += u.weekScore || 0;
    if (u.monthKey === monthKey(Date.now())) s.month += u.monthScore || 0;
    if (u.dayKey === dayKey(Date.now())) s.day += u.dayScore || 0;
    s.best = Math.max(s.best, u.best || 0);
    s.plays += u.plays || 0; s.wins += u.wins || 0; s.battles += u.battles || 0;
    s.correct += u.correct || 0; s.answered += u.answered || 0;
  }
  u.legacyScoreMigrated = true;
}
function publicUser(u) {
  /* R47：对外积分口径改为「当前年级分片」；best/plays/wins/battles/正确率仍是全局统计 */
  const s = gradeShard(u, u.grade);
  refreshShardPeriods(s);
  return {
    uid: u.uid, username: u.username || "", nick: u.nick,
    label: displayName(u), avatar: u.avatar, grade: u.grade,
    hasPass: !!u.passHash,
    totalScore: s.total,
    /* R69：两个口径都下发——totalScore=当前年级分片，allScore=跨年级总和，gradeScores=分年级明细 */
    allScore: allScoreOf(u).all,
    gradeScores: allScoreOf(u).byGrade,
    weekScore: s.weekKey === nowWeek() ? s.week : 0,
    monthScore: s.monthKey === monthKey(Date.now()) ? s.month : 0,
    dayScore: s.dayKey === dayKey(Date.now()) ? s.day : 0,
    best: u.best, plays: u.plays, wins: u.wins, battles: u.battles,
    accuracy: u.answered ? Math.round(u.correct / u.answered * 100) : 0
  };
}
function refreshPeriods(u) {
  let changed = false;
  if (u.weekKey !== nowWeek()) { u.weekKey = nowWeek(); u.weekScore = 0; changed = true; }
  if (u.monthKey !== monthKey(Date.now())) { u.monthKey = monthKey(Date.now()); u.monthScore = 0; changed = true; }
  if (u.dayKey !== dayKey(Date.now())) { u.dayKey = dayKey(Date.now()); u.dayScore = 0; changed = true; }
  return changed;
}
function getUser(uid) {
  if (!DB.users[uid]) DB.users[uid] = makeUser(uid, {});
  const u = DB.users[uid];
  migrateScores(u);   // R47：老数据一次性迁入当前年级分片
  if (refreshPeriods(u)) saveDB();
  return u;
}
/* R47：计分写入指定年级分片（缺省当前年级）；对战奖励必须传房间年级 */
function addScore(u, n, g) {
  const s = gradeShard(u, g || u.grade);
  refreshShardPeriods(s);
  s.total += n; s.week += n; s.month += n; s.day += n;
  u.updatedAt = Date.now(); saveDB();
}

/* ---------------- HTTP 辅助 ---------------- */
/* CORS 收窄：同源（Origin host === Host）回显该 Origin；ALLOWED_ORIGINS
   逗号分隔白名单里的也回显；其余一律不发 Access-Control-Allow-Origin。
   与 SameSite=Strict 配合，避免任意站点携带凭证跨域调用。 */
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
function corsOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return null;
  let host = "";
  try { host = new URL(origin).host; } catch (e) { return null; }
  if (host === (req.headers.host || "")) return origin;
  if (ALLOWED_ORIGINS.indexOf(origin) >= 0) return origin;
  return null;
}
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let s = "";
    req.on("data", c => { s += c; if (s.length > 65536) { reject(new Error("body too large")); req.destroy(); } });
    req.on("end", () => { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}
function serveStatic(req, res, pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch (e) { res.writeHead(400); res.end("bad path"); return; }
  if (p === "/") p = "/index.html";
  if (p.indexOf("\0") >= 0) { res.writeHead(400); res.end("bad path"); return; }
  const safe = path.normalize(p).replace(/^(\.\.(\/|\\|$))+/, "");
  const file = path.join(PUBLIC, safe);
  /* R85：显式目录包含性复核，不能只依赖 path.normalize 语义（防 PUBLIC-sibling 前缀绕过） */
  if (file !== PUBLIC && !file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); res.end("forbidden"); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); res.end("404 Not Found"); return; }
    /* 语音文件内容不可变（文件名即内容哈希），可长期缓存；其余保持 no-cache 以便发版即时生效 */
    const isVoice = safe.startsWith("/voice/") || safe.startsWith(path.sep + "voice" + path.sep);
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": isVoice && safe.endsWith(".mp3")
        ? "public, max-age=31536000, immutable" : "no-cache"
    });
    res.end(data);
  });
}

/* ============================================================
   实时对战：房间 + SSE
   ============================================================ */
const ROOMS = {};
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const Q_TIMEOUT = 15000;
/* R49：房间容量常量化——现阶段 2 人，3-4 人扩展只改这里与玩法逻辑，不再散落硬编码 */
const ROOM_CAP = 2;
const AVATARS = ["🐱", "🐶", "🐼", "🦊", "🐯", "🦄", "🐸", "🐧", "🚀", "⭐"];

function newCode() {
  let c;
  do { c = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(""); }
  while (ROOMS[c]);
  return c;
}
function roomBrief(r) {
  return {
    code: r.code, grade: r.grade, state: r.state,
    host: r.players[0] ? briefPlayer(r.players[0]) : null,
    players: r.players.map(briefPlayer), createdAt: r.createdAt
  };
}
function briefPlayer(uid) {
  const u = DB.users[uid];
  /* R47：展示口径改当前年级分片积分 */
  return u ? { uid, username: u.username || "", nick: u.nick, label: displayName(u),
               avatar: u.avatar, grade: u.grade, totalScore: gradeShard(u, u.grade).total }
           : { uid, nick: "玩家", label: "玩家", avatar: "🙂" };
}
function writeSSE(res, obj) { try { res.write("data: " + JSON.stringify(obj) + "\n\n"); } catch (e) {} }
function broadcast(r, obj, exclude) {
  r.players.forEach(uid => { if (uid !== exclude && r.sse[uid]) writeSSE(r.sse[uid], obj); });
}
const publicQuestion = battle.publicQuestion;
function snapshot(r, uid) {
  const opUid = r.players.find(x => x !== uid);
  return {
    type: "snapshot", state: r.state, code: r.code, grade: r.grade,
    you: briefPlayer(uid), opponent: opUid ? briefPlayer(opUid) : null,
    players: r.players.map(briefPlayer),
    /* R49：准备状态随快照下发（uid → bool），等待页实时刷新 */
    ready: r.players.reduce((m, p) => { m[p] = !!(r.ready && r.ready[p]); return m; }, {}),
    qi: r.qi, total: r.questions.length,
    scores: r.scores, correct: r.correct,
    question: r.state === "playing" && r.questions[r.qi] ? publicQuestion(r.questions[r.qi], r.qi, r.questions.length) : null
  };
}

/* 出题规则已下沉到 online/core/battle.js（自带 shuffle，服务端注入 CONTENT） */
function startBattle(r) {
  r.state = "playing";
  r.questions = battle.makeBattleQuestions(r.grade, CONTENT, shuffle);
  r.qi = 0; r.answers = {}; r.scores = {}; r.correct = {};
  r.players.forEach(uid => { r.scores[uid] = 0; r.correct[uid] = 0; });
  r.startedAt = Date.now();
  r.players.forEach(uid => {
    const res = r.sse[uid];
    if (res) writeSSE(res, {
      type: "start", total: r.questions.length, grade: r.grade,
      opponent: briefPlayer(r.players.find(x => x !== uid)),
      question: publicQuestion(r.questions[0], 0, r.questions.length)
    });
  });
  armTimer(r);
}
function armTimer(r) {
  if (r.timer) clearTimeout(r.timer);
  r.qStartedAt = Date.now();
  r.timer = setTimeout(() => advance(r, true), Q_TIMEOUT);
}
function progressPayload(r) {
  return {
    type: "progress", qi: r.qi, total: r.questions.length,
    scores: r.scores, correct: r.correct,
    answered: r.players.filter(uid => r.answers[r.qi] && r.answers[r.qi][uid])
  };
}
function advance(r, timedOut) {
  if (r.state !== "playing") return;
  if (r.timer) { clearTimeout(r.timer); r.timer = null; }
  /* 未作答者按答错计 */
  r.players.forEach(uid => {
    if (!r.answers[r.qi]) r.answers[r.qi] = {};
    if (!r.answers[r.qi][uid]) r.answers[r.qi][uid] = { choice: -1, ok: false, score: 0, ms: Q_TIMEOUT, timeout: true };
  });
  broadcast(r, progressPayload(r));
  r.qi++;
  if (r.qi >= r.questions.length) { finishBattle(r); return; }
  broadcast(r, { type: "next", qi: r.qi, total: r.questions.length,
                 question: publicQuestion(r.questions[r.qi], r.qi, r.questions.length) });
  armTimer(r);
}
function finishBattle(r) {
  if (r.state === "done") return;
  r.state = "done";
  if (r.timer) { clearTimeout(r.timer); r.timer = null; }
  const [a, b] = r.players;
  const sa = r.scores[a] || 0, sb = r.scores[b] || 0;
  let winner = null;
  if (sa > sb) winner = a; else if (sb > sa) winner = b;
  const reward = {};
  r.players.forEach(uid => {
    const u = getUser(uid);
    u.battles++; u.updatedAt = Date.now();
    let bonus = 0;
    if (winner === uid) { u.wins++; bonus = 200; }
    else if (!winner) bonus = 80;          // 平局各得鼓励分
    if (bonus) addScore(u, bonus, r.grade);   // R47：对战奖励归房间年级分片
    const s = gradeShard(u, r.grade);
    s.battles++; if (winner === uid) s.wins++;
    reward[uid] = bonus;
  });
  saveNow();
  broadcast(r, {
    type: "result", scores: r.scores, correct: r.correct,
    winner, reward, totalScore: r.players.reduce((m, uid) => { m[uid] = gradeShard(getUser(uid), r.grade).total; return m; }, {}),
    questionCount: r.questions.length
  });
  r.finishedAt = Date.now();
}
function leaveRoom(uid, code, silent) {
  const r = ROOMS[code];
  if (!r || r.players.indexOf(uid) < 0) return;
  r.players = r.players.filter(x => x !== uid);
  if (r.ready) delete r.ready[uid];   // R49：退出清准备状态
  if (r.sse[uid]) { try { r.sse[uid].end(); } catch (e) {} delete r.sse[uid]; }
  if (!silent) broadcast(r, { type: "opleft", who: briefPlayer(uid) });
  /* R49：等待态有人退出/断线 → 向剩余玩家广播快照刷新等待页（不再有人干等） */
  if (r.state === "waiting" && r.players.length) {
    r.players.forEach(p => { if (r.sse[p]) writeSSE(r.sse[p], snapshot(r, p)); });
  }
  if (r.state === "playing" && r.players.length) {
    /* 对手中途离开：剩余玩家直接获胜 */
    const left = r.players[0];
    r.scores[left] = (r.scores[left] || 0) + 300;
    finishBattle(r);
  }
  if (!r.players.length) {
    if (r.timer) clearTimeout(r.timer);
    delete ROOMS[code];
  }
}
function roomOf(uid) { return Object.keys(ROOMS).map(c => ROOMS[c]).find(r => r.players.indexOf(uid) >= 0) || null; }

/* 房间清理：等待超 10 分钟、结束超 2 分钟 */
setInterval(() => {
  const t = Date.now();
  Object.keys(ROOMS).forEach(c => {
    const r = ROOMS[c];
    if ((r.state === "waiting" && t - r.createdAt > 600000) ||
        (r.state === "done" && t - (r.finishedAt || r.createdAt) > 120000)) {
      if (r.timer) clearTimeout(r.timer);
      delete ROOMS[c];
    }
  });
}, 60000).unref();

/* ============================================================
   语音合成 /api/tts
   ------------------------------------------------------------
   设计：在线 API 优先 + 服务端落盘缓存。
     1) 命中缓存（data/tts/<key>.mp3）→ 直接返回，零额度消耗、零延迟
     2) 未命中 → 调在线 API 合成，成功后立即写盘缓存，之后永久复用；
        真人录音（有道）失败时自动重试默认 TTS 音源，按实际音源缓存
     3) 所有音源都失败 → 返回 502，前端降级到本地预生成音频 / 系统 TTS

   为什么要服务端缓存：新单词、新例句随时可能出现，前端拿不到的文本
   走这个接口生成一次后就存下来，不会反复消耗免费额度。

   缓存键含文本 + 音源 + 音色 + 语速，任一变化即视为新条目。
   ============================================================ */
const TTS_SOURCES = {
  /* 有道 dictvoice：真人录音，免费免 key。长句会返回 500。 */
  youdao: { env: null, url: (t) => "https://dict.youdao.com/dictvoice?audio=" + encodeURIComponent(t) + "&type=2" },
  /* LibreTTS：Azure Neural 音色转接，免费免 key。 */
  libre: { env: null, url: (t, v) => "https://libretts.is-an.org/api/tts?t=" + encodeURIComponent(t) + "&v=" + encodeURIComponent(v || "en-US-AvaNeural") },
  /* 豆包语音合成：需 VOLC_APPID / VOLC_TOKEN。试用额度 20000 字符/半年。 */
  doubao: { env: "VOLC_APPID" }
};
const TTS_DEFAULT_VOICE = process.env.TTS_VOICE || "en-US-AvaNeural";
const TTS_DEFAULT_SOURCE = process.env.TTS_SOURCE || "libre";
const WORD_RE = /^[A-Za-z][A-Za-z'-]{0,28}$/;

function ttsKey(text, source, voice) {
  return crypto.createHash("sha1").update([source, voice, "1.0", text].join("\u0000")).digest("hex").slice(0, 16);
}

function httpsGetBuffer(url, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { "User-Agent": "Mozilla/5.0" } }, (res) => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error("HTTP " + res.statusCode)); }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks)));
    });
    req.setTimeout(timeout, () => { req.destroy(new Error("timeout")); });
    req.on("error", reject);
  });
}

function httpsPostJson(url, payload, headers = {}, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const data = Buffer.from(JSON.stringify(payload));
    const req = https.request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": data.length, "User-Agent": "Mozilla/5.0", ...headers }
    }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        if (res.statusCode !== 200) return reject(new Error("HTTP " + res.statusCode));
        resolve(buf);
      });
    });
    req.setTimeout(timeout, () => { req.destroy(new Error("timeout")); });
    req.on("error", reject);
    req.write(data); req.end();
  });
}

async function ttsSynthesize(text, source, voice) {
  if (source === "youdao") {
    const buf = await httpsGetBuffer(TTS_SOURCES.youdao.url(text), 20000);
    if (buf.length < 600) throw new Error("youdao audio too small");
    return buf;
  }
  if (source === "doubao") {
    const appid = process.env.VOLC_APPID, token = process.env.VOLC_TOKEN;
    if (!appid || !token) throw new Error("missing VOLC_APPID/VOLC_TOKEN");
    const raw = await httpsPostJson("https://openspeech.bytedance.com/api/v1/tts", {
      app: { appid, token, cluster: process.env.VOLC_CLUSTER || "volcano_tts" },
      user: { uid: "english-quest" },
      audio: { voice_type: voice, encoding: "mp3", speed_ratio: 1.0 },
      request: { reqid: crypto.randomUUID(), text, text_type: "plain", operation: "query" }
    }, { Authorization: "Bearer;" + token });
    const obj = JSON.parse(raw.toString("utf8"));
    if (!obj || obj.code !== 3000 || !obj.data) throw new Error("doubao: " + (obj && obj.message ? obj.message : "bad response"));
    return Buffer.from(obj.data, "base64");
  }
  const buf = await httpsGetBuffer(TTS_SOURCES.libre.url(text, voice), 40000);
  if (buf.length < 600) throw new Error("libre audio too small");
  return buf;
}

/* 有道真人录音失败（未收录的新词、语法干扰项等）时不要直接 502：
   自动重试默认 TTS 音源，兜底音频按兜底音源单独缓存，避免污染真人录音缓存。 */
async function synthesizeWithFallback(text, source, voice) {
  try {
    const buf = await ttsSynthesize(text, source, voice);
    return { buf, source, voice };
  } catch (e) {
    if (source !== "youdao") throw e;
    const fbSource = TTS_DEFAULT_SOURCE === "youdao" ? "libre" : TTS_DEFAULT_SOURCE;
    const fbVoice = TTS_DEFAULT_VOICE;
    const fbFile = path.join(TTS_DIR, ttsKey(text, fbSource, fbVoice) + ".mp3");
    if (fs.existsSync(fbFile)) {
      return { buf: fs.readFileSync(fbFile), source: fbSource, voice: fbVoice, cacheHit: true };
    }
    console.warn("[tts] 有道失败，改用兜底音源:", fbSource, text.slice(0, 40), e.message);
    const buf = await ttsSynthesize(text, fbSource, fbVoice);
    return { buf, source: fbSource, voice: fbVoice };
  }
}

async function handleTts(req, res, query) {
  const text = String(query.get("text") || "").trim();
  if (!text || text.length > 300) {
    return json(res, 400, { error: "bad_text", message: "text 需 1–300 字符" });
  }
  const isWord = WORD_RE.test(text);
  /* 单词优先走有道真人录音；句子走所选 TTS。allow=0 时跳过真人录音（用于句子）。 */
  const preferYoudao = isWord && query.get("youdao") !== "0";
  const source = preferYoudao ? "youdao" : (query.get("source") || TTS_DEFAULT_SOURCE);
  const voice = source === "youdao" ? "youdao-us" : (query.get("voice") || TTS_DEFAULT_VOICE);
  const key = ttsKey(text, source, voice);
  const file = path.join(TTS_DIR, key + ".mp3");

  /* 1) 命中缓存 */
  if (fs.existsSync(file)) {
    const buf = fs.readFileSync(file);
    res.writeHead(200, {
      "Content-Type": "audio/mpeg", "Content-Length": buf.length,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-TTS-Cache": "hit", "X-TTS-Source": source
    });
    return res.end(buf);
  }

  /* 2) 未命中 → 在线合成（有道失败自动降级），成功后按实际音源落盘 */
  try {
    const result = await synthesizeWithFallback(text, source, voice);
    const usedSource = result.source, usedVoice = result.voice;
    let cacheStatus = "miss";
    if (result.cacheHit) {
      cacheStatus = "hit";   // 兜底音源已有缓存，无需再请求在线 API
    } else {
      const usedFile = path.join(TTS_DIR, ttsKey(text, usedSource, usedVoice) + ".mp3");
      try { fs.mkdirSync(TTS_DIR, { recursive: true }); fs.writeFileSync(usedFile, result.buf); }
      catch (e) { console.error("[tts] 缓存写入失败（不影响本次返回）:", e.message); }
    }
    const buf = result.buf;
    res.writeHead(200, {
      "Content-Type": "audio/mpeg", "Content-Length": buf.length,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-TTS-Cache": cacheStatus, "X-TTS-Source": usedSource
    });
    return res.end(buf);
  } catch (e) {
    /* 3) 所有音源都失败 → 前端降级到本地预生成音频 / 系统 TTS */
    console.error("[tts] 合成失败:", source, text.slice(0, 40), e.message);
    return json(res, 502, { error: "tts_failed", message: String(e.message || e) });
  }
}

/* ============================================================
   API
   ============================================================ */
async function api(req, res, pathname, query) {
  const body = req.method === "POST" ? await readBody(req) : {};

  /* R54：🧩 拓展词库（grade=7）是并列的虚拟年级，按发起人 2026-12-09 拍板
     「仅单机练习」，不参与积分分片 / 双榜 / 对战。显式拒绝，避免 CONTENT.byId
     把它静默兜底成一年级、或产生第 7 个年级分片污染既有数据。 */
  if (body && +body.grade === (CONTENT.EXTRA_ID || 7)) {
    return json(res, 400, { error: "grade_offline_only",
                            message: "🧩 拓展词库仅单机练习，不参与排行榜与对战" });
  }

  if (pathname === "/api/tts" && req.method === "GET") {
    return handleTts(req, res, query);
  }

  if (pathname === "/api/health") {
    let deployedAt = "", versionTag = "";
    try {
      const info = JSON.parse(fs.readFileSync(path.join(ROOT, "deploy-info.json"), "utf8"));
      deployedAt = info.deployedAt || "";
      versionTag = info.tag || "";
    } catch (e) { /* 本地运行无部署戳，留空即可 */ }
    return json(res, 200, { ok: true, name: "英语冒险岛 · 在线版", version: 2,
                            contentVersion: CONTENT.contentVersion || null,
                            users: Object.keys(DB.users).length, rooms: Object.keys(ROOMS).length,
                            grades: CONTENT.GRADES.length, deployedAt: deployedAt, versionTag: versionTag });
  }

  /* ---- 用户 ---- */
  /* 登录：用户名=身份，密码=校验。新账号须带 4/6 位数字密码；老账号若未设密码可直接登录并引导补设。 */
  if (pathname === "/api/user/login" && req.method === "POST") {
    const retry = rateLimited(req, "user");
    if (retry) {
      res.setHeader("Retry-After", String(retry));
      return json(res, 429, { error: "rate_limited", message: "登录太频繁，请稍后再试" });
    }
    const username = normUsername(body.username);
    if (!usernameOK(username)) return json(res, 400, {
      error: "bad_username", message: "用户名需 2–16 位字母、数字、下划线或汉字"
    });
    const pass = body.pass;
    /* 先按用户名找账号：旧版迁移账号的 uid 不是哈希值，不能只按 uid 查 */
    let u = userByUsername(username), isNew = false;
    if (u && u.disabled) return json(res, 403, {
      error: "account_disabled", message: "该账号已被管理员停用，如有疑问请联系管理员"
    });
    if (!u) {
      if (!passOK(pass)) return json(res, 400, {
        error: "need_pass", message: "新账号请设置 4 位或 6 位数字密码"
      });
      let uid = uidForUsername(username), i = 2;
      while (DB.users[uid]) uid = uidForUsername(username + "#" + i++);
      u = makeUser(uid, { username: username, nick: username, avatar: body.avatar, grade: body.grade, pass: pass });
      DB.users[uid] = u; isNew = true;
    } else {
      if (u.passHash) {
        const v = passVerify(username, pass, u.passHash);
        if (!v.ok) return json(res, 403, {
          error: "bad_pass", message: "密码不对，请输入 4/6 位数字密码"
        });
        /* R81：老 sha256 账号验证通过即就地升级为 scrypt，用户无感 */
        if (v.legacy) u.passHash = passHash(username, pass);
      } else if (passOK(pass)) {
        /* 老账号首次带密码登录：顺势补设密码 */
        u.passHash = passHash(username, pass);
      }
      if (body.grade !== undefined) u.grade = CONTENT.byId(body.grade).id;
      /* 身份与资料解耦：登录不再用本地残留昵称覆盖服务端昵称，昵称只能通过 /api/user/update 改 */
    }
    refreshPeriods(u);
    const raw = newToken();
    u.sessionTokenHash = tokHash(raw);      /* 库里只存哈希 */
    delete u.sessionToken;                  /* 清掉旧版明文字段 */
    u.updatedAt = Date.now(); saveNow();
    res.setHeader("Set-Cookie", sessionCookie(raw));
    return json(res, 200, { user: publicUser(u), token: raw, isNew: isNew, needSetupPass: !u.passHash });
  }
  /* 本机免密：用户名 + 服务端下发的 token 匹配即登录；改密会使旧 token 失效 */
  if (pathname === "/api/user/session" && req.method === "POST") {
    const username = normUsername(body.username);
    const u = userByUsername(username);
    /* 按哈希比对；cookie eqtok 与 body.token 均可，旧明文在此就地迁移 */
    let raw = "";
    if (u) {
      for (const t of tokenCandidates(req, body)) {
        const cand = userByToken(t);
        if (cand && cand.uid === u.uid) { raw = t; break; }
      }
    }
    if (!u || !raw) return json(res, 401, {
      error: "bad_session", message: "登录状态已失效"
    });
    res.setHeader("Set-Cookie", sessionCookie(raw));
    refreshPeriods(u);
    return json(res, 200, { user: publicUser(u) });
  }
  /* 设置/修改密码：必须已登录（uid 存在），带新密码；若已有密码需验证旧密码 */
  if (pathname === "/api/user/setpass" && req.method === "POST") {
    const uid = clean(body.uid, 64);
    if (!uidOK(uid) || !DB.users[uid]) return json(res, 400, { error: "bad_uid" });
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const u = DB.users[uid];
    const next = body.pass;
    if (!passOK(next)) return json(res, 400, { error: "bad_pass", message: "密码需 4 位或 6 位数字" });
    if (u.passHash && !passVerify(u.username, body.oldPass, u.passHash).ok) return json(res, 403, {
      error: "bad_old_pass", message: "旧密码不对"
    });
    u.passHash = passHash(u.username, next);
    const raw = newToken();        // 改密后旧的免密 token 立即失效
    u.sessionTokenHash = tokHash(raw);
    delete u.sessionToken;
    u.updatedAt = Date.now(); saveNow();
    res.setHeader("Set-Cookie", sessionCookie(raw));
    return json(res, 200, { user: publicUser(u), token: raw, message: "密码已设置，请用新密码重新登录" });
  }
  /* 旧版设备仍用随机 uid 注册：首次访问时为其分配一个可用用户名，保留原有积分 */
  if (pathname === "/api/user/register" && req.method === "POST") {
    const uid = clean(body.uid, 64);
    if (!uidOK(uid)) return json(res, 400, { error: "bad_uid" });
    let u = DB.users[uid];
    let token = "";
    if (!u) {
      /* 首次注册仍按无密码用户名逻辑放行（H7 不可动）；同时下发会话 token，
         保证后面所有写接口都能带上 cookie。 */
      u = makeUser(uid, body); DB.users[uid] = u;
      token = newToken();
      u.sessionTokenHash = tokHash(token);
    } else {
      /* 已存在的 uid 是冒充入口：必须带匹配 token 才允许操作 */
      if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
      if (body.nick !== undefined) u.nick = clean(body.nick, 12) || u.nick;
      if (body.avatar !== undefined && AVATARS.indexOf(body.avatar) >= 0) u.avatar = body.avatar;
      if (body.grade !== undefined) u.grade = CONTENT.byId(body.grade).id;
      u.updatedAt = Date.now();
    }
    if (!u.username) {
      const requested = normUsername(body.username);
      let name = usernameOK(requested) && !userByUsername(requested) ? requested : "guest" + uid.slice(-6);
      let i = 2;
      while (userByUsername(name) && userByUsername(name).uid !== uid) name = "guest" + uid.slice(-6) + i++;
      u.username = name;
    }
    if (token) res.setHeader("Set-Cookie", sessionCookie(token));
    saveNow();
    return json(res, 200, { user: publicUser(u), token: token || undefined });
  }
  if (pathname === "/api/user/update" && req.method === "POST") {
    const uid = clean(body.uid, 64);
    if (!uidOK(uid) || !DB.users[uid]) return json(res, 400, { error: "bad_uid" });
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const u = getUser(uid);
    if (body.nick !== undefined) u.nick = clean(body.nick, 12) || u.nick;
    if (body.avatar !== undefined && AVATARS.indexOf(body.avatar) >= 0) u.avatar = body.avatar;
    if (body.grade !== undefined) {
      /* R47 缝隙加固：在房用户拒绝换年级（避免等待期改年级破坏房间一致性），改年级请先退房 */
      const g = CONTENT.byId(body.grade).id;
      const inRoom = roomOf(uid);
      if (inRoom && g !== inRoom.grade) return json(res, 409, { error: "grade_locked", message: "在房间里不能切换年级，请先退出房间再改" });
      u.grade = g;
    }
    u.updatedAt = Date.now(); saveNow();
    return json(res, 200, { user: publicUser(u) });
  }
  if (pathname === "/api/user" && req.method === "GET") {
    const uid = clean(query.get("uid"), 64);
    if (!uidOK(uid) || !DB.users[uid]) return json(res, 404, { error: "not_found" });
    return json(res, 200, { user: publicUser(getUser(uid)) });
  }

  /* ---- R68：管理员接口 ---- */
  if (pathname === "/api/admin/login" && req.method === "POST") {
    const retry = rateLimited(req, "admin");
    if (retry) {
      res.setHeader("Retry-After", String(retry));
      adminLog("rate_limited", "", { ip: req.socket && req.socket.remoteAddress });
      return json(res, 429, { error: "rate_limited", message: "管理员登录太频繁，请稍后再试" });
    }
    if (String(body.pass || "") !== ADMIN_PASS) {
      adminLog("login_fail", "", { ip: req.socket && req.socket.remoteAddress });
      return json(res, 403, { error: "bad_admin_pass", message: "管理员口令不正确" });
    }
    const token = adminNewToken();
    adminLog("login_ok", "");
    return json(res, 200, { ok: true, token: token });
  }
  if (pathname.indexOf("/api/admin/") === 0) {
    if (!isAdminReq(req, body)) {
      adminLog("denied", clean(body && body.uid, 64), { path: pathname });
      return json(res, 403, { error: "admin_only", message: "需要管理员权限" });
    }
    if (pathname === "/api/admin/users" && req.method === "GET") {
      const list = Object.keys(DB.users).map(k => {
        const u = DB.users[k], p = publicUser(u);
        return { uid: u.uid, username: u.username || "", nick: u.nick, avatar: u.avatar,
                 grade: u.grade, disabled: !!u.disabled,
                 totalScore: p.totalScore, allScore: p.allScore,
                 plays: p.plays, wins: p.wins, battles: p.battles };
      }).sort((a, b) => b.allScore - a.allScore || a.nick.localeCompare(b.nick));
      return json(res, 200, { total: list.length, users: list });
    }
    const target = clean(body && body.uid, 64);
    const u = DB.users[target];
    if (pathname === "/api/admin/reset-score" && req.method === "POST") {
      if (!uidOK(target) || !u) return json(res, 404, { error: "not_found", message: "账号不存在" });
      if (body.confirm !== true) return json(res, 400, { error: "need_confirm", message: "缺少二次确认参数" });
      /* R47：清零覆盖全部分片 + 顶层遗留字段，避免迁移/旧代码把分数读回来 */
      const m = u.scoresByGrade || {};
      Object.keys(m).forEach(k => {
        const s = m[k];
        s.total = 0; s.week = 0; s.month = 0; s.day = 0; s.best = 0;
      });
      u.scoresByGrade = m;
      u.totalScore = 0; u.weekScore = 0; u.monthScore = 0; u.dayScore = 0; u.best = 0;
      u.updatedAt = Date.now(); saveNow();
      adminLog("reset_score", target, { by: "admin" });
      return json(res, 200, { ok: true, user: publicUser(u) });
    }
    if (pathname === "/api/admin/delete-user" && req.method === "POST") {
      if (!uidOK(target) || !u) return json(res, 404, { error: "not_found", message: "账号不存在" });
      if (body.confirm !== true) return json(res, 400, { error: "need_confirm", message: "缺少二次确认参数" });
      /* 软删：保留资料与积分供恢复，仅禁用登录并清会话 */
      u.disabled = true;
      delete u.sessionTokenHash; delete u.sessionToken;
      u.updatedAt = Date.now(); saveNow();
      adminLog("delete_user", target, { by: "admin" });
      return json(res, 200, { ok: true, uid: target });
    }
    if (pathname === "/api/admin/purge-user" && req.method === "POST") {
      if (!uidOK(target) || !u) return json(res, 404, { error: "not_found", message: "账号不存在" });
      if (body.confirm !== true) return json(res, 400, { error: "need_confirm", message: "缺少二次确认参数" });
      /* R88：不可逆彻底删除——先离房清 SSE，再从 DB 抹除，最后写操作日志留痕 */
      const rm = roomOf(target);
      if (rm) leaveRoom(target, rm.code, false);
      const info = { username: u.username || "", nick: u.nick, grade: u.grade };
      delete DB.users[target];
      saveNow();
      adminLog("purge_user", target, Object.assign({ by: "admin" }, info));
      return json(res, 200, { ok: true, uid: target });
    }
  }

  /* ---- 积分上报 ---- */
  if (pathname === "/api/score" && req.method === "POST") {
    const uid = clean(body.uid, 64);
    if (!uidOK(uid) || !DB.users[uid]) return json(res, 400, { error: "bad_uid" });
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const u = getUser(uid);
    const grade = CONTENT.byId(body.grade).id;
    /* 双轨兼容：带 details 时服务端逐题复算；不带 details 时完整保留旧的
       自报分支（前端禁改，旧格式必须继续可用；clamp 0..50000 与 2.5s 限频不变）。 */
    let score, total, correct;
    const details = Array.isArray(body.details) ? body.details.slice(0, 30) : null;
    if (details && details.length) {
      const r = rules.recomputeScore(details);
      score = clamp(r.score, 0, 50000);
      correct = r.correct; total = r.total;
    } else {
      score = clamp(Math.round(Number(body.score) || 0), 0, 50000);
      total = clamp(Math.round(Number(body.total) || 0), 1, 30);
      correct = clamp(Math.round(Number(body.correct) || 0), 0, total);
    }
    if (Date.now() - (u.lastReportAt || 0) < 2500) return json(res, 429, { error: "too_fast" });
    /* R47 缝隙加固：在房用户不允许换年级上报（与 /api/user/update 同口径） */
    const inRoom = roomOf(uid);
    if (inRoom && grade !== inRoom.grade) return json(res, 409, { error: "grade_locked", message: "对战中不能切换年级上报，请先退出房间" });
    u.lastReportAt = Date.now();
    u.plays++; u.correct += correct; u.answered += total;   // 全局统计照旧
    u.best = Math.max(u.best, score);
    u.grade = grade;
    /* R47：积分与对局统计写入上报年级分片，换年级刷分不再互相污染 */
    const s = gradeShard(u, grade);
    s.plays++; s.correct += correct; s.answered += total;
    s.best = Math.max(s.best, score);
    addScore(u, score, grade);
    saveNow();
    return json(res, 200, { user: publicUser(u), gained: score });
  }

  /* ---- 排行榜：双榜（R48）+ 四周期（日/周/月/总） ----
     board=grade：年级榜——每人的「当前年级」分片积分，按该积分排序；
     board=total：总分榜——各年级分片之和，按总积分排序。缺省 total 兼容旧调用。 */
  if (pathname === "/api/leaderboard" && req.method === "GET") {
    const grade = clamp(Number(query.get("grade")) || 0, 0, 6);
    const p = query.get("period");
    const period = ["day", "week", "month", "total"].indexOf(p) >= 0 ? p : "total";
    const board = query.get("board") === "grade" ? "grade" : "total";
    const uid = clean(query.get("uid"), 64);
    const shardScore = (s) => {
      if (!s) return 0;
      if (period === "day") return s.dayKey === dayKey(Date.now()) ? (s.day || 0) : 0;
      if (period === "week") return s.weekKey === nowWeek() ? (s.week || 0) : 0;
      if (period === "month") return s.monthKey === monthKey(Date.now()) ? (s.month || 0) : 0;
      return s.total || 0;
    };
    const scoreOf = u => {
      if (board === "grade") return shardScore(u.scoresByGrade && u.scoresByGrade[u.grade]);
      let t = 0; const m = u.scoresByGrade || {};
      Object.keys(m).forEach(k => { t += shardScore(m[k]); });
      return t;
    };
    /* 评审修复：排行榜读用户必须走 getUser() 触发老数据一次性迁移，
       否则部署后从未再登录的老用户在两榜上都显示 0 分 */
    /* R88：停用账号（软删）从双榜、四周期与 me 全部剔除，不再占榜位 */
    let all = Object.keys(DB.users).filter(k => !DB.users[k].disabled).map(k => {
      const u = getUser(k);
      return { uid: u.uid, username: u.username || "", nick: u.nick, label: displayName(u),
               avatar: u.avatar, grade: u.grade, score: scoreOf(u),
               wins: u.wins, battles: u.battles, plays: u.plays };
    });
    if (grade) all = all.filter(x => x.grade === grade);
    all.sort((a, b) => b.score - a.score || b.wins - a.wins || a.nick.localeCompare(b.nick));
    const list = all.slice(0, 30).map((x, i) => Object.assign({ rank: i + 1 }, x));
    let me = null;
    if (uid && DB.users[uid] && !DB.users[uid].disabled) {
      const idx = all.findIndex(x => x.uid === uid);
      const u = getUser(uid);
      me = { rank: idx >= 0 ? idx + 1 : 0, uid, username: u.username || "", nick: u.nick,
             label: displayName(u), avatar: u.avatar, grade: u.grade, score: scoreOf(u),
             wins: u.wins, battles: u.battles, plays: u.plays };
    }
    return json(res, 200, { grade, period, board, total: all.length, list, me });
  }

  /* ---- 房间 ---- */
  if (pathname === "/api/rooms" && req.method === "GET") {
    const uid = clean(query.get("uid"), 64);
    const list = Object.keys(ROOMS).map(c => ROOMS[c])
      .filter(r => r.state === "waiting" && r.players.length < 2)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(roomBrief);
    return json(res, 200, { rooms: list, mine: uid ? (roomOf(uid) ? roomOf(uid).code : null) : null });
  }
  if (pathname === "/api/room/create" && req.method === "POST") {
    const uid = clean(body.uid, 64);
    if (!uidOK(uid) || !DB.users[uid]) return json(res, 400, { error: "bad_uid" });
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const old = roomOf(uid); if (old) leaveRoom(uid, old.code, true);
    const grade = CONTENT.byId(body.grade || getUser(uid).grade).id;
    const code = newCode();
    ROOMS[code] = {
      code, grade, host: uid, players: [uid], state: "waiting",
      questions: [], qi: 0, answers: {}, scores: {}, correct: {},
      /* R49：准备制开局——players/ready 都是集合实现，ROOM_CAP 提上限即兼容 3-4 人 */
      ready: {}, sse: {}, createdAt: Date.now(), timer: null
    };
    getUser(uid).grade = grade; saveDB();
    return json(res, 200, { code, room: roomBrief(ROOMS[code]) });
  }
  if (pathname === "/api/room/join" && req.method === "POST") {
    const uid = clean(body.uid, 64), code = clean(body.code, 8).toUpperCase();
    if (!uidOK(uid) || !DB.users[uid]) return json(res, 400, { error: "bad_uid" });
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const r = ROOMS[code];
    if (!r) return json(res, 404, { error: "no_room", message: "房间不存在或已结束" });
    if (r.state !== "waiting") return json(res, 409, { error: "started", message: "这局已经开始了" });
    if (r.players.length >= ROOM_CAP) return json(res, 409, { error: "full", message: "房间已满" });
    if (r.players.indexOf(uid) >= 0) return json(res, 200, { code, room: roomBrief(r) });
    const myGrade = getUser(uid).grade;
    if (myGrade !== r.grade) return json(res, 409, {
      error: "grade_mismatch",
      message: "房间是 " + CONTENT.byId(r.grade).name + "，请先把年级切换成一致再对战"
    });
    const old = roomOf(uid); if (old) leaveRoom(uid, old.code, true);
    r.players.push(uid);
    /* R49：进房不再自动开局——双方各自点「准备好」才开赛 */
    if (!r.ready) r.ready = {};   // 兼容部署间隙的旧房间对象
    r.ready[uid] = false;
    /* 评审修复：snapshot 的 you/opponent 按收件人算，broadcast 群发同一份 payload 会让
       房主收到 opponent=自己——改为逐收件人各发各的快照 */
    r.players.forEach(p => { if (r.sse[p]) writeSSE(r.sse[p], snapshot(r, p)); });
    return json(res, 200, { code, room: roomBrief(r) });
  }
  /* R49：准备/取消准备。幂等：body.ready 缺省视为置 true */
  if (pathname === "/api/room/ready" && req.method === "POST") {
    const uid = clean(body.uid, 64), code = clean(body.code, 8).toUpperCase();
    if (!uidOK(uid) || !DB.users[uid]) return json(res, 400, { error: "bad_uid" });
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const r = ROOMS[code];
    if (!r || r.players.indexOf(uid) < 0) return json(res, 404, { error: "not_in_room" });
    if (r.state !== "waiting") return json(res, 409, { error: "started", message: "这局已经开始了" });
    r.ready[uid] = body.ready === undefined ? true : !!body.ready;
    r.players.forEach(p => { if (r.sse[p]) writeSSE(r.sse[p], snapshot(r, p)); });
    /* 全员到齐且全部准备 → 开局（ROOM_CAP 内 every 判定，天然兼容 3-4 人） */
    if (r.players.length >= 2 && r.players.every(p => r.ready[p])) startBattle(r);
    return json(res, 200, { ok: true, ready: r.ready[uid] });
  }
  if (pathname === "/api/room/leave" && req.method === "POST") {
    const uid = clean(body.uid, 64), code = clean(body.code, 8).toUpperCase();
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    leaveRoom(uid, code, false);
    return json(res, 200, { ok: true });
  }

  /* ---- SSE 事件流 ---- */
  if (pathname === "/api/room/stream" && req.method === "GET") {
    const code = clean(query.get("code"), 8).toUpperCase();
    /* 身份只认 cookie/token 反查得到的 uid，不再信任 query 里的 uid */
    const uid = uidFromToken(req, null);
    if (!uid) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const r = ROOMS[code];
    if (!r || r.players.indexOf(uid) < 0) return json(res, 404, { error: "not_in_room" });
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.write(": connected\n\n");
    r.sse[uid] = res;
    writeSSE(res, snapshot(r, uid));
    const ping = setInterval(() => { try { res.write(": ping\n\n"); } catch (e) {} }, 20000);
    req.on("close", () => {
      clearInterval(ping);
      if (r.sse[uid] === res) delete r.sse[uid];
      /* R49：等待态断线直接退房（避免对手干等一个永远不准备的位子）并广播快照 */
      if (r.state === "waiting" && r.players.indexOf(uid) >= 0) { leaveRoom(uid, r.code, false); return; }
      /* 对战中断线：给 20 秒重连窗口，之后判对手胜 */
      if (r.state === "playing") {
        setTimeout(() => {
          if (r.state === "playing" && !r.sse[uid] && r.players.indexOf(uid) >= 0) {
            broadcast(r, { type: "opleft", who: briefPlayer(uid) });
            leaveRoom(uid, r.code, true);
          }
        }, 20000).unref();
      }
    });
    return;
  }

  /* ---- 对战答题 ---- */
  if (pathname === "/api/battle/answer" && req.method === "POST") {
    const uid = clean(body.uid, 64), code = clean(body.code, 8).toUpperCase();
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const r = ROOMS[code];
    if (!r || r.state !== "playing" || r.players.indexOf(uid) < 0) return json(res, 409, { error: "not_playing" });
    const qi = Math.round(Number(body.qi));
    if (qi !== r.qi) return json(res, 409, { error: "stale_question" });
    if (!r.answers[qi]) r.answers[qi] = {};
    if (r.answers[qi][uid]) return json(res, 200, { ok: true, duplicate: true });
    const q = r.questions[qi];
    if (!q) return json(res, 409, { error: "no_question" });
    const choice = clamp(Math.round(Number(body.choice)), -1, q.options.length - 1);
    const ms = clamp(Math.round(Number(body.ms) || 0), 0, Q_TIMEOUT);
    const ok = choice === q.a;
    const score = battle.battleScore(ok, ms, Q_TIMEOUT);   /* 公式仍在服务端执行 */
    r.answers[qi][uid] = { choice, ok, score, ms };
    r.scores[uid] = (r.scores[uid] || 0) + score;
    if (ok) r.correct[uid] = (r.correct[uid] || 0) + 1;
    json(res, 200, { ok: true, correct: ok, gained: score, answer: q.a, tip: q.tip });
    broadcast(r, progressPayload(r));
    const both = r.players.every(u => r.answers[qi] && r.answers[qi][u]);
    if (both) setTimeout(() => advance(r, false), 650);
    return;
  }

  /* ---- R50 对讲 + R73 修订：等待房间与对战答题页都开放「按住发言」——录音 base64 经 SSE 房间广播中继到其他玩家终端播放。
     半双工（按住→松手→对方整段播放），零依赖复用 SSE 下行 + POST 上行；
     限长（≤48KB base64 ≈ 6s opus）、限频（1.5s/段）、限次（60 段/局）防滥用；
     R73 修订：发起人确认对战中也保留对讲，只在 waiting / playing 房内态开放，离房 / 结算后关闭；
     广播时排除发送者自己（不回放）。 ---- */
  if (pathname === "/api/battle/voice" && req.method === "POST") {
    const uid = clean(body.uid, 64), code = clean(body.code, 8).toUpperCase();
    if (!authUid(req, body)) return json(res, 401, { error: "unauthorized", message: "登录状态已失效，请重新登录" });
    const r = ROOMS[code];
    if (!r || (r.state !== "waiting" && r.state !== "playing") || r.players.indexOf(uid) < 0)
      return json(res, 409, { error: "not_in_room", message: "对讲只在房间内开放，离开房间后无法发言" });
    const audio = typeof body.audio === "string" ? body.audio : "";
    if (!audio || audio.length > 48000) return json(res, 413, { error: "too_big", message: "语音太长，按住别超过 6 秒" });
    const now = Date.now();
    if (!r.lastVoiceAt) r.lastVoiceAt = {};
    if (now - (r.lastVoiceAt[uid] || 0) < 1500) return json(res, 429, { error: "too_fast", message: "说得太快啦，歇一下再按" });
    r.lastVoiceAt[uid] = now;
    if (!r.voiceCount) r.voiceCount = {};
    r.voiceCount[uid] = (r.voiceCount[uid] || 0) + 1;
    if (r.voiceCount[uid] > 60) return json(res, 429, { error: "voice_limit", message: "本局发言次数已达上限" });
    const u = DB.users[uid];
    broadcast(r, {
      type: "voice", uid,
      label: u ? displayName(u) : "玩家", avatar: u ? u.avatar : "🙂",
      audio, mime: body.mime === "audio/mp4" ? "audio/mp4" : "audio/webm"
    }, uid);
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { error: "not_found" });
}

/* ---------------- 服务器 ---------------- */
const server = http.createServer((req, res) => {
  const origin = corsOrigin(req);
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  let u;
  try { u = new URL(req.url, "http://localhost"); } catch (e) { res.writeHead(400); res.end(); return; }
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
                         "Access-Control-Allow-Headers": "Content-Type" });
    res.end(); return;
  }
  if (u.pathname.startsWith("/api/")) {
    api(req, res, u.pathname, u.searchParams).catch(e => {
      console.error("[api]", u.pathname, e.message);
      if (!res.headersSent) json(res, 400, { error: "bad_request", message: e.message });
    });
    return;
  }
  serveStatic(req, res, u.pathname);
});

/* 仅作为可执行入口时监听；被 require 加载（测试 / 工具）时保持纯函数可用 */
if (require.main === module) {
  server.listen(PORT, "0.0.0.0", () => {
    console.log("英语冒险岛 · 在线版  ->  http://0.0.0.0:" + PORT);
    console.log("用户数:", Object.keys(DB.users).length, " 年级数:", CONTENT.GRADES.length);
  });
}

/* 供 Node 侧纯函数测试使用（weekKey 跨年等） */
module.exports = { weekKey, monthKey, dayKey, clamp, clean, passOK, uidOK, usernameOK, normUsername };
