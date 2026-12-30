/* ============================================================
   英语冒险岛 · 纯逻辑层  core/quiz.js
   ------------------------------------------------------------
   只放「不碰 DOM / 不碰存储 / 不碰音频」的题目与计分纯函数，
   供闯关（game.js）、学堂（learn.js）、调试面板复用。
   题库编辑者与界面编辑者都不需要改本文件；改这里的计分/出题
   规则属跨层变更，需 owner 评审（见 docs/多人协作约定与目录说明.md 5.1）。
   依赖：无（仅标准 JS）。加载顺序：content 之后、memory 之前。
   ============================================================ */
"use strict";

/* ---------- 通用工具（原 game.js 顶层函数，迁移至纯逻辑层） ---------- */
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function norm(s){return String(s||"").toLowerCase().replace(/[^a-z ]/g," ").replace(/\s+/g," ").trim()}
function editDistance(a,b){
  const m=a.length,n=b.length;if(!m)return n;if(!n)return m;
  let prev=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){
    const cur=[i];
    for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=cur;
  }
  return prev[n];
}
function similarity(raw,target){
  const a=norm(raw),b=norm(target);
  if(!a)return 0;
  if(a===b)return 1;
  if(b.length>=3&&a.includes(b))return .92;          // "It's an apple" 也算读对
  return Math.max(0,1-editDistance(a,b)/Math.max(a.length,b.length));
}

/* ---------- 计分公式（开放区 O6：改公式只动这里） ---------- */
/* 答对得分：基础 100 分，连击每 +1 加 20 分；bonus 为玩法系数（语音/拼词可加成） */
function scoreGain(combo,bonus){
  return Math.round((100+(combo-1)*20)*(bonus||1));
}
/* 无加成的文本题得分（语法 / 情景选句） */
function textScoreGain(combo){
  return Math.round(100+(combo-1)*20);
}
/* 正确率 -> 星级（闯关结算） */
function starsFor(rate){
  return rate>=90?3:rate>=70?2:1;
}

/* ---------- 出题（纯数据变换，输入年级对象，输出题目数组） ---------- */
/* 语法 / 情景选句：题目全部来自所选年级，选项顺序打乱保证公平 */
function makeTextDeckFrom(grade,mode,totalQ){
  let items;
  if(mode==="grammar"){
    items=grade.grammar.map(x=>{
      const opts=shuffle(x.options.map((text,i)=>({text:text,ok:i===x.a})));
      return {type:"grammar",q:x.q,options:opts,tip:x.tip,zh:x.zh};
    });
  }else{
    items=grade.sentences.map((s,i)=>{
      const others=shuffle(grade.sentences.filter((_,j)=>j!==i)).slice(0,3).map(y=>y.en);
      const opts=shuffle(others.concat([s.en])).map(text=>({text:text,ok:text===s.en}));
      return {type:"sentence",q:s.zh,options:opts,tip:s.tip,zh:"选出与中文意思一致的英文句子"};
    });
  }
  /* R80：空题源必须立刻返回空牌组，不能进 while 补位循环（否则死循环冻结）。
     非空题源也加轮次上限，防止任何异常长度把页面锁死。 */
  if(!items || !items.length)return {words:[],tags:[]};
  let deck=shuffle(items);
  const maxRounds=Math.ceil(totalQ/items.length)+1;
  for(let r=0;deck.length<totalQ&&r<maxRounds;r++)deck=deck.concat(shuffle(items));
  deck=deck.slice(0,totalQ);
  return {words:deck,tags:deck.map(()=>"rest")};
}

/* 看图识词 / 听音辨义干扰项：同年级其它词的同字段值做选项 */
function buildWordOptions(words,word,field){
  /* 课本词表并入后同一中文释义可能对应多个英文词（如「开始」有 begin/start）。
     干扰项必须按「显示文本」去重，否则听音辨义会出现两个都算对的选项。 */
  const right=word[field],seen=Object.create(null),opts=[];
  seen[right]=1;
  shuffle(words.filter(w=>w[0]!==word[0])).forEach(w=>{
    const t=w[field];
    if(opts.length>=3||Object.prototype.hasOwnProperty.call(seen,t))return;
    seen[t]=1;opts.push(t);
  });
  opts.push(right);
  return shuffle(opts).map(text=>({text,ok:text===right}));
}

/* 拼词字母池：easy 只用目标单词的字母（重复字母自然保留，数量正好），normal 混入其它字母增加干扰。
   R42：统一小写——槽位显示、判定目标（pc/game.js inputLetter）与键盘匹配均小写口径，
   键盘按键侧做大小写不敏感匹配，Caps Lock 不影响。 */
function buildLetterPool(word, difficulty) {
  var letters = String(word || "").toLowerCase().split("");
  if (difficulty === "easy") return shuffle(letters);           // 重复字母自然保留，数量正好
  var extra = shuffle("abcdefghijklmnopqrstuvwxyz".split("").filter(function (c) {
    return letters.indexOf(c) < 0;
  })).slice(0, Math.max(3, 14 - letters.length));
  return shuffle(letters.concat(extra));
}

/* 供 Node 侧测试 / 校验使用 */
if (typeof module === "object" && module.exports) {
  module.exports = { shuffle, esc, norm, editDistance, similarity,
                     scoreGain, textScoreGain, starsFor, makeTextDeckFrom, buildWordOptions, buildLetterPool };
}
