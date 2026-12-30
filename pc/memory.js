/* ============================================================
   英语冒险岛 · 艾宾浩斯记忆调度器 (memory.js)
   ------------------------------------------------------------
   纯逻辑模块：只接收「单词表 + 记忆档案库」，不触碰 DOM / UI。
   PC 调试版与电视单文件版共用；build-tv.py 会把它内联在 game.js 之前。

   核心规则（Ebbinghaus 遗忘曲线）：
     答对 → 记忆等级 +1，下次复习时间按阶梯拉长
     答错 → 记忆等级归零，5 分钟后必须重练，并进入易错词优先队列
     出题 → 易错词 > 已到期复习词 > 新词 > 巩固词
     间隔 → 5分 / 30分 / 12时 / 1天 / 2天 / 4天 / 7天 / 15天 / 30天
   所有时间统一走 MEM.now()，因此调试面板可以「时间旅行」快进验证。
   ============================================================ */
var MEM = (function () {
  "use strict";

  var MIN = 60000, DAY = 86400000;
  var INTERVALS = [5, 30, 720, 1440, 2880, 5760, 10080, 21600, 43200]; // 分钟
  var LABELS = ["5 分钟", "30 分钟", "12 小时", "1 天", "2 天", "4 天", "7 天", "15 天", "30 天"];
  var MAX = INTERVALS.length - 1;
  var TAGS = {
    weak:  { text: "🔁 易错重练", cls: "weak" },
    due:   { text: "⏰ 到期复习", cls: "due" },
    fresh: { text: "✨ 新词初学", cls: "fresh" },
    again: { text: "↩️ 本局重出", cls: "again" },
    rest:  { text: "📗 巩固练习", cls: "rest" },
    extra: { text: "📗 巩固练习", cls: "rest" }
  };

  /* 调试时钟：偏移只存在于本次会话，刷新页面即归零，不污染真实存档 */
  var offset = 0;
  function now() { return Date.now() + offset; }
  function clockOffset() { return offset; }
  function travel(minutes) { offset += minutes * MIN; return now(); }
  function resetClock() { offset = 0; return now(); }

  function blank() { return { s: -1, due: 0, last: 0, ok: 0, bad: 0, streak: 0, seen: 0 }; }
  function rec(db, w) { return db[w] || blank(); }
  function stageLabel(s) { return LABELS[Math.max(0, Math.min(MAX, s))] || "未学习"; }
  function tagInfo(t) { return TAGS[t] || TAGS.rest; }

  function isDue(r, t) { return r.seen > 0 && r.due <= (t === undefined ? now() : t); }
  function isWeak(r) { return r.seen > 0 && r.bad > 0 && r.s <= 1; }
  function isMastered(r) { return r.seen > 0 && r.s >= 6; }
  function strength(r) { return r.seen ? (Math.max(0, r.s) + 1) / INTERVALS.length : 0; }

  /* 一次作答 → 更新记忆档案。返回新档案，调用方负责持久化 */
  function grade(db, w, correct, t) {
    t = (t === undefined) ? now() : t;
    var r = Object.assign(blank(), db[w] || {});
    r.seen += 1;
    r.last = t;
    if (correct) {
      r.ok += 1; r.streak += 1;
      r.s = Math.min(Math.max(r.s, -1) + 1, MAX);
      r.due = t + INTERVALS[r.s] * MIN;
    } else {
      r.bad += 1; r.streak = 0;
      r.s = 0;                                  // 遗忘曲线归零
      r.due = t + INTERVALS[0] * MIN;           // 5 分钟后强制重练
    }
    db[w] = r;
    return r;
  }

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /* 智能出题：按记忆状态分桶排序，返回 {words, tags} 两个等长数组 */
  function select(db, pool, count, t) {
    t = (t === undefined) ? now() : t;
    var weak = [], due = [], fresh = [], rest = [];
    pool.forEach(function (w) {
      var r = rec(db, w[0]);
      if (!r.seen) fresh.push({ w: w, r: r });
      else if (isWeak(r)) weak.push({ w: w, r: r });
      else if (isDue(r, t)) due.push({ w: w, r: r });
      else rest.push({ w: w, r: r });
    });
    // 易错词按错误次数优先；到期词按逾期时长优先；巩固词按最快到期优先
    weak.sort(function (a, b) { return (b.r.bad - a.r.bad) || (a.r.due - b.r.due); });
    due.sort(function (a, b) { return a.r.due - b.r.due; });
    fresh = shuffle(fresh);
    rest.sort(function (a, b) { return a.r.due - b.r.due; });

    var buckets = [
      { list: weak, tag: "weak" }, { list: due, tag: "due" },
      { list: fresh, tag: "fresh" }, { list: rest, tag: "rest" }
    ];
    var words = [], tags = [], used = {};
    buckets.forEach(function (b) {
      b.list.forEach(function (it) {
        if (words.length >= count || used[it.w[0]]) return;
        used[it.w[0]] = 1;
        words.push(it.w); tags.push(b.tag);
      });
    });
    // 词库小于题量时允许重复补位（例如专项复习只有 3 个错词）
    var guard = 0;
    while (words.length < count && pool.length && guard < count * 5) {
      words.push(pool[guard % pool.length]); tags.push("extra"); guard++;
    }
    return { words: words, tags: tags };
  }

  /* R84：语法/句子文本题的 txt* 哈希键只用于本局记录，不是「单词」。
     统一在记忆层过滤，使 dueKeys / wrongKeys / summary / forecast 与 finish() 口径一致，
     避免到期词 chip 渲染成裸哈希、被朗读或计数虚高。 */
  function isWordKey(k) {
    return typeof k === "string" && k.length > 0 && k.indexOf("txt") !== 0;
  }

  /* 到期 + 易错词列表（复习模式词池 / 记忆看板用） */
  function dueKeys(db, t, limit) {
    t = (t === undefined) ? now() : t;
    var keys = Object.keys(db).filter(function (k) {
      var r = db[k];
      return isWordKey(k) && r && r.seen && (isWeak(r) || r.due <= t);
    });
    keys.sort(function (a, b) {
      var ra = db[a], rb = db[b];
      var wa = isWeak(ra) ? 1 : 0, wb = isWeak(rb) ? 1 : 0;
      if (wa !== wb) return wb - wa;
      return ra.due - rb.due;
    });
    return limit ? keys.slice(0, limit) : keys;
  }
  function wrongKeys(db) {
    return Object.keys(db).filter(function (k) { return isWordKey(k) && db[k] && isWeak(db[k]); })
      .sort(function (a, b) { return db[b].bad - db[a].bad; });
  }

  function summary(db, t) {
    t = (t === undefined) ? now() : t;
    var byStage = [], i;
    for (i = 0; i <= MAX; i++) byStage.push(0);
    var learned = 0, due = 0, weak = 0, mastered = 0, ok = 0, bad = 0, sum = 0;
    Object.keys(db).forEach(function (k) {
      var r = db[k];
      if (!isWordKey(k) || !r || !r.seen) return;
      learned++; ok += r.ok; bad += r.bad; sum += Math.max(0, r.s) + 1;
      byStage[Math.max(0, Math.min(MAX, r.s))]++;
      if (isDue(r, t)) due++;
      if (isWeak(r)) weak++;
      if (isMastered(r)) mastered++;
    });
    var pending = dueKeys(db, t).length;
    return {
      learned: learned, due: due, weak: weak, mastered: mastered,
      pending: pending, ok: ok, bad: bad, byStage: byStage,
      accuracy: (ok + bad) ? Math.round(ok / (ok + bad) * 100) : 0,
      avgStrength: learned ? Math.round(sum / learned / (MAX + 1) * 100) : 0
    };
  }

  /* 未来 N 天到期数量，用于遗忘曲线预告柱状图 */
  function forecast(db, t, days) {
    t = (t === undefined) ? now() : t; days = days || 7;
    var out = [], d, k;
    var keys = Object.keys(db).filter(function (x) { return isWordKey(x) && db[x] && db[x].seen; });
    for (d = 0; d < days; d++) {
      var a = t + d * DAY, b = a + DAY, n = 0;
      for (k = 0; k < keys.length; k++) {
        var due = db[keys[k]].due;
        if (d === 0 ? due < b : (due >= a && due < b)) n++;
      }
      out.push({ day: d, count: n });
    }
    return out;
  }

  function formatDue(due, t) {
    t = (t === undefined) ? now() : t;
    var d = due - t;
    if (!due) return "尚未学习";
    if (d <= 0) {
      var over = -d;
      if (over < MIN) return "刚刚到期";
      if (over < 60 * MIN) return "已逾期 " + Math.round(over / MIN) + " 分钟";
      if (over < DAY) return "已逾期 " + Math.round(over / (60 * MIN)) + " 小时";
      return "已逾期 " + Math.round(over / DAY) + " 天";
    }
    if (d < 60 * MIN) return Math.max(1, Math.round(d / MIN)) + " 分钟后复习";
    if (d < DAY) return Math.round(d / (60 * MIN)) + " 小时后复习";
    return Math.round(d / DAY) + " 天后复习";
  }

  /* 旧版错词本迁移：把历史错词标成「已答错且已逾期」，立刻进入复习队列 */
  function migrate(legacy, db) {
    var t = now(), n = 0;
    (legacy || []).forEach(function (w) {
      if (!w || db[w]) return;
      grade(db, w, false, t - 6 * MIN);
      n++;
    });
    return n;
  }

  var api = {
    INTERVALS: INTERVALS, LABELS: LABELS, MAX: MAX,
    now: now, travel: travel, resetClock: resetClock, clockOffset: clockOffset,
    blank: blank, rec: rec, grade: grade, select: select,
    isWordKey: isWordKey,
    dueKeys: dueKeys, wrongKeys: wrongKeys, summary: summary, forecast: forecast,
    isDue: isDue, isWeak: isWeak, isMastered: isMastered, strength: strength,
    stageLabel: stageLabel, tagInfo: tagInfo, formatDue: formatDue, migrate: migrate
  };
  if (typeof window !== "undefined") window.MEM = api;   // 控制台可直接访问
  /* 供 Node 侧测试使用；浏览器无 module，判断保护不影响单文件内联 */
  if (typeof module === "object" && module.exports) module.exports = api;
  return api;
})();
