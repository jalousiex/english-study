/* ============================================================
   英语冒险岛 · 单词学堂（先学后玩） learn.js
   ------------------------------------------------------------
   把 141 个单词按「生活场景」重新组织，每个词配：
     大图 emoji / 单词 / 音标 / 中文 / 常用例句(英+中) / 场景小对话
   学习进度独立持久化，不污染答题用的艾宾浩斯记忆档案。
   学完一键「去冒险」：把本场景词设为本局优先词池，形成先学后练闭环。
   R53：课本词表不再只是「可查可朗读」，新增按学期（册）的学习卡、进度与
   初始化：全部核心词汇按通用英语高频排序（高频先学），进度按册独立持久化。
   PC 调试版与电视单文件版共用；build-tv.py 会内联在 game.js 之前。
   ============================================================ */
var LEARN = (function () {
  "use strict";

  /* 小喇叭：game.js 里定义了 spk()，但本文件内联顺序在它之前。
     这里做同名兜底——渲染时 game.js 早已加载，真实 spk 会覆盖本函数；
     若极端情况下 game.js 缺失，也不会因为 undefined 把整页渲染搞崩。 */
  function spk(text){
    if(typeof window !== "undefined" && typeof window.spk === "function") return window.spk(text);
    return "";
  }

  var LS = "eq_learn_v1";
  /* R53：课本词按册的学习进度，与场景卡进度分开存（互不污染） */
  var LS_TERM = "eq_learn_term_v1";

  /* 39 个场景，每个场景的词均来自同一难度（保证冒险时干扰项合法） */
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

    /* ---- 启蒙 · 补充场景 ---- */
    { id:"food2", lv:0, name:"主食与甜点", en:"RICE & CAKES", icon:"🍰", tint:"#ffc78a",
      words:["cake","rice"],
      tip:"米饭和蛋糕都是常吃的食物，什么时候会吃到它们？",
      dialog:[["What do you like to eat?","你喜欢吃什么？"],["I like cake and rice.","我喜欢蛋糕和米饭。"]] },
    { id:"zoo", lv:0, name:"动物园", en:"AT THE ZOO", icon:"🐼", tint:"#8fd98a",
      words:["rabbit","panda","tiger"],
      tip:"兔子跳、熊猫吃竹子、老虎吼，一起认识它们。",
      dialog:[["Look at the panda!","看那只熊猫！"],["It is black and white.","它是黑白色的。"]] },
    { id:"fruit2", lv:0, name:"水果与饮品", en:"FRUIT & DRINKS", icon:"🍊", tint:"#ff9ab0",
      words:["orange","grape","milk"],
      tip:"橙子、葡萄和牛奶，哪些是水果，哪些是饮品？",
      dialog:[["Would you like some milk?","你想喝点牛奶吗？"],["Yes, please. I like grapes too.","好的，我也喜欢葡萄。"]] },
    { id:"stationery2", lv:0, name:"文具盒", en:"PENCIL CASE", icon:"✏️", tint:"#6fe0d0",
      words:["pencil","ruler","bag"],
      tip:"铅笔写字、尺子画线、书包装好所有文具。",
      dialog:[["Where is my ruler?","我的尺子在哪里？"],["It is in your bag.","在你的书包里。"]] },
    { id:"numbers2", lv:0, name:"数到六", en:"NUMBERS 4-6", icon:"4️⃣", tint:"#6fc9ff",
      words:["four","five","six"],
      tip:"接着从一数到六，数数天空中有几只小鸟。",
      dialog:[["How many birds can you see?","你能看见几只鸟？"],["I can see five birds.","我能看见五只鸟。"]] },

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
      words:["rain","snow","wind","cloud","rainbow"],
      tip:"今天下雨还是下雪？天上有没有云？用英文说给妈妈听。",
      dialog:[["How is the weather today?","今天天气怎么样？"],["It is rainy and cloudy.","又下雨又多云。"]] },
    { id:"temp", lv:1, name:"冷和热", en:"HOT & COLD", icon:"🌡️", tint:"#ff9a6b",
      words:["hot","cold"],
      tip:"夏天热、冬天冷，摸摸杯子说说自己的感觉。",
      dialog:[["Is it hot today?","今天热吗？"],["Yes, it is very hot.","是的，非常热。"]] },

    /* ---- 进阶 · 补充场景 ---- */
    { id:"family2", lv:1, name:"长辈与亲戚", en:"FAMILY & RELATIVES", icon:"👴", tint:"#ff9ab0",
      words:["grandpa","grandma","uncle","aunt"],
      tip:"爷爷、奶奶、叔叔、阿姨，都是家里的亲人。",
      dialog:[["Who is that man?","那位男士是谁？"],["He is my uncle.","他是我叔叔。"]] },
    { id:"jobs2", lv:1, name:"更多职业", en:"MORE JOBS", icon:"🩺", tint:"#9fb4ff",
      words:["nurse","driver"],
      tip:"护士照顾病人，司机带我们去想去的地方。",
      dialog:[["What does your aunt do?","你阿姨做什么工作？"],["She is a nurse.","她是护士。"]] },
    { id:"classroom", lv:1, name:"在教室里", en:"IN THE CLASSROOM", icon:"🎓", tint:"#ffcf8b",
      words:["classroom","desk","pencil"],
      tip:"走进教室，看看课桌和铅笔，准备开始上课。",
      dialog:[["What is on your desk?","你的课桌上有什么？"],["My pencil is on the desk.","我的铅笔在课桌上。"]] },
    { id:"rooms", lv:1, name:"家里的房间", en:"ROOMS AT HOME", icon:"🛋️", tint:"#ffcf8b",
      words:["kitchen","sofa"],
      tip:"妈妈在厨房做饭，猫咪在沙发上睡觉。",
      dialog:[["Where is Mum?","妈妈在哪里？"],["She is in the kitchen.","她在厨房里。"]] },
    { id:"weather2", lv:1, name:"天气怎么样", en:"WEATHER WORDS", icon:"🌦️", tint:"#86d8ff",
      words:["sunny","rainy","windy","snowy"],
      tip:"晴天、雨天、刮风、下雪，今天的天气是哪一种？",
      dialog:[["Is it sunny today?","今天是晴天吗？"],["No, it is rainy.","不，今天下雨。"]] },
    { id:"body2", lv:1, name:"更多身体部位", en:"MORE BODY PARTS", icon:"👃", tint:"#8fe0a8",
      words:["nose","face","arm","leg"],
      tip:"指指鼻子、小脸、胳膊和腿，说说它们的英文。",
      dialog:[["Touch your nose.","摸摸你的鼻子。"],["This is my face.","这是我的脸。"]] },
    { id:"temp2", lv:1, name:"凉爽与温暖", en:"COOL & WARM", icon:"🌤️", tint:"#ff9a6b",
      words:["cool","warm"],
      tip:"秋天的风很凉爽，春天的阳光很温暖。",
      dialog:[["How is the weather in autumn?","秋天天气怎么样？"],["It is cool.","很凉爽。"]] },
    { id:"traits", lv:1, name:"人与特点", en:"PEOPLE & TRAITS", icon:"🤝", tint:"#a98bff",
      words:["reader","helpful"],
      tip:"爱读书的人是 reader，乐于帮助别人的人是 helpful。",
      dialog:[["Are you helpful at home?","你在家乐于助人吗？"],["Yes, I help my mum.","是的，我帮妈妈。"]] },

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
      dialog:[["Where do you want to go?","你想去哪里？"],["Let us go to the beach!","我们去沙滩吧！"]] },

    /* ---- 挑战 · 补充场景 ---- */
    { id:"actions2", lv:2, name:"更多动作", en:"MORE ACTIONS", icon:"🚶", tint:"#ff9a6b",
      words:["walk","climb","draw"],
      tip:"走路、爬山、画画，你今天做了哪个动作？",
      dialog:[["Can you climb the hill?","你能爬上小山吗？"],["Yes, I can walk and climb.","能，我会走也会爬。"]] },
    { id:"feelings2", lv:2, name:"更多心情", en:"MORE FEELINGS", icon:"🤩", tint:"#ffcb5c",
      words:["excited","worried","proud","afraid"],
      tip:"兴奋、担心、自豪、害怕，用英文说说你现在的心情。",
      dialog:[["Why are you excited?","你为什么这么兴奋？"],["I am proud of my work.","我为自己的作品自豪。"]] },
    { id:"time", lv:2, name:"昨天和明天", en:"TIME WORDS", icon:"📅", tint:"#6fc9ff",
      words:["yesterday","tomorrow"],
      tip:"昨天已经过去，明天就要到来，今天要好好努力。",
      dialog:[["What did you do yesterday?","你昨天做了什么？"],["See you tomorrow!","明天见！"]] },
    { id:"schoollife", lv:2, name:"校园生活", en:"SCHOOL LIFE", icon:"📝", tint:"#a98bff",
      words:["homework","together"],
      tip:"放学后写作业，和小伙伴一起玩，都是校园生活。",
      dialog:[["Do your homework first.","先写作业。"],["Then we play together.","然后我们一起玩。"]] },
    { id:"describe", lv:2, name:"描述人和物", en:"DESCRIBING THINGS", icon:"📏", tint:"#6fd8c0",
      words:["tall","short","long","expensive"],
      tip:"高矮、长短、贵不贵，试着用英文比较身边的东西。",
      dialog:[["Is the boy tall?","这个男孩高吗？"],["Yes, but the tree is short.","是的，不过这棵树很矮。"]] },
    { id:"transport2", lv:2, name:"更多交通工具", en:"MORE TRANSPORT", icon:"🚇", tint:"#7fb2ff",
      words:["subway","bus","rocket"],
      tip:"地铁、公交车在城里跑，火箭飞向太空。",
      dialog:[["How do you go to school?","你怎么去上学？"],["I take the subway.","我坐地铁。"]] },
    { id:"nature2", lv:2, name:"河流与岛屿", en:"RIVER & ISLAND", icon:"🏝️", tint:"#8fd98a",
      words:["island","river"],
      tip:"河水弯弯流过，海中间有一座小岛。",
      dialog:[["Is the river long?","这条河长吗？"],["Yes, and the island is small.","是的，而且岛很小。"]] },
    { id:"places2", lv:2, name:"城市里的地点", en:"PLACES IN TOWN", icon:"🏛️", tint:"#8fd98a",
      words:["museum","hospital","library"],
      tip:"博物馆看展览，医院看病，图书馆读书。",
      dialog:[["Where is the library?","图书馆在哪里？"],["It is near the museum.","在博物馆附近。"]] }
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
    beach:"我们在沙滩上玩。", mountain:"这座山很高。", forest:"森林里有很多树。", city:"上海是一座大城市。",
    /* 扩充词条：中文例句对照（覆盖 141 词表） */
    cake:"我喜欢吃蛋糕。", rice:"我吃米饭。", rabbit:"兔子会跳。", panda:"熊猫很可爱。", tiger:"老虎很大。",
    orange:"这个橙子很甜。", grape:"我喜欢葡萄。", milk:"我喝牛奶。", pencil:"这是我的铅笔。", ruler:"我有一把尺子。",
    bag:"我的书包是新的。", four:"我看见四只鸟。", five:"我有五支钢笔。", six:"有六只猫。", rainbow:"看那道彩虹！",
    grandpa:"我爷爷年纪大了。", grandma:"我奶奶很和蔼。", uncle:"他是我叔叔。", aunt:"她是我阿姨。",
    nurse:"我阿姨是护士。", driver:"我叔叔是司机。", classroom:"这是我们的教室。", desk:"我的书在课桌上。",
    kitchen:"妈妈在厨房里。", sofa:"猫在沙发上。", sunny:"今天是晴天。", rainy:"今天下雨。", windy:"外面刮风。",
    snowy:"冬天会下雪。", nose:"我有一个大鼻子。", face:"洗洗你的脸。", arm:"我的胳膊很强壮。", leg:"这个男孩腿很长。",
    cool:"秋天很凉爽。", warm:"春天很温暖。", reader:"我是一个爱读书的人。", helpful:"他很乐于助人。",
    walk:"我走路去上学。", climb:"我们爬山。", draw:"我会画一只猫。", excited:"我很兴奋。", worried:"她看起来很担心。",
    proud:"我为你感到自豪。", afraid:"这个男孩害怕了。", yesterday:"我昨天很忙。", tomorrow:"明天见！",
    homework:"我写作业。", together:"我们一起玩。", tall:"这个男孩很高。", short:"这棵树很矮。", long:"这条河很长。",
    expensive:"这辆车很贵。", subway:"我坐地铁。", bus:"公交车很慢。", rocket:"火箭很快。", island:"我们去参观小岛。",
    river:"这条河很长。", museum:"我们去参观博物馆。", hospital:"医院就在附近。", library:"我在图书馆读书。"
  };

  /* 私有状态：tab 0=单词场景 1=语法小课堂 2=常用句型 3=课本词表；
     sc 为按当前年级过滤后的场景；tbBook / tbKind 为课本词表当前册与词条类别；
     termMode=true 时 #learn-card 展示的是「按学期学」的课本词学习卡 */
  var S = { tab:0, scene:null, sc:null, idx:0, tbBook:null, tbKind:"core",
            termMode:false, termIdx:0, termOnlyHigh:false };
  var _idx = null;

  function load(){ try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch(e){ return {}; } }
  function save(d){ try { localStorage.setItem(LS, JSON.stringify(d)); } catch(e){} }
  function reset(){ save({}); }

  function index(){
    if(!_idx){
      _idx = {};
      /* 词库已扩到 141 词；WORDS 只是旧版兜底，优先用契约层的 CONTENT */
      var list = (typeof CONTENT !== "undefined" && CONTENT.allWords) ? CONTENT.allWords() : WORDS.flat();
      list.forEach(function(w){ _idx[w[0]] = w; });
    }
    return _idx;
  }
  /* 兜底图标统一用 📚：📕 在部分字体缺字形，会渲染成大方框 */
  function findWord(k){ return index()[k] || [k,"","📚","",""]; }
  function scene(id){
    var s = SCENES.filter(function(x){ return x.id === id; })[0];
    if(s) return s;
    /* R53：优先词池可能来自课本册（不是场景），renderHome 需要显示册名 */
    if(id && typeof CONTENT !== "undefined" && CONTENT.textbookBooks){
      var b = CONTENT.textbookBooks().filter(function(x){ return x.id === id; })[0];
      if(b) return { id:b.id, name:"📚 "+b.termName, words:[] };
    }
    return null;
  }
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
    var total = (typeof CONTENT !== "undefined" && CONTENT.allWords) ? CONTENT.allWords().length : WORDS.flat().length;
    return { learned:Object.keys(learned).length, total:total, scenes:SCENES.length, finished:finished };
  }
  function markAll(){
    var db = {};
    SCENES.forEach(function(sc){ db[sc.id] = sc.words.slice(); });
    save(db);
    return stats(db);
  }
  function level(){ return CONTENT.byId(state.grade).level; }
  function inCard(){ return (!!S.sc && S.tab === 0) || S.termMode; }
  function current(){
    /* R53：学期学习卡与场景卡共用同一套键盘 / 朗读 / 翻词 / 标记逻辑，
       只需把当前词条伪装成同形的五元组，game.js 的 handleKey 完全不用改。 */
    if(S.termMode){
      var l = termList();
      if(!l.length) return null;
      var e = l[Math.min(S.termIdx, l.length - 1)];
      return { sc:{ id:S.tbBook, words:l.map(function(x){ return x.w; }) },
               w:[e.w, e.zhShort || e.zh, "📚", e.ipa, ""],
               key:e.w, term:true, entry:e };
    }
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

  /* ============================================================
     R53 · 按学期学：课本词学习卡
     ------------------------------------------------------------
     「24 词」只是 content/schema.json 对自建题库 grade-N.json 的每年级上限，
     不是学堂容量上限。课本词走独立教材语料层：全部 944 条核心词汇按通用
     英语高频排名排序（高频先学），按册学习、按册记进度，不设数量限制。
     学习卡复用 #learn-card 与 .lc-* 样式，键盘 / 朗读 / 翻词 / 标记走
     current() / step() / markCurrent() 的 termMode 分支，game.js 零改动。
     ============================================================ */
  function termReady(){
    return typeof CONTENT !== "undefined" && typeof CONTENT.learnWords === "function";
  }
  function termDb(){ try { return JSON.parse(localStorage.getItem(LS_TERM)) || {}; } catch(e){ return {}; } }
  function termSaveDb(d){ try { localStorage.setItem(LS_TERM, JSON.stringify(d)); } catch(e){} }
  function termBook(id){
    if(!termReady()) return null;
    return CONTENT.textbookBooks().filter(function(b){ return b.id === (id || S.tbBook); })[0] || null;
  }
  /* termAll：该册全部核心词汇（进度分母）；termList：当前显示/学习序列 */
  function termAll(){ return (termReady() && S.tbBook) ? CONTENT.learnWords(S.tbBook) : []; }
  function termList(){
    return (termReady() && S.tbBook)
      ? CONTENT.learnWords(S.tbBook, { highFreqOnly:S.termOnlyHigh }) : [];
  }
  function termProgress(bookId){
    var r = termDb()[bookId || S.tbBook];
    return r ? (r.words || []).length : 0;
  }
  function termHighCount(bookId){
    return CONTENT.learnWords(bookId).filter(function(e){ return e.highFreq; }).length;
  }
  /* 按学期初始化：建立该册学习档案（幂等，不覆盖已有进度） */
  function termInit(bookId, silent){
    var id = bookId || S.tbBook;
    if(!id) return null;
    var d = termDb();
    if(!d[id]){ d[id] = { words:[], started:new Date().toISOString() }; termSaveDb(d); }
    S.tbBook = id;
    if(!silent){
      var b = termBook(id);
      toast("✅ 已初始化 " + (b ? b.termName + " · " + b.semester : id) +
            " · " + termAll().length + " 个课本词待学");
      drawHome(); show("home");
      refreshFocus('.tb-term [data-act="learn-term-start"]');
    }
    return d[id];
  }
  function termToggleHigh(){
    S.termOnlyHigh = !S.termOnlyHigh; S.termIdx = 0;
    drawHome(); show("home");
    refreshFocus('[data-act="learn-term-high"]');
    toast(S.termOnlyHigh ? "★ 只看高频词（学习卡按高频优先）" : "已恢复显示本册全部核心词汇");
  }
  function termStart(i){
    if(!termReady()) return;
    var books = CONTENT.textbookBooks(state.grade);
    if(!books.length){ toast("本年级暂无课本词表素材"); return; }
    if(!S.tbBook || !books.some(function(b){ return b.id === S.tbBook; })) S.tbBook = books[0].id;
    termInit(S.tbBook, true);
    var n = termList().length;
    if(!n){ toast("这一册没有可学的课本词"); return; }
    S.termMode = true;
    S.termIdx = (typeof i === "number" && i >= 0 && i < n) ? i : 0;
    S.scene = null; S.sc = null; S.tab = 3;
    drawTermCard(); show("card");
    if(state.screen !== "learn") showScreen("learn", "#learn-next-word");
    else refreshFocus("#learn-next-word");
    autoSay();
  }
  function termBack(){
    S.termMode = false;
    drawHome(); show("home");
    refreshFocus('.tb-term [data-act="learn-term-start"]');
  }
  function termGoto(i){
    var l = termList(); if(!l.length) return;
    S.termIdx = Math.max(0, Math.min(l.length - 1, i));
    drawTermCard(); refreshFocus("#learn-next-word"); autoSay();
  }
  function termStep(d){
    var l = termList(); if(!l.length) return;
    var next = S.termIdx + d;
    if(next < 0){ toast("已经是第一个词啦"); return; }
    if(next >= l.length){
      toast("🎉 这一册学完啦！点「去冒险」检验一下");
      if($("#lc-adv")) focusEl($("#lc-adv"), true);
      return;
    }
    termGoto(next); sfx("move");
  }
  function termMarkCurrent(){
    var c = current(); if(!c || !c.term) return;
    var d = termDb(), rec = d[S.tbBook] || { words:[] };
    var fresh = rec.words.indexOf(c.key) < 0;
    if(fresh){ rec.words.push(c.key); d[S.tbBook] = rec; termSaveDb(d); }
    sfx("right");
    var total = termAll().length, n = rec.words.length;
    toast(fresh ? "⭐ 已记住 " + c.key + " · 本学期已学 " + n + " / " + total + " 词"
                : "这个词已经记住啦 · 本学期 " + n + " / " + total + " 词");
    if(n >= total){ drawTermCard(); refreshFocus("#lc-adv"); toast("🎉 这一册课本词全部学完，去冒险吧！"); }
    else termStep(1);
  }
  function termAdventure(){
    var g = CONTENT.byId(state.grade), pool = CONTENT.wordsFor(g.id), have = {};
    pool.forEach(function(w){ have[String(w[0]).toLowerCase()] = 1; });
    var keys = termAll().filter(function(e){ return have[String(e.w).toLowerCase()]; })
                        .map(function(e){ return e.w; });
    if(typeof setFocusWords === "function") setFocusWords(keys, S.tbBook);
    /* R82：课本年级没有真实 emoji，「看图识词」已被题型池剔除；
       从学期学习卡去冒险时不得强设 pick，否则先学后玩链路落到非法题型/📚 占位图。 */
    state.level = g.level;
    state.mode = (typeof modeOK === "function" && !modeOK("pick", g.id)) ? "listen" : "pick";
    if(typeof normalizeMode === "function") normalizeMode();
    renderHome(); startGame(false);
    toast("🎯 本局优先考 " + keys.length + " 个「" + g.name + "」课本词");
  }
  function drawTermCard(){
    var c = current(); if(!c || !c.term) return;
    var e = c.entry, l = termList(), total = termAll().length, done = termProgress(S.tbBook);
    var b = termBook(S.tbBook), src = CONTENT.sourceOf(e.w) || {};
    var learned = (termDb()[S.tbBook] || { words:[] }).words || [];
    var allDone = done >= total;
    /* 只渲染当前词附近的窗口：一册 136 词若全铺成 chip 会把 flex 卡片撑爆，
       和主内容重叠（原场景卡只有 4–6 词没暴露）。两端给省略提示，容器横向滚动。 */
    var WIN = 10, to = Math.min(l.length, S.termIdx + WIN + 1);
    var from = Math.max(0, to - (WIN * 2 + 1));
    to = Math.min(l.length, from + WIN * 2 + 1);
    var strip = (from > 0 ? '<span class="tb-strip-more">… 前 '+from+' 词</span>' : '') +
      l.slice(from, to).map(function(x, j){
        var i = from + j;
        return '<button class="lc-chip focusable' + (i === S.termIdx ? ' cur' : '') +
          (learned.indexOf(x.w) >= 0 ? ' learned' : '') + (x.highFreq ? ' tb-chip-hf' : '') +
          '" data-act="learn-term-word" data-i="' + i + '">' +
          '<em>' + esc(x.w) + '</em>' + (learned.indexOf(x.w) >= 0 ? '<i>✓</i>' : '') + '</button>';
      }).join("") +
      (to < l.length ? '<span class="tb-strip-more">后 '+(l.length-to)+' 词 …</span>' : '');
    $("#learn-card").innerHTML =
      '<div class="lc-head">'+
        '<button class="btn-ghost focusable" data-act="learn-term-back" style="height:60px;font-size:20px;padding:0 22px">◀ 课本词表</button>'+
        '<div class="lc-title"><span class="emoji">📚</span> '+esc(b ? b.termName : "课本词")+
          '<small>'+esc(b ? b.semester : "")+' · 第 '+(S.termIdx+1)+' / '+l.length+' 词 · 已学 '+done+' / '+total+'</small></div>'+
        '<button class="btn-ghost focusable'+(allDone?' hot':'')+'" data-act="learn-adventure" id="lc-adv" style="height:60px;font-size:20px;padding:0 22px">🎮 去冒险 ▶</button>'+
      '</div>'+
      '<div class="lc-progress"><div style="width:'+Math.round(done/Math.max(1,total)*100)+'%"></div></div>'+
      (allDone?'<div class="lc-done">🎉 这一册课本词都学完啦！点右上角「去冒险」，刚学的词会优先出现在本局里。</div>':'')+
      '<div class="lc-main">'+
        '<div class="lc-pic tb-card-pic" style="--tint:#ffd274">'+
          '<div class="lc-deco emoji">📚</div><div class="lc-big emoji">📚</div>'+
          '<div class="lc-pic-cap">TEXTBOOK · '+esc(b ? b.semester : "")+'</div>'+
        '</div>'+
        '<div class="lc-info">'+
          '<div class="lc-word">'+esc(e.w)+spk(e.w)+' <span>'+esc(e.ipa)+'</span></div>'+
          '<div class="lc-zh">'+esc(e.zh)+'</div>'+
          /* R61：标识形态统一为语义胶囊；默认说明（课本核心词汇/仅供学习查阅）降为中性不抢角标 */
          '<div class="tb-card-tags">'+
            (e.pos?'<span class="tag tag--info">'+esc(e.pos)+'</span>':'')+
            (e.highFreq?'<span class="tag tag--due">★ 高频词 #'+e.freqRank+'</span>':'<span class="tag tag--info">课本核心词汇</span>')+
            (e.playable?'<span class="tag tag--info">★ 也在闯关题库</span>':'<span class="tag tag--info">仅供学习查阅</span>')+
          '</div>'+
          '<div class="lc-sentence">'+
            '<div class="lc-lab">📖 课本词表 · 暂无例句</div>'+
            '<div class="tb-card-note">课本单词表只有「单词 / 音标 / 词性 / 释义」，没有例句；例句不编造，点单词旁的小喇叭听发音。</div>'+
          '</div>'+
          '<div class="lc-dialog tb-card-src"><b>📚 来源 · '+esc(b ? b.termName : "")+'</b>'+
            '<span>'+esc(b ? b.semester : "")+' · '+esc(src.region||"武汉")+' · '+esc(src.editionName||"外研版 Join In")+'</span>'+
            '<span>原书字母分组 '+esc(e.letter)+' · 资料库 file_id '+esc(b ? b.sourceFileId : "")+'</span>'+
          '</div>'+
        '</div>'+
      '</div>'+
      '<div class="lc-tools">'+
        '<button class="tool-btn focusable" data-act="learn-say">🔊 听发音</button>'+
        '<button class="tool-btn focusable" data-act="learn-slow">🐢 慢速</button>'+
        '<button class="tool-btn focusable" data-act="learn-prev">◀ 上一个</button>'+
        '<button class="tool-btn focusable" data-act="learn-next" id="learn-next-word">下一个 ▶</button>'+
        '<button class="btn-ghost focusable mark-btn" data-act="learn-mark">⭐ 我记住了</button>'+
      '</div>'+
      '<div class="lc-strip term-strip">'+strip+'</div>';
  }

  /* ---------------- 课本词表（第 4 个板块） ----------------
     数据来自 content/textbooks/，由 build-content.py 编译内联进 CONTENT。
     严格按当前年级取册（H6 年级隔离）；R54 后一/二/六年级退出可见列表，
     拓展词库本身不含教材册，两种情况都给明确说明，不猜词、不混其它年级。 */
  function tbBody(g){
    if(typeof CONTENT === "undefined" || !CONTENT.textbookBooks)
      return '<div class="tb-empty">课本词表未加载（content.js 需要重新构建）</div>';
    var books = CONTENT.textbookBooks(g.id);
    if(!books.length){
      /* R54：拓展词库本身就不含教材词表，不该沿用「暂无素材」口径误导 */
      if(typeof CONTENT !== "undefined" && CONTENT.isExtra && CONTENT.isExtra(g.id))
        return '<div class="tb-empty">🧩 拓展词库 = 课本外的补充单词，不含教材词表。<br>'+
          '想按学期学课本词，请回到三 / 四 / 五年级，再进「📚 课本词 · 按学期」。</div>';
      return '<div class="tb-empty">📚 '+esc(g.name)+'暂无课本词表素材。<br>'+
        '当前已收录同一个孩子历年的 5 册：三年级上下册、四年级上下册、五年级上册'+
        '（武汉 · 外研版刘兆义 · 三起点 2024 新版）。</div>';
    }
    var valid = books.some(function(b){ return b.id === S.tbBook; });
    if(!valid) S.tbBook = books[0].id;
    var cur = S.tbBook;
    var bk = books.filter(function(b){ return b.id === cur; })[0];
    var editionName = "";
    CONTENT.TEXTBOOK.regions.forEach(function(r){
      r.editions.forEach(function(e){ if(e.id === bk.edition) editionName = e.name; });
    });
    /* termIdxMap 用当前学习序列（受「只看高频」影响）；词表行只列出在该序列里的
       核心词，避免出现「▶ 进学习卡」点了没反应的行。 */
    var termIdxMap = {};
    termList().forEach(function(x, i){ termIdxMap[x.w] = i; });
    var list = CONTENT.textbookEntries(cur).filter(function(e){
      if(S.tbKind && e.kind !== S.tbKind) return false;
      if(S.termOnlyHigh && e.kind === "core" && typeof termIdxMap[e.w] !== "number") return false;
      return true;
    });
    /* 「也在闯关题库」按当前年级判断（H6 年级隔离），不是全库任意年级 */
    var gradeLegacy = {};
    CONTENT.wordsFor(g.id, { requireEmoji:true }).forEach(function(w){
      gradeLegacy[String(w[0]).toLowerCase()] = 1;
    });

    var bookTabs = books.map(function(b){
      return '<button class="tb-book focusable'+(b.id===cur?' selected':'')+
        '" data-act="learn-tb-book" data-book="'+b.id+'">📚 '+esc(b.termName)+
        '<small>'+esc(b.semester)+' · '+b.stats.total+' 条</small></button>';
    }).join("");
    var kinds = [["core","核心词汇",bk.stats.core],["properNoun","专有名词",bk.stats.properNoun]]
      .map(function(k){
        return '<button class="tb-kind focusable'+(S.tbKind===k[0]?' selected':'')+
          '" data-act="learn-tb-kind" data-kind="'+k[0]+'">'+k[1]+' '+k[2]+'</button>';
      }).join("");

    /* R53：按学期学的操作条。termInit 幂等（不覆盖已有进度），
       「只看高频」只改学习序列与行索引，进度分母始终是该册全部核心词汇。 */
    var tbAll = termReady() ? CONTENT.learnWords(cur) : [];
    var tbHigh = tbAll.filter(function(x){ return x.highFreq; }).length;
    var tbDone = termProgress(cur);
    var initialized = !!termDb()[cur];
    var termBar = '<div class="tb-term">'+
      '<div class="tb-term-info">📚 <b>'+esc(bk.termName)+' · '+esc(bk.semester)+'</b>'+
        ' · 课本词 <b>'+tbAll.length+'</b> 条（高频 '+tbHigh+'）· 已学 <b>'+tbDone+'</b> 条'+
        '<br><small>按通用英语高频排序学习；24 词上限只约束自建题库，课本词表不设数量限制</small></div>'+
      '<button class="tb-term-btn focusable" data-act="learn-term-init">'+(initialized?'✓ 已初始化':'🔄 初始化本学期')+'</button>'+
      '<button class="tb-term-btn focusable'+(S.termOnlyHigh?' selected':'')+'" data-act="learn-term-high">★ 只看高频：'+(S.termOnlyHigh?'开':'关')+'</button>'+
      '<button class="tb-term-btn primary focusable" data-act="learn-term-start">▶ 开始学这一册</button>'+
    '</div>';
    var termLearned = (termDb()[cur] || { words:[] }).words || [];
    var learnedSet = {};
    termLearned.forEach(function(w){ learnedSet[w] = 1; });

    /* 按课本原书的字母分组展开，保留完整释义与词性；核心词整行进学习卡，
       小喇叭仍只朗读（game.js 的点击委托会优先拦下 .spk）。 */
    var groups = {}, order = [];
    list.forEach(function(e){
      if(!groups[e.letter]){ groups[e.letter] = []; order.push(e.letter); }
      groups[e.letter].push(e);
    });
    /* R58：左侧字母导航（当前册实际出现的字母 + 词条数），右侧词表；点字母滚动到对应分组 */
    var nav = order.map(function(L){
      return '<button class="tb-nav-letter focusable'+(L===order[0]?' selected':'')+'" data-act="learn-tb-letter" data-letter="'+esc(L)+'" title="跳到 '+esc(L)+'">'+
        esc(L)+'<small>'+groups[L].length+'</small></button>';
    }).join("");
    var rows = order.map(function(L){
      return '<div class="tb-group" data-letter="'+esc(L)+'"><div class="tb-letter">'+esc(L)+'</div>'+
        groups[L].map(function(e){
          var inGame = !!gradeLegacy[String(e.w).toLowerCase()];
          var ti = termIdxMap[e.w];
          var canLearn = e.kind === "core" && typeof ti === "number";
          return '<div class="tb-row focusable" tabindex="0" role="button" '+
            'data-act="'+(canLearn?'learn-tb-open':'learn-tb-say')+'"'+
            (canLearn?' data-i="'+ti+'"':'')+' data-word="'+esc(e.w)+'">'+
            '<b lang="en">'+esc(e.w)+'</b>'+spk(e.w)+
            '<span class="tb-ipa">'+esc(e.ipa)+'</span>'+
            '<span class="tb-pos">'+esc(e.pos || "—")+'</span>'+
            '<span class="tb-zh">'+esc(e.zh)+'</span>'+
            (inGame?'<span class="tag tag--info">★ 也在闯关题库</span>':'')+
            (learnedSet[e.w]?'<span class="tag tag--done">✓ 已学</span>':'')+
            (canLearn?'<span class="tag tag--done tb-goto">▶ 进学习卡</span>':'')+
          '</div>';
        }).join("")+'</div>';
    }).join("");

    return '<div class="tb-panel">'+
      '<div class="tb-head"><div class="tb-title">📚 课本词表 · '+esc(g.name)+'</div>'+
        '<div class="tb-meta">地区：'+esc(CONTENT.TEXTBOOK.defaultRegion)+'（可选，当前默认） · 版本：'+esc(editionName)+'<br>'+
        '来源：'+esc(bk.sourceFile)+' · 资料库 file_id '+esc(bk.sourceFileId)+'</div></div>'+
      '<div class="tb-books">'+bookTabs+'</div>'+
      termBar+
      '<div class="tb-kinds">'+kinds+'<span class="tb-hint">点词条进学习卡 / 点小喇叭听发音；★ 表示该词也在闯关题库</span></div>'+
      '<div class="tb-columns">'+
        '<nav class="tb-nav" aria-label="字母导航">'+nav+'</nav>'+
        '<div class="tb-list">'+rows+'</div>'+
      '</div>'+
    '</div>';
  }
  function tbOpen(id){
    S.tbBook = id; S.tab = 3; S.scene = null; S.sc = null;
    S.termMode = false; S.termIdx = 0;
    drawHome(); show("home"); refreshFocus(".tb-books .tb-book.selected");
  }
  function tbFilter(kind){
    S.tbKind = kind; S.termMode = false;
    drawHome(); show("home"); refreshFocus(".tb-kinds .tb-kind.selected");
  }
  function tbSay(word){ if(word) speak(word); }
  /* R58：点左侧字母 → 右侧词表滚动到对应分组，并高亮当前字母 */
  function tbLetter(letter){
    var list = document.querySelector("#scr-learn .tb-list");
    var group = list && list.querySelector('.tb-group[data-letter="'+letter+'"]');
    if(group && list){
      list.scrollTop = group.offsetTop - list.offsetTop;
    }
    document.querySelectorAll("#scr-learn .tb-nav-letter").forEach(function(b){
      b.classList.toggle("selected", b.getAttribute("data-letter")===letter);
    });
  }

  /* ---------------- 学堂首页：单词场景 / 语法小课堂 / 常用句型 / 课本词表 ---------------- */
  function drawHome(){
    var g = CONTENT.byId(state.grade), db = load(), st = stats(db);
    /* R54：🧩 拓展词库是并列虚拟年级，只有单词场景，无语法 / 句子 / 课本册 */
    var extraOn = (typeof CONTENT !== "undefined" && CONTENT.isExtra && CONTENT.isExtra(state.grade));
    /* R53：首页把「自建题库 24 词口径」与「课本词按册口径」分开写清楚，
       避免 24 看起来像学堂容量上限。 */
    var tb0 = (typeof CONTENT !== "undefined" && CONTENT.textbookBooks) ? CONTENT.textbookBooks(g.id) : [];
    var tbStat = "";
    if(tb0.length && termReady()){
      var bid = tb0[0].id, tl = CONTENT.learnWords(bid);
      tbStat = '<div class="lh-stat-term">📚 '+esc(tb0[0].termName)+' 课本词 <b>'+termProgress(bid)+
        '</b> / '+tl.length+' 词（高频 '+tl.filter(function(x){ return x.highFreq; }).length+
        ' · 不受 24 上限约束）</div>';
    }
    var tabs = [["📚 单词场景","看图 + 例句"],["📐 语法小课堂","知识点 + 讲解"],
                ["💬 常用句型","中英对照 + 朗读"],["📚 课本词 · 按学期","高频排序 · 学习卡 + 进度"]]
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
          /* R59：进度结构全卡统一为「数字 + 进度条」，完成态仅靠进度条满格 + 柔光表达，不再额外加字 */
          '<div class="sc-meta">'+sc.words.length+' 个单词 · 已学 <b>'+n+'</b></div>'+
          '<div class="sc-bar"><div style="width:'+pct+'%"></div></div>'+
          '<div class="sc-go">'+(n===sc.words.length?'再复习一遍 ▶':'进入学习 ▶')+'</div></button>';
      }).join("")+'</div>';
    }else if(S.tab === 1){
      body = '<div class="lh-grid lh-notes">'+g.notes.map(function(n,i){
        /* 注意：卡片不能用 <button>——HTML 规范不允许 button 嵌套 button，
           内层的小喇叭 <button> 会被浏览器移到卡片外面。
           所以含小喇叭的卡片统一用 div + role=button。 */
        return '<div class="note-card focusable" role="button" tabindex="0" data-act="learn-note" data-i="'+i+'" style="--tint:'+g.tint+'">'+
          '<div class="nc-no">知识点 '+(i+1)+'</div><h3>'+esc(n.title)+'</h3>'+
          '<p>'+esc(n.body)+'</p>'+
          '<div class="nc-eg">'+n.eg.map(function(e){ return '<span>'+esc(e)+spk(e)+'</span>'; }).join("")+'</div>'+
          '<div class="sc-go">🔊 点我听例句与讲解</div></div>';
      }).join("")+
      '<button class="note-card practice focusable" data-act="learn-practice" data-mode="grammar">'+
        '<div class="nc-no">学完练一练</div><h3>📐 语法小达人</h3>'+
        '<p>'+g.grammar.length+' 道本年级语法选择题，答对得分、答错看讲解。</p>'+
        '<div class="sc-go">开始练习 ▶</div></button></div>';
    }else if(S.tab === 3){
      /* 课本词表：按当前年级取册，保留教材原始的四列信息与来源标记 */
      body = tbBody(g);
    }else{
      body = '<div class="lh-grid lh-sentences">'+g.sentences.map(function(s,i){
        /* 同样用 div + role=button，避免 button 嵌套 button */
        return '<div class="sent-card focusable" role="button" tabindex="0" data-act="learn-sentence-say" data-i="'+i+'" style="--tint:'+g.tint+'">'+
          '<div class="nc-no">情景 '+(i+1)+' · '+esc(s.tip)+'</div>'+
          '<div class="sc-en">“'+esc(s.en)+'”'+spk(s.en)+'</div>'+
          '<div class="sc-name zh">'+esc(s.zh)+'</div>'+
          '<div class="sc-go">🔊 点我听句子</div></div>';
      }).join("")+
      '<button class="sent-card practice focusable" data-act="learn-practice" data-mode="sentence">'+
        '<div class="nc-no">学完练一练</div><h3>💬 情景选句</h3>'+
        '<p>看中文情景，从四个英文句子里选出正确的一句。</p>'+
        '<div class="sc-go">开始练习 ▶</div></button></div>';
    }
    /* R54：拓展词库没有语法 / 情景句，别渲染出「0 道」的空练习卡 */
    if(extraOn && (S.tab === 1 || S.tab === 2))
      body = '<div class="tb-empty">🧩 拓展词库只收课本外的补充单词，不含'+
        (S.tab === 1 ? '语法知识点' : '情景句') +
        '。<br>请回到三 / 四 / 五年级的学堂查看对应板块。</div>';
    $("#learn-home").innerHTML =
      '<div class="lh-head">'+
        '<div><div class="result-title ph-title">📚 单词学堂 · '+esc(g.name)+'</div>'+
        '<div class="result-sub">'+esc(g.topic)+' · '+
          (extraOn?'仅单机练习，不参与排行榜与对战':'学习与闯关内容严格限定在本年级')+'</div></div>'+
        '<div class="lh-stat">'+
          '<div>'+(extraOn?'🧩 拓展词库':'自建题库')+' <b>'+learnedInGrade(db,g)+'</b> / '+g.words.length+' 词 · 全库 <b>'+st.learned+'</b> / '+st.total+'</div>'+
          tbStat+
        '</div>'+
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
          '<div class="lc-word">'+esc(w[0])+spk(w[0])+' <span>'+esc(w[3])+'</span></div>'+
          '<div class="lc-zh">'+esc(w[1])+'</div>'+
          '<div class="lc-mem">'+memText+'</div>'+
          '<div class="lc-sentence">'+
            '<div class="lc-lab">📖 常用句子 COMMON SENTENCE</div>'+
            '<div class="lc-en">“'+esc(w[4])+'”'+spk(w[4])+'</div>'+
            '<div class="lc-cn">'+esc(sentenceZh(k))+'</div>'+
          '</div>'+
          '<div class="lc-dialog"><b>💬 场景对话</b>'+
            '<span>'+esc(sc.dialog[0][0])+spk(sc.dialog[0][0])+'<i>'+esc(sc.dialog[0][1])+'</i></span>'+
            '<span>'+esc(sc.dialog[1][0])+spk(sc.dialog[1][0])+'<i>'+esc(sc.dialog[1][1])+'</i></span>'+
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
    else if(S.termMode) S.tab = 3;      /* BACK：从学期学习卡回课本词表，而不是回场景 tab */
    S.termMode = false;
    S.scene = null; S.sc = null;
    drawHome(); show("home");
    if(state.screen !== "learn") showScreen("learn", "#learn-back");
    else refreshFocus("#learn-back");
  }
  function tab(i){ S.tab = i; S.termMode = false; S.scene = null; S.sc = null; drawHome(); show("home"); refreshFocus("#lh-tabs .lh-tab"); }
  function openScene(id){
    var list = byGrade(state.grade), sc = null;
    for(var j = 0; j < list.length; j++) if(list[j].id === id) sc = list[j];
    if(!sc) return;
    S.sc = sc; S.scene = id; S.idx = 0; S.tab = 0; S.termMode = false;
    drawCard(); show("card");
    if(state.screen !== "learn") showScreen("learn", "#learn-next-word");
    else refreshFocus("#learn-next-word");
    autoSay();
  }
  function goto(i){
    if(S.termMode) return termGoto(i);
    var sc = S.sc; if(!sc) return;
    S.idx = Math.max(0, Math.min(sc.words.length-1, i));
    drawCard(); refreshFocus("#learn-next-word"); autoSay();
  }
  function step(d){
    if(S.termMode) return termStep(d);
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
    if(S.termMode) return termMarkCurrent();
    var c = current(); if(!c) return;
    var fresh = mark(load(), c.sc, c.key);
    sfx("right");
    if(fresh) toast("⭐ 已记住 "+c.w[0]+" · 学会 "+progress(load(), c.sc)+" / "+c.sc.words.length+" 词");
    var n = progress(load(), c.sc);
    if(n === c.sc.words.length){ drawCard(); refreshFocus("#lc-adv"); toast("🎉 这一组全部学完，去冒险吧！"); }
    else { step(1); }
  }
  function adventure(){
    if(S.termMode) return termAdventure();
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
    tbBody:tbBody, tbOpen:tbOpen, tbFilter:tbFilter, tbSay:tbSay, tbLetter:tbLetter,
    termReady:termReady, termInit:termInit, termStart:termStart, termBack:termBack,
    termToggleHigh:termToggleHigh, termProgress:termProgress,
    termAll:termAll, termList:termList,
    drawHome:drawHome, drawCard:drawCard, drawTermCard:drawTermCard,
    get state(){ return S; }
  };
  if(typeof window !== "undefined") window.LEARN = api;
  return api;
})();
