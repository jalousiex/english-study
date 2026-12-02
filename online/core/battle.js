/* ============================================================
   英语冒险岛 · 对战出题 / 权威计分共享模块  online/core/battle.js
   ------------------------------------------------------------
   · 服务端权威：同年级双方完全一致的题目、公开题面、速度计分。
   · 纯函数、零依赖；题库对象 CONTENT 与 shuffle 由调用方注入，
     模块自带一份 shuffle 实现，不 require pc/core/quiz.js
     （quiz.js 属 pc/，部署包不含该目录，服务端无法 require）。
   · UMD：Node 走 module.exports；浏览器走 window.EQBattle，便于
     未来内联进页面。当前并不内联（原因见交付说明的取舍）。
   · 对战题由服务端生成、经 SSE 下发，浏览器只渲染题面，因此本
     模块目前只在服务端运行。
   ============================================================ */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EQBattle = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var Q_PER_BATTLE = 10;

  /* 模块自带洗牌，避免依赖 pc/core/quiz.js */
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* 下发到浏览器的题面：不含答案 a / 解析 tip，防止客户端窥题 */
  function publicQuestion(q, qi, total) {
    return { qi: qi, total: total, type: q.type, q: q.q, sub: q.sub, options: q.options };
  }

  /* 生成同年级、双方完全一致的 10 道题（单词 / 语法 / 句子混合）。
     shuffleFn 可注入（server.js 传它自己的 shuffle）；不传则用模块自带实现。 */
  function makeBattleQuestions(grade, CONTENT, shuffleFn) {
    var sh = typeof shuffleFn === "function" ? shuffleFn : shuffle;
    var g = CONTENT.byId(grade), bank = [];
    g.words.forEach(function (w) {
      var others = sh(g.words.filter(function (x) { return x[0] !== w[0]; }))
        .slice(0, 3).map(function (x) { return x[0]; });
      var options = sh(others.concat([w[0]]));
      bank.push({ type: "word", q: w[2] + "  " + w[1], sub: "看图片与中文，选出正确的英文单词",
                  options: options, a: options.indexOf(w[0]), tip: w[0] + " " + w[3] + " · " + w[1] });
    });
    g.grammar.forEach(function (x) {
      var options = sh(x.options);
      bank.push({ type: "grammar", q: x.q, sub: x.zh + " · 选出正确的词补全句子",
                  options: options, a: options.indexOf(x.options[x.a]), tip: x.tip });
    });
    g.sentences.forEach(function (s, i) {
      var others = sh(g.sentences.filter(function (_, j) { return j !== i; }))
        .slice(0, 3).map(function (y) { return y.en; });
      var options = sh(others.concat([s.en]));
      bank.push({ type: "sentence", q: s.zh, sub: "情景：" + s.tip + " · 选出对应的英文句子",
                  options: options, a: options.indexOf(s.en), tip: s.en });
    });
    /* 三类各取一部分，尽量覆盖；不足补随机 */
    var out = [];
    ["word", "grammar", "sentence"].forEach(function (tp) {
      sh(bank.filter(function (x) { return x.type === tp; }))
        .slice(0, tp === "word" ? 4 : 3)
        .forEach(function (x) { out.push(x); });
    });
    while (out.length < Q_PER_BATTLE) out.push(bank[Math.floor(Math.random() * bank.length)]);
    return sh(out.slice(0, Q_PER_BATTLE));
  }

  /* 服务端权威计分：答对 100 分 + 速度奖励（越快越多），答错 0 分。
     公式仍由服务端执行，本函数只是把规则收敛到共享模块。 */
  function battleScore(ok, ms, timeoutMs) {
    var t = timeoutMs || 15000;
    var speed = ok ? Math.round((t - ms) / t * 60) : 0;
    return ok ? 100 + speed : 0;
  }

  return {
    Q_PER_BATTLE: Q_PER_BATTLE,
    shuffle: shuffle,
    publicQuestion: publicQuestion,
    makeBattleQuestions: makeBattleQuestions,
    battleScore: battleScore
  };
});
