/* ============================================================
   英语冒险岛 · 单词学堂（先学后玩） learn.js
   ------------------------------------------------------------
   把 72 个单词按「生活场景」重新组织，每个词配：
     大图 emoji / 单词 / 音标 / 中文 / 常用例句(英+中) / 场景小对话
   学习进度独立持久化，不污染答题用的艾宾浩斯记忆档案。
   学完一键「去冒险」：把本场景词设为本局优先词池，形成先学后练闭环。
   PC 调试版与电视单文件版共用；build-tv.py 会内联在 game.js 之前。
   ============================================================ */
var LEARN = (function () {
  "use strict";

  var LS = "eq_learn_v1";

  /* 18 个场景，每个场景的词均来自同一难度（保证冒险时干扰项合法） */
  var SCENES = [
    /* ---- 启蒙 ---- */
    { id:"food", lv:0, name:"水果与早餐", en:"FOOD & BREAKFAST", icon:"🍎", tint:"#ffb36b",
      words:["apple","banana","egg","milk","bread","water"],
      tip:"早上起床，餐桌上有什么好吃的？一边看图一边跟着读。",
      dialog:[["What would you like to eat?","你想吃点什么？"],["An apple, please.","请给我一个苹果。"]] },
    { id:"animals", lv:0, name:"可爱小动物", en:"CUTE ANIMALS", icon:"🐱", tint:"#7bd88f",
      words:["cat","dog","fish","bird"],
      tip:"家里和院子里的小动物，它们都在做什么？",
      dialog:[["Look! A cat!","看！一只猫！"],["The cat is sleeping.","猫正在睡觉。"]] },
    { id:"colors", lv:0, name:"缤纷颜色", en:"COLORS", icon:"🎨", tint:"#b58bff",
      words:["red","blue","green","yellow"],
      tip:"看看身边的东西，试着用英文说出它们的颜色。",
      dialog:[["What color is the sky?","天空是什么颜色？"],["It is blue.","是蓝色的。"]] },
    { id:"numbers", lv:0, name:"数一数", en:"NUMBERS", icon:"🔢", tint:"#6fc9ff",
      words:["one","two","three"],
      tip:"伸出手指头，一起从一数到三。",
      dialog:[["How many cats?","有几只猫？"],["Two cats!","两只猫！"]] },
    { id:"nature", lv:0, name:"天空与大自然", en:"SKY & NATURE", icon:"🌞", tint:"#ffd274",
      words:["sun","moon","star","tree","flower"],
      tip:"白天看太阳，晚上看月亮和星星，花园里还有树和花。",
      dialog:[["Look at the sky at night.","看看夜晚的天空。"],["I can see the moon and stars.","我能看见月亮和星星。"]] },
    { id:"stationery", lv:0, name:"书包里的文具", en:"SCHOOL THINGS", icon:"✏️", tint:"#6fe0d0",
      words:["book","pen"],
      tip:"打开书包，看看每天陪你上学的好朋友。",
      dialog:[["What is in your bag?","书包里有什么？"],["A book and a pen.","一本书和一支笔。"]] },

    /* ---- 进阶 ---- */
    { id:"family", lv:1, name:"我的家人", en:"FAMILY", icon:"👨‍👩‍👧", tint:"#ff9ab0",
      words:["mother","father","sister","brother","friend"],
      tip:"介绍家里人：这是妈妈，那是爸爸，还有好朋友。",
      dialog:[["Who is she?","她是谁？"],["She is my mother.","她是我妈妈。"]] },
    { id:"jobs", lv:1, name:"身边的人", en:"PEOPLE", icon:"👩‍🏫", tint:"#9fb4ff",
      words:["teacher","doctor"],
      tip:"老师和医生每天都在帮助别人，试着说说他们的英文。",
      dialog:[["Who helps sick people?","谁帮助生病的人？"],["The doctor does.","是医生。"]] },
    { id:"house", lv:1, name:"家里和学校", en:"HOME & SCHOOL", icon:"🏠", tint:"#ffcf8b",
      words:["home","bed","chair","door","window","school"],
      tip:"从家门走到卧室，再去学校，一路认认这些东西。",
      dialog:[["Where is the cat?","猫在哪里？"],["It is on the bed.","它在床上。"]] },
    { id:"body", lv:1, name:"我的身体", en:"MY BODY", icon:"✋", tint:"#8fe0a8",
      words:["hand","eye","ear","mouth","foot"],
      tip:"指一指自己的手、眼睛、耳朵、嘴巴和脚。",
      dialog:[["Wash your hands.","洗洗你的手。"],["OK, Mom!","好的，妈妈！"]] },
    { id:"weather", lv:1, name:"天气变化", en:"WEATHER", icon:"🌦️", tint:"#86d8ff",
      words:["rain","snow","wind","cloud"],
      tip:"今天下雨还是下雪？天上有没有云？用英文说给妈妈听。",
      dialog:[["How is the weather today?","今天天气怎么样？"],["It is rainy and cloudy.","又下雨又多云。"]] },
    { id:"temp", lv:1, name:"冷和热", en:"HOT & COLD", icon:"🌡️", tint:"#ff9a6b",
      words:["hot","cold"],
      tip:"夏天热、冬天冷，摸摸杯子说说自己的感觉。",
      dialog:[["Is it hot today?","今天热吗？"],["Yes, it is very hot.","是的，非常热。"]] },

    /* ---- 挑战 ---- */
    { id:"actions", lv:2, name:"动起来", en:"ACTIONS", icon:"🏃", tint:"#ff9a6b",
      words:["run","jump","swim","fly"],
      tip:"跑一跑、跳一跳，想想小鱼和小鸟在做什么。",
      dialog:[["Can you jump?","你会跳吗？"],["Yes, I can jump high!","会，我能跳得很高！"]] },
    { id:"study", lv:2, name:"学习与才艺", en:"STUDY & ARTS", icon:"📚", tint:"#a98bff",
      words:["read","write","sing","dance"],
      tip:"读书、写字、唱歌、跳舞，你最喜欢哪一样？",
      dialog:[["What do you do at night?","你晚上做什么？"],["I read a story.","我读一个故事。"]] },
    { id:"feelings", lv:2, name:"心情表情", en:"FEELINGS", icon:"😄", tint:"#ffcb5c",
      words:["happy","sad","angry","tired"],
      tip:"做个表情：开心、难过、生气、累了，各怎么说？",
      dialog:[["Are you happy today?","你今天开心吗？"],["Yes, I am happy!","是的，我很开心！"]] },
    { id:"size", lv:2, name:"大小与快慢", en:"SIZE & SPEED", icon:"📏", tint:"#6fd8c0",
      words:["big","small","fast","slow"],
      tip:"大象和老鼠、火车和乌龟，比一比谁大谁快。",
      dialog:[["Is an elephant big?","大象大吗？"],["Yes, it is very big.","是的，它非常大。"]] },
    { id:"travel", lv:2, name:"交通工具", en:"TRANSPORT", icon:"🚆", tint:"#7fb2ff",
      words:["train","plane","ship","bike"],
      tip:"出门可以坐火车、飞机、轮船，也可以骑自行车。",
      dialog:[["How do you go to school?","你怎么去上学？"],["I ride a bike.","我骑自行车。"]] },
    { id:"places", lv:2, name:"去哪里玩", en:"PLACES", icon:"🏖️", tint:"#8fd98a",
      words:["beach","mountain","forest","city"],
      tip:"沙滩、高山、森林、城市，下次想去哪儿？",
      dialog:[["Where do you want to go?","你想去哪里？"],["Let us go to the beach!","我们去沙滩吧！"]] }
  ];

  /* 常用例句的中文对照（按单词），帮助孩子理解句子而不只是背单词 */
  var ZH = {
    apple:"我每天吃一个苹果。", banana:"香蕉是黄色的。", cat:"猫正在睡觉。", dog:"我的狗跑得很快。",
    fish:"鱼生活在水里。", bird:"鸟会飞。", egg:"我早餐吃一个鸡蛋。", milk:"喝一杯牛奶吧。",
    bread:"这个面包很软。", water:"请给我一些水。", sun:"太阳非常明亮。", moon:"月亮在晚上出来。",
    star:"我能看见一颗星星。", tree:"花园里有一棵高高的树。", flower:"这朵花闻起来很香。",
    red:"苹果是红色的。", blue:"天空是蓝色的。", green:"树上有绿色的叶子。", yellow:"香蕉是黄色的。",
    one:"我有一本书。", two:"有两只猫。", three:"她有三支钢笔。", book:"这本书很有趣。", pen:"我用钢笔写字。",
    mother:"我妈妈正在做饭。", father:"我爸爸在看书。", sister:"我姐姐很开心。", brother:"我哥哥个子很高。",
    friend:"他是我最好的朋友。", teacher:"我们的老师很亲切。", doctor:"医生帮助人们。",
    school:"我们坐公交车去上学。", home:"我五点回家。", bed:"猫在床上。", chair:"请坐在椅子上。",
    door:"请把门关上。", window:"打开窗户。", hand:"洗洗你的手。", eye:"她有一双大眼睛。",
    ear:"兔子有长耳朵。", mouth:"张开你的嘴。", foot:"我的脚疼。", rain:"今天雨下得很大。",
    snow:"孩子们喜欢雪。", wind:"风很冷。", cloud:"天上有一朵白云。", hot:"夏天很热。", cold:"冬天很冷。",
    run:"我在公园里跑步。", jump:"青蛙能跳得很高。", swim:"鱼会游泳。", fly:"鸟在天空中飞。",
    read:"我每晚读一个故事。", write:"在这里写下你的名字。", sing:"我们一起唱首歌吧。", dance:"她舞跳得很好。",
    happy:"我今天很开心。", sad:"别难过。", angry:"他看起来很生气。", tired:"忙完之后我很累。",
    big:"大象很大。", small:"老鼠很小。", fast:"火车很快。", slow:"乌龟很慢。",
    train:"火车来了。", plane:"飞机飞得很高。", ship:"海上有一艘大船。", bike:"我骑自行车去上学。",
    beach:"我们在沙滩上玩。", mountain:"这座山很高。", forest:"森林里有很多树。", city:"上海是一座大城市。"
  };

  /* 私有状态：tab 0=单词场景 1=语法小课堂 2=常用句型；sc 为按当前年级过滤后的场景 */
  var S = { tab:0, scene:null, sc:null, idx:0 };
  var _idx = null;

  function load(){ try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch(e){ return {}; } }
  function save(d){ try { localStorage.setItem(LS, JSON.stringify(d)); } catch(e){} }
  function reset(){ save({}); }

  function index(){
    if(!_idx){ _idx = {}; WORDS.flat().forEach(function(w){ _idx[w[0]] = w; }); }
    return _idx;
  }
  function findWord(k){ return index()[k] || [k,"","📕","",""]; }
  function scene(id){ return SCENES.filter(function(s){ return s.id === id; })[0] || null; }
  function byLevel(lv){ return SCENES.filter(function(s){ return s.lv === lv; }); }
  function sentenceZh(k){ return ZH[k] || ""; }
  function progress(db, sc){
    db = db || load();
    if(typeof sc === "string") sc = scene(sc);
    if(!sc) return 0;
    var done = db[sc.id] || [];
    return sc.words.filter(function(k){ return done.indexOf(k) >= 0; }).length;
  }
  function mark(db, sc, k){
    db = db || load();
    if(typeof sc === "string") sc = scene(sc);
    if(!sc) return false;
    var done = db[sc.id] || [];
    if(done.indexOf(k) < 0){ done.push(k); db[sc.id] = done; save(db); return true; }
    return false;
  }
  function stats(db){
    db = db || load();
    var learned = {}, finished = 0;
    SCENES.forEach(function(sc){
      var n = progress(db, sc);
      if(n === sc.words.length) finished++;
      (db[sc.id] || []).forEach(function(k){ learned[k] = 1; });
    });
    return { learned:Object.keys(learned).length, total:72, scenes:SCENES.length, finished:finished };
  }
  function markAll(){
    var db = {};
    SCENES.forEach(function(sc){ db[sc.id] = sc.words.slice(); });
    save(db);
    return stats(db);
  }
  function level(){ return CONTENT.byId(state.grade).level; }
  function inCard(){ return !!S.sc && S.tab === 0; }
  function current(){
    var sc = S.sc;
    return sc ? { sc:sc, w:findWord(sc.words[S.idx]), key:sc.words[S.idx] } : null;
  }
  /* 当前年级可用的生活场景：只保留属于本年级的词 */
  function byGrade(gid){
    var g = CONTENT.byId(gid);
    return SCENES.filter(function(sc){ return g.scenes.indexOf(sc.id) >= 0; })
      .map(function(sc){
        var words = sc.words.filter(function(k){
          return g.words.some(function(w){ return w[0] === k; });
        });
        return { id:sc.id, lv:g.level, name:sc.name, en:sc.en, icon:sc.icon,
                 tint:sc.tint, words:words, tip:sc.tip, dialog:sc.dialog };
      }).filter(function(sc){ return sc.words.length > 0; });
  }
  function learnedInGrade(db, g){
    var seen = {};
    Object.keys(db).forEach(function(id){ (db[id] || []).forEach(function(k){ seen[k] = 1; }); });
    return g.words.filter(function(w){ return seen[w[0]]; }).length;
  }

  /* ---------------- 学堂首页：单词场景 / 语法小课堂 / 常用句型 ---------------- */
  function drawHome(){
    var g = CONTENT.byId(state.grade), db = load(), st = stats(db);
    var tabs = [["📚 单词场景","看图 + 例句"],["📐 语法小课堂","知识点 + 讲解"],["💬 常用句型","中英对照 + 朗读"]]
      .map(function(t,i){
        return '<button class="lh-tab focusable'+(i===S.tab?' selected':'')+'" data-act="learn-tab" data-tab="'+i+'">'+
          t[0]+'<small>'+t[1]+'</small></button>';
      }).join("");
    var body;
    if(S.tab === 0){
      var list = byGrade(state.grade);
      body = '<div class="lh-grid">'+list.map(function(sc){
        var n = progress(db, sc), pct = Math.round(n / sc.words.length * 100);
        var deco = sc.words.slice(0,3).map(function(k){ return findWord(k)[2]; }).join("");
        return '<button class="scene-card focusable'+(n===sc.words.length?' done':'')+'" data-act="scene" data-id="'+sc.id+'" style="--tint:'+sc.tint+'">'+
          '<div class="sc-deco emoji">'+deco+'</div><div class="sc-ico emoji">'+sc.icon+'</div>'+
          '<div class="sc-name">'+esc(sc.name)+'</div><div class="sc-en">'+esc(sc.en)+'</div>'+
          '<div class="sc-tip">'+esc(sc.tip)+'</div>'+
          '<div class="sc-meta">'+sc.words.length+' 个单词 · 已学 <b>'+n+'</b> '+(n===sc.words.length?'✓ 已学完':'')+'</div>'+
          '<div class="sc-bar"><div style="width:'+pct+'%"></div></div>'+
          '<div class="sc-go">'+(n===sc.words.length?'再复习一遍 ▶':'进入学习 ▶')+'</div></button>';
      }).join("")+'</div>';
    }else if(S.tab === 1){
      body = '<div class="lh-grid lh-notes">'+g.notes.map(function(n,i){
        return '<button class="note-card focusable" data-act="learn-note" data-i="'+i+'" style="--tint:'+g.tint+'">'+
          '<div class="nc-no">知识点 '+(i+1)+'</div><h3>'+esc(n.title)+'</h3>'+
          '<p>'+esc(n.body)+'</p>'+
          '<div class="nc-eg">'+n.eg.map(function(e){ return '<span>'+esc(e)+'</span>'; }).join("")+'</div>'+
          '<div class="sc-go">🔊 点我听例句与讲解</div></button>';
      }).join("")+
      '<button class="note-card practice focusable" data-act="learn-practice" data-mode="grammar">'+
        '<div class="nc-no">学完练一练</div><h3>📐 语法小达人</h3>'+
        '<p>'+g.grammar.length+' 道本年级语法选择题，答对得分、答错看讲解。</p>'+
        '<div class="sc-go">开始练习 ▶</div></button></div>';
    }else{
      body = '<div class="lh-grid lh-sentences">'+g.sentences.map(function(s,i){
        return '<button class="sent-card focusable" data-act="learn-sentence-say" data-i="'+i+'" style="--tint:'+g.tint+'">'+
          '<div class="nc-no">情景 '+(i+1)+' · '+esc(s.tip)+'</div>'+
          '<div class="sc-en">“'+esc(s.en)+'”</div>'+
          '<div class="sc-name zh">'+esc(s.zh)+'</div>'+
          '<div class="sc-go">🔊 点我听句子</div></button>';
      }).join("")+
      '<button class="sent-card practice focusable" data-act="learn-practice" data-mode="sentence">'+
        '<div class="nc-no">学完练一练</div><h3>💬 情景选句</h3>'+
        '<p>看中文情景，从四个英文句子里选出正确的一句。</p>'+
        '<div class="sc-go">开始练习 ▶</div></button></div>';
    }
    $("#learn-home").innerHTML =
      '<div class="lh-head">'+
        '<div><div class="result-title" style="font-size:50px">📚 单词学堂 · '+esc(g.name)+'</div>'+
        '<div class="result-sub">'+esc(g.topic)+' · 学习与闯关内容严格限定在本年级</div></div>'+
        '<div class="lh-stat">本年级已学 <b>'+learnedInGrade(db,g)+'</b> / '+g.words.length+' 词 · 全库 <b>'+st.learned+'</b> / '+st.total+'</div>'+
        '<button class="btn-ghost focusable" data-act="home" id="learn-back" style="height:66px;font-size:21px;padding:0 24px">◀ 返回首页</button>'+
      '</div>'+
      '<div class="lh-tabs" id="lh-tabs">'+tabs+'</div>'+body+
      '<div class="lh-foot">'+
        '<button class="btn-primary focusable" data-act="learn-adventure" style="height:70px;min-width:330px;font-size:24px">🎮 直接去冒险 ▶</button>'+
        '<span>💡 点卡片听发音 / 看讲解；学习卡按 <b>← →</b> 或左右滑动翻词</span>'+
      '</div>';
  }

  /* ---------------- 学习卡片 ---------------- */
  function drawCard(){
    var c = current(); if(!c) return;
    var sc = c.sc, w = c.w, k = c.key, db = load(), n = progress(db, sc);
    var r = MEM.rec(state.memory, k);
    var memText = r.seen
      ? '🧠 记忆等级 <b>'+(Math.max(0,r.s)+1)+' / 9</b> · '+esc(MEM.stageLabel(r.s))+' · '+esc(MEM.formatDue(r.due))
      : '✨ 还没练过这个词，去冒险答对一次就进入复习计划';
    var deco = sc.words.slice(0,3).map(function(x){ return findWord(x)[2]; }).join("");
    var strip = sc.words.map(function(x,i){
      var v = findWord(x), done = (db[sc.id]||[]).indexOf(x)>=0;
      return '<button class="lc-chip focusable'+(i===S.idx?' cur':'')+(done?' learned':'')+'" data-act="learn-word" data-i="'+i+'">'+
        '<span class="emoji">'+v[2]+'</span><em>'+esc(x)+'</em>'+(done?'<i>✓</i>':'')+'</button>';
    }).join("");
    var allDone = n === sc.words.length;
    $("#learn-card").innerHTML =
      '<div class="lc-head">'+
        '<button class="btn-ghost focusable" data-act="learn-home" style="height:60px;font-size:20px;padding:0 22px">◀ 场景列表</button>'+
        '<div class="lc-title"><span class="emoji">'+sc.icon+'</span> '+esc(sc.name)+
          '<small>'+esc(sc.en)+' · 第 '+(S.idx+1)+' / '+sc.words.length+' 词 · 已学 '+n+'</small></div>'+
        '<button class="btn-ghost focusable'+(allDone?' hot':'')+'" data-act="learn-adventure" id="lc-adv" style="height:60px;font-size:20px;padding:0 22px">🎮 去冒险 ▶</button>'+
      '</div>'+
      '<div class="lc-progress"><div style="width:'+Math.round((S.idx+1)/sc.words.length*100)+'%"></div></div>'+
      (allDone?'<div class="lc-done">🎉 这一组都学完啦！点右上角「去冒险」，刚学的词会优先出现在本局里。</div>':'')+
      '<div class="lc-main">'+
        '<div class="lc-pic" style="--tint:'+sc.tint+'">'+
          '<div class="lc-deco emoji">'+deco+'</div>'+
          '<div class="lc-big emoji">'+w[2]+'</div>'+
          '<div class="lc-pic-cap">'+esc(sc.en)+'</div>'+
        '</div>'+
        '<div class="lc-info">'+
          '<div class="lc-word">'+esc(w[0])+' <span>'+esc(w[3])+'</span></div>'+
          '<div class="lc-zh">'+esc(w[1])+'</div>'+
          '<div class="lc-mem">'+memText+'</div>'+
          '<div class="lc-sentence">'+
            '<div class="lc-lab">📖 常用句子 COMMON SENTENCE</div>'+
            '<div class="lc-en">“'+esc(w[4])+'”</div>'+
            '<div class="lc-cn">'+esc(sentenceZh(k))+'</div>'+
          '</div>'+
          '<div class="lc-dialog"><b>💬 场景对话</b>'+
            '<span>'+esc(sc.dialog[0][0])+'<i>'+esc(sc.dialog[0][1])+'</i></span>'+
            '<span>'+esc(sc.dialog[1][0])+'<i>'+esc(sc.dialog[1][1])+'</i></span>'+
          '</div>'+
        '</div>'+
      '</div>'+
      '<div class="lc-tools">'+
        '<button class="tool-btn focusable" data-act="learn-say">🔊 听发音</button>'+
        '<button class="tool-btn focusable" data-act="learn-slow">🐢 慢速</button>'+
        '<button class="tool-btn focusable" data-act="learn-sentence">📖 读例句</button>'+
        '<button class="tool-btn focusable" data-act="learn-prev">◀ 上一个</button>'+
        '<button class="tool-btn focusable" data-act="learn-next" id="learn-next-word">下一个 ▶</button>'+
        '<button class="btn-ghost focusable mark-btn" data-act="learn-mark">⭐ 我记住了</button>'+
      '</div>'+
      '<div class="lc-strip">'+strip+'</div>';
  }

  /* ---------------- 交互 ---------------- */
  function show(which){
    $("#learn-home").hidden = (which !== "home");
    $("#learn-card").hidden = (which !== "card");
  }
  function open(t){
    if(typeof t === "number") S.tab = t;
    S.scene = null; S.sc = null;
    drawHome(); show("home");
    if(state.screen !== "learn") showScreen("learn", "#learn-back");
    else refreshFocus("#learn-back");
  }
  function tab(i){ S.tab = i; S.scene = null; S.sc = null; drawHome(); show("home"); refreshFocus("#lh-tabs .lh-tab"); }
  function openScene(id){
    var list = byGrade(state.grade), sc = null;
    for(var j = 0; j < list.length; j++) if(list[j].id === id) sc = list[j];
    if(!sc) return;
    S.sc = sc; S.scene = id; S.idx = 0; S.tab = 0;
    drawCard(); show("card");
    if(state.screen !== "learn") showScreen("learn", "#learn-next-word");
    else refreshFocus("#learn-next-word");
    autoSay();
  }
  function goto(i){
    var sc = S.sc; if(!sc) return;
    S.idx = Math.max(0, Math.min(sc.words.length-1, i));
    drawCard(); refreshFocus("#learn-next-word"); autoSay();
  }
  function step(d){
    var sc = S.sc; if(!sc) return;
    var next = S.idx + d;
    if(next < 0){ toast("已经是第一个词啦"); return; }
    if(next >= sc.words.length){
      toast("🎉 这一组学完啦！点「去冒险」检验一下");
      if($("#lc-adv")) focusEl($("#lc-adv"), true);
      return;
    }
    goto(next);
    sfx("move");
  }
  function autoSay(){
    var c = current(); if(!c || !state.voice) return;
    setTimeout(function(){ if(inCard() && current() && current().key === c.key) speak(c.w[0]); }, 320);
  }
  function say(slow){
    var c = current(); if(!c) return;
    speak(c.w[0], slow ? {slow:true} : {});
  }
  function sentence(){ var c = current(); if(c) speakSentence(c.w[4]); }
  function markCurrent(){
    var c = current(); if(!c) return;
    var fresh = mark(load(), c.sc, c.key);
    sfx("right");
    if(fresh) toast("⭐ 已记住 "+c.w[0]+" · 学会 "+progress(load(), c.sc)+" / "+c.sc.words.length+" 词");
    var n = progress(load(), c.sc);
    if(n === c.sc.words.length){ drawCard(); refreshFocus("#lc-adv"); toast("🎉 这一组全部学完，去冒险吧！"); }
    else { step(1); }
  }
  function adventure(){
    var g = CONTENT.byId(state.grade), list = byGrade(state.grade);
    var sc = S.sc || list[0];
    var keys = sc ? sc.words.slice() : g.words.map(function(w){ return w[0]; }).slice(0,6);
    var sid = sc ? sc.id : (list[0] || {id:null}).id;
    if(typeof setFocusWords === "function") setFocusWords(keys, sid);
    state.level = g.level;
    state.mode = "pick";
    renderHome();
    startGame(false);
    toast("🎯 本局优先考 "+g.name+" 的 "+keys.length+" 个词");
  }
  function note(i){
    var n = CONTENT.byId(state.grade).notes[i]; if(!n) return;
    speakSentence(n.eg[0]);
    toast("📐 " + n.title + "：" + n.body);
  }
  function saySentence(i){
    var s = CONTENT.byId(state.grade).sentences[i]; if(!s) return;
    speakSentence(s.en); toast("💬 " + s.zh);
  }
  function practice(mode){
    state.mode = mode; renderHome(); startGame(false);
    toast("开始「" + (mode === "grammar" ? "语法小达人" : "情景选句") + "」· " + CONTENT.byId(state.grade).name);
  }

  /* 触屏：学习卡片左右滑动翻词 */
  function bindSwipe(){
    var el = $("#learn-card"); if(!el) return;
    var x0 = 0, y0 = 0;
    el.addEventListener("touchstart", function(e){
      x0 = e.changedTouches[0].clientX; y0 = e.changedTouches[0].clientY;
    }, {passive:true});
    el.addEventListener("touchend", function(e){
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if(inCard() && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
    }, {passive:true});
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindSwipe);
  else bindSwipe();

  var api = {
    SCENES:SCENES, ZH:ZH,
    scene:scene, byLevel:byLevel, byGrade:byGrade, findWord:findWord, sentenceZh:sentenceZh,
    progress:progress, stats:stats, level:level, inCard:inCard, current:current,
    load:load, mark:mark, markAll:markAll, reset:reset,
    open:open, tab:tab, openScene:openScene, goto:goto, step:step,
    say:say, sentence:sentence, markCurrent:markCurrent, adventure:adventure,
    note:note, saySentence:saySentence, practice:practice, learnedInGrade:learnedInGrade,
    drawHome:drawHome, drawCard:drawCard,
    get state(){ return S; }
  };
  if(typeof window !== "undefined") window.LEARN = api;
  return api;
})();
