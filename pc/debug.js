/* ============================================================
   英语冒险岛 · PC 调试增强（Win11 / Edge / Chrome）
   仅在 pc/index.html 中加载；build-tv.py 生成电视版时不会内联。
   提供：调试面板、事件日志、window.EQ 控制台 API、函数级调用追踪。
   ============================================================ */
(function () {
  "use strict";
  // 调试面板 HTML 排在本脚本之后，需等 DOM 解析完成再启动
  function boot() {
  const panel = document.getElementById("eq-debug");
  if (!panel) return;                       // 电视单文件版无此节点，整段逻辑自动失效

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const logs = [];

  function log(msg) {
    const t = new Date().toLocaleTimeString("zh-CN", { hour12: false });
    logs.push("[" + t + "] " + msg);
    if (logs.length > 120) logs.shift();
    const el = $("#dbg-log");
    if (el) { el.textContent = logs.join("\n"); el.scrollTop = el.scrollHeight; }
  }

  function snapshot() {
    const s = (typeof state !== "undefined") ? state : {};
    let asr = "文字模拟";
    if (window.AndroidApp) asr = "Android 原生识别";
    else if (window.SpeechRecognition || window.webkitSpeechRecognition) asr = "浏览器 Web Speech";
    const m = (typeof memSummary === "function") ? memSummary() : {};
    return {
      屏幕: s.screen, 玩法: s.mode, 年级: (typeof gradeName === "function") ? gradeName() : "-",
      难度: s.level, 本年级词数: (typeof gradeWords === "function") ? gradeWords().length : "-",
      题号: (s.qi || 0) + 1 + " / " + (s.total || 10),
      当前题: s.q ? (Array.isArray(s.q) ? s.q[0] : s.q.q) : "-",
      题目标签: s.qi !== undefined && s.tags ? s.tags[s.qi] : "-",
      得分: s.score, 连击: s.combo, 生命: s.lives, 答对: s.correct,
      智能出题: s.smart, 复习局: s.review,
      焦点序号: (typeof focusIdx !== "undefined") ? focusIdx : "-",
      记忆已学: m.learned, 记忆待复习: m.pending, 记忆易错: m.weak, 记忆已掌握: m.mastered,
      虚拟时钟偏移分: (typeof MEM !== "undefined") ? Math.round(MEM.clockOffset() / 60000) : "-",
      发音源: s.voiceSrc, 在线真人可用: s.onlineOK, 在线已降级: s.onlineFailed,
      语速: s.slow ? "慢速" : "正常", 语音输入: s.asrMode,
      音效: s.sound, 朗读: s.voice, 锁定: s.locked,
      学堂板块: (typeof LEARN !== "undefined") ? ["单词场景","语法小课堂","常用句型"][LEARN.state.tab] : "-",
      学堂场景: (typeof LEARN !== "undefined" && LEARN.state.scene) || "-",
      学堂已学词: (typeof LEARN !== "undefined") ? LEARN.stats().learned : "-",
      刚学词专项: (s.focusWords || []).length,
      在线服务: (window.NET && NET.ready) ? "已连接" : "离线单机",
      我的昵称: (window.NET && NET.user) ? NET.user.nick : "-",
      我的积分: (window.NET && NET.user) ? NET.user.totalScore : "-",
      对战房间: (window.NET && NET.room) ? NET.room.code : "-",
      屏幕方向: innerWidth >= innerHeight ? "横屏" : "竖屏",
      视口: innerWidth + "×" + innerHeight,
      触屏设备: document.body.classList.contains("touch"),
      识别通道: asr, 页面协议: location.protocol,
      浏览器: navigator.userAgent.match(/(Edg|Chrome|Firefox)\/[\d.]+/) || navigator.userAgent.slice(0, 40)
    };
  }
  function memRefresh() {
    const el = $("#dbg-memstate");
    if (!el || typeof MEM === "undefined" || typeof memSummary !== "function") return;
    const m = memSummary();
    el.textContent = JSON.stringify({
      虚拟时钟偏移: Math.round(MEM.clockOffset() / 60000) + " 分钟",
      已学: m.learned, 待复习: m.pending, 易错: m.weak, 已掌握: m.mastered,
      历史正确率: m.accuracy + "%", 平均记忆强度: m.avgStrength + "%",
      各等级词数: m.byStage,
      到期词: MEM.dueKeys(state.memory, MEM.now(), 8)
    }, null, 2);
  }
  function refresh() {
    const el = $("#dbg-state");
    if (el) el.textContent = JSON.stringify(snapshot(), null, 2);
    memRefresh();
  }

  /* ---- 控制台 API：F12 里直接输 EQ 查看 ---- */
  window.EQ = {
    get state() { return state; },
    get logs() { return logs.slice(); },
    version: "2.0-pc-online",
    key: k => window.handleKey(k),
    voice: t => window.__voiceResult(Array.isArray(t) ? t : [t]),
    status: s => window.__voiceStatus(s),
    start: (...a) => window.startGame(...a),
    next: () => window.nextQuestion(),
    finish: () => window.finish(),
    speak: (t, o) => window.speak(t, o),
    mode: m => { state.mode = m; renderHome(); log("切换玩法 → " + m); refresh(); },
    grade: g => {
      state.grade = +g; state.level = gradeLevel(); saveSettings(); renderHome();
      log("切换年级 → " + gradeName()); refresh();
      if (window.NET && NET.ready) NET.setGrade(state.grade);
    },
    level: l => { state.grade = Math.max(1, Math.min(6, (+l || 0) * 2 + 1)); state.level = gradeLevel(); saveSettings(); renderHome(); log("难度→年级 " + gradeName()); refresh(); },
    screen: n => window.showScreen(n),
    /* 联网调试 */
    net: () => window.NET ? { ready: NET.ready, user: NET.user, uid: NET.uid, room: NET.room } : null,
    lobby: () => { if (window.NET) NET.openLobby(); refresh(); },
    rank: () => { if (window.NET) NET.openRank(); refresh(); },
    profile: () => { if (window.NET) NET.openProfile(); refresh(); },
    /* 记忆 / 艾宾浩斯调试 API */
    mem: () => state.memory,
    memSummary: () => memSummary(),
    due: n => MEM.dueKeys(state.memory, MEM.now(), n || 20),
    travel: min => { const t = MEM.travel(min); log("时间旅行 +" + min + " 分钟"); refresh(); return t; },
    resetClock: () => { MEM.resetClock(); refresh(); },
    memGrade: (w, ok) => { const r = recordAnswer(w, ok); log("模拟作答 " + w + " " + (ok ? "对" : "错") + " → " + r.due); refresh(); return r; },
    memReset: () => { state.memory = {}; saveMemory(); renderMemory(); refresh(); log("记忆档案已清空"); },
    memory: () => { renderMemory(); window.showScreen("memory", "#mem-review"); refresh(); },
    /* 单词学堂 / 先学后玩调试 API */
    learn: () => { LEARN.open(); log("打开单词学堂"); refresh(); },
    learnScene: id => {
      const g = CONTENT.GRADES.find(x => x.scenes.indexOf(id) >= 0);
      if (g) { state.grade = g.id; state.level = g.level; saveSettings(); }
      LEARN.open(); LEARN.openScene(id);
      log("打开场景 → " + id + "（" + gradeName() + "）"); refresh();
    },
    learnTab: t => { LEARN.open(); LEARN.tab(+t); log("学堂板块 → " + t); refresh(); },
    learnPractice: m => { LEARN.practice(m); log("开始练习 → " + m); refresh(); },
    learnAll: () => { const s = LEARN.markAll(); log("全部场景标记已学 → " + s.learned + " 词"); refresh(); return s; },
    learnReset: () => { LEARN.reset(); log("学习进度已清空"); refresh(); },
    focus: () => state.focusWords,
    snapshot, refresh, log,
    reset: () => { try { localStorage.clear(); } catch (e) {} location.reload(); }
  };

  /* ---- 函数级调用追踪：把关键函数包一层写日志 ---- */
  const TRACE = ["startGame", "makeDeck", "makeTextDeck", "renderQuestion", "renderTextQuestion",
                 "answer", "answerText", "onCorrect", "onWrong",
                 "recordAnswer", "requeueWord", "renderMemory", "activate", "handleKey",
                 "handleVoiceResult", "speak", "finish", "showScreen", "nextQuestion",
                 "setFocusWords", "clearFocus", "toggleRotate"];
  TRACE.forEach(name => {
    const orig = window[name];
    if (typeof orig !== "function") return;
    window[name] = function () {
      const args = Array.from(arguments).map(a => typeof a === "object" ? "{…}" : String(a)).join(", ");
      log(name + "(" + args + ")");
      const r = orig.apply(this, arguments);
      refresh();                       // 每次调用后实时刷新状态快照
      return r;
    };
  });
  window.__remoteKey = window.handleKey;   // 原生遥控器按键也纳入日志
  window.__voiceResult = window.handleVoiceResult;
  window.__voiceStatus = window.handleVoiceStatus;

  /* ---- 面板开关 ---- */
  function toggle(force) {
    const show = (force === undefined) ? panel.hasAttribute("hidden") : force;
    if (show) { panel.removeAttribute("hidden"); refresh(); }
    else panel.setAttribute("hidden", "");
  }
  $("#dbg-toggle").addEventListener("click", () => toggle());
  $("#dbg-close").addEventListener("click", () => toggle(false));
  addEventListener("keydown", e => {
    if (e.key === "F2") { e.preventDefault(); e.stopPropagation(); toggle(); }
  }, true);

  /* ---- 模拟遥控器 ---- */
  $$("#dbg-keys button").forEach(b => b.addEventListener("click", () => {
    window.handleKey(b.dataset.k); refresh();
  }));

  /* ---- 模拟语音识别 ---- */
  function submitVoice() {
    const v = $("#dbg-voice").value.trim();
    if (v) { window.__voiceResult([v]); $("#dbg-voice").value = ""; log("模拟识别结果: " + v); }
    refresh();
  }
  $("#dbg-voice-go").addEventListener("click", submitVoice);
  $("#dbg-voice").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); submitVoice(); } });
  $("#dbg-voice-right").addEventListener("click", () => {
    if (!state.q) { log("请先开局"); return; }
    window.__voiceResult([state.q[0]]); log("模拟正确识别: " + state.q[0]); refresh();
  });
  $("#dbg-voice-wrong").addEventListener("click", () => {
    window.__voiceResult(["completely-wrong"]); log("模拟错误识别"); refresh();
  });
  $$("#eq-debug [data-s]").forEach(b => b.addEventListener("click", () => {
    window.__voiceStatus(b.dataset.s); log("模拟状态: " + b.dataset.s); refresh();
  }));

  /* ---- 快捷跳转 ---- */
  $("#dbg-start").addEventListener("click", () => {
    state.mode = $("#dbg-mode").value;
    state.grade = +$("#dbg-level").value || 1; state.level = gradeLevel(); saveSettings();
    renderHome(); window.startGame(false); refresh();
  });
  $("#dbg-next").addEventListener("click", () => { window.nextQuestion(); refresh(); });
  $("#dbg-result").addEventListener("click", () => { window.finish(); refresh(); });
  $("#dbg-src").addEventListener("click", () => {
    const o = ["auto", "online", "system"];
    state.voiceSrc = o[(o.indexOf(state.voiceSrc) + 1) % o.length];
    state.onlineFailed = false; saveSettings(); renderSettings();
    log("发音源 → " + state.voiceSrc); refresh();
  });
  $("#dbg-reset").addEventListener("click", () => window.EQ.reset());
  $("#dbg-lobby").addEventListener("click", () => window.EQ.lobby());
  $("#dbg-rank").addEventListener("click", () => window.EQ.rank());
  $("#dbg-profile").addEventListener("click", () => window.EQ.profile());
  $("#dbg-learn").addEventListener("click", () => window.EQ.learn());
  $("#dbg-learn-all").addEventListener("click", () => { window.EQ.learnAll(); if (state.screen === "learn") LEARN.drawHome(); });
  $("#dbg-refresh").addEventListener("click", refresh);
  $("#dbg-clearlog").addEventListener("click", () => { logs.length = 0; $("#dbg-log").textContent = ""; });

  /* ---- 艾宾浩斯记忆 / 时间旅行 ---- */
  $$("#eq-debug [data-t]").forEach(b => b.addEventListener("click", () => {
    const min = +b.dataset.t;
    window.EQ.travel(min);
    log("时钟 +" + min + " 分钟 → 待复习 " + memSummary().pending + " 词");
    if (state.screen === "memory") renderMemory();
    refresh();
  }));
  $("#dbg-clock0").addEventListener("click", () => {
    window.EQ.resetClock(); log("虚拟时钟归零");
    if (state.screen === "memory") renderMemory();
    refresh();
  });
  $("#dbg-memwrong").addEventListener("click", () => {
    if (!state.q) { log("请先开局，再制造答错"); return; }
    const w = state.q[0];
    window.onWrong(false, -1);
    log("制造答错: " + w + " · 等级归零 · 已插入本局重出队列");
    refresh();
  });
  $("#dbg-memclear").addEventListener("click", () => window.EQ.memReset());
  $("#dbg-memrefresh").addEventListener("click", () => { refresh(); log("记忆快照已刷新"); });
  $("#dbg-mem").addEventListener("click", () => window.EQ.memory());

  /* ---- 全局错误也写进日志，方便排查 ---- */
  addEventListener("error", e => log("⚠ ERROR: " + e.message));
  addEventListener("unhandledrejection", e => log("⚠ REJECTION: " + e.reason));

  $("#dbg-mode").value = state.mode;
  $("#dbg-level").value = String(state.grade);
  refresh();
  log("调试面板就绪 · " + window.EQ.version + " · " + location.protocol);
  console.info("%c[English Quest] PC 调试版已就绪", "color:#4ff0d0;font-weight:bold",
               "→ 控制台输入 EQ 查看 API，按 F2 开关调试面板");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
