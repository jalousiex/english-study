
"use strict";
/* ==========================================================
   词库：3 级 × 24 词，字段 [单词, 中文, emoji, 音标, 例句]
   ========================================================== */
const WORDS = [
 [
  ["apple","苹果","🍎","/ˈæp.əl/","I eat an apple every day."],
  ["banana","香蕉","🍌","/bəˈnɑː.nə/","The banana is yellow."],
  ["cat","猫","🐱","/kæt/","The cat is sleeping."],
  ["dog","狗","🐶","/dɒɡ/","My dog can run fast."],
  ["fish","鱼","🐟","/fɪʃ/","A fish lives in water."],
  ["bird","鸟","🐦","/bɜːd/","The bird can fly."],
  ["egg","鸡蛋","🥚","/eɡ/","I have an egg for breakfast."],
  ["milk","牛奶","🥛","/mɪlk/","Drink a glass of milk."],
  ["bread","面包","🍞","/bred/","This bread is soft."],
  ["water","水","💧","/ˈwɔː.tər/","Please give me some water."],
  ["sun","太阳","☀️","/sʌn/","The sun is very bright."],
  ["moon","月亮","🌙","/muːn/","The moon comes out at night."],
  ["star","星星","⭐","/stɑːr/","I can see a star."],
  ["tree","树","🌳","/triː/","A tall tree is in the garden."],
  ["flower","花","🌸","/ˈflaʊ.ər/","The flower smells good."],
  ["red","红色","🔴","/red/","The apple is red."],
  ["blue","蓝色","🔵","/bluː/","The sky is blue."],
  ["green","绿色","🟢","/ɡriːn/","Green leaves are on the tree."],
  ["yellow","黄色","🟡","/ˈjel.əʊ/","The banana is yellow."],
  ["one","一","1️⃣","/wʌn/","I have one book."],
  ["two","二","2️⃣","/tuː/","There are two cats."],
  ["three","三","3️⃣","/θriː/","She has three pens."],
  ["book","书","📖","/bʊk/","This book is interesting."],
  ["pen","钢笔","🖊️","/pen/","I write with a pen."]
 ],
 [
  ["mother","妈妈","👩","/ˈmʌð.ər/","My mother is cooking."],
  ["father","爸爸","👨","/ˈfɑː.ðər/","My father reads a book."],
  ["sister","姐妹","👧","/ˈsɪs.tər/","My sister is happy."],
  ["brother","兄弟","👦","/ˈbrʌð.ər/","My brother is tall."],
  ["friend","朋友","🤝","/frend/","He is my best friend."],
  ["teacher","老师","👩‍🏫","/ˈtiː.tʃər/","Our teacher is kind."],
  ["doctor","医生","👨‍⚕️","/ˈdɒk.tər/","The doctor helps people."],
  ["school","学校","🏫","/skuːl/","We go to school by bus."],
  ["home","家","🏠","/həʊm/","I go home at five."],
  ["bed","床","🛏️","/bed/","The cat is on the bed."],
  ["chair","椅子","🪑","/tʃeər/","Please sit on the chair."],
  ["door","门","🚪","/dɔːr/","Close the door, please."],
  ["window","窗户","🪟","/ˈwɪn.dəʊ/","Open the window."],
  ["hand","手","✋","/hænd/","Wash your hands."],
  ["eye","眼睛","👁️","/aɪ/","She has big eyes."],
  ["ear","耳朵","👂","/ɪər/","Rabbits have long ears."],
  ["mouth","嘴","👄","/maʊθ/","Open your mouth."],
  ["foot","脚","🦶","/fʊt/","My foot hurts."],
  ["rain","雨","🌧️","/reɪn/","The rain is heavy today."],
  ["snow","雪","❄️","/snəʊ/","Children love the snow."],
  ["wind","风","🌬️","/wɪnd/","The wind is cold."],
  ["cloud","云","☁️","/klaʊd/","A white cloud is in the sky."],
  ["hot","热的","🥵","/hɒt/","It is hot in summer."],
  ["cold","冷的","🥶","/kəʊld/","It is cold in winter."]
 ],
 [
  ["run","跑","🏃","/rʌn/","I run in the park."],
  ["jump","跳","🤸","/dʒʌmp/","Frogs can jump high."],
  ["swim","游泳","🏊","/swɪm/","Fish can swim."],
  ["fly","飞","🛫","/flaɪ/","Birds fly in the sky."],
  ["read","阅读","📚","/riːd/","I read a story every night."],
  ["write","写","✍️","/raɪt/","Write your name here."],
  ["sing","唱歌","🎤","/sɪŋ/","Let's sing a song."],
  ["dance","跳舞","💃","/dɑːns/","She can dance well."],
  ["happy","开心的","😄","/ˈhæp.i/","I am happy today."],
  ["sad","难过的","😢","/sæd/","Don't be sad."],
  ["angry","生气的","😠","/ˈæŋ.ɡri/","He looks angry."],
  ["tired","疲惫的","😴","/ˈtaɪəd/","I am tired after work."],
  ["big","大的","🐘","/bɪɡ/","An elephant is big."],
  ["small","小的","🐭","/smɔːl/","A mouse is small."],
  ["fast","快的","⚡","/fɑːst/","The train is fast."],
  ["slow","慢的","🐢","/sləʊ/","A turtle is slow."],
  ["train","火车","🚆","/treɪn/","The train is coming."],
  ["plane","飞机","✈️","/pleɪn/","The plane flies high."],
  ["ship","轮船","🚢","/ʃɪp/","A big ship is on the sea."],
  ["bike","自行车","🚲","/baɪk/","I ride a bike to school."],
  ["beach","沙滩","🏖️","/biːtʃ/","We play on the beach."],
  ["mountain","山","⛰️","/ˈmaʊn.tɪn/","The mountain is very high."],
  ["forest","森林","🌲","/ˈfɒr.ɪst/","Many trees are in the forest."],
  ["city","城市","🏙️","/ˈsɪt.i/","Shanghai is a big city."]
 ]
];
const LEVEL_NAMES = ["启蒙","进阶","挑战"];
const MODE_NAMES  = {pick:"看图识词",listen:"听音辨义",spell:"字母拼词",talk:"口语跟读",
                     grammar:"语法小达人",sentence:"情景选句"};
const WORD_MODES  = ["pick","listen","spell","talk"];
const TOTAL_Q = 10;
/* 分年级：所有学习、闯关、对战题目都严格来自所选年级 */
/* 题库是否完整加载：content.js 由 start-pc.bat / build-content.py 生成，缺失时退回内置 WORDS 演示库 */
function contentOK(){
  return typeof CONTENT!=="undefined" && !!CONTENT &&
         Array.isArray(CONTENT.GRADES) && CONTENT.GRADES.length>0 &&
         typeof CONTENT.byId==="function" && typeof CONTENT.allWords==="function";
}
function gradeInfo(){return contentOK()?CONTENT.byId(state.grade):null}
/* R54：词池已按年级分家——课本年级只出教材词，拓展词库只出自建词。
   requireEmoji 在课本年级会返回空数组，故兜底退回该年级完整词池，
   保证「每日一词」等调用点不会因空池崩溃。 */
function gradeWords(){
  const g=gradeInfo();
  if(!g)return WORDS[state.level];
  if(typeof CONTENT!=="undefined"&&typeof CONTENT.wordsFor==="function"){
    const pool=CONTENT.wordsFor(state.grade,{requireEmoji:state.mode==="pick"});
    return (pool&&pool.length)?pool:CONTENT.wordsFor(state.grade);
  }
  return g.words;
}
function gradeLevel(){const g=gradeInfo();return g?g.level:state.level}
function gradeName(){const g=gradeInfo();return g?g.name:LEVEL_NAMES[state.level]+"级"}
const SRC_NAMES = {auto:"自动（真人优先）",online:"在线真人发音",system:"系统离线 TTS"};
const ASR_NAMES = {auto:"自动（系统识别）",compat:"遥控器上屏"};
const SRC_ORDER = ["auto","online","system"];
const ASR_ORDER = ["auto","compat"];

/* ---------------- 状态与存储 ---------------- */
const LS_BEST="eq_best_v1", LS_SET="eq_settings_v1", LS_WRONG="eq_wrong_v1",
      LS_MASTER="eq_master_v1", LS_MEM="eq_memory_v2", LS_FOCUS="eq_focus_v1";
function load(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
const cfg=load(LS_SET,{});

/* -------- 艾宾浩斯记忆档案（跨难度共享，旧错词本自动迁移） -------- */
const memDB=load(LS_MEM,{});
if(MEM.migrate(load(LS_WRONG,[]),memDB))save(LS_MEM,memDB);

/* 「刚学词专项」：学堂学完某场景后记录，24 小时内闯关优先出这些词 */
const _focus=load(LS_FOCUS,null);
const focusValid=_focus&&Array.isArray(_focus.keys)&&_focus.keys.length>0&&
                 (Date.now()-(_focus.at||0)<86400000);

/* R54 年级结构（发起人 2026-12-09 拍板）：可见年级只有 GRADE_CHOICES，
   六份 grade-N.json 数据保留但 1/2/6 退出列表；本地旧存档若还留着隐藏年级，
   归一到最后一个有教材素材的年级（当前五年级），避免「隐藏却仍在用」。 */
function defaultGrade(){
  if(!contentOK()||!CONTENT.GRADE_CHOICES)return 5;
  const t=CONTENT.TEXTBOOK_GRADES||[];
  return t.length?t[t.length-1]:5;
}
function validGrade(n){
  return contentOK()&&!!CONTENT.GRADE_CHOICES&&CONTENT.GRADE_CHOICES.indexOf(+n)>=0;
}
/* R80：题型合法性按年级词源一刀切——
   课本年级只有课本单词（📚 占位、无真实 emoji），不能出「看图识词」；
   🧩 拓展词库（7）只有自建单词，grammar / sentences 均为空，不能出
   「语法小达人 / 情景选句」（否则 makeTextDeckFrom 空池补位死循环）。
   两边都只在入口剔除，不抛错也不出空题。 */
function modeOK(m,g){
  if(contentOK()&&CONTENT.EXTRA_ID&&+g===CONTENT.EXTRA_ID)return WORD_MODES.indexOf(m)>=0;
  if(m!=="pick")return true;
  return !(contentOK()&&CONTENT.isTextbookGrade&&CONTENT.isTextbookGrade(g));
}
function normalizeMode(){ if(!modeOK(state.mode,state.grade))state.mode="listen"; }

const state = {
  screen:"home", mode:"pick", level:0,
  grade:validGrade(cfg.grade)?+cfg.grade:defaultGrade(),
  sound:cfg.sound!==false, voice:cfg.voice!==false,
  voiceSrc:SRC_ORDER.includes(cfg.voiceSrc)?cfg.voiceSrc:"auto",
  slow:cfg.slow===true,
  asrMode:ASR_ORDER.includes(cfg.asrMode)?cfg.asrMode:"auto",
  spellDiff:cfg.spellDiff==="easy"?"easy":"normal",  // 拼词难度：easy 仅目标字母，normal 含干扰字母
  smart:cfg.smart!==false,              // 智能出题：自动混入到期复习词与易错词
  best:load(LS_BEST,0), memory:memDB,
  focusWords:focusValid?_focus.keys:[], focusScene:focusValid?_focus.scene:null, usedFocus:false,
  // 发音状态
  onlineOK:false, onlineFailed:false, voiceAudio:null, onlineTimer:null, _speakTimer:null,
  // 识别状态
  voiceTries:0, asrActive:false, webASR:null,
  // 本局
  deck:[], tags:[], total:TOTAL_Q, retryCount:{},
  session:{fresh:0,due:0,weak:0,again:0,wrong:0},
  qi:0, score:0, combo:0, maxCombo:0, lives:3, correct:0,
  q:null, options:null, locked:false, review:false,
  spelling:[], letterPool:[], usedIdx:[]
};
state.level=gradeLevel();          // 年级决定旧版难度索引（干扰项 / 补位词）
normalizeMode();                    // R54：课本年级自动避开看图识词
function saveSettings(){save(LS_SET,{sound:state.sound,voice:state.voice,voiceSrc:state.voiceSrc,slow:state.slow,asrMode:state.asrMode,spellDiff:state.spellDiff,smart:state.smart,grade:state.grade})}
function saveMemory(){save(LS_MEM,state.memory)}
function setFocusWords(keys,sceneId){
  state.focusWords=keys.slice();state.focusScene=sceneId;
  save(LS_FOCUS,{keys:state.focusWords,scene:sceneId,at:Date.now()});
}
function clearFocus(){
  state.focusWords=[];state.focusScene=null;
  save(LS_FOCUS,{keys:[],scene:null,at:Date.now()});
  renderHome();toast("已取消「刚学词专项」，恢复正常出题");
}
function memSummary(){return MEM.summary(state.memory)}
function wrongList(){return MEM.wrongKeys(state.memory)}
/* 一次作答写入记忆档案，返回给 UI 的复习提示 */
function recordAnswer(word,ok){
  const r=MEM.grade(state.memory,word,ok);
  saveMemory();
  return {rec:r,stage:MEM.stageLabel(r.s),due:MEM.formatDue(r.due)};
}

/* ---------------- 工具 ---------------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
/* 标注英文内容，便于屏幕阅读器 / TTS 按英文发音 */
function en(s){return '<span lang="en">'+esc(s)+'</span>'}

/* ---------------- 小喇叭：任意英语文本旁的一键发音按钮 ----------------
   用法：spk("I eat an apple.")  →  渲染成 <button class="spk" data-say="...">🔊</button>
   点击事件由全局委托统一处理（见 bindSpeaker），因此任何位置插进来都能用。
   文本走 esc() 转义后放进 data-say，避免引号/尖括号破坏 HTML。 */
/* R77：中文文本不生成喇叭——含汉字且英文字母 ≤1 视为中文选项/释义，点了也没必要发音。
   中英混排（如「apple 苹果」英文为主）仍保留喇叭。判据放在 spk 源头，单机与对战选项统一生效。 */
function isZhSpeechText(t){
  const s=String(t||"");
  const han=(s.match(/[\u4e00-\u9fff]/g)||[]).length;
  const lat=(s.match(/[A-Za-z]/g)||[]).length;
  return han>0 && lat<=1;
}
function spk(text){
  if(!text) return "";
  const t=String(text).trim();
  if(!t) return "";
  if(isZhSpeechText(t)) return "";   // R77：中文选项不挂喇叭
  return '<button class="spk" type="button" tabindex="-1" aria-label="朗读" '+
    'data-say="'+esc(t).replace(/"/g,"&quot;")+'" title="点我朗读">🔊</button>';
}
/* 小喇叭 + 文本的组合：把喇叭放在英文后面 */
function enSpk(s){ return en(s)+spk(s); }
/* shuffle / esc / norm / editDistance / similarity 已迁移至 pc/core/quiz.js（纯逻辑层，先于本文件加载） */
let toastTimer;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2400)}

/* ---------------- 音效（Web Audio，离线生成） ----------------
   R29：原来 0.022–0.07 的增益相对人声几乎听不见；现在音效总线统一走
   DynamicsCompressor 限幅（与语音 voiceComp 同参数），提高到与人声相当，
   并加入谐波层 / 琶音 / 连击升调，避免提升后削波。 */
let actx=null,sfxComp=null,sfxBus=null;
function ensureAudio(){
  if(!actx){
    try{
      actx=new (window.AudioContext||window.webkitAudioContext)();
      sfxComp=actx.createDynamicsCompressor();
      sfxComp.threshold.value=-18;sfxComp.knee.value=12;sfxComp.ratio.value=4;
      sfxComp.attack.value=.004;sfxComp.release.value=.18;
      sfxBus=actx.createGain();sfxBus.gain.value=.9;
      sfxBus.connect(sfxComp);sfxComp.connect(actx.destination);
    }catch(e){actx=null;sfxBus=null}
  }
  if(actx&&actx.state==="suspended")actx.resume();
}
function tone(freq,dur,type="sine",vol=.22,delay=0,glide=0){
  if(!actx||!sfxBus)return;
  const t0=actx.currentTime+delay,o=actx.createOscillator(),g=actx.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t0);
  if(glide)o.frequency.exponentialRampToValueAtTime(glide,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.018);
  g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  o.connect(g);g.connect(sfxBus);o.start(t0);o.stop(t0+dur+.02);
}
function sfx(n){
  if(!state.sound)return;ensureAudio();if(!actx||!sfxBus)return;
  const semis=Math.min(7,Math.max(0,(state.combo||0)-2));   // ≥3 连击逐题升调
  const up=f=>f*Math.pow(2,semis/12);
  if(n==="move"){tone(680,.06,"sine",.16);tone(1020,.05,"sine",.10,.03)}
  else if(n==="ok"){tone(740,.09,"triangle",.24);tone(1110,.10,"sine",.12,.05)}
  else if(n==="right"){
    [523,659,784,1047].forEach((f,i)=>{
      tone(up(f),.20,"triangle",.18,i*.075);
      tone(up(f)*2,.14,"sine",.06,i*.075+.01);   // 谐波层：更亮、更有成就感
    });
  }
  else if(n==="wrong"){tone(300,.20,"sine",.20);tone(220,.26,"triangle",.14,.10,180)}
  else if(n==="type")tone(880,.045,"sine",.14)
  else if(n==="win"){[523,659,784,1047,1319].forEach((f,i)=>{tone(f,.28,"triangle",.14,i*.11);tone(f*1.5,.18,"sine",.04,i*.11)})}
  else if(n==="lose"){[392,330,262].forEach((f,i)=>tone(f,.32,"sine",.20,i*.16))}
}

/* ==========================================================
   发音：统一音频管线 + 响度归一化
   ------------------------------------------------------------
   优先级（任一级失败自动降级到下一级）：
     1) 在线 API  /api/tts —— 适配新单词/新例句，服务端合成后落盘缓存
     2) 本地预生成 voice/manifest.json —— 命中即播，零延迟、离线可用
     3) 有道真人录音（仅单词）
     4) 系统 TTS（Android 原生 / 浏览器 speechSynthesis）

   音量不一致的根因与解法：
     以前单词走 <audio> 播真人录音、例句走系统 TTS，两条链路的电平体系
     完全不同，所以听起来忽大忽小。现在所有来源的音频都汇入同一个
     GainNode，并按来源做响度补偿 + DynamicsCompressor 限幅，
     输出电平一致。
   ========================================================== */

/* 各来源的兜底增益。实测证明「按音源给固定增益」几乎无效：
   同一音源内部电平差异也很大（有道真人 apple RMS=0.120、cat=0.054），
   固定增益只能把整体差异从 68.9% 降到 63.4%。
   真正有效的是逐条标定：scripts/calibrate-voice.py 实测每条 RMS，
   把补偿系数写进 manifest 的 gain 字段，前端按条应用。
   标定后所有语音 RMS 统一到 R34 新目标 0.13，差异 0%。
   这里的固定值只在 manifest 缺少 gain 时兜底。 */
const VOICE_GAIN = { api: 1.0, local: 1.0, youdao: 1.0, tts: 1.0 };
/* 统一目标电平：所有语音最终都拉到这个增益 */
const VOICE_MASTER = 1.80;  /* R39 v1.0.6 返工：1.44 再加约 20% 响度；限幅同步强化，保证峰值 <1 */

/* R39：末端软限幅曲线。本轮 1.44→1.80 后把起始压缩段前移，模拟 616 条仍无削波。 */
const VOICE_LIMIT_KNEE = 0.55, VOICE_LIMIT_CEIL = 0.90;
function makeVoiceLimiterCurve(){
  const n = 8192, curve = new Float32Array(n);
  const span = VOICE_LIMIT_CEIL - VOICE_LIMIT_KNEE;
  for(let i = 0; i < n; i++){
    const x = -1 + 2 * i / (n - 1);
    const a = Math.abs(x);
    curve[i] = a <= VOICE_LIMIT_KNEE
      ? x
      : Math.sign(x) * (VOICE_LIMIT_KNEE + span * Math.tanh((a - VOICE_LIMIT_KNEE) / span));
  }
  return curve;
}

let voiceCtx = null, voiceComp = null, voiceMaster = null, voiceLimiter = null;
function ensureVoiceCtx(){
  if(voiceCtx) return voiceCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if(!AC) return null;
  try{
    voiceCtx = new AC();
    voiceComp = voiceCtx.createDynamicsCompressor();
    /* 压缩器：阈值 -18dB、比率 4，起到「自动响度对齐 + 防爆音」作用 */
    voiceComp.threshold.value = -18;
    voiceComp.knee.value = 12;
    voiceComp.ratio.value = 4;
    voiceComp.attack.value = 0.004;
    voiceComp.release.value = 0.18;
    voiceMaster = voiceCtx.createGain();
    voiceMaster.gain.value = VOICE_MASTER;
    voiceComp.connect(voiceMaster);
    if(voiceCtx.createWaveShaper){
      voiceLimiter = voiceCtx.createWaveShaper();
      voiceLimiter.curve = makeVoiceLimiterCurve();
      voiceLimiter.oversample = "4x";
      voiceMaster.connect(voiceLimiter);
      voiceLimiter.connect(voiceCtx.destination);
    }else{
      voiceMaster.connect(voiceCtx.destination);
    }
  }catch(e){ voiceCtx = null; }
  return voiceCtx;
}

/* 预生成语音清单：文本 → 文件名。由 scripts/gen-voice.js 生成并随构建分发。 */
let voiceManifest = null, voiceManifestTried = false;
function loadVoiceManifest(){
  if(voiceManifestTried) return voiceManifest;
  voiceManifestTried = true;
  try{
    const xhr = new XMLHttpRequest();
    xhr.open("GET", "voice/manifest.json", false);   // 同步：保证首次发音前就绪
    xhr.send(null);
    if(xhr.status === 200 || (xhr.status === 0 && xhr.responseText)) {
      const m = JSON.parse(xhr.responseText);
      voiceManifest = (m && m.items) ? m.items : null;
    }
  }catch(e){ voiceManifest = null; }
  return voiceManifest;
}

/* 当前正在播放的语音（用于打断，避免串音） */
let voiceSrcNode = null, voiceAbort = null;

function stopOnline(){
  if(state.onlineTimer){clearTimeout(state.onlineTimer);state.onlineTimer=null}
  if(voiceAbort){ try{voiceAbort.abort()}catch(e){} voiceAbort=null }
  if(voiceSrcNode){ try{voiceSrcNode.stop()}catch(e){} voiceSrcNode=null }
  if(state.voiceAudio){
    // 必须先摘掉回调再清空 src，否则 src="" 会触发 error 导致重复降级朗读
    try{state.voiceAudio.oncanplay=null;state.voiceAudio.onerror=null;state.voiceAudio.pause();state.voiceAudio.src=""}catch(e){}
    state.voiceAudio=null;
  }
}

/* 取消「听音辨义」安排的延迟朗读，避免换题 / 离开本局后仍播上一题 */
function cancelDelayedSpeak(){
  if(state._speakTimer){clearTimeout(state._speakTimer);state._speakTimer=null}
  cancelTextNext();   // R75：换题/离开时撤销待切题令牌，避免旧题超时切到新题
  hideTipBanner();    // R79：换题/离开时收起语法提示弹幕，避免残留
}

/* 统一播放：把一段音频 buffer 送进增益 + 压缩器链路。
   gainOverride 来自 manifest 的逐条标定值，优先于按音源的兜底增益。 */
function playBuffer(buf, gainKey, onDone, gainOverride){
  const ctx = ensureVoiceCtx();
  if(!ctx){ onDone && onDone(false); return; }
  try{
    if(ctx.state === "suspended") ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = (typeof gainOverride === "number" && gainOverride > 0)
      ? gainOverride : (VOICE_GAIN[gainKey] || 1.0);
    src.connect(g); g.connect(voiceComp);
    voiceSrcNode = src;
    src.onended = () => { if(voiceSrcNode === src) voiceSrcNode = null; onDone && onDone(true); };
    src.start(0);
  }catch(e){ onDone && onDone(false); }
}

/* 拉取音频并解码。abortSignal 用于换题时打断 */
function fetchDecode(url, signal){
  const ctx = ensureVoiceCtx();
  if(!ctx) return Promise.reject(new Error("no AudioContext"));
  return fetch(url, signal ? { signal } : undefined)
    .then(r => { if(!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
    .then(ab => ctx.decodeAudioData(ab));
}

/* 第 1 级：在线 API（服务端合成 + 落盘缓存），能适配新单词/新例句。
   API 返回的音频没有预先标定，这里解码后实测 RMS 现场算增益，
   保证与预生成语音音量一致（否则新句子会比老句子响或轻）。 */
function playApiTts(text, o, fallback){
  stopOnline();
  let settled = false, timedOut = false;
  const fail = () => { if(settled) return; settled = true; fallback(); };
  try{
    const ctl = new AbortController();
    voiceAbort = ctl;
    const timer = setTimeout(() => { timedOut = true; try{ctl.abort()}catch(e){} }, 9000);
    const q = "?text=" + encodeURIComponent(text) + (o && o.slow ? "&slow=1" : "");
    fetchDecode("api/tts" + q, ctl.signal)
      .then(buf => {
        clearTimeout(timer);
        if(settled) return;
        settled = true;
        state.onlineOK = true; state.onlineFailed = false;
        playBuffer(buf, "api", (o&&o.onDone)||null, measureGain(buf));
      })
      .catch((e) => {
        clearTimeout(timer);
        /* 被新发音打断的 abort 不算后端故障；超时或真实请求失败才让探测过期 */
        if(!e || e.name !== "AbortError" || timedOut) markTtsApiDown();
        fail();
      });
  }catch(e){ markTtsApiDown(); fail(); }
}

/* 实测 buffer 的 RMS 并换算成统一目标电平所需的增益。
   与 scripts/calibrate-voice.py 用同一套常量，保证两条链路结果一致。 */
/* R34：目标 0.085 → 0.13；增益上限 4.0 → 6.0（否则 43 条达不到新目标，一致性退化到 32.4%）。
   R39 不再改逐条 manifest：只在总线增益上再提升 20%，并用末端软限幅收住峰值；与 calibrate-voice.py 同步。 */
const VOICE_TARGET_RMS = 0.13, VOICE_MAX_GAIN = 6.0, VOICE_MIN_GAIN = 0.25;
function measureGain(buf){
  try{
    const d = buf.getChannelData(0);
    let sum = 0;
    for(let i = 0; i < d.length; i++) sum += d[i] * d[i];
    const rms = Math.sqrt(sum / Math.max(1, d.length));
    if(!(rms > 0)) return 1.0;
    return Math.min(VOICE_MAX_GAIN, Math.max(VOICE_MIN_GAIN, VOICE_TARGET_RMS / rms));
  }catch(e){ return 1.0; }
}

/* 第 2 级：本地预生成音频（命中 manifest 即播，零延迟）
   播放时套用 manifest 里逐条标定的 gain，保证与其它语音音量一致。 */
function playLocalVoice(text, fallback, o){
  const mf = loadVoiceManifest();
  const hit = mf && mf[text];
  if(!hit || !hit.file){ fallback(); return; }
  stopOnline();
  let settled = false;
  const fail = () => { if(settled) return; settled = true; fallback(); };
  try{
    const ctl = new AbortController();
    voiceAbort = ctl;
    const timer = setTimeout(() => { try{ctl.abort()}catch(e){} }, 6000);
    fetchDecode("voice/" + hit.file, ctl.signal)
      .then(buf => {
        clearTimeout(timer);
        if(settled) return;
        settled = true;
        state.onlineOK = true; state.onlineFailed = false;
        playBuffer(buf, "local", (o&&o.onDone)||null, hit.gain);
      })
      .catch(() => { clearTimeout(timer); fail(); });
  }catch(e){ fail(); }
}

/* 后端是否可用（在线版才有 /api/tts）。
   不能用 state.onlineOK 判断——那是「在线音频播放成功」标志，由发音成功后才置位，
   拿它做前置条件会形成循环依赖，导致首次发音永远跳过 API。
   这里独立探测：同一 origin 下 /api/health 存在即视为有后端。 */
const TTS_API_RETRY_MS = 30000;
let ttsApiState = null;       // null=未探测 true=可用 false=不可用
let ttsApiCheckedAt = 0;
let ttsApiProbing = false;
const ttsApiWaiters = [];

function ttsApiLocalOnly(){
  /* file:// / content:// 打开的单文件版一定没有后端，省一次必然失败的请求 */
  return location.protocol === "file:" || location.protocol === "content:";
}
function ttsApiSet(ok){
  ttsApiState = ok;
  ttsApiCheckedAt = Date.now();
  ttsApiProbing = false;
  ttsApiWaiters.splice(0).forEach(cb => cb(ok));
}
/* 异步探测：不阻塞主线程；失败后隔 TTS_API_RETRY_MS 允许重试，
   服务短暂不可用不会被永久判为「无 API」。 */
function probeTtsApi(cb){
  if(ttsApiLocalOnly()){ cb(false); return; }
  if(ttsApiState === true){ cb(true); return; }
  if(ttsApiState === false && Date.now() - ttsApiCheckedAt < TTS_API_RETRY_MS){ cb(false); return; }
  if(ttsApiProbing){ ttsApiWaiters.push(cb); return; }
  ttsApiWaiters.push(cb);   // 首次调用者也排队，探测结束后统一回调
  ttsApiProbing = true;
  let done = false;
  const finish = (ok) => { if(done)return; done=true; ttsApiSet(ok); };
  try{
    const ctl = new AbortController();
    const timer = setTimeout(() => { try{ctl.abort()}catch(e){} }, 4000);
    fetch("api/health", { signal: ctl.signal, cache: "no-store" })
      .then(r => finish(!!(r && r.ok)))
      .catch(() => finish(false))
      .finally(() => clearTimeout(timer));
  }catch(e){ finish(false); }
}
/* API 链路失败（服务重启等）时让探测结果过期，下次发音可重新探测。 */
function markTtsApiDown(){ if(ttsApiState === true) ttsApiSet(false); }

function speak(text,o){
  o=o||{};
  if(!state.voice||!text)return;
  const t=String(text).trim();
  if(!t)return;
  /* 在线版：优先 /api/tts（服务端合成 + 落盘缓存，能适配新单词/新例句），
     失败自动降级到本地预生成音频，再降级到真人录音 / 系统 TTS。
     离线单文件版没有后端，直接走本地预生成音频。 */
  const afterProbe = (apiOk) => {
    if(state.voiceSrc!=="offline" && apiOk){
      playApiTts(t,o,()=>playLocalVoice(t,()=>fallbackSpeak(t,o),o));
      return;
    }
    playLocalVoice(t,()=>fallbackSpeak(t,o),o);
  };
  if(state.voiceSrc === "offline" || ttsApiLocalOnly()){ afterProbe(false); return; }
  probeTtsApi(afterProbe);
}

/* 第 3、4 级：有道真人录音（仅单词）→ 系统 TTS */
function fallbackSpeak(t,o){
  const isWord=/^[A-Za-z][A-Za-z'-]{0,28}$/.test(t);
  const useOnline=isWord&&(state.voiceSrc==="online"||(state.voiceSrc==="auto"&&!state.onlineFailed));
  if(useOnline){playOnlineWord(t,()=>systemSpeak(t,o),o);return}
  systemSpeak(t,o);
}
/* R75：句子朗读完成回调——有 utterance.onend 时接上，否则由调用方超时兜底。 */
function fireSpeakDone(o){ if(o&&typeof o.onDone==="function")o.onDone() }

function playOnlineWord(word,fallback,o){
  stopOnline();
  let settled=false;
  const fail=()=>{if(settled)return;settled=true;state.onlineFailed=true;stopOnline();fallback()};
  try{
    const ctl=new AbortController();voiceAbort=ctl;
    const timer=setTimeout(()=>{try{ctl.abort()}catch(e){}},8000);
    /* 真人录音同样走统一增益链路并实测标定，音量与 TTS 对齐 */
    fetchDecode("https://dict.youdao.com/dictvoice?audio="+encodeURIComponent(word)+"&type=2",ctl.signal)
      .then(buf=>{
        clearTimeout(timer);
        if(settled)return;settled=true;
        state.onlineOK=true;state.onlineFailed=false;
        playBuffer(buf,"youdao",(o&&o.onDone)||null,measureGain(buf));
      })
      .catch(()=>{clearTimeout(timer);fail()});
  }catch(e){fail()}
}
function systemSpeak(text,o){
  const slow=o.slow!==undefined?o.slow:state.slow;
  // 1) 原生 TTS（Android 壳，带 AudioAttributes / 语速控制）
  if(window.AndroidTTS&&typeof window.AndroidTTS.speak==="function"){
    window.AndroidTTS.speak(text,slow?1:0);return;
  }
  // 2) 浏览器 TTS
  if("speechSynthesis" in window){
    try{
      speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(text);
      u.lang="en-US";u.rate=slow?.6:.86;u.pitch=1;u.volume=1;
      /* R75：句子读完触发 onDone 驱动切题；单词朗读的 onDone 无害（调用方按需使用） */
      u.onend=()=>fireSpeakDone(o); u.onerror=()=>fireSpeakDone(o);
      speechSynthesis.speak(u);return;
    }catch(e){}
  }
  toast("当前环境不支持朗读，安装 APK 后可使用系统英文发音");
}
/* 例句朗读：与单词走同一条管线，音量自然一致 */
function speakSentence(s){speak(s,{slow:state.slow})}

/* 小喇叭：任意英语文本点一下就发音（单词/例句/场景句/题干/选项通用） */
function speakAny(text){
  if(!text)return;
  const t=String(text).trim();
  /* 去掉题干里的下划线占位与多余空白，避免朗读出奇怪停顿 */
  const clean=t.replace(/_{2,}/g," ").replace(/\s+/g," ").trim();
  if(!clean)return;
  if(isZhSpeechText(clean))return;   // R77 双保险：任何路径漏出的中文都不发音
  speak(clean,{});
  /* R33：不再叠加 sfx("type")——点喇叭只出语音，避免与发音同时发声被听成「好几个声音」 */
}

/* ==========================================================
   语音识别：接收「识别后的文字」并评分（norm/similarity 在 core/quiz.js）
   ========================================================== */
function setVoiceState(kind,main,sub){
  const mic=$("#mic-circle"),hint=$("#voice-hint"),vsub=$("#voice-sub");
  if(!mic||!hint)return;
  mic.className="mic-circle focusable"+(kind==="listening"?" listening":"");
  hint.textContent=main||"";
  if(vsub)vsub.textContent=sub||"";
}
function showSim(pct){
  const f=$("#sim-fill"),l=$("#sim-label");
  if(f)f.style.width=Math.max(0,Math.min(100,pct))+"%";
  if(l)l.textContent="发音相似度 "+pct+"%"+(pct>=90?" · 非常标准":pct>=75?" · 不错":" · 再试一次");
}
function focusVoiceSink(){
  const sink=$("#voice-sink");if(!sink)return;
  sink.value="";try{sink.focus({preventScroll:true})}catch(e){}
}
function startWebASR(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return false;
  try{
    if(state.webASR){try{state.webASR.abort()}catch(e){}}
    const r=new SR();
    state.webASR=r;r.lang="en-US";r.interimResults=false;r.maxAlternatives=5;r.continuous=false;
    r.onresult=e=>{const alts=[];const res=e.results[e.results.length-1];for(let i=0;i<res.length;i++)alts.push(res[i].transcript);handleVoiceResult(alts)};
    r.onerror=e=>handleVoiceStatus("error:"+e.error);
    r.onend=()=>{state.asrActive=false};
    r.start();state.asrActive=true;
    return true;
  }catch(e){return false}
}
/* R40：手机上「点按住」按钮的最小即时反馈。
   pointerdown/touchstart 直接进入聆听态，避免等 click 兜底导致看起来没反应；
   startVoiceInput 里有 600ms 防抖，pointerdown 后 click 不会重复启动识别。 */
let voiceStartGuard=0;
function startVoiceInput(){
  if(state.locked)return;
  const now=Date.now();
  if(now-voiceStartGuard<600)return;
  voiceStartGuard=now;
  state.asrActive=true;
  setVoiceState("listening","正在启动语音识别…","若没反应，可切换到「遥控器上屏」模式");
  // 通道 1：系统语音识别服务（Android 原生）
  if(state.asrMode==="auto"&&window.AndroidApp&&typeof window.AndroidApp.startVoice==="function"){
    window.AndroidApp.startVoice("en-US");return;
  }
  // 通道 2：浏览器 Web Speech（电脑预览）
  if(state.asrMode==="auto"&&startWebASR()){
    setVoiceState("listening","🎤 请读出这个单词","正在聆听…");return;
  }
  // 通道 3：遥控器语音键 / 系统语音助手「上屏」
  focusVoiceSink();
  setVoiceState("listening","请按住遥控器 🎤 语音键读单词","识别文字会自动填入；电脑上也可直接打字后回车");
}
function tryCompat(){
  focusVoiceSink();
  state.asrActive=true;
  setVoiceState("listening","请按住遥控器 🎤 语音键读单词","系统会把识别文字送到输入框；也可直接打字");
}
function stopVoiceInput(){
  state.asrActive=false;
  if(state.webASR){try{state.webASR.stop()}catch(e){}state.webASR=null}
  if(window.AndroidApp&&typeof window.AndroidApp.stopVoice==="function"){try{window.AndroidApp.stopVoice()}catch(e){}}
}
function handleVoiceStatus(s){
  if(!s||state.screen!=="game"||state.mode!=="talk")return;
  if(s==="listening"){setVoiceState("listening","🎤 请读出这个单词","正在聆听…");return}
  if(s==="thinking"){setVoiceState("thinking","识别中…","");return}
  if(s==="permission_ok"){startVoiceInput();return}
  if(s==="need_permission"||s==="permission_denied"){
    toast("麦克风权限未授予，已切换为上屏模式");tryCompat();return;
  }
  if(s==="unavailable"){
    toast("盒子未内置语音识别服务，已切换为上屏模式");
    state.asrMode="compat";saveSettings();renderSettings();tryCompat();return;
  }
  if(s.indexOf("error:")===0){
    const code=s.slice(6);
    const msg={no_match:"没听清，再说一次",speech_timeout:"超时了，再试一次",network:"网络异常，可用上屏模式",empty:"没有收到语音",audio:"麦克风被占用"}[code]||("识别失败（"+code+"）");
    state.locked=false;
    setVoiceState("retry",msg,"按 OK 重试，或按语音键再说一次");
    return;
  }
}
function handleVoiceResult(list){
  if(state.screen!=="game"||state.mode!=="talk"||state.locked)return;
  if(!list||!list.length){handleVoiceStatus("error:empty");return}
  state.asrActive=false;
  const target=state.q[0];
  let best=0,bestText=list[0];
  list.forEach(t=>{const s=similarity(t,target);if(s>best){best=s;bestText=t}});
  const pct=Math.round(best*100);
  showSim(pct);
  setVoiceState("got","识别到：「"+bestText+"」","相似度 "+pct+"%");
  if(best>=.75){
    onCorrect(best>=.999?1:.85);
  }else if(state.voiceTries<1){
    state.voiceTries++;
    setVoiceState("retry","差一点点，再读一次 🔁","也可以按 OK 重试");
  }else{
    onWrong(false,-1);
  }
}
window.__voiceResult=handleVoiceResult;
window.__voiceError=code=>handleVoiceStatus("error:"+(code||"unknown"));
window.__voiceStatus=handleVoiceStatus;
/* 供 learn.js / 调试面板 / 小喇叭按钮统一调用 */
window.speak=speak;
window.speakSentence=speakSentence;
window.speakAny=speakAny;
window.spk=spk;
window.enSpk=enSpk;

/* ---------------- 画布缩放 / 横竖屏 ----------------
   高度固定 1080 逻辑像素，宽度按屏幕比例动态伸展（弹性画布）：
   · 横屏 / 电视 / PC：等比按高度铺满，逻辑宽度 = 屏宽 / 缩放比（H4 不变）
   · 竖屏（R60/R62）：默认按宽度 fit（整屏可见、上下留黑边，即 R60 之前的原样）；
     双指捏合可临时放大到铺满甚至更大、再捏回整屏，松手切横屏后自动恢复默认整屏。
     命中测试交给 CSS transform，浏览器自动把点击/焦点映射回逻辑坐标——不做手写
     「屏幕→逻辑」换算，避免坐标错位。
   · 顶栏角落的 🔄 开关可把画面手动旋转 90° 铺满竖屏，
     无需打开系统「自动旋转」；系统真的横过来后开关自动复位
*/
let manualRotate=false, rotLockTried=false;
/* R60/R62：竖屏视图状态。zoom 为手势缩放倍率（∈[minZoom,3]，见 portraitMinZoom），panX/panY 为平移屏幕像素。
   portraitZoomTouched 标记用户是否捏合过：未捏合恒用默认整屏，保证竖屏默认是原样；
   仅在竖屏未旋转时生效；横屏 / 旋转 / PC 路径一律忽略，行为完全不动。 */
let viewZoom=1, viewPanX=0, viewPanY=0, portraitZoomTouched=false;
/* R62：竖屏缩放下限 = 按宽度 fit 的倍率（画面宽恰好=视口宽，上下留黑边），
   即竖屏默认整屏可见的原样。竖屏满足 W/H < 1920/1080，故本值恒 <1。 */
function portraitMinZoom(){
  const W=Math.max(320,innerWidth),H=Math.max(240,innerHeight);
  return (W/1920)/(H/1080);
}
function isTouchDevice(){
  return ("ontouchstart" in window)||navigator.maxTouchPoints>0||
         (window.matchMedia&&matchMedia("(hover:none) and (pointer:coarse)").matches);
}
function fit(){
  const W=Math.max(320,innerWidth),H=Math.max(240,innerHeight),app=$("#app");
  if(manualRotate&&W>H*1.08)manualRotate=false;   // 系统已横屏，自动复位
  const rotated=manualRotate&&H>W*1.08;
  const vw=rotated?H:W,vh=rotated?W:H;            // 旋转后的逻辑视口
  const design=1920/1080;
  const portrait=!rotated&&vw/vh<design-0.02;     // R60：竖屏（未手动旋转）
  let s,left=0,top=0;
  if(vw/vh>=design-0.02){
    /* 横屏 / 电视 / PC：原样按高度铺满。离开竖屏复位手势状态，H4 行为不变 */
    viewZoom=1;viewPanX=0;viewPanY=0;portraitZoomTouched=false;
    s=vh/1080;
    app.style.width=Math.max(1920,vw/s)+"px";
    app.style.height="1080px";
  }else if(portrait){
    /* R60/R62 竖屏：默认按宽度 fit（未捏合时 viewZoom=minZoom）整屏可见；捏合过则用
       viewZoom∈[minZoom,3]。base 按高度铺满，缩放后 cw>=W 恒成立（宽度不露边），
       ch 可能 <H（全览态上下留黑边）。水平：cw>=W 平移夹在 [W-cw,0]；
       垂直：ch>=H 夹在 [H-ch,0]，否则居中留边。逻辑坐标 (x,y) → 屏幕 (left+s*x, top+s*y)，
       CSS transform 自带命中测试，点击委托 / 焦点环 / 滑动翻词坐标天然对齐。 */
    if(!portraitZoomTouched)viewZoom=portraitMinZoom();
    const base=vh/1080;
    s=base*viewZoom;
    app.style.width="1920px";app.style.height="1080px";
    const cw=1920*s,ch=1080*s;
    viewPanX=Math.min(0,Math.max(W-cw,viewPanX));
    viewPanY=ch>=H ? Math.min(0,Math.max(H-ch,viewPanY)) : (H-ch)/2;
    left=viewPanX;top=viewPanY;
  }else{
    /* 极端纵向的旋转态：沿用旧逻辑（居中留边），不引入手势 */
    viewZoom=1;viewPanX=0;viewPanY=0;portraitZoomTouched=false;
    s=vw/1920;
    app.style.width="1920px";app.style.height="1080px";
    top=(vh-1080*s)/2;
  }
  app.style.setProperty("--s",s);
  app.style.transformOrigin="0 0";
  if(rotated){
    /* 逻辑 (x,y) → 物理 (W-y, x)：先缩放，再顺时针转 90°，再平移到屏幕左上角 */
    app.style.transform="translate("+W+"px,0px) rotate(90deg) scale("+s+")";
    app.style.left="0px";app.style.top="0px";
  }else{
    app.style.transform="scale("+s+")";
    app.style.left=left+"px";app.style.top=top+"px";
  }
  document.body.classList.toggle("touch",isTouchDevice());
  syncViewport(portrait);
  /* R67：旋转项已收进「⋯」菜单，状态同步到菜单项的图标与文案（不再改角落按钮）。
     菜单项默认隐藏，suggest 呼吸提示随之取消，避免打开菜单时无故闪烁。 */
  const rbtn=$("#btn-rotate"),rico=$("#rotate-ico"),rtx=$("#rotate-tx");
  if(rbtn)rbtn.classList.toggle("on",manualRotate);
  if(rico)rico.textContent=manualRotate?"🔃":"🔄";
  if(rtx)rtx.textContent=manualRotate?"恢复竖屏":"旋转画面 / 横屏铺满";
  /* R32：全屏按钮与旋转按钮共用 manualRotate 状态，任一路径触发后都同步，避免图标脱节 */
  syncFullscreenBtn();
}
/* R60：仅竖屏放开 viewport 用户缩放（横屏保持 user-scalable=no 以免误触）。
   每次方向变化时同步 meta；浏览器原生双指缩放作用于页面，会与容器 transform 打架，
   因此这里只放开限制，实际缩放由下面的容器手势拦截处理（preventDefault）。 */
let lastVpMode=null;
function syncViewport(portrait){
  const mode=portrait?"p":"l";
  if(mode===lastVpMode)return;
  lastVpMode=mode;
  const m=document.querySelector('meta[name=viewport]');
  if(!m)return;
  m.setAttribute("content",portrait
    ? "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=yes, viewport-fit=cover"
    : "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover");
}
/* R60 竖屏手势：单指拖动平移 + 双指捏合缩放；命中测试交给 CSS transform，
   不手写坐标换算。只在竖屏未旋转时生效；横屏 / 电视 / PC / 学习卡翻词区不介入。 */
function isPortraitView(){
  const W=Math.max(320,innerWidth),H=Math.max(240,innerHeight);
  return !manualRotate&&W/H<1920/1080-0.02;
}
(function bindPortraitGestures(){
  const stage=$("#stage");if(!stage)return;
  let mode=null,last=null,pinch=null;
  /* R89：记录双指起始距离 / 中点 / 缩放与平移，作为锚点守恒的基准 */
  function startPinch(a,b){
    mode="pinch";
    pinch={ d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1,zoom:viewZoom,
            mx:(a.clientX+b.clientX)/2,my:(a.clientY+b.clientY)/2,
            panX:viewPanX,panY:viewPanY };
  }
  stage.addEventListener("touchstart",e=>{
    if(!isPortraitView())return;
    /* R89：排除列表只对单指拖拽生效——登录页输入框等处双指捏合仍可缩放 */
    const excluded=e.target.closest&&e.target.closest("#learn-card,.tb-list,.tb-nav,.net-input,input,textarea,.bt-ptt");
    if(e.touches.length===1){
      if(excluded)return;
      mode="pan";last={x:e.touches[0].clientX,y:e.touches[0].clientY};
    }else if(e.touches.length===2){
      startPinch(e.touches[0],e.touches[1]);
    }
  },{passive:true});
  stage.addEventListener("touchmove",e=>{
    if(!isPortraitView())return;
    if(e.touches.length>=2){
      if(mode!=="pinch"){startPinch(e.touches[0],e.touches[1]);e.preventDefault();return}
      const a=e.touches[0],b=e.touches[1];
      const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1;
      const mx=(a.clientX+b.clientX)/2,my=(a.clientY+b.clientY)/2;
      e.preventDefault();
      /* R62：下限由写死的 1 改为按宽度 fit 的倍率，允许一路缩回整屏可见的原样；
         一旦捏合即标记，之后按用户的 viewZoom 走，切横屏再回来自动恢复默认整屏 */
      portraitZoomTouched=true;
      const newZoom=Math.max(portraitMinZoom(),Math.min(3,pinch.zoom*d/pinch.d));
      const base=Math.max(240,innerHeight)/1080, ratio=(base*newZoom)/(base*pinch.zoom);
      /* R89：锚点守恒 + 双指中点跟随——起始中点下的逻辑点在缩放后仍落在新中点，
         平移同步补偿 panX/panY，不再恒以画布原点为缩放中心。 */
      viewPanX=mx-(pinch.mx-pinch.panX)*ratio;
      viewPanY=my-(pinch.my-pinch.panY)*ratio;
      viewZoom=newZoom;
      requestFit();
    }else if(mode==="pan"&&e.touches.length===1&&last){
      const x=e.touches[0].clientX,y=e.touches[0].clientY;
      const dx=x-last.x,dy=y-last.y;
      if(Math.abs(dx)<1&&Math.abs(dy)<1)return;
      e.preventDefault();
      viewPanX+=dx;viewPanY+=dy;
      last={x,y};
      requestFit();
    }
  },{passive:false});
  function end(){mode=null;last=null;pinch=null}
  stage.addEventListener("touchend",end,{passive:true});
  stage.addEventListener("touchcancel",end,{passive:true});
})();
/* resize / orientation / visualViewport / fullscreen 多通道统一 rAF 节流，避免同一帧重复布局 */
let fitRAF=0;
function requestFit(){
  if(fitRAF)return;
  fitRAF=requestAnimationFrame(()=>{fitRAF=0;fit()});
}
function toggleRotate(){
  manualRotate=!manualRotate;ensureAudio();
  if(manualRotate&&!rotLockTried){
    rotLockTried=true;
    try{
      const so=screen.orientation||screen.mozOrientation||screen.msOrientation;
      if(so&&typeof so.lock==="function"&&innerHeight>innerWidth){
        const p=so.lock("landscape");if(p&&p.catch)p.catch(()=>{});
      }
    }catch(e){}
  }
  fit();
  /* R36：旋转后整个画布转 90°，提示必须极短且与页面文字同向。
     文案会按当前方向说明结果，半透明磨砂样式见 style.css 的 #toast。 */
  toast(manualRotate?"已横屏铺满":"已恢复竖屏");
}
/* R32 v1.0.6 返工：双路径全屏交互。
   1) Fullscreen API 可用（一加手机 Chrome 等）：点全屏 → `requestFullscreen()` + `orientation.lock('landscape')`，
      退出时恢复竖屏。
   2) Fullscreen API 不可用/被拒（WorkBuddy 内置浏览器等）：降级为现有 `toggleRotate()` + `fit()`
      的视觉旋转铺满，避免再引入底部返回条遮挡。
   判定方式用能力检测 + Promise 拒绝兜底，不依赖 UA 白名单；lock 失败不阻断真全屏路径。 */
function isFullscreen(){
  return !!(document.fullscreenElement||document.webkitFullscreenElement||
            document.mozFullScreenElement||document.msFullscreenElement);
}
function requestTrueFullscreen(){
  const el=document.documentElement;
  if(!el||typeof el.requestFullscreen!=="function")return Promise.resolve(false);
  try{
    const p=el.requestFullscreen();
    if(!p)return Promise.resolve(true);
    return p.then(()=>true).catch(()=>false);
  }catch(e){return Promise.resolve(false)}
}
function exitTrueFullscreen(){
  const fs=document.fullscreenElement||document.webkitFullscreenElement||
           document.mozFullScreenElement||document.msFullscreenElement;
  if(!fs)return Promise.resolve(false);
  const exit=document.exitFullscreen||document.webkitExitFullscreen||
              document.mozCancelFullScreen||document.msExitFullscreen;
  if(!exit)return Promise.resolve(false);
  try{const p=exit.call(document);return p?Promise.resolve(true):Promise.resolve(true)}catch(e){return Promise.resolve(false)}
}
function syncFullscreenBtn(){
  const btn=$("#btn-fullscreen");if(!btn)return;
  const on=manualRotate||isFullscreen();
  btn.classList.toggle("on",on);
  const ic=btn.querySelector(".ic");
  if(ic)ic.dataset.on=on?"1":"0";
  btn.title=on?"退出全屏 / 横屏铺满":"全屏 + 横屏铺满";
}
function lockLandscape(){
  const so=window.screen&&window.screen.orientation;
  if(so&&typeof so.lock==="function"){
    try{const p=so.lock("landscape");if(p&&p.catch)p.catch(()=>{})}catch(e){}
  }
}
function unlockOrientation(){
  const so=window.screen&&window.screen.orientation;
  if(so&&typeof so.unlock==="function"){try{so.unlock()}catch(e){}}
}
function toggleFullscreen(){
  ensureAudio();
  if(isFullscreen()){
    unlockOrientation();
    exitTrueFullscreen();
    if(manualRotate){manualRotate=false;fit()}
    return;
  }
  requestTrueFullscreen().then(ok=>{
    if(ok){
      lockLandscape();
      fit();
      /* lock 失败不阻断真全屏；若 400ms 后仍在竖屏，再补一次视觉旋转铺满 */
      setTimeout(()=>{
        if(isFullscreen()&&!manualRotate&&innerHeight>innerWidth)toggleRotate();
      },400);
      return;
    }
    /* WorkBuddy 等不支持/拒绝 Fullscreen API：走现有视觉旋转，不叠系统返回条 */
    toggleRotate();
  });
}
["fullscreenchange","webkitfullscreenchange"].forEach(ev=>document.addEventListener(ev,()=>{syncFullscreenBtn();setTimeout(requestFit,60)}));

/* 分享 / 用系统浏览器打开：App 内置浏览器常无法复制地址栏，这里走系统分享面板（可选「在浏览器中打开」）；不支持时降级为复制 */
function shareApp(){
  ensureAudio();
  const url=location.href.split("#")[0];
  const data={title:"英语冒险岛",text:"小学 1–6 年级英语学习游戏：先学后玩，在线对战",url:url};
  if(navigator.share){
    navigator.share(data).then(()=>toast("已打开系统分享面板")).catch(()=>{});
    return;
  }
  copyLink(url);
}
function copyLink(url){
  const done=()=>toast("🔗 链接已复制，可粘贴到系统浏览器打开");
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(url).then(done).catch(()=>legacyCopy(url,done));
  }else legacyCopy(url,done);
}
function legacyCopy(text,done){
  const ta=document.createElement("textarea");ta.value=text;ta.setAttribute("readonly","");
  ta.style.position="fixed";ta.style.top="-9999px";document.body.appendChild(ta);
  ta.select();let ok=false;try{ok=document.execCommand("copy")}catch(e){}
  document.body.removeChild(ta);
  if(ok)done();else toast("复制失败：请长按浏览器地址栏手动复制");
}
addEventListener("resize",requestFit);
addEventListener("orientationchange",()=>setTimeout(requestFit,180));
if(window.visualViewport)visualViewport.addEventListener("resize",requestFit);

/* ---------------- 焦点系统（遥控器核心） ---------------- */
let focusIdx=0;
let focusCache=null;
function invalidateFocus(){focusCache=null}
/* R41：无焦点态。focusIdx=-1 表示当前界面不呈现任何「被选中」高亮；
   首次按方向键才落焦（handleKey），OK/空格无焦点时不触发确认，避免误答。 */
function clearFocus(){
  $$(".focusable.focused").forEach(el=>el.classList.remove("focused"));
  focusIdx=-1;
  try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}catch(e){}
}
function focusables(){
  if(focusCache)return focusCache;
  /* R72：切屏有 .26s visibility 过渡，刚激活的页面在首帧可能仍算出 hidden；
     当前页内的可聚焦元素按「可见」处理，否则首选焦点会误回退到顶栏全屏按钮。 */
  const active=$(".screen.active");
  focusCache=$$("#topbar .focusable, .screen.active .focusable").filter(el=>
    el.getClientRects().length>0 && !el.disabled &&
    ((active&&active.contains(el))||getComputedStyle(el).visibility!=="hidden") &&
    !el.classList.contains("used") && el.style.display!=="none");
  return focusCache;
}
function setFocus(i,silent){
  const items=focusables();if(!items.length)return;
  focusIdx=Math.max(0,Math.min(i,items.length-1));
  $$(".focusable.focused").forEach(el=>el.classList.remove("focused"));
  const el=items[focusIdx];el.classList.add("focused");
  try{el.focus({preventScroll:true})}catch(e){}
  if(!silent)sfx("move");
  try{el.scrollIntoView({block:"nearest",inline:"nearest"})}catch(e){}
}
function focusEl(el,silent){const items=focusables();const i=items.indexOf(el);setFocus(i<0?0:i,true);if(!silent)sfx("move")}
function refreshFocus(preferred){
  // 同步设置：读 getBoundingClientRect 会强制完成布局，进入新页面立刻有焦点，
  // 避免遥控器在第一帧按下时「按键丢失」
  const items=focusables();if(!items.length)return;
  let idx=-1;
  if(preferred){const el=typeof preferred==="string"?$(preferred):preferred;const i=items.indexOf(el);if(i>=0)idx=i}
  /* R72：preferred 失效时优先落焦到当前页内，避免回退到 #topbar 的 HUD / 全屏按钮 */
  if(idx<0){
    const active=$(".screen.active");
    if(active){for(let i=0;i<items.length;i++){if(active.contains(items[i])){idx=i;break}}}
    if(idx<0)idx=0;
  }
  setFocus(idx,true);
}
/* 按几何方向找最近的可聚焦元素，适配任意网格/不规则布局 */
function moveFocus(dir){
  const items=focusables();if(!items.length)return;
  const cur=items[focusIdx]||items[0],r=cur.getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  let best=-1,bestScore=Infinity;
  items.forEach((el,i)=>{
    if(i===focusIdx)return;
    const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
    const dx=x-cx,dy=y-cy;
    let along,cross;
    if(dir==="LEFT"){along=-dx;cross=Math.abs(dy)}
    else if(dir==="RIGHT"){along=dx;cross=Math.abs(dy)}
    else if(dir==="UP"){along=-dy;cross=Math.abs(dx)}
    else{along=dy;cross=Math.abs(dx)}
    if(along<=6)return;
    const score=along+cross*2.6;
    if(score<bestScore){bestScore=score;best=i}
  });
  if(best>=0)setFocus(best);
}

/* ---------------- 界面切换 ---------------- */
/* R65：顶栏「⋯」菜单开合 */
function topMenuOpen(){const m=$("#top-menu"),b=$("#btn-more");if(!m)return;m.hidden=false;if(b)b.setAttribute("aria-expanded","true");}
function topMenuClose(){const m=$("#top-menu"),b=$("#btn-more");if(!m||m.hidden)return;m.hidden=true;if(b)b.setAttribute("aria-expanded","false");}
function topMenuToggle(){const m=$("#top-menu");if(!m)return;m.hidden?topMenuOpen():topMenuClose();}
function showScreen(name,preferred){
  invalidateFocus();
  topMenuClose();
  $$(".screen").forEach(s=>s.classList.remove("active"));
  $("#scr-"+name).classList.add("active");
  state.screen=name;
  /* R55：放大标题移到登录页，首页也统一用左上角品牌区；
     仅登录页有 login-hero 大 logo，淡出顶栏品牌区避免双份；visibility 保占位防跳动 */
  $("#app").classList.toggle("on-login",name==="login");
  $("#app").classList.toggle("on-home",name==="home");
  if(name!=="game"){stopVoiceInput();cancelDelayedSpeak();const af=$("#achieve-fx");if(af)af.innerHTML=""}  // R43：离开答题界面清空成就队列
  renderHud();renderSettings();
  refreshFocus(preferred);
}
/* R69：段位口径——按「跨年级总积分」分档，阈值实施侧暂定、可一句话反转 */
function rankTier(score){
  score=+score||0;
  if(score>=5000)return"🏆 大师";
  if(score>=2000)return"🥈 高手";
  if(score>=500)return"🌿 进阶";
  return"🌱 新手";
}
function renderHud(){
  const hud=$("#hud"),lv=Math.max(0,Math.min(3,state.lives));
  if(state.screen==="game"){
    /* R31：≥3 连击出现火焰徽章，按连击数升阶；答错 combo 归零后自动消失 */
    const tier=state.combo>=8?3:state.combo>=5?2:state.combo>=3?1:0;
    const flame=tier?'<span class="flame">'+("🔥".repeat(tier))+'</span>':'';
    hud.innerHTML='<div class="chip"><span class="lab">得分</span><span class="val">'+state.score+'</span></div>'+
      '<div class="chip combo'+(tier?' tier'+tier:'')+'"><span class="lab">连击</span><span class="val">×'+state.combo+flame+'</span></div>'+
      '<div class="chip"><span class="hearts">'+("❤️".repeat(lv)+"🖤".repeat(3-lv))+'</span></div>';
  }else{
    /* R69：合并为两个可点击入口——积分(点击→排行榜) + 个人状态(点击→统计页)。
       两个积分口径都显示：总积分=跨年级 allScore，副标=本年级分片 totalScore。 */
    const u=(window.NET&&NET.ready&&NET.user)?NET.user:null;
    const all=u?(+u.allScore||0):(+state.best||0);
    const mine=u?(+u.totalScore||0):(+state.best||0);
    const nick=u?(u.label||u.nick):"单机玩家";
    const avatar=u?(u.avatar||"🧑"):"🧑";
    hud.innerHTML=
      '<button class="chip chip-link gold focusable" data-act="rank" id="hud-score" title="查看积分排行榜">'+
        '<span class="lab">🏆 总积分</span><span class="val" id="hud-all">'+all+'</span>'+
        '<span class="chip-sub">本年级 <b id="hud-mine">'+mine+'</b></span><span class="chev">›</span>'+
      '</button>'+
      '<button class="chip chip-link focusable" data-act="stats" id="hud-me" title="个人统计">'+
        '<span class="hud-av emoji">'+avatar+'</span>'+
        '<span class="lab" id="net-nick">'+nick+'</span>'+
        '<span class="chip-sub hud-tier" id="hud-tier">'+rankTier(all)+'</span><span class="chev">›</span>'+
      '</button>';
  }
  const bs=$("#btn-sound");if(bs)bs.textContent=state.sound?"🔊":"🔇";
  if(state.screen!=="game"&&window.NET&&NET.ready&&NET.user){
    const u=NET.user,all=+u.allScore||0;
    const n=$("#net-nick"),s=$("#hud-all"),m=$("#hud-mine"),t=$("#hud-tier");
    if(n)n.textContent=u.label||u.nick;
    if(s)s.textContent=all;
    if(m)m.textContent=+u.totalScore||0;
    if(t)t.textContent=rankTier(all);
  }
}
function renderSettings(){
  const a=$("#set-src"),b=$("#set-slow"),c=$("#set-asr"),d=$("#help-voice"),e=$("#help-sound"),f=$("#set-spell");
  if(a)a.textContent="🔊 发音源："+SRC_NAMES[state.voiceSrc];
  if(b)b.textContent="🐢 朗读语速："+(state.slow?"慢速 0.6×":"正常 0.9×");
  if(c)c.textContent="🎤 语音输入："+ASR_NAMES[state.asrMode];
  if(f)f.textContent="🔤 拼词难度："+(state.spellDiff==="easy"?"简单（仅单词字母）":"标准（含干扰字母）");
  if(d)d.textContent="🗣️ 朗读："+(state.voice?"开":"关");
  if(e)e.textContent="🔊 音效："+(state.sound?"开":"关");
}
function renderHome(){
  invalidateFocus();
  const gw=gradeWords(),w=(gw&&gw.length)?gw[new Date().getDate()%gw.length]:["apple","苹果","🍎","",""];
  $("#daily-ico").textContent=w[2];$("#daily-w").textContent=w[0];$("#daily-z").textContent=w[1];
  $("#daily-say").dataset.word=w[0];
  const sm=memSummary();
  $("#best-score").textContent=state.best;
  $("#mastered").textContent=sm.mastered;
  $("#mem-learned").textContent=sm.learned;
  $("#mem-pending").textContent=sm.pending;
  $("#mem-mastered").textContent=sm.mastered;
  $("#btn-review").textContent="🧠 智能复习 ("+sm.pending+")";
  $("#btn-review").classList.toggle("due-hot",sm.pending>0);
  /* R54：课本年级没有真实 emoji → 「看图识词」置灰并指向拓展词库，
     不隐藏卡片（隐藏会让 3 列玩法区变成 3+2 留白，也让用户以为玩法丢了）。 */
  const extraOn=(contentOK()&&+state.grade===CONTENT.EXTRA_ID);
  $$("#mode-cards .mode-card").forEach(x=>{
    const off=!modeOK(x.dataset.mode,state.grade);
    x.classList.toggle("selected",x.dataset.mode===state.mode);
    x.classList.toggle("mode-off",off);
    const badge=x.querySelector(".badge");
    if(badge){
      if(off){ if(!x.dataset.badge0)x.dataset.badge0=badge.textContent;
        badge.textContent=(x.dataset.mode==="pick"?"🧩 去拓展词库":"📚 课本年级专属"); }
      else if(x.dataset.badge0){ badge.textContent=x.dataset.badge0; delete x.dataset.badge0; }
    }
  });
  $$("#level-row .level-pill").forEach(x=>{
    x.classList.toggle("selected",+x.dataset.grade===state.grade);
    /* R63：拓展词库入口在线版也显示（它只是「仅单机练习」，不是「入口不可见」） */
    const isExtra=typeof CONTENT!=="undefined"&&+x.dataset.grade===CONTENT.EXTRA_ID;
    x.style.display=(x.dataset.online==="0"&&window.NET&&NET.ready&&!isExtra)?"none":"";
  });
  const gnote=$("#grade-note");
  if(gnote)gnote.textContent=(+state.grade===(typeof CONTENT!=="undefined"?CONTENT.EXTRA_ID:7))
    ? "🧩 拓展词库 · 仅单机练习，不参与排行榜与对战"
    : "课本年级只出教材词 · 看图识词在 🧩 拓展词库";
  const fl=$("#focus-line");
  if(fl){
    const fs=(state.focusScene&&typeof LEARN!=="undefined")?LEARN.scene(state.focusScene):null;
    if(state.focusWords.length&&fs){
      fl.style.display="flex";
      $("#focus-scene").textContent=fs.name;
      $("#focus-n").textContent=state.focusWords.length;
    }else fl.style.display="none";
  }
  renderHud();
}

/* ---------------- 记忆库看板 ---------------- */
function renderMemory(){
  invalidateFocus();
  const sm=memSummary(),t=MEM.now(),all=allWords();
  $("#mem-stats").innerHTML=stat(sm.learned,"已学单词")+stat(sm.pending,"待复习")+
    stat(sm.mastered,"已掌握")+stat(sm.accuracy+"%","历史正确率");
  const maxN=Math.max.apply(null,[1].concat(sm.byStage));
  $("#mem-curve").innerHTML=MEM.LABELS.map((lab,i)=>{
    const n=sm.byStage[i],pct=Math.round(n/maxN*100);
    return '<div class="bar-row"><span class="bar-lab">'+lab+'</span>'+
      '<div class="bar-track"><div class="bar-fill" style="width:'+pct+'%"></div></div>'+
      '<span class="bar-num">'+n+'</span></div>';
  }).join("");
  const fc=MEM.forecast(state.memory,t,7);
  const fmax=Math.max.apply(null,[1].concat(fc.map(x=>x.count)));
  $("#mem-forecast").innerHTML='<div class="forecast">'+fc.map((x,i)=>
    '<div class="fc-col"><div class="fc-num">'+x.count+'</div>'+
    '<div class="fc-bar" style="height:'+Math.max(5,Math.round(x.count/fmax*100))+'%"></div>'+
    '<div class="fc-lab">'+(i===0?"今天":i+"天后")+'</div></div>'
  ).join("")+'</div>';
  const keys=MEM.dueKeys(state.memory,t,10);
  $("#mem-due").innerHTML=keys.length?keys.map(k=>{
    const x=all.find(v=>v[0]===k)||[k,"","📕"],r=state.memory[k];
    return '<button class="wchip focusable" data-act="say" data-word="'+esc(k)+'">'+
      '<span class="emoji">'+x[2]+'</span><em>'+esc(k)+'</em><i>'+esc(x[1])+' · '+esc(MEM.formatDue(r.due,t))+'</i></button>';
  }).join(""):'<div style="font-size:23px;color:#6df0d6;padding:10px 0">✨ 暂时没有到期单词，去闯关学几个新词吧</div>';
  $("#btn-smart").textContent="🧠 智能出题："+(state.smart?"开":"关");
  $("#mem-review").textContent="🧠 开始智能复习 ("+sm.pending+") ▶";
}

/* ---------------- 出题：艾宾浩斯智能调度 ---------------- */
const MAX_RETRY=2;                 // 同一单词本局最多重出次数
function allWords(){return (typeof CONTENT!=="undefined")?CONTENT.allWords():WORDS.flat()}
/* 语法 / 情景选句出题逻辑在 pc/core/quiz.js（纯函数 makeTextDeckFrom） */
function makeTextDeck(){
  const g=gradeInfo();
  if(!g)return {words:[],tags:[]};
  return makeTextDeckFrom(g,state.mode,TOTAL_Q);
}
function makeDeck(review){
  if(state.mode==="grammar"||state.mode==="sentence")return makeTextDeck();
  const all=gradeWords(),lv=all,t=MEM.now();
  /* 刚学词专项：显式把本场景词排在最前，再用同难度其它词补足，
     不走 MEM.select 的随机新词桶，确保「学完立刻考刚学的词」。 */
  if(!review&&state.focusWords.length){
    const focus=state.focusWords.map(k=>all.find(x=>x[0]===k)).filter(Boolean);
    const filler=shuffle(lv.filter(w=>state.focusWords.indexOf(w[0])<0));
    const words=focus.concat(filler).slice(0,TOTAL_Q);
    const tags=words.map((w,i)=>i<focus.length?"fresh":
      (MEM.isDue(MEM.rec(state.memory,w[0]),t)?"due":"rest"));
    return {words:words,tags:tags};
  }
  let pool;
  if(review){
    // 复习局：只取「已到期 + 易错」词；池空时退化为全局按到期时间排序
    pool=MEM.dueKeys(state.memory,t).map(k=>all.find(x=>x[0]===k)).filter(Boolean);
    if(!pool.length)pool=all;
  }else if(state.smart){
    // 常规局：本级新词为主，自动混入其它难度里已到期的复习词
    const extra=MEM.dueKeys(state.memory,t)
      .map(k=>all.find(x=>x[0]===k))
      .filter(x=>x&&!lv.some(y=>y[0]===x[0]));
    pool=lv.concat(extra);
  }else pool=lv;
  return MEM.select(state.memory,pool,TOTAL_Q,t);
}
function startGame(review=false){
  ensureAudio();sfx("ok");stopOnline();
  normalizeMode();   // R80/R82：任何入口都不得把当前年级不支持的题型带进闯关
  state.review=review;
  state.usedFocus=!review&&WORD_MODES.includes(state.mode)&&state.focusWords.length>0;
  const built=makeDeck(review);
  if(!built||!built.words||!built.words.length){toast("当前年级暂无可出题内容");return}
  state.deck=built.words;state.tags=built.tags;state.total=state.deck.length;
  state.retryCount={};state.session={fresh:0,due:0,weak:0,again:0,wrong:0};
  state.details=[];   // 逐题明细：结算时随分数上报，服务端按 quiz 公式复算（R16/R24）
  state.qi=0;state.score=0;state.combo=0;state.maxCombo=0;state.lives=3;state.correct=0;
  state.locked=false;state.voiceTries=0;
  showScreen("game");renderQuestion();
}
/* 答错后把该词插回本局队列：隔 2 题重出，最多 2 次（本局即时纠错） */
function requeueWord(w){
  const key=w[0],n=state.retryCount[key]||0;
  if(n>=MAX_RETRY)return false;
  state.retryCount[key]=n+1;
  const at=Math.min(state.qi+3,state.deck.length);
  state.deck.splice(at,0,w);
  state.tags.splice(at,0,"again");
  state.total=state.deck.length;
  return true;
}
/* 语法 / 情景选句题没有稳定 id：用「年级 + 题型 + 内容哈希」生成记忆库 key。
   grammar 取挖空句 q；sentence 取正确英文选项（t.q 是中文提示可能重复）。
   txt 前缀与单词 key 区分，也便于结算页过滤掉无法发音的文本 key。 */
const TXT_KEY_PREFIX="txt";
function hashStr(s){let h=0;for(let i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))|0}return (h>>>0).toString(36)}
function textKey(t){
  const base=t.type==="grammar"?t.q:(t.options.find(o=>o.ok)||{text:t.q}).text;
  return TXT_KEY_PREFIX+state.grade+(t.type==="grammar"?"g":"s")+hashStr(String(base));
}
/* 文本题答错后隔 2 题重出，与 requeueWord 同口径（MAX_RETRY / again 标签） */
function requeueText(t,key){
  const n=state.retryCount[key]||0;
  if(n>=MAX_RETRY)return false;
  state.retryCount[key]=n+1;
  const at=Math.min(state.qi+3,state.deck.length);
  state.deck.splice(at,0,t);
  state.tags.splice(at,0,"again");
  state.total=state.deck.length;
  return true;
}
function buildOptions(word,field){
  return buildWordOptions(gradeWords(),word,field);   // 纯逻辑层
}
function toolsHtml(w){
  return '<div class="q-tools">'+
    '<button class="tool-btn focusable" data-act="listen">🔊 听发音</button>'+
    '<button class="tool-btn focusable" data-act="listenslow">🐢 慢速</button>'+
    /* 课本词表只有单词/音标/释义，没有例句：不显示会读出静音的「读例句」按钮 */
    (w[4]?'<button class="tool-btn focusable" data-act="sayexample">📖 读例句</button>':
          '<span class="q-noexample">课本词表 · 暂无例句</span>')+
  '</div>';
}
function renderMemTag(w,tag){
  const el=$("#q-memtag");if(!el)return;
  const r=MEM.rec(state.memory,w[0]),info=MEM.tagInfo(tag);
  const detail=r.seen
    ? "第 "+(Math.max(0,r.s)+1)+" 级 · "+MEM.stageLabel(r.s)+" · "+MEM.formatDue(r.due)
    : "首次学习，答对后进入复习计划";
  el.className="q-memtag "+info.cls;
  el.textContent=info.text+" · "+detail;
}
function renderQuestion(){
  invalidateFocus();cancelDelayedSpeak();
  stopOnline();                       // 换题时停掉上一题的在线音频，避免串音
  state.locked=false;state.voiceTries=0;state.asrActive=false;
  const w=state.deck[state.qi];state.q=w;state.spelling=[];state.usedIdx=[];state.options=null;
  const tag=state.tags[state.qi]||"rest";
  if(Object.prototype.hasOwnProperty.call(state.session,tag))state.session[tag]++;
  $("#qcount").textContent="第 "+(state.qi+1)+" / "+state.total+" 题";
  $("#progress-bar").style.width=(state.qi/state.total*100)+"%";
  renderHud();
  const qp=$("#q-panel"),aa=$("#answer-area");
  $("#scr-game").classList.toggle("compact-talk",state.mode==="talk");
  $("#scr-game").classList.toggle("text-mode",!WORD_MODES.includes(state.mode));
  $("#feedback").className="feedback";
  aa.style.cssText="";
  if(!WORD_MODES.includes(state.mode)){renderTextQuestion(w,tag);return}
  if(state.mode==="pick"||state.mode==="spell"){
    qp.innerHTML='<div class="q-emoji emoji">'+w[2]+'</div><div class="q-title">「'+esc(w[1])+'」</div>'+
      '<div class="q-ph">'+en(w[3])+'</div><div class="q-sub">'+
      (state.mode==="pick"?"选出正确的英文单词":"用遥控器把单词拼出来")+'</div>'+toolsHtml(w);
  }else if(state.mode==="talk"){
    qp.innerHTML='<div class="q-emoji emoji">'+w[2]+'</div><div class="q-word">'+enSpk(w[0])+'</div>'+
      '<div class="q-ph">'+en(w[3])+' &nbsp; '+esc(w[1])+'</div>'+
      '<div class="q-sub">读出这个单词，系统会为你的发音打分</div>'+toolsHtml(w);
  }else{
    qp.innerHTML='<button class="listen-btn focusable emoji" data-act="listen">🔊<small>点我 / 按 OK 再听一次</small></button>'+
      '<div class="q-sub" style="margin-top:36px">听发音，选出正确的中文意思</div>'+
      '<div class="q-tools"><button class="tool-btn focusable" data-act="listenslow">🐢 慢速再听</button></div>';
  }
  renderMemTag(w,tag);
  if(state.mode==="pick"||state.mode==="listen"){
    state.options=buildOptions(w,state.mode==="pick"?0:1);
    aa.className="answer-grid";
    /* 选出英文单词时，每个英文选项旁都给小喇叭（点喇叭只朗读，不答题）。
       含小喇叭的选项必须用 div+role=button：HTML 规范不允许 button 嵌套 button，
       内层喇叭会被浏览器移到选项外面。 */
    const spkOpt=state.mode==="pick";
    aa.innerHTML=state.options.map((o,i)=>
      '<div class="opt focusable" role="button" tabindex="0" data-act="option" data-i="'+i+'"><span class="key">'+(i+1)+'</span><span class="opt-text">'+(spkOpt?enSpk(o.text):esc(o.text))+'</span></div>').join("");
    /* R41：切新题不再默认选中第一个选项——不预置焦点高亮，遥控器/键盘首次按方向键才落焦 */
    clearFocus();
  }else if(state.mode==="spell"){
    renderSpell();
  }else{
    renderTalk();
  }
  /* R52：来源提示并入左上角 #qcount 题号行，完全离开题面正中、零独立占位。
     换题时 textContent 已清空，这里追加是幂等的；只提示「课本 + 地区」，
     完整册 / 学期 / 版本放进 title 与学堂课本词学习卡。
     R54：角标只标「这道题用的是课本词形态」的词（📚 占位、无例句），
     不能只按英文词查全局来源——拓展词库里的自建词 apple 也收录在教材里，
     照旧判断会把自建题误标成「课本」。用「有无例句」区分词条形态，
     与 R52 一样不靠 emoji 相等判断，避免误伤原题库里同图标的词。 */
  if(typeof CONTENT!=="undefined"&&typeof CONTENT.sourceOf==="function"){
    const src=CONTENT.sourceOf(w[0]), qc=$("#qcount");
    if(src&&src.sourceType!=="legacy"&&!w[4]&&qc)
      qc.insertAdjacentHTML("beforeend",' <span class="q-src-inline" title="来自课本单词表 · '+
        esc(src.region)+' · '+esc(src.termName)+' · '+esc(src.semester)+'">📚 课本 · '+
        esc(src.region)+'</span>');
  }
  if(state.mode==="listen")state._speakTimer=setTimeout(()=>{state._speakTimer=null;speak(w[0])},380);
}
function renderSpell(){
  /* R42：字母改小写显示，符合日常书写习惯；判定目标同步小写（inputLetter） */
  const w=state.q,letters=w[0].toLowerCase().split("");
  state.letterPool=buildLetterPool(w[0],state.spellDiff);   // 难度决定字母池（core/quiz.js）
  const aa=$("#answer-area");aa.className="spell-area";
  aa.style.cssText="display:flex;flex-direction:column;align-items:center";
  aa.innerHTML='<div class="slots" id="slots">'+letters.map(()=>'<div class="slot"></div>').join("")+'</div>'+
    '<div class="keyboard" id="keyboard">'+
      state.letterPool.map((c,i)=>'<button class="lkey focusable" data-act="letter" data-i="'+i+'">'+c+'</button>').join("")+
      '<button class="lkey func focusable" data-act="del">⌫ 删除</button>'+
      '<button class="lkey func focusable" data-act="clear">清空</button>'+
    '</div>';
  updateSlots();refreshFocus("#keyboard .lkey");
}
function renderTalk(){
  const aa=$("#answer-area");aa.className="talk-area";
  aa.style.cssText="display:flex;justify-content:center";
  aa.innerHTML='<div class="talk-stage">'+
    '<button class="mic-circle focusable" id="mic-circle" data-act="voicestart"><span class="emoji">🎤</span></button>'+
    '<div class="voice-hint" id="voice-hint">按 OK 或遥控器 🎤 语音键开始跟读</div>'+
    '<div class="voice-sub" id="voice-sub">读得越标准，得分越高</div>'+
    '<div class="sim-wrap"><div class="sim-fill" id="sim-fill"></div></div>'+
    '<div class="sim-label" id="sim-label">发音相似度 —</div>'+
    '<div class="talk-actions">'+
      '<button class="btn-ghost focusable" data-act="voiceagain" style="height:68px;font-size:22px">🔁 再试一次</button>'+
      '<button class="btn-ghost focusable" data-act="voiceskip" style="height:68px;font-size:22px">⏭ 跳过本题</button>'+
    '</div></div>';
  showSim(0);
  $("#sim-label").textContent="发音相似度 —";
  refreshFocus("#mic-circle");
  /* R40：手机上不做「必须 click 成功才反应」的兜底，直接按指针按下即进入聆听态；
     mouse 仍走 click，避免电脑上按下+点击双路径重复触发。 */
  const mic=$("#mic-circle");
  if(mic && mic.dataset.pointerBound!=="1"){
    mic.dataset.pointerBound="1";
    mic.addEventListener("pointerdown",e=>{
      if(e.pointerType==="mouse")return;
      e.preventDefault();e.stopPropagation();startVoiceInput();
    },{passive:false});
    mic.addEventListener("touchstart",e=>{e.preventDefault();e.stopPropagation();startVoiceInput()},{passive:false});
  }
}
/* ---------------- 语法小达人 / 情景选句（分年级四选一） ---------------- */
function renderTextTag(t,tag){
  const el=$("#q-memtag");if(!el)return;
  const key=textKey(t),r=MEM.rec(state.memory,key),info=MEM.tagInfo(tag);
  const detail=r.seen
    ? "第 "+(Math.max(0,r.s)+1)+" 级 · "+MEM.stageLabel(r.s)+" · "+MEM.formatDue(r.due)
    : "首次学习，答对后进入复习计划";
  el.className="q-memtag "+info.cls;
  el.textContent=(t.type==="grammar"?"📐 语法点":"💬 常用句型")+" · "+info.text+" · "+detail;
}
function renderTextQuestion(t,tag){
  const qp=$("#q-panel"),aa=$("#answer-area");
  /* 语法题干是英文（含下划线占位），情景选句的题干是中文；英文题干加小喇叭 */
  qp.innerHTML='<div class="q-badge">'+(t.type==="grammar"?"📐 语法小达人":"💬 情景选句")+
    ' · '+esc(gradeName())+'</div>'+
    '<div class="q-sentence'+(t.type==="sentence"?" zh":"")+'">'+
    (t.type==="grammar"?enSpk(t.q):esc(t.q))+'</div>'+
    '<div class="q-sub">'+esc(t.zh)+'</div>'+
    '<div class="q-tools"><button class="tool-btn focusable" data-act="text-hint">💡 看提示</button></div>';
  state.options=t.options;
  aa.className="answer-grid text-opts";
  /* 四个选项都是英文，每个都配小喇叭；用 div+role=button 避免 button 嵌套 */
  aa.innerHTML=t.options.map((o,i)=>
    '<div class="opt focusable" role="button" tabindex="0" data-act="option" data-i="'+i+'"><span class="key">'+(i+1)+
    '</span><span class="opt-text">'+enSpk(o.text)+'</span></div>').join("");
  renderTextTag(t,tag);
  /* R41：文本题同样不预选第一个选项 */
  clearFocus();
}
/* R75：句子读完整再切题。speak 的 onDone（音频/Web TTS 结束）优先，超时兜底防 onend 不触发。
   - 用 state._textNext 记录「本题待切」令牌，onDone 与 timeout 谁先到都只 nextQuestion 一次；
   - 题号 guard：令牌绑定发起时的 qi，换题后旧回调自动失效，避免延迟切到下一题；
   - 只用于 sentence 模式，其它题型切题时机不动。 */
function scheduleTextNext(qi){
  const token={qi:qi,done:false};
  state._textNext=token;
  const go=()=>{
    if(token.done||state._textNext!==token||state.qi!==token.qi)return;
    token.done=true;state._textNext=null;
    clearTimeout(token.timer);
    nextQuestion();
  };
  token.go=go;
  /* 兜底：长句按词数略放宽，上限 10s；短句也不少于 2.6s，避免 flash 切题。
     朗读关闭（state.voice=false）时不会触发 onDone，用短兜底 2000ms 保持原节奏。 */
  const words=String((state.q&&state.q.options&&state.q.options.find(o=>o.ok)||{}).text||"").split(/\s+/).length;
  const cap=state.voice?Math.min(10000,Math.max(2600,2600+words*420)):2000;
  token.timer=setTimeout(go,cap);
  return go;
}
/* R75：朗读完成后调用——sentence 模式由 speak 的 onDone 驱动切题 */
function sentenceSpeakDone(){
  const tok=state._textNext;
  if(tok&&typeof tok.go==="function")tok.go();
}
function cancelTextNext(){
  const tok=state._textNext;
  if(tok){tok.done=true;clearTimeout(tok.timer);state._textNext=null}
}
function answerText(i){
  const t=state.q,ok=!!t.options[i].ok,key=textKey(t),qi=state.qi;
  $$(".answer-grid .opt").forEach((el,j)=>{
    if(t.options[j].ok)el.classList.add("correct");
    if(j===i&&!ok)el.classList.add("wrong");
  });
  const right=t.options.find(o=>o.ok).text;
  const isSentence=t.type==="sentence";
  if(isSentence)scheduleTextNext(qi);   // sentence：先登记令牌，朗读结束或超时才切题
  if(ok){
    state.correct++;state.combo++;state.maxCombo=Math.max(state.maxCombo,state.combo);
    const gain=textScoreGain(state.combo);state.score+=gain;
    state.details.push({ok:true,combo:state.combo,mode:state.mode,key:key});   // R51：带 key 供结算页分区（服务端复算只认 ok/combo/bonus，多字段无碍）
    sfx("right");
    recordAnswer(key,true);
    if(state.combo>=3)pushAchieve("🔥 连击 ×"+state.combo);   // R43：成就队列
    showFeedback("good","✓ 太棒了！","","+"+gain);
    showTipBanner(esc(t.tip),isSentence);   // R79：tip 移到屏幕中部弹幕（图标由横幅固定提供，避免重复 💡）
    if(isSentence)speak(right,{slow:state.slow,onDone:sentenceSpeakDone});
  }else{
    state.combo=0;state.lives--;state.session.wrong++;sfx("wrong");
    state.details.push({ok:false,mode:state.mode,key:key});   // R51：文本题 key（txt 前缀，结算页过滤不可发音项）
    recordAnswer(key,false);
    requeueText(t,key);
    showFeedback("bad","✕ 答错了","","-1 ❤");
    showTipBanner("正确答案："+en(right)+"<br>"+esc(t.tip),isSentence);   // R79：图标由横幅固定提供
    if(isSentence)speak(right,{slow:state.slow,onDone:sentenceSpeakDone});
  }
  renderHud();
  if(!isSentence)setTimeout(nextQuestion,1950);   // 其它题型保持原切题节奏
}
function updateSlots(){
  const letters=state.q[0].toLowerCase().split("");   /* R42：小写口径（槽位由 spelling 填充） */
  $$("#slots .slot").forEach((el,i)=>{el.textContent=state.spelling[i]||"";el.classList.toggle("filled",!!state.spelling[i])});
}
function inputLetter(i){
  if(state.locked||state.usedIdx.includes(i))return;
  invalidateFocus();
  state.usedIdx.push(i);state.spelling.push(state.letterPool[i]);sfx("type");
  const btn=$('#keyboard .lkey[data-i="'+i+'"]');if(btn){btn.classList.add("used");btn.disabled=true}
  updateSlots();
  const target=state.q[0].toLowerCase();   /* R42：与字母池/槽位统一小写比对 */
  if(state.spelling.length===target.length){
    state.locked=true;
    setTimeout(()=>{if(state.spelling.join("")===target)onCorrect(1);else onWrong(true,-1)},260);
  }else{
    const next=$$("#keyboard .lkey").find(b=>!b.disabled&&b.dataset.act==="letter");
    if(next)focusEl(next,true);
  }
}
function delLetter(){
  if(state.locked||!state.spelling.length)return;
  invalidateFocus();
  const i=state.usedIdx.pop();state.spelling.pop();
  const btn=$('#keyboard .lkey[data-i="'+i+'"]');if(btn){btn.classList.remove("used");btn.disabled=false}
  updateSlots();sfx("move");
}
function clearLetters(){
  if(state.locked)return;
  invalidateFocus();
  state.usedIdx.forEach(i=>{const b=$('#keyboard .lkey[data-i="'+i+'"]');if(b){b.classList.remove("used");b.disabled=false}});
  state.usedIdx=[];state.spelling=[];updateSlots();sfx("move");
}
function answer(i){
  if(state.locked)return;state.locked=true;
  if(!WORD_MODES.includes(state.mode)){answerText(i);return}
  if(state.options[i].ok)onCorrect(1);else onWrong(false,i);
}
function onCorrect(bonus){
  const w=state.q;
  state.correct++;state.combo++;state.maxCombo=Math.max(state.maxCombo,state.combo);
  const gain=scoreGain(state.combo,bonus||1);state.score+=gain;   // 计分公式在 core/quiz.js
  /* 逐题明细：combo 是本题作答后的连击值，与 gain 的计算口径一致（R24 上报复算） */
  state.details.push({ok:true,combo:state.combo,bonus:bonus||1,mode:state.mode,key:w[0]});   // R51：key 供结算页「本局答对」区
  state.locked=true;stopVoiceInput();sfx("right");speak(w[0]);
  const m=recordAnswer(w[0],true);              // 记忆等级 +1，安排下次复习
  $$(".opt").forEach((el,i)=>{if(state.options&&state.options[i].ok)el.classList.add("correct")});
  if(state.mode==="spell")$$("#slots .slot").forEach(el=>el.classList.add("ok"));
  if(state.combo>=3)pushAchieve("🔥 连击 ×"+state.combo);   // R43：成就队列
  showFeedback("good","✓ 太棒了！",
    esc(w[0])+" "+esc(w[3])+" · "+esc(w[1])+" · 🧠 "+esc(m.due),"+"+gain);
  renderHud();
  setTimeout(nextQuestion,state.mode==="listen"?1700:1550);
}
function onWrong(fromSpell,badIdx){
  const w=state.q;
  state.combo=0;state.lives--;state.locked=true;stopVoiceInput();sfx("wrong");speak(w[0]);
  state.details.push({ok:false,mode:state.mode,key:w[0]});   // R51：key 供结算页「重点回顾」区
  const m=recordAnswer(w[0],false);             // 等级归零，5 分钟后强制重练
  state.session.wrong++;
  const again=requeueWord(w);                  // 本局内隔 2 题自动重新出题
  if(!fromSpell){
    $$(".opt").forEach((el,i)=>{if(state.options&&state.options[i].ok)el.classList.add("correct");if(i===badIdx)el.classList.add("wrong")});
  }else if(state.mode==="spell")$$("#slots .slot").forEach(el=>el.classList.add("bad"));
  const right=state.mode==="listen"?w[1]:w[0];
  /* 课本词没有例句时不显示空行 / 空字符串 */
  showFeedback("bad","✕ 答错了","正确答案："+esc(right)+" "+esc(w[1])+"<br>"+
    (w[4]?esc(w[4])+" · ":"")+"🧠 "+(again?"稍后本局重出 · ":"")+esc(m.due),"-1 ❤");
  renderHud();
  setTimeout(nextQuestion,2250);
}
/* R79：语法小提示弹幕横幅——showFeedback 只留对错+分数，tip 走中部横幅。
   非句子题固定停留 2.2s；句子题常驻到切题（由 R75 的 nextQuestion 统一收起），
   这样长句朗读期间提示一直可见。 */
function showTipBanner(html,holdUntilNext){
  const b=$("#tip-banner"),txt=$("#tip-banner-text");
  if(!b||!txt)return;
  clearTimeout(state._tipTimer);
  txt.innerHTML=html||"";
  b.classList.add("show");
  if(!holdUntilNext)state._tipTimer=setTimeout(hideTipBanner,2200);
}
function hideTipBanner(){
  clearTimeout(state._tipTimer);state._tipTimer=null;
  const b=$("#tip-banner");if(b)b.classList.remove("show");
}
function showFeedback(cls,title,sub,scoreText){
  /* R43：左侧合并卡——「答对/答错」与「加减分」同卡展示（fb-score 大号分数）；
     右侧改由 #achieve-fx 常驻成就队列承载连击等成就，不再 1 秒清空。
     H2 半透明磨砂底色保持不变。
     R79：sub（默认参数空）仅保留必要的补充文案；语法 tip 已移到中部弹幕。 */
  const f=$("#feedback");
  f.className="feedback show "+cls;
  $("#fb-icon").textContent=cls==="bad"?"💥":"✨";
  $("#fb-text").innerHTML=title+
    (scoreText?'<b class="fb-score">'+scoreText+"</b>":"")+
    '<span class="sub">'+sub+"</span>";
  /* R43：庆祝特效移到左侧反馈卡同位（发起人补充：特效不明显、缺半透背景）——
     金色光圈改磨砂衬底圆角框套住反馈卡 + 星屑从卡中心飞出；仍 ≤1s、不压题目文字（R31 约束） */
  const layer=$("#score-fx");
  if(layer){
    layer.innerHTML="";
    if(cls==="good"){
      const ring=document.createElement("span");
      ring.className="achieve-ring";layer.appendChild(ring);
      [[-290,-95],[-210,-160],[-100,-190],[10,-200],[120,-190],[220,-150],[300,-80],[-300,90],[300,90]]
        .forEach((d,i)=>{
          const s=document.createElement("span");
          s.className="achieve-star";s.textContent=i%3?"✦":"⭐";
          s.style.setProperty("--dx",d[0]+"px");
          s.style.setProperty("--dy",d[1]+"px");
          s.style.animationDelay=(i*.025)+"s";
          layer.appendChild(s);
        });
      clearTimeout(state._fxTimer);
      state._fxTimer=setTimeout(()=>{layer.innerHTML=""},1000);
    }
  }
}
/* R43：右侧常驻成就队列——新条目顶部进队、旧条目被顶下并淡化，上限 4 条；
   答错不清历史、仅不新增。事件清单：连击 ≥3 每次连击进队一条「🔥 连击 ×N」 */
function pushAchieve(text){
  const box=$("#achieve-fx");if(!box)return;
  const it=document.createElement("div");
  it.className="achieve-item";
  it.textContent=text;
  box.prepend(it);
  while(box.children.length>4)box.removeChild(box.lastChild);
}
/* 口语跟读「跳过本题」：中性跳过，不扣分 / 不记错 / 不动记忆档案 */
function skipQuestion(){
  state.locked=false;stopVoiceInput();sfx("move");toast("已跳过本题");
  setTimeout(nextQuestion,400);
}
function nextQuestion(){
  state.qi++;
  if(state.lives<=0||state.qi>=state.total){finish();return}
  renderQuestion();
}
function finish(){
  invalidateFocus();cancelDelayedSpeak();
  const win=state.lives>0&&state.correct>=Math.ceil(state.total*.7);sfx(win?"win":"lose");
  const rate=Math.round(state.correct/state.total*100),stars=starsFor(rate);   // 星级规则在 core/quiz.js
  if(state.score>state.best){state.best=state.score;save(LS_BEST,state.best);toast("🎉 新纪录！ "+state.best+" 分")}
  $("#res-stars").textContent="⭐".repeat(stars)+"☆".repeat(3-stars);
  $("#res-title").textContent=win?"闯关成功！":"再接再厉！";
  $("#res-sub").textContent=MODE_NAMES[state.mode]+" · "+gradeName()+" · "+
    (state.review?"🧠 智能复习":"常规闯关")+" · 智能出题"+(state.smart?"开":"关")+
    (state.usedFocus?" · 🎯 刚学词专项":"");
  $("#res-stats").innerHTML=stat(state.score,"本局得分")+stat(rate+"%","正确率")+stat("×"+state.maxCombo,"最高连击")+stat(state.correct+"/"+state.total,"答对题数");
  const s=state.session,sm=memSummary();
  $("#res-mem").innerHTML="🧠 本局：✨ 新学 <b>"+s.fresh+"</b> · ⏰ 到期复习 <b>"+s.due+
    "</b> · 🔁 易错重练 <b>"+s.weak+"</b> · ↩️ 错题重出 <b>"+s.again+"</b> &nbsp;|&nbsp; "+
    "记忆库待复习 <b>"+sm.pending+"</b> 词 · 平均记忆强度 <b>"+sm.avgStrength+"%</b>";
  /* R51：词表分区——重点区（本局答错词优先 + 到期词补足），参考区（本局答对词，弱化）。
     文本题的 txt key 无法发音，两区都过滤掉避免显示裸哈希；chip 统一「点一下听真人发音」。 */
  const all=allWords(), MAX_WORDS=12, MEMO=state.memory, nowT=MEM.now();
  const isWordKey=MEM.isWordKey;   // R84：与记忆层 dueKeys / summary / forecast 同一口径
  const uniq=(arr,limit)=>{const seen={},out=[];arr.forEach(k=>{if(isWordKey(k)&&!seen[k]){seen[k]=1;out.push(k)}});return out.slice(0,limit)};
  /* 本局错词（按 details 顺序）优先，再用 dueKeys 补足到 12；答对词去重后仅作右侧参考 */
  const wrongDetail=uniq(state.details.filter(d=>!d.ok).map(d=>d.key),MAX_WORDS);
  const dueFill=MEM.dueKeys(MEMO,nowT,MAX_WORDS*2);
  const focusKeys=uniq(wrongDetail.concat(dueFill),MAX_WORDS);
  const focusSet={};focusKeys.forEach(k=>focusSet[k]=1);
  const rightKeys=uniq(state.details.filter(d=>d.ok&&!focusSet[d.key]).map(d=>d.key),MAX_WORDS);
  const chip=(k,soft)=>{
    const x=all.find(v=>v[0]===k)||[k,"","📕"];
    /* 结算词卡也标明来源：课本词表 / 原题库，不改变 R51 的分区与留白 */
    const src=(typeof CONTENT!=="undefined"&&typeof CONTENT.sourceOf==="function")?CONTENT.sourceOf(k):null;
    const tbTag=(src&&src.sourceType!=="legacy")?" · 课本":"";
    const sub=(soft?esc(x[1]):esc(x[1])+(MEMO[k]?" · "+esc(MEM.formatDue(MEMO[k].due)):""))+tbTag;
    return '<button class="wchip focusable" tabindex="0" role="button" data-act="say" data-word="'+esc(k)+'">'+
      '<span class="emoji">'+x[2]+'</span><em>'+en(k)+'</em><i>'+sub+'</i></button>';
  };
  const wl=$("#res-wrong"),rl=$("#res-right");
  wl.innerHTML=focusKeys.length?focusKeys.map(k=>chip(k)).join(""):
    '<div class="word-empty">🎉 本局全对，暂无待复习单词！</div>';
  rl.innerHTML=rightKeys.length?rightKeys.map(k=>chip(k,true)).join(""):
    '<div class="word-empty">本局暂无可回顾的答对词</div>';
  /* 联网版：把本局成绩上报服务端累计积分与排行榜（离线时 NET.ready 为 false，自动跳过） */
  if(window.NET&&NET.ready){
    NET.submitScore({score:state.score,correct:state.correct,total:state.total,
                     mode:state.mode,grade:state.grade,review:!!state.review,
                     details:state.details});   // 逐题明细：服务端复算为准（R24）
  }
  showScreen("result",'[data-act="again"]');
}
function stat(v,l){return '<div class="stat"><b>'+v+'</b><span>'+l+"</span></div>"}

/* ---------------- 动作分发 ---------------- */
function activate(el){
  ensureAudio();
  const act=el.dataset.act;
  if(act!=="option")sfx("ok");
  switch(act){
    case "mode": {
      const m=el.dataset.mode;
      if(!modeOK(m,state.grade)){toast("看图识词需要真实图片，已移至 🧩 拓展词库");break;}
      state.mode=m;$$("#mode-cards .mode-card").forEach(c=>c.classList.toggle("selected",c===el));break;
    }
    case "level": state.level=+el.dataset.level;renderHome();break;
    case "grade": {
      const ng=+el.dataset.grade;
      const isExtra=typeof CONTENT!=="undefined"&&ng===CONTENT.EXTRA_ID;
      /* R63：拓展词库在线版可选（单机练习），但不向服务端同步该年级、不进对战/排行 */
      state.grade=ng;state.level=gradeLevel();normalizeMode();saveSettings();
      state.focusWords=[];state.focusScene=null;
      save(LS_FOCUS,{keys:[],scene:null,at:Date.now()});
      $$("#level-row .level-pill").forEach(c=>c.classList.toggle("selected",c===el));
      renderHome();
      toast("已切换到 "+gradeName()+(isExtra?" · 仅单机练习":" · 只出本年级课本词"));
      if(window.NET&&NET.ready&&!isExtra)NET.setGrade(state.grade);
      break;
    }
    case "more": topMenuToggle();break;
    case "rotate": toggleRotate();break;
    case "fullscreen": toggleFullscreen();break;
    case "share": shareApp();break;
    case "text-hint": if(state.q&&state.q.tip)toast("💡 "+state.q.tip);break;
    case "profile": if(window.NET)NET.openProfile();break;
    case "lobby": if(window.NET)NET.openLobby();break;
    case "rank": if(window.NET)NET.openRank();break;
    case "stats": if(window.NET)NET.openStats();break;
    case "battle-leave": if(window.NET)NET.leaveBattle();break;
    /* R73：等待房间对讲——遥控器/键盘 OK 切换式（鼠标走 pointer 按住，见 click 委托特判） */
    case "ptt": if(window.NET)NET.pttToggle();break;
    /* ---- 单词学堂：先学后玩 ---- */
    case "learn": stopOnline();LEARN.open();break;
    case "learn-home": LEARN.open();break;
    case "learn-tab": LEARN.tab(+el.dataset.tab);break;
    case "learn-tb-book": LEARN.tbOpen(el.dataset.book);break;
    case "learn-tb-kind": LEARN.tbFilter(el.dataset.kind);break;
    case "learn-tb-say": LEARN.tbSay(el.dataset.word);break;
    case "learn-tb-letter": LEARN.tbLetter(el.dataset.letter);break;
    /* R53：课本词按学期学 —— 初始化 / 开始学 / 只看高频 / 点词进卡 / 返回词表 */
    case "learn-term-init": LEARN.termInit();break;
    case "learn-term-start": LEARN.termStart();break;
    case "learn-term-high": LEARN.termToggleHigh();break;
    case "learn-term-back": LEARN.termBack();break;
    case "learn-tb-open": LEARN.termStart(+el.dataset.i);break;
    case "learn-term-word": LEARN.goto(+el.dataset.i);break;
    case "learn-note": LEARN.note(+el.dataset.i);break;
    case "learn-sentence-say": LEARN.saySentence(+el.dataset.i);break;
    case "learn-practice": LEARN.practice(el.dataset.mode);break;
    case "scene": LEARN.openScene(el.dataset.id);break;
    case "learn-prev": LEARN.step(-1);break;
    case "learn-next": LEARN.step(1);break;
    case "learn-word": LEARN.goto(+el.dataset.i);break;
    case "learn-say": LEARN.say(false);break;
    case "learn-slow": LEARN.say(true);break;
    case "learn-sentence": LEARN.sentence();break;
    case "learn-mark": LEARN.markCurrent();break;
    case "learn-adventure": LEARN.adventure();break;
    case "learn-clearfocus": clearFocus();break;
    case "start": startGame(false);break;
    case "review": startGame(true);break;
    case "memory": stopOnline();renderMemory();showScreen("memory","#mem-review");break;
    case "memtoggle": state.smart=!state.smart;saveSettings();renderMemory();
      toast("智能出题已"+(state.smart?"开启：自动混入复习词":"关闭：只出本级词"));break;
    case "memclear": {
      const t=Date.now();
      if(t-(state.memClearAt||0)>4000){state.memClearAt=t;toast("再按一次「清空记忆数据」确认（保留最高分）");break}
      state.memClearAt=0;state.memory={};saveMemory();renderMemory();toast("🧹 记忆档案已清空，可以重新开始");break;
    }
    case "help": stopOnline();showScreen("help",'[data-act="home"]');break;
    case "home": stopOnline();renderHome();showScreen("home","#btn-start");break;
    case "exit": stopOnline();toast("已退出本局");renderHome();showScreen("home","#btn-start");break;
    case "again": startGame(state.review);break;
    case "sound": state.sound=!state.sound;saveSettings();renderHud();renderSettings();toast("音效已"+(state.sound?"开启":"关闭"));break;
    case "voice": state.voice=!state.voice;saveSettings();renderHud();renderSettings();toast("朗读已"+(state.voice?"开启":"关闭"));break;
    case "setsrc": state.voiceSrc=SRC_ORDER[(SRC_ORDER.indexOf(state.voiceSrc)+1)%SRC_ORDER.length];state.onlineFailed=false;saveSettings();renderSettings();toast("发音源："+SRC_NAMES[state.voiceSrc]);break;
    case "setslow": state.slow=!state.slow;saveSettings();renderSettings();toast("语速："+(state.slow?"慢速 0.6×":"正常 0.9×"));break;
    case "setasr": state.asrMode=ASR_ORDER[(ASR_ORDER.indexOf(state.asrMode)+1)%ASR_ORDER.length];saveSettings();renderSettings();toast("语音输入："+ASR_NAMES[state.asrMode]);break;
    case "setspell": state.spellDiff=state.spellDiff==="easy"?"normal":"easy";saveSettings();renderSettings();toast("拼词难度："+(state.spellDiff==="easy"?"简单，只用单词里的字母":"标准，含干扰字母"));break;
    case "listen": if(state.q)speak(state.q[0]);break;
    case "listenslow": if(state.q)speak(state.q[0],{slow:true});break;
    case "sayexample": if(state.q)speakSentence(state.q[4]);break;
    case "say": speak(el.dataset.word);break;
    case "option": answer(+el.dataset.i);break;
    case "letter": inputLetter(+el.dataset.i);break;
    case "del": delLetter();break;
    case "clear": clearLetters();break;
    case "voicestart": startVoiceInput();break;
    case "voiceagain": state.voiceTries=0;state.locked=false;showSim(0);startVoiceInput();break;
    case "voiceskip": skipQuestion();break;
  }
  invalidateFocus();
}
/* 点击 / 鼠标：电脑预览也能玩 */
$("#app").addEventListener("click",e=>{
  /* R65：点「⋯」菜单外任意处收起 */
  if(!e.target.closest(".top-more"))topMenuClose();
  /* 小喇叭优先：它可能嵌在可点击的卡片/选项里，必须先拦下，
     否则点喇叭会连带触发外层的答题或翻页。 */
  const sp=e.target.closest(".spk");
  if(sp){
    e.preventDefault();e.stopPropagation();
    speakAny(sp.getAttribute("data-say")||"");
    sp.classList.add("playing");
    setTimeout(()=>sp.classList.remove("playing"),650);
    return;
  }
  const el=e.target.closest(".focusable");
  if(!el||el.disabled)return;
  /* R73：对讲按钮鼠标/触屏走 pointerdown/up 按住语义，跳过 activate 以免重复触发切换式。
     遥控器 OK 走 handleKey→activate，不经 DOM click，切换式仍生效。 */
  if(el.dataset.act==="ptt"){focusEl(el,true);return}
  focusEl(el,true);activate(el);
  /* R65：点菜单项执行后收起 */
  if(el.closest("#top-menu"))topMenuClose();
});

/* 兼容通道：系统语音助手把文字「上屏」到隐藏输入框 */
(function bindVoiceSink(){
  const sink=$("#voice-sink");
  sink.addEventListener("input",()=>{
    const v=sink.value.trim();if(!v)return;
    const target=state.q?state.q[0]:"";
    if(v.length>=target.length||v.indexOf(" ")>0){sink.value="";handleVoiceResult([v])}
  });
  sink.addEventListener("keydown",e=>{
    e.stopPropagation();
    if(e.key==="Enter"){
      e.preventDefault();const v=sink.value.trim();sink.value="";
      if(v)handleVoiceResult([v]);
    }
  });
})();

/* ---------------- 键盘 / 遥控器输入 ---------------- */
/* R44：各界面空格/OK 语义表——
   pick/listen/grammar/sentence：新题无焦点=朗读本题；方向键落焦选项后=确认焦点项；ABCD/1234=直接选
   spell：焦点在字母键盘=按当前键位；A-Z=输入字母
   talk：焦点在麦克风=开始跟读
   首页/学堂/排行等：确认当前焦点项 */
function speakQuestion(){
  const q=state.q;if(!q)return;
  if(WORD_MODES.includes(state.mode)){speak(q[0]);return}
  if(state.mode==="grammar"){speak(q.q);return}
  if(state.mode==="sentence"){const ok=q.options&&q.options.find(o=>o.ok);if(ok)speak(ok.text)}
}
let backTime=0;
function handleKey(k){
  ensureAudio();
  // 语音输入框聚焦时只把字母/数字交还输入，方向键仍可移动焦点离开输入框
  if(document.activeElement===$("#voice-sink")&&/^[A-Z0-9]$/.test(k))return;
  // 学习卡片里左右方向键直接翻词（手机也支持左右滑动）
  if(state.screen==="learn"&&typeof LEARN!=="undefined"&&LEARN.inCard()&&(k==="LEFT"||k==="RIGHT")){
    LEARN.step(k==="RIGHT"?1:-1);return;
  }
  if(k==="UP"||k==="DOWN"||k==="LEFT"||k==="RIGHT"){
    /* R41：新题无预选焦点时，首次按方向键先落到选项区（再按继续常规几何导航）；
       spell/talk 仍有预设焦点，不受影响 */
    if(focusIdx<0&&state.screen==="game"){
      const first=$(".answer-grid .opt")||$("#keyboard .lkey")||$("#mic-circle");
      if(first){focusEl(first,true);return}
    }
    moveFocus(k);return
  }
  if(k==="OK"){
    const items=focusables(),el=items[focusIdx];
    if(el){activate(el);return}
    /* R44：无焦点时（新题刚渲染、未按方向键）空格/OK = 朗读当前题；
       答题态语义：方向键落焦选项 → 空格=确认焦点项；其他界面无焦点保持无操作 */
    if(state.screen==="game"&&state.q)speakQuestion();
    return
  }
  if(k==="MENU"){if(state.screen==="battle")return;showScreen("help",'[data-act="home"]');return}
  if(k==="BACK"){
    const tm=$("#top-menu");
    if(tm&&!tm.hidden){topMenuClose();return}
    if(state.screen==="learn"&&typeof LEARN!=="undefined"&&LEARN.inCard()){LEARN.open();return}
    if(state.screen==="battle"){if(window.NET)NET.leaveBattle();return}
    if(state.screen==="rank"){if(window.NET)NET.openLobby();return}
    if(state.screen!=="home"){renderHome();showScreen("home","#btn-start")}
    else{
      const now=Date.now();
      if(now-backTime<2600){if(window.AndroidApp&&window.AndroidApp.exit)window.AndroidApp.exit();else toast("再按一次返回键退出游戏")}
      else toast("再按一次返回键退出游戏");
      backTime=now;
    }
    return;
  }
  if(k==="VOICE"){
    if(state.screen==="game"&&state.mode==="talk")startVoiceInput();
    else toast("在「口语跟读」玩法中按语音键即可跟读");
    return;
  }
  if(/^[1-4]$/.test(k)&&state.screen==="game"&&
     (state.mode==="pick"||state.mode==="listen"||state.mode==="grammar"||state.mode==="sentence")){
    const b=$('.answer-grid .opt[data-i="'+(k-1)+'"]');if(b){focusEl(b,true);activate(b)}
    return;
  }
  /* R44：电脑键盘 A/B/C/D 直接选选项（与 1234 同路径）；spell 模式的字母输入分支在后面，
     两种模式互斥，不会冲突 */
  if(/^[A-D]$/.test(k)&&state.screen==="game"&&
     (state.mode==="pick"||state.mode==="listen"||state.mode==="grammar"||state.mode==="sentence")){
    const b=$('.answer-grid .opt[data-i="'+(k.charCodeAt(0)-65)+'"]');
    if(b){focusEl(b,true);activate(b)}
    return;
  }
  if(/^[A-Z]$/.test(k)&&state.screen==="game"&&state.mode==="spell"&&!state.locked){
    /* R42：字母池改小写后，键盘按键（统一大写 k）按字母值大小写不敏感匹配，
       Caps Lock 开着也能命中 */
    const i=state.letterPool.findIndex((c,idx)=>c.toUpperCase()===k&&!state.usedIdx.includes(idx));
    if(i>=0){focusEl($('#keyboard .lkey[data-i="'+i+'"]'),true);inputLetter(i)}
    return;
  }
  if(k==="DEL"&&state.screen==="game"&&state.mode==="spell"){delLetter();return}
}
const KEYMAP={ArrowUp:"UP",ArrowDown:"DOWN",ArrowLeft:"LEFT",ArrowRight:"RIGHT",
  Enter:"OK",NumpadEnter:"OK"," ":"OK",Spacebar:"OK",Escape:"BACK",Backspace:"BACK",Delete:"DEL",ContextMenu:"MENU"};
addEventListener("keydown",e=>{
  // 带 data-no-key-capture 的容器（如 PC 调试面板）内不劫持按键，方便正常打字
  if(e.target&&e.target.closest&&e.target.closest("[data-no-key-capture]"))return;
  const code=e.keyCode||e.which;
  const CODEMAP={19:"UP",20:"DOWN",21:"LEFT",22:"RIGHT",23:"OK",66:"OK",13:"OK",160:"OK",4:"BACK",67:"BACK",8:"BACK",82:"MENU"};
  /* 评审修复（R44）：实体键盘字母必须优先于遥控器 keyCode 映射——
     否则 B(66)=OK、C(67)=BACK、R(82)=MENU，键盘 ABCD/R44 语义被打断；
     遥控器 e.key 多为 Enter/Unidentified，不受影响，仍走 CODEMAP */
  let k;
  if(/^[a-zA-Z]$/.test(e.key))k=e.key.toUpperCase();
  else k=KEYMAP[e.key]||CODEMAP[code];
  if(!k&&/^[1-4]$/.test(e.key))k=e.key;
  if(k){
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," ","Enter","Backspace"].includes(e.key)||CODEMAP[code])e.preventDefault();
    handleKey(k);
  }
},{passive:false});
/* 供 Android WebView 壳直接调用 */
window.__remoteKey=handleKey;

/* ---------------- 启动 ---------------- */
(function init(){
  let html="";
  for(let i=0;i<46;i++){
    const x=Math.random()*100,y=Math.random()*100,s=1+Math.random()*2.6;
    html+='<span class="star" style="left:'+x.toFixed(2)+'%;top:'+y.toFixed(2)+'%;width:'+s+'px;height:'+s+'px;opacity:'+(.15+Math.random()*.4).toFixed(2)+'"></span>';
  }
  $("#stars").innerHTML=html;
  if(!contentOK()){
    const msg="⚠ 未检测到分年级题库 pc/content.js，当前仅为内置 24 词演示库（年级 / 语法 / 句子内容不可用）。请双击运行 start-pc.bat，或在仓库根目录执行 python3 scripts/build-content.py 后刷新页面。";
    console.error("[English Quest] "+msg);
    const cw=$("#content-warning");
    if(cw){cw.textContent=msg;cw.hidden=false}
  }
  fit();renderHome();renderSettings();showScreen("home","#btn-start");
  if(window.AndroidApp&&window.AndroidApp.onReady)window.AndroidApp.onReady();
})();
