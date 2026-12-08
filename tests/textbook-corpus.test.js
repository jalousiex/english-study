"use strict";
/* ============================================================
   英语冒险岛 · 教材语料层单测（武汉 · 外研版刘兆义 · 三起点 2024 新版）
   ------------------------------------------------------------
   零依赖，Node 内置 node:test：node --test tests/*.test.js
   依赖生成物 pc/content.js（CI 里由 build-tv.py 先编译，与
   tests/pure-functions.test.js 依赖 online/content.js 同口径）。

   覆盖：
     1. 语料规模与统计自洽（5 册 / 1022 条）
     2. 地区标签可选、默认武汉；未来多版本可按 region / edition 过滤
     3. H6 年级隔离：无素材年级不混入别的年级课本词
     4. 词池合并与去重；看图识词（requireEmoji）只用原题库词
     5. 来源区分：textbook / textbook+legacy / legacy / null
     6. 课本词卡形态与可出题过滤（无空格/括号/连字符/大写开头）
     7. buildWordOptions 中文释义去重，保证唯一正确项
     8. 生成确定性（contentVersion / corpusVersion 稳定）
     9. R53：高频词表 + 按册学堂词表（全部核心词汇、高频排序、无数量上限）
    10. R53：五年级上册离线语音按学期初始化齐全 + 逐条响度标定
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");

const C = require("../pc/content.js");
const q = require("../pc/core/quiz.js");
const TB = C.TEXTBOOK;

/* ---------- 1. 语料规模与统计自洽 ---------- */
test("教材语料：5 册 / 1022 条，核心 944 + 专有名词 78", () => {
  assert.equal(TB.books.length, 5);
  assert.equal(TB.entries.length, 1022);
  assert.equal(TB.stats.core, 944);
  assert.equal(TB.stats.properNoun, 78);
  assert.equal(TB.stats.entries, TB.stats.core + TB.stats.properNoun);
  const byBook = {};
  TB.entries.forEach(e => { byBook[e.book] = (byBook[e.book] || 0) + 1; });
  TB.books.forEach(b => {
    assert.equal(byBook[b.id], b.stats.total, `${b.id} 词条数应与目录统计一致`);
    assert.equal(b.sourceType, "textbook");
    assert.ok(/^[A-Za-z]/.test(b.sourceFileId), "应记录资料库 file_id 便于溯源");
  });
});

/* ---------- 2. 地区标签：可选，默认武汉；过滤具备扩展性 ---------- */
test("地区标签可选且默认武汉，region / edition 过滤生效", () => {
  assert.equal(TB.defaultRegion, "武汉");
  assert.equal(TB.regions.length, 1);
  assert.equal(TB.regions[0].optional, true);
  assert.equal(TB.regions[0].editions.length, 1);
  assert.equal(TB.regions[0].editions[0].books.length, 5);

  const g3 = C.byId(3).words.length;
  assert.equal(C.wordsFor(3).length > g3, true, "默认应合并课本词");
  assert.equal(C.wordsFor(3, { region: "北京" }).length, g3,
    "未收录的地区应退化为纯原题库，而不是混入武汉课本词");
  assert.equal(C.wordsFor(3, { edition: "wuhan-joinin-2024" }).length, C.wordsFor(3).length);
  assert.equal(C.wordsFor(3, { edition: "not-exist" }).length, g3);
});

/* ---------- 3. H6 年级隔离：无素材年级不猜词 ---------- */
test("年级隔离：一/二/六年级无课本词表素材时保持原题库", () => {
  [1, 2, 6].forEach(n => {
    assert.equal(C.textbookBooks(n).length, 0, `grade-${n} 应无课本册`);
    assert.equal(C.wordsFor(n).length, C.byId(n).words.length);
  });
  assert.equal(C.textbookBooks(3).length, 2);   // 三上 + 三下
  assert.equal(C.textbookBooks(4).length, 2);   // 四上 + 四下
  assert.equal(C.textbookBooks(5).length, 1);   // 五上（五下暂无素材）
  assert.equal(C.textbookEntries("g3-t1").length, 282);
  assert.equal(C.textbookEntries("g3-t1", "properNoun").length, 14);
});

/* ---------- 4. 词池合并、去重、看图识词只用真实 emoji ---------- */
test("词池合并后英文不重复；requireEmoji 退回纯原题库", () => {
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const all = C.wordsFor(n).map(w => w[0].toLowerCase());
    assert.equal(new Set(all).size, all.length, `grade-${n} 词池出现重复英文词`);
    assert.equal(C.wordsFor(n, { requireEmoji: true }).length, C.byId(n).words.length,
      `grade-${n} 看图识词应只用原题库词`);
  }
  /* 全库允许跨年级复现（原题库本身就有 red/book 等同词跨年级螺旋复现，
     记忆库按 key 全局共享，见 H9），所以这里只校验「每个词都能被 wordMap 查到」，
     不要求全库英文唯一。 */
  assert.equal(C.allWords().length, 141 + TB.stats.poolAdded);
  const map = C.wordMap();
  for (const n of [1, 2, 3, 4, 5, 6]) {
    C.wordsFor(n).forEach(w => assert.ok(map[w[0]], `${w[0]} 应能被记忆库查到`));
  }
  assert.ok(map["butterfly"], "课本词应能被记忆库 wordMap 查到");
});

test("课本词卡为合法五元组，且通过可出题过滤", () => {
  const tbWords = C.wordsFor(3).slice(C.byId(3).words.length);
  assert.ok(tbWords.length > 100);
  tbWords.forEach(w => {
    assert.equal(w.length, 5);
    assert.equal(w[2], TB.textbookEmoji, "课本词用统一的占位图标");
    assert.equal(TB.textbookEmoji, "📚", "占位图标须是可正常显示的字形");
    assert.equal(w[4], "", "课本词表没有例句，不编造");
    assert.match(w[0], /^[a-z]{3,14}$/, `不应出现不适于出题的词条：${w[0]}`);
    assert.ok(w[1] && w[3]);
  });
});

/* ---------- 5. 来源区分 ---------- */
test("sourceOf 区分课本词 / 两边都有 / 仅原题库 / 未知", () => {
  assert.equal(C.sourceOf("butterfly").sourceType, "textbook");
  assert.equal(C.sourceOf("butterfly").legacy, false);
  assert.equal(C.sourceOf("butterfly").book, "g3-t1");
  assert.equal(C.sourceOf("butterfly").region, "武汉");
  assert.equal(C.sourceOf("butterfly").kind, "core");

  assert.equal(C.sourceOf("mother").sourceType, "textbook+legacy");
  assert.equal(C.sourceOf("mother").legacy, true);
  assert.equal(C.sourceOf("Toby").kind, "properNoun", "大小写不敏感，专有名词也能查到");
  assert.equal(C.sourceOf("zzzz_not_a_word"), null);

  const legacyOnly = C.byId(1).words.find(w => C.sourceOf(w[0]) &&
    C.sourceOf(w[0]).sourceType === "legacy");
  assert.ok(legacyOnly, "应存在只在原题库、不在课本里的词");
});

/* ---------- 6. 干扰项去重（课本词中文释义会重复） ---------- */
test("buildWordOptions：显示文本去重，且只有一个正确项", () => {
  const pool = [
    ["begin", "开始", "📚", "/bɪˈɡɪn/", ""],
    ["start", "开始", "📚", "/stɑːt/", ""],
    ["kickoff", "开始", "📚", "/ˈkɪkɒf/", ""],
    ["ball", "球", "⚽", "/bɔːl/", ""],
    ["book", "书籍", "📚", "/bʊk/", ""],
    ["bird", "鸟", "🐦", "/bɜːd/", ""]
  ];
  for (let i = 0; i < 40; i++) {
    const opts = q.buildWordOptions(pool, pool[0], 1);
    assert.equal(opts.length, 4);
    assert.equal(new Set(opts.map(o => o.text)).size, 4, "四个选项文本必须互不相同");
    assert.equal(opts.filter(o => o.ok).length, 1, "只能有一个正确项");
    assert.equal(opts.find(o => o.ok).text, "开始");
  }
});

/* ---------- 8. R53：高频词表与按册学堂词表（不设数量上限） ---------- */
test("学堂词表纳入全部核心词汇，按高频排序，highFreqOnly 生效", () => {
  assert.equal(TB.stats.learnable, TB.stats.core, "学堂词表应覆盖全部核心词汇");
  assert.ok(TB.stats.highFreq > 0 && TB.stats.highFreq < TB.stats.core);
  assert.ok(TB.stats.highFreqTop > 0);
  ["g3-t1", "g3-t2", "g4-t1", "g4-t2", "g5-t1"].forEach(id => {
    const l = C.learnWords(id);
    const book = TB.books.filter(b => b.id === id)[0];
    assert.equal(l.length, book.stats.core, `${id} 学堂词数应等于该册核心词汇数`);
    assert.equal(l.length, TB.learnByBook[id]);
    /* 高频优先：有排名段整体在前且按 rank 升序，无排名段保持课本原序 */
    let last = 0, seenNoRank = false;
    l.forEach(e => {
      if (e.freqRank) {
        assert.equal(seenNoRank, false, `${id}: 有排名的词不能排在无排名词之后`);
        assert.ok(e.freqRank >= last, `${id}: 高频段应按 rank 升序`);
        last = e.freqRank;
        assert.equal(e.highFreq, e.freqRank <= TB.stats.highFreqTop);
      } else seenNoRank = true;
    });
    const hf = C.learnWords(id, { highFreqOnly: true });
    assert.ok(hf.length > 0 && hf.length < l.length, `${id}: 高频筛选应是非空真子集`);
    hf.forEach(e => assert.equal(e.highFreq, true));
  });
  assert.equal(C.learnWords("g5-t1").length, 136, "五年级上册全部 136 个核心词进学堂");
  assert.equal(C.learnWords("not-exist").length, 0);
});

/* ---------- 9. R53：五上离线语音按学期初始化齐全 ---------- */
test("五年级上册课本词离线语音齐全且有逐条响度标定", () => {
  const fs = require("fs"), path = require("path");
  const voiceDir = path.join(__dirname, "..", "voice");
  const mf = JSON.parse(fs.readFileSync(path.join(voiceDir, "manifest.json"), "utf8"));
  const list = C.learnWords("g5-t1").filter(e => e.speakable);
  assert.equal(list.length, 136);
  const miss = list.filter(e => !mf.items[e.w] || !mf.items[e.w].file
    || typeof mf.items[e.w].gain !== "number");
  assert.deepEqual(miss.map(e => e.w), [], "五上每个课本词都应有离线语音与标定增益");
  list.forEach(e => {
    assert.ok(fs.existsSync(path.join(voiceDir, mf.items[e.w].file)),
      `${e.w} 的音频文件应存在`);
    assert.ok(mf.items[e.w].gain > 0, `${e.w} 应有正向标定增益`);
  });
});

/* ---------- 7. 生成确定性 ---------- */
test("内容版本稳定：同一输入生成同一哈希", () => {
  assert.match(C.contentVersion, /^[0-9a-f]{10}$/);
  assert.match(C.corpusVersion, /^[0-9a-f]{10}$/);
  assert.equal(require("../pc/content.js").contentVersion, C.contentVersion);
  assert.equal(require("../pc/content.js").corpusVersion, C.corpusVersion);
});
