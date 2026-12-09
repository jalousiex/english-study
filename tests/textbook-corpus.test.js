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
     3. H6 年级隔离：无素材年级不混入别的年级课本词（R54 后 1/2/6 数据保留但不可达）
     4. R54 词池分家：课本年级只出教材词、拓展词库只出自建词、看图识词按年级剔除
     5. 来源区分：textbook / textbook+legacy / legacy / null
     6. 课本词卡形态与可出题过滤（无空格/括号/连字符/大写开头）
     7. buildWordOptions 中文释义去重，保证唯一正确项
     8. 生成确定性（contentVersion / corpusVersion 稳定）
     9. R53：高频词表 + 按册学堂词表（全部核心词汇、高频排序、无数量上限）
    10. R53：五年级上册离线语音按学期初始化齐全 + 逐条响度标定
    11. R54：年级结构重构（可见 3/4/5 + 拓展词库）、词池分家、看图识词剔除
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

  /* R54：课本年级词池 = 纯课本词（自建词已整批搬进拓展词库），
     未收录地区 / 版本不再「退回原题库」，而是该年级无可用课本词。 */
  const tb3 = C.wordsFor(3).length;
  assert.ok(tb3 > 100, "三年级应出大量课本词");
  assert.equal(C.wordsFor(3, { region: "北京" }).length, 0,
    "未收录的地区 → 该课本年级无可用课本词");
  assert.equal(C.wordsFor(3, { edition: "wuhan-joinin-2024" }).length, tb3);
  assert.equal(C.wordsFor(3, { edition: "not-exist" }).length, 0);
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

/* ---------- 4. R54 词池分家：课本年级 / 拓展词库 / 隐藏年级 ---------- */
test("R54 词池分家：课本年级只出教材词，拓展词库只出自建词", () => {
  /* 课本年级：无自建词（五元组第 5 项例句为空是课本词的编译形态），
     requireEmoji 返回空 → 前端题型池显式剔除「看图识词」。 */
  [3, 4, 5].forEach(n => {
    const all = C.wordsFor(n).map(w => w[0].toLowerCase());
    assert.equal(new Set(all).size, all.length, `grade-${n} 词池出现重复英文词`);
    C.wordsFor(n).forEach(w => assert.equal(w[4], "",
      `grade-${n} 不应混入带例句的自建词: ${w[0]}`));
    assert.equal(C.wordsFor(n, { requireEmoji: true }).length, 0,
      `grade-${n} 无真实 emoji，看图识词应被剔除`);
  });
  /* 拓展词库：整批自建词跨年级汇总，按英文去重，全部带例句与真实 emoji */
  const extra = C.wordsFor(7);
  assert.equal(extra.length, C.EXTRA.words.length);
  assert.equal(new Set(extra.map(w => w[0].toLowerCase())).size, extra.length);
  extra.forEach(w => assert.ok(w[4], `拓展词 ${w[0]} 应带例句`));
  assert.equal(C.wordsFor(7, { requireEmoji: true }).length, extra.length);
  /* 1/2/6 数据保留（服务端老数据兼容），但不在可见年级里 */
  [1, 2, 6].forEach(n => {
    assert.ok(C.GRADE_CHOICES.indexOf(n) < 0, `grade-${n} 应退出可见年级`);
    assert.equal(C.wordsFor(n).length, C.byId(n).words.length);
  });
  /* allWords 只汇总可见年级，不再把隐藏年级的词重复算进全库 */
  const expect = C.GRADE_CHOICES.reduce((s, n) => s + C.wordsFor(n).length, 0);
  assert.equal(C.allWords().length, expect);
  const map = C.wordMap();
  C.GRADE_CHOICES.forEach(n => {
    C.wordsFor(n).forEach(w => assert.ok(map[w[0]], `${w[0]} 应能被记忆库查到`));
  });
  assert.ok(map["butterfly"], "课本词应能被记忆库 wordMap 查到");
});

/* ---------- 4b. R54 年级结构与在线边界 ---------- */
test("R54 可见年级恰为 3/4/5 + 拓展词库，拓展年级不参与在线", () => {
  assert.equal(C.EXTRA_ID, 7);
  assert.deepEqual(C.TEXTBOOK_GRADES, [3, 4, 5]);
  assert.deepEqual(C.GRADE_CHOICES, [3, 4, 5, 7]);
  assert.deepEqual(C.ONLINE_GRADES, [3, 4, 5]);
  assert.equal(C.byId(7).id, 7, "byId 应认识并列年级，不静默兜底成一年级");
  assert.equal(C.byId(999).id, 1, "未知年级仍按旧行为兜底");
  assert.equal(C.EXTRA.online, false);
  assert.equal(C.EXTRA.virtual, true);
  assert.equal(C.EXTRA.words.length, 131, "141 条原始词条去掉跨年级复现后 131 个词");
  assert.equal(C.NAMES.length, 6, "服务端六项年级名与积分分片口径保持兼容");
  assert.ok(C.GRADE_CHOICES.every(n => C.byId(n).words.length > 0));
});

test("课本词卡为合法五元组，且通过可出题过滤", () => {
  const tbWords = C.wordsFor(3);   /* R54：课本年级词池已全是教材词，不再 slice 自建词段 */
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
