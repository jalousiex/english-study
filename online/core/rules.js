/* ============================================================
   英语冒险岛 · 积分明细复算  online/core/rules.js
   ------------------------------------------------------------
   ⚠ 与 pc/core/quiz.js（scoreGain / textScoreGain，:36-42）同源。
     若改闯关计分公式，必须两处同步修改：
       · pc/core/quiz.js:36-42（前端闯关 state.score 的累计规则）
       · 本文件 scoreGain / recomputeScore（服务端 /api/score 明细复算）
     原因：quiz.js 属 pc/（本需求禁改），且部署包不含 pc/ 目录，
           服务端无法直接 require，只能在此复刻为纯函数。
   · 纯函数、零依赖；UMD 便于未来与 battle.js 一起内联。
   ============================================================ */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EQRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* 复刻 quiz.js:36-38：基础 100 分，连击每 +1 加 20 分，bonus 为玩法系数 */
  function scoreGain(combo, bonus) {
    return Math.round((100 + (combo - 1) * 20) * (bonus || 1));
  }

  /* 复刻 quiz.js:40-42（bonus=1 的文本题），保留供公式核对 */
  function textScoreGain(combo) {
    return Math.round(100 + (combo - 1) * 20);
  }

  /* 逐题明细复算：details = [{ ok, combo, bonus?, mode }]
       score   = Σ ok ? scoreGain(combo, bonus||1) : 0
       correct = Σ ok
       total   = details.length
     边界防护：combo 限制在 1..30，bonus 限制在 (0,3]，畸形值按 1 处理；
     mode 只是元数据（word/grammar/sentence 等），不参与公式。 */
  function recomputeScore(details) {
    var score = 0, correct = 0;
    var total = details.length;
    for (var i = 0; i < details.length; i++) {
      var d = details[i];
      if (!d || !d.ok) continue;
      var combo = Math.round(Number(d.combo) || 1);
      if (combo < 1) combo = 1; else if (combo > 30) combo = 30;
      var b = Number(d.bonus);
      var bonus = (b > 0 && b <= 3) ? b : 1;
      score += scoreGain(combo, bonus);
      correct++;
    }
    return { score: score, correct: correct, total: total };
  }

  return { scoreGain: scoreGain, textScoreGain: textScoreGain, recomputeScore: recomputeScore };
});
