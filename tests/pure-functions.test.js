"use strict";
/* ============================================================
   英语冒险岛 · 纯函数单测（R12）
   ------------------------------------------------------------
   零依赖，Node 内置 node:test 运行：node --test tests/
   只测不碰 DOM / 存储 / 网络的纯函数；UI 与集成仍走构建冒烟。
   覆盖 R12 备查清单六类：
     1. shuffle 正确项落位
     2. 答错间隔回退
     3. dueKeys 排序
     4. similarity 阈值
     5. weekKey 跨年
     6. 语法计分
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");

const q = require("../pc/core/quiz.js");
const m = require("../pc/memory.js");
const s = require("../online/server.js");

const MIN = 60000;
const T0 = Date.UTC(2026, 0, 1, 0, 0, 0);   // 固定基准时间，不依赖真实时钟

/* ---------- 1. shuffle 正确项落位 ---------- */
test("shuffle：保留元素集合、不修改原数组", () => {
  const input = ["a", "b", "c", "d", "e"];
  for (let i = 0; i < 50; i++) {
    const out = q.shuffle(input);
    assert.deepEqual(out.slice().sort(), input.slice().sort());
    assert.deepEqual(input, ["a", "b", "c", "d", "e"], "原数组不得被就地打乱");
  }
});

test("语法题打乱：每题正确项恰好一个，且文本对应原题答案位", () => {
  const grade = {
    grammar: [
      { q: "g1", options: ["a", "b", "c", "d"], a: 2, tip: "t1", zh: "中1" },
      { q: "g2", options: ["w", "x", "y", "z"], a: 0, tip: "t2", zh: "中2" }
    ],
    sentences: []
  };
  for (let i = 0; i < 50; i++) {
    const deck = q.makeTextDeckFrom(grade, "grammar", 2);
    assert.equal(deck.words.length, 2);
    assert.equal(deck.tags.length, deck.words.length);
    for (const item of deck.words) {
      const correct = item.options.filter(o => o.ok);
      assert.equal(correct.length, 1, "正确项必须恰好一个");
      const src = grade.grammar.find(g => g.q === item.q);
      assert.equal(correct[0].text, src.options[src.a], "打乱后正确项文本应对上原题答案");
    }
  }
});

test("选项构造：正确项唯一，干扰项不带正确标记", () => {
  const words = [
    ["apple", "苹果"], ["banana", "香蕉"], ["pear", "梨"],
    ["grape", "葡萄"], ["melon", "甜瓜"]
  ];
  const target = words[0];
  for (let i = 0; i < 30; i++) {
    const opts = q.buildWordOptions(words, target, 1);
    assert.equal(opts.filter(o => o.ok).length, 1);
    assert.equal(opts.find(o => o.ok).text, "苹果");
    assert.equal(opts.length, 4);
  }
});

/* ---------- 2. 答错间隔回退 ---------- */
test("记忆分级：答对按阶梯拉长，答错归零到 5 分钟，再答对从 30 分钟起", () => {
  const db = {};
  m.grade(db, "apple", true, T0);
  m.grade(db, "apple", true, T0 + MIN);
  const r2 = m.grade(db, "apple", true, T0 + 2 * MIN);
  assert.equal(r2.s, 2);
  assert.equal(r2.streak, 3);
  assert.equal(r2.ok, 3);
  assert.equal(r2.due, T0 + 2 * MIN + m.INTERVALS[2] * MIN);

  const tBad = T0 + 3 * MIN;
  const rBad = m.grade(db, "apple", false, tBad);
  assert.equal(rBad.s, 0, "答错后等级归零");
  assert.equal(rBad.streak, 0, "答错后连击清零");
  assert.equal(rBad.bad, 1);
  assert.equal(rBad.due, tBad + 5 * MIN, "答错后 5 分钟强制重练");
  assert.equal(rBad.due, tBad + m.INTERVALS[0] * MIN);

  const tOk = tBad + MIN;
  const rOk = m.grade(db, "apple", true, tOk);
  assert.equal(rOk.s, 1, "重练答对从第一阶恢复");
  assert.equal(rOk.due, tOk + 30 * MIN);
  assert.equal(rOk.streak, 1);
  assert.equal(rOk.ok, 4);
});

/* ---------- 3. dueKeys 排序 ---------- */
/* 注意：dueKeys 的易错词按「到期时间」升序（复习列表看紧迫度）；
   select 与 wrongKeys 才按「错误次数」降序（出题看薄弱程度）。两者口径不同，勿混。 */
test("dueKeys：易错词优先且按到期升序，到期词按到期升序，limit 截断", () => {
  const t = T0;
  const db = {
    weakLow:  { seen: 1, s: 0, due: t - 10 * MIN, bad: 1, ok: 0, streak: 0 },
    weakHigh: { seen: 1, s: 1, due: t - 5 * MIN,  bad: 3, ok: 0, streak: 0 },
    dueEarly: { seen: 1, s: 3, due: t - 20 * MIN, bad: 0, ok: 2, streak: 2 },
    dueLate:  { seen: 1, s: 3, due: t - 2 * MIN,  bad: 0, ok: 2, streak: 2 },
    future:   { seen: 1, s: 4, due: t + 60 * MIN, bad: 0, ok: 3, streak: 3 },
    unseen:   { seen: 0, s: -1, due: 0, bad: 0, ok: 0, streak: 0 }
  };
  assert.deepEqual(m.dueKeys(db, t), ["weakLow", "weakHigh", "dueEarly", "dueLate"]);
  assert.deepEqual(m.dueKeys(db, t, 2), ["weakLow", "weakHigh"]);
  assert.deepEqual(m.wrongKeys(db), ["weakHigh", "weakLow"], "错词本按错误次数降序");
});

/* R84：语法/句子文本题的 txt* 哈希键不是单词，不得进入看板/复习/统计/朗读 */
test("R84：txt* 文本记忆键被统一过滤，英文单词记忆不受影响", () => {
  const t = T0;
  const db = {
    apple:     { seen: 1, s: 3, due: t - 5 * MIN, bad: 0, ok: 2, streak: 2 },
    txt5g1a2b: { seen: 1, s: 0, due: t - 10 * MIN, bad: 3, ok: 0, streak: 0 },
    txt5s3c4d: { seen: 1, s: 2, due: t - 1 * MIN, bad: 1, ok: 1, streak: 0 }
  };
  assert.equal(m.isWordKey("apple"), true);
  assert.equal(m.isWordKey("txt5g1a2b"), false);
  assert.equal(m.isWordKey(""), false);
  assert.deepEqual(m.dueKeys(db, t), ["apple"]);
  assert.deepEqual(m.wrongKeys(db), []);
  const sm = m.summary(db, t);
  assert.equal(sm.learned, 1, "已学单词不把文本题算进去");
  assert.equal(sm.due, 1);
  assert.equal(sm.weak, 0);
  assert.equal(sm.ok, 2);
  assert.equal(sm.bad, 0);
  assert.equal(m.forecast(db, t, 1)[0].count, 1);
});

/* ---------- 4. similarity 阈值 ---------- */
test("similarity：归一化、包含关系、编辑距离打分与空输入", () => {
  assert.equal(q.similarity("Apple", "apple"), 1, "大小写应归一化");
  assert.equal(q.similarity("It's an apple!", "apple"), 0.92, "包含目标词算读对");
  assert.equal(q.similarity("", "apple"), 0, "空输入判 0");
  assert.equal(q.similarity("apple", "apple"), 1);
  const near = q.similarity("aple", "apple");
  assert.ok(near > 0.7 && near < 1, "拼写相近应高分但非满分: " + near);
  assert.equal(q.similarity("xyz", "apple"), 0, "完全不同判 0");
});

/* ---------- 5. weekKey 跨年 ---------- */
test("weekKey：跨年同周归一，周一为新周起点（UTC）", () => {
  assert.equal(s.weekKey(Date.UTC(2026, 11, 31, 12)), "2026-12-28", "周四仍属上周");
  assert.equal(s.weekKey(Date.UTC(2027, 0, 1, 12)), "2026-12-28", "跨年不换周");
  assert.equal(s.weekKey(Date.UTC(2027, 0, 3, 12)), "2026-12-28", "周日仍属上周");
  assert.equal(s.weekKey(Date.UTC(2027, 0, 4, 12)), "2027-01-04", "周一开启新周");
  assert.equal(s.monthKey(Date.UTC(2027, 0, 1)), "2027-01");
  assert.equal(s.dayKey(Date.UTC(2027, 0, 1)), "2027-01-01");
});

/* ---------- 6. 语法计分 ---------- */
test("计分公式：连击加成、玩法系数与星级阈值", () => {
  assert.equal(q.textScoreGain(1), 100);
  assert.equal(q.textScoreGain(2), 120);
  assert.equal(q.textScoreGain(0), 80);
  assert.equal(q.scoreGain(1, 1), 100);
  assert.equal(q.scoreGain(3, 1.5), 210, "(100+2*20)*1.5=210");
  assert.equal(q.starsFor(90), 3);
  assert.equal(q.starsFor(70), 2);
  assert.equal(q.starsFor(69), 1);
});

test("题库不足题量时循环补位仍保持题目/标签等长且正确项唯一", () => {
  const grade = {
    grammar: [{ q: "only", options: ["a", "b", "c", "d"], a: 1, tip: "t", zh: "中" }],
    sentences: []
  };
  const deck = q.makeTextDeckFrom(grade, "grammar", 5);
  assert.equal(deck.words.length, 5);
  assert.equal(deck.tags.length, 5);
  assert.ok(deck.tags.every(t => t === "rest"));
  for (const item of deck.words) {
    assert.equal(item.options.filter(o => o.ok).length, 1);
    assert.equal(item.options.find(o => o.ok).text, "b");
  }
});

/* ---------- 7. R85：计分公式单一源断言（前端 quiz.js vs 服务端 rules.js） ---------- */
test("R85：前后端 scoreGain / textScoreGain 在多样本上严格一致", () => {
  const rules = require("../online/core/rules.js");
  const bonuses = [1, 1.2, 1.5, 2, 3];
  for (let combo = 0; combo <= 12; combo++) {
    assert.equal(rules.textScoreGain(combo), q.textScoreGain(combo),
      `textScoreGain(${combo}) 前后端不一致`);
    for (const b of bonuses) {
      assert.equal(rules.scoreGain(combo, b), q.scoreGain(combo, b),
        `scoreGain(${combo}, ${b}) 前后端不一致`);
    }
  }
});

/* ---------- 7. R80：空题源不进补位 while 死循环 ---------- */
test("R80：语法/情景题源为空时返回空牌组，不冻结", () => {
  const empty = { grammar: [], sentences: [] };
  assert.deepEqual(q.makeTextDeckFrom(empty, "grammar", 10), { words: [], tags: [] });
  assert.deepEqual(q.makeTextDeckFrom(empty, "sentence", 10), { words: [], tags: [] });
  const C = require("../pc/content.js");
  assert.equal(C.EXTRA.grammar.length, 0, "拓展词库无语法题");
  assert.equal(C.EXTRA.sentences.length, 0, "拓展词库无情景句");
  assert.deepEqual(q.makeTextDeckFrom(C.EXTRA, "grammar", 10), { words: [], tags: [] });
  assert.deepEqual(q.makeTextDeckFrom(C.EXTRA, "sentence", 10), { words: [], tags: [] });
});

/* ---------- 8. R82：课本年级 wordsFor 运行时词池与先学后玩一致性 ---------- */
test("R82：课本年级 wordsFor 池非空、无重复且全部可学，不混入自建词", () => {
  const C = require("../pc/content.js");
  const books = Object.fromEntries(C.TEXTBOOK.books.map(b => [b.id, b]));
  const learnAll = new Set(C.learnWords(null).map(e => e.w.toLowerCase()));
  const learnByGrade = {};
  for (const e of C.TEXTBOOK.entries) {
    const g = books[e.book] && books[e.book].grade;
    if (e.learnable && g) (learnByGrade[g] ||= new Set()).add(e.w.toLowerCase());
  }
  for (const n of C.TEXTBOOK_GRADES) {
    const pool = C.wordsFor(n);
    assert.ok(pool.length > 0, `年级 ${n} 运行时词池不应为空`);
    const seen = new Set();
    for (const w of pool) {
      const k = w[0].toLowerCase();
      assert.ok(!seen.has(k), `年级 ${n} 词池重复: ${w[0]}`);
      seen.add(k);
      assert.ok(w[1], `年级 ${n} 词条缺中文释义: ${w[0]}`);
      assert.ok(learnAll.has(k) && learnByGrade[n].has(k),
        `年级 ${n} 先学后玩断链: ${w[0]} 不在本年级学堂词表`);
      const src = C.sourceOf(w[0]);
      assert.ok(src && src.sourceType.startsWith("textbook"),
        `课本年级不应混入纯自建词: ${w[0]}`);
    }
    assert.equal(C.wordsFor(n, { requireEmoji: true }).length, 0,
      "课本年级不提供看图识词词池");
  }
  const extra = C.wordsFor(C.EXTRA_ID);
  assert.equal(extra.length, C.EXTRA.words.length, "拓展词库与 EXTRA 一致");
  assert.ok(extra.every(w => C.GRADES.some(g => g.words.some(x => x[0] === w[0]))),
    "拓展词库只含自建词，不混课本占位词");
});
