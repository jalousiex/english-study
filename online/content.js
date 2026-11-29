/* ============================================================
   英语冒险岛 · 小学分年级内容库  content.js
   ------------------------------------------------------------
   UMD：浏览器里挂到 window.CONTENT；Node 里 module.exports。
   前端（PC 调试版 / 电视单文件版 / 联网版）与后端 server.js 共用
   同一份数据，保证「学习、闯关、对战」都严格限定在所选年级。

   每个年级包含：
     words     12 个基础词（沿用 WORDS 词条格式：词/中文/emoji/音标/例句）
     grammar   8 道语法选择题（q 挖空句、options 4 项、a 正确索引、tip 讲解、zh 翻译）
     notes     语法知识点卡片（先学后练）
     sentences 常用情景句（英中对照，用于句型学习与句子排序题）
     scenes    复用的生活场景 id（对应 learn.js 的 SCENES）
   ============================================================ */
(function (root, factory) {
  var data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.CONTENT = data;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var GRADES = [
    /* ================= 一年级 ================= */
    {
      id: 1, name: "一年级", en: "GRADE 1", icon: "🌱", tint: "#6fe0d0", level: 0,
      topic: "英语启蒙 · 看图认词与简单问候",
      goals: ["认识身边常见名词", "会用 I am / This is", "能说简单问候语"],
      scenes: ["food", "animals"],
      words: [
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
        ["moon","月亮","🌙","/muːn/","The moon comes out at night."]
      ],
      notes: [
        { title: "be 动词三兄弟", body: "说自己用 I am，说对方用 You are，说他/她/它用 He / She / It is。",
          eg: ["I am a student.", "You are my friend.", "She is my mother."] },
        { title: "a 还是 an？", body: "辅音音素前用 a，元音音素前用 an。apple、egg 开头是元音，要用 an。",
          eg: ["a cat / a dog", "an apple / an egg"] },
        { title: "介绍近处的东西", body: "指着近处一样东西说 This is ...；问「这是什么」用 What is this?",
          eg: ["This is a cat.", "What is this? — It is a book."] }
      ],
      grammar: [
        { q: "___ am a student.", options: ["I","You","He","They"], a: 0, zh: "我是一名学生。", tip: "说自己时用 I am ..." },
        { q: "This ___ a cat.", options: ["is","are","am","be"], a: 0, zh: "这是一只猫。", tip: "This 是单数，后面跟 is。" },
        { q: "___ is my mother.", options: ["She","He","It","They"], a: 0, zh: "她是我妈妈。", tip: "女性用 She，男性用 He。" },
        { q: "I have ___ apple.", options: ["an","a","two","the"], a: 0, zh: "我有一个苹果。", tip: "apple 以元音音素开头，用 an。" },
        { q: "What ___ your name?", options: ["is","are","am","do"], a: 0, zh: "你叫什么名字？", tip: "name 是单数，用 is。" },
        { q: "___ you like milk?", options: ["Do","Are","Is","Does"], a: 0, zh: "你喜欢牛奶吗？", tip: "问「你喜不喜欢」用 Do you like ...?" },
        { q: "The sky ___ blue.", options: ["is","are","am","be"], a: 0, zh: "天空是蓝色的。", tip: "单数事物后面用 is。" },
        { q: "___ morning, Miss Li!", options: ["Good","Nice","Fine","Hello"], a: 0, zh: "早上好，李老师！", tip: "早上问候固定说 Good morning!" }
      ],
      sentences: [
        { en: "Good morning!", zh: "早上好！", tip: "早上见到老师同学" },
        { en: "How are you?", zh: "你好吗？", tip: "关心对方" },
        { en: "I am fine, thank you.", zh: "我很好，谢谢。", tip: "回答问候" },
        { en: "What is this?", zh: "这是什么？", tip: "指着不认识的东西" },
        { en: "It is a cat.", zh: "它是一只猫。", tip: "回答 What is this?" },
        { en: "I like apples.", zh: "我喜欢苹果。", tip: "表达喜好" }
      ]
    },

    /* ================= 二年级 ================= */
    {
      id: 2, name: "二年级", en: "GRADE 2", icon: "🍃", tint: "#7fd4ff", level: 0,
      topic: "颜色数字 · 名词复数与方位",
      goals: ["会说颜色与数字", "掌握名词复数 -s", "会用 in / on / under"],
      scenes: ["colors", "numbers", "nature", "stationery"],
      words: [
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
      notes: [
        { title: "名词变复数", body: "不止一个时，通常在词尾加 -s；two cats、three pens、many books。",
          eg: ["one cat → two cats", "one pen → three pens"] },
        { title: "方位介词", body: "in 在……里面，on 在……上面，under 在……下面。",
          eg: ["The cat is in the box.", "The book is on the desk.", "The ball is under the chair."] },
        { title: "How many ...?", body: "问数量用 How many + 复数名词，回答用数字。",
          eg: ["How many books? — Two books."] }
      ],
      grammar: [
        { q: "I have two ___ .", options: ["cats","cat","cates","a cat"], a: 0, zh: "我有两只猫。", tip: "two 后面名词要加 -s。" },
        { q: "___ are my books.", options: ["These","This","That","It"], a: 0, zh: "这些是我的书。", tip: "复数用 These are ..." },
        { q: "She ___ a new pen.", options: ["has","have","is","are"], a: 0, zh: "她有一支新钢笔。", tip: "She / He 后面用 has。" },
        { q: "The cat is ___ the box.", options: ["in","of","to","at"], a: 0, zh: "猫在盒子里。", tip: "「在……里面」用 in。" },
        { q: "___ many stars can you see?", options: ["How","What","Where","Who"], a: 0, zh: "你能看见多少颗星星？", tip: "问数量用 How many ...?" },
        { q: "___ you swim?", options: ["Can","Are","Do","Is"], a: 0, zh: "你会游泳吗？", tip: "问会不会用 Can you ...?" },
        { q: "The leaves ___ green.", options: ["are","is","am","be"], a: 0, zh: "叶子是绿色的。", tip: "复数主语后面用 are。" },
        { q: "This is ___ book.", options: ["my","I","me","mine"], a: 0, zh: "这是我的书。", tip: "「我的」用 my，后面跟名词。" }
      ],
      sentences: [
        { en: "How many books do you have?", zh: "你有多少本书？", tip: "问数量" },
        { en: "This is my pen.", zh: "这是我的钢笔。", tip: "介绍自己的东西" },
        { en: "The sky is blue.", zh: "天空是蓝色的。", tip: "说颜色" },
        { en: "I have two cats.", zh: "我有两只猫。", tip: "数字 + 复数" },
        { en: "Look at the flower!", zh: "看那朵花！", tip: "引起注意" },
        { en: "Thank you very much.", zh: "非常感谢。", tip: "表达感谢" }
      ]
    },

    /* ================= 三年级 ================= */
    {
      id: 3, name: "三年级", en: "GRADE 3", icon: "🌿", tint: "#ffcf8b", level: 1,
      topic: "家庭与学校 · 一般现在时",
      goals: ["介绍家人和职业", "掌握第三人称单数", "会用 Where / Who / What 提问"],
      scenes: ["family", "jobs", "house"],
      words: [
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
        ["door","门","🚪","/dɔːr/","Close the door, please."]
      ],
      notes: [
        { title: "第三人称单数", body: "主语是 He / She / It 或一个人时，一般现在时动词要加 -s / -es。",
          eg: ["I like apples. → She likes apples.", "We read. → He reads."] },
        { title: "特殊疑问词", body: "What 问东西、Who 问人、Where 问地点、How 问方式。",
          eg: ["Who is she?", "Where is my bag?"] },
        { title: "There is / There are", body: "表示「某地有某物」：单数用 There is，复数用 There are。",
          eg: ["There is a book on the desk.", "There are two chairs."] }
      ],
      grammar: [
        { q: "She ___ to school every day.", options: ["goes","go","going","went"], a: 0, zh: "她每天去上学。", tip: "She 后面动词加 -es。" },
        { q: "___ he like milk?", options: ["Does","Do","Is","Are"], a: 0, zh: "他喜欢牛奶吗？", tip: "He 提问用 Does，动词回到原形。" },
        { q: "___ is my bag? — It is on the bed.", options: ["Where","What","Who","How"], a: 0, zh: "我的书包在哪里？", tip: "问地点用 Where。" },
        { q: "___ is that man? — He is my father.", options: ["Who","What","Where","Whose"], a: 0, zh: "那个男人是谁？", tip: "问人用 Who。" },
        { q: "There ___ a book on the desk.", options: ["is","are","am","be"], a: 0, zh: "桌上有一本书。", tip: "单数用 There is。" },
        { q: "___ the door, please.", options: ["Close","Closes","Closing","Closed"], a: 0, zh: "请关门。", tip: "祈使句用动词原形开头。" },
        { q: "This is ___ mother.", options: ["my","I","me","mine"], a: 0, zh: "这是我妈妈。", tip: "「我的」用 my + 名词。" },
        { q: "We go to school ___ bus.", options: ["by","on","in","with"], a: 0, zh: "我们坐公交车上学。", tip: "乘交通工具用 by bus / by bike。" }
      ],
      sentences: [
        { en: "Who is she?", zh: "她是谁？", tip: "问人" },
        { en: "She is my teacher.", zh: "她是我的老师。", tip: "介绍身份" },
        { en: "Where is my school bag?", zh: "我的书包在哪里？", tip: "问位置" },
        { en: "We go to school by bus.", zh: "我们坐公交车去上学。", tip: "说出行方式" },
        { en: "My father is a doctor.", zh: "我爸爸是一名医生。", tip: "说职业" },
        { en: "Nice to meet you.", zh: "很高兴认识你。", tip: "初次见面" }
      ]
    },

    /* ================= 四年级 ================= */
    {
      id: 4, name: "四年级", en: "GRADE 4", icon: "🌤️", tint: "#a9b4ff", level: 1,
      topic: "天气身体 · 现在进行时",
      goals: ["描述天气与身体", "掌握 be + 动词 ing", "会用 some / any 与 because"],
      scenes: ["house", "body", "weather", "temp"],
      words: [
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
      notes: [
        { title: "现在进行时", body: "表示「正在做」：be (am/is/are) + 动词-ing。",
          eg: ["I am reading a book.", "It is raining now."] },
        { title: "some 与 any", body: "肯定句常用 some，疑问句和否定句常用 any。",
          eg: ["There are some clouds.", "Are there any clouds?"] },
        { title: "用 because 说原因", body: "because 后面接原因，回答 Why 的提问。",
          eg: ["I am happy because it is sunny."] }
      ],
      grammar: [
        { q: "Look! It ___ now.", options: ["is raining","rains","rain","rained"], a: 0, zh: "看！现在正在下雨。", tip: "now / Look! 提示用现在进行时。" },
        { q: "There ___ some clouds in the sky.", options: ["are","is","am","be"], a: 0, zh: "天空中有一些云。", tip: "clouds 是复数，用 There are。" },
        { q: "Are there ___ apples?", options: ["any","some","a","much"], a: 0, zh: "有苹果吗？", tip: "疑问句里用 any。" },
        { q: "I ___ go to school at seven.", options: ["often","am","is","yesterday"], a: 0, zh: "我经常七点去上学。", tip: "often 是频度副词，放在动词前。" },
        { q: "It ___ cold yesterday.", options: ["was","is","are","will be"], a: 0, zh: "昨天很冷。", tip: "yesterday 用过去式 was。" },
        { q: "A train is ___ than a bike.", options: ["faster","fast","fastest","slow"], a: 0, zh: "火车比自行车快。", tip: "两者比较用比较级 + than。" },
        { q: "I am happy ___ it is sunny.", options: ["because","but","so","and"], a: 0, zh: "我很开心，因为天气晴朗。", tip: "说原因用 because。" },
        { q: "___ your hands before lunch.", options: ["Wash","Washes","Washing","Washed"], a: 0, zh: "饭前洗手。", tip: "祈使句用动词原形。" }
      ],
      sentences: [
        { en: "It is raining today.", zh: "今天在下雨。", tip: "说天气" },
        { en: "I am reading a book.", zh: "我正在读书。", tip: "正在做的事" },
        { en: "There are some clouds in the sky.", zh: "天空中有一些云。", tip: "描述某地有某物" },
        { en: "Wash your hands before lunch.", zh: "午饭前洗洗手。", tip: "生活提醒" },
        { en: "I am happy because it is sunny.", zh: "我很开心，因为天晴了。", tip: "说明原因" },
        { en: "Open the window, please.", zh: "请把窗户打开。", tip: "礼貌请求" }
      ]
    },

    /* ================= 五年级 ================= */
    {
      id: 5, name: "五年级", en: "GRADE 5", icon: "🌟", tint: "#ffb36b", level: 2,
      topic: "动作心情 · 过去时与将来时",
      goals: ["描述动作与情绪", "掌握一般过去时", "会用 be going to 与比较级"],
      scenes: ["actions", "study", "feelings"],
      words: [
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
        ["tired","疲惫的","😴","/ˈtaɪəd/","I am tired after work."]
      ],
      notes: [
        { title: "一般过去时", body: "说过去发生的事，动词要用过去式；be 动词过去式是 was / were。",
          eg: ["I was tired yesterday.", "We played on the beach."] },
        { title: "be going to", body: "表示打算、计划做的事：be going to + 动词原形。",
          eg: ["We are going to the beach tomorrow."] },
        { title: "比较级", body: "两者比较用「形容词-er + than」，部分长词用 more + 形容词。",
          eg: ["A train is faster than a bike.", "She is more careful than me."] }
      ],
      grammar: [
        { q: "I ___ tired yesterday.", options: ["was","am","is","will be"], a: 0, zh: "昨天我很累。", tip: "yesterday + I → was。" },
        { q: "We ___ to the beach last Sunday.", options: ["went","go","goes","going"], a: 0, zh: "上周日我们去了沙滩。", tip: "go 的过去式是 went。" },
        { q: "We are ___ to the beach tomorrow.", options: ["going","go","went","goes"], a: 0, zh: "我们明天打算去沙滩。", tip: "be going to 表示计划。" },
        { q: "Can you swim ___ than me?", options: ["faster","fast","fastest","slow"], a: 0, zh: "你能游得比我快吗？", tip: "than 前面用比较级。" },
        { q: "You ___ finish your homework first.", options: ["should","are","do","did"], a: 0, zh: "你应该先完成作业。", tip: "提建议用 should + 动词原形。" },
        { q: "I like singing ___ I cannot dance.", options: ["but","and","so","because"], a: 0, zh: "我喜欢唱歌，但不会跳舞。", tip: "转折用 but。" },
        { q: "___ do you go swimming? — Twice a week.", options: ["How often","How many","What","Where"], a: 0, zh: "你多久游一次泳？", tip: "问频率用 How often。" },
        { q: "We play football ___ Sunday.", options: ["on","in","at","of"], a: 0, zh: "我们周日踢足球。", tip: "具体某一天用 on。" }
      ],
      sentences: [
        { en: "I was tired yesterday.", zh: "昨天我很累。", tip: "说过去的感受" },
        { en: "We are going to the beach.", zh: "我们打算去沙滩。", tip: "说计划" },
        { en: "Can you swim faster than me?", zh: "你能游得比我快吗？", tip: "比较" },
        { en: "You should finish your homework.", zh: "你应该先完成作业。", tip: "提建议" },
        { en: "She dances very well.", zh: "她舞跳得很好。", tip: "夸奖别人" },
        { en: "I like singing but I cannot dance.", zh: "我喜欢唱歌，但不会跳舞。", tip: "表达转折" }
      ]
    },

    /* ================= 六年级 ================= */
    {
      id: 6, name: "六年级", en: "GRADE 6", icon: "🎓", tint: "#c39bff", level: 2,
      topic: "旅行与比较 · 时态综合",
      goals: ["描述地点与交通", "掌握一般将来时与最高级", "能读简单复合句"],
      scenes: ["size", "travel", "places"],
      words: [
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
      ],
      notes: [
        { title: "一般将来时 will", body: "说将来会发生的事用 will + 动词原形，常搭配 tomorrow / next week。",
          eg: ["I will visit the city next week.", "It will rain tomorrow."] },
        { title: "最高级", body: "三者以上比较用 the + 形容词-est（长词用 the most ...）。",
          eg: ["This is the biggest mountain.", "She is the most careful student."] },
        { title: "if 条件句", body: "「如果……就……」：if 引导的条件用一般现在时，主句用 will。",
          eg: ["If it rains, we will stay at home."] }
      ],
      grammar: [
        { q: "I ___ visit the city next week.", options: ["will","was","am","did"], a: 0, zh: "下周我要去参观那座城市。", tip: "next week 用 will + 动词原形。" },
        { q: "This is the ___ mountain here.", options: ["biggest","bigger","big","most big"], a: 0, zh: "这是这里最大的山。", tip: "the + 最高级 -est。" },
        { q: "If it ___, we will stay at home.", options: ["rains","will rain","rained","raining"], a: 0, zh: "如果下雨，我们就待在家里。", tip: "if 从句用一般现在时。" },
        { q: "Have you ever ___ to a forest?", options: ["been","be","being","went"], a: 0, zh: "你去过森林吗？", tip: "have been to 表示「去过」。" },
        { q: "The plane is ___ than the ship.", options: ["faster","fast","fastest","slow"], a: 0, zh: "飞机比轮船快。", tip: "than 前用比较级。" },
        { q: "Could you tell me where the station ___ ?", options: ["is","are","does","do"], a: 0, zh: "你能告诉我车站在哪里吗？", tip: "宾语从句用陈述语序。" },
        { q: "The room ___ cleaned every day.", options: ["is","are","was cleaning","has"], a: 0, zh: "房间每天都被打扫。", tip: "被动语态 be + 过去分词。" },
        { q: "___ did you go last summer? — To the beach.", options: ["Where","What","Who","How"], a: 0, zh: "去年夏天你去哪儿了？", tip: "问地点用 Where。" }
      ],
      sentences: [
        { en: "I will visit the city next week.", zh: "下周我要去参观那座城市。", tip: "说将来计划" },
        { en: "This is the biggest mountain.", zh: "这是最大的一座山。", tip: "最高级" },
        { en: "If it rains, we will stay at home.", zh: "如果下雨，我们就待在家里。", tip: "条件句" },
        { en: "Have you ever been to a forest?", zh: "你去过森林吗？", tip: "询问经历" },
        { en: "The train is faster than the bike.", zh: "火车比自行车快。", tip: "两者比较" },
        { en: "Could you tell me where the station is?", zh: "你能告诉我车站在哪里吗？", tip: "礼貌问路" }
      ]
    }
  ];

  function byId(id) {
    for (var i = 0; i < GRADES.length; i++) if (GRADES[i].id === +id) return GRADES[i];
    return GRADES[0];
  }
  function allWords() {
    var out = [];
    GRADES.forEach(function (g) { g.words.forEach(function (w) { out.push(w); }); });
    return out;
  }
  function wordMap() {
    var m = {};
    allWords().forEach(function (w) { m[w[0]] = w; });
    return m;
  }

  return {
    version: 1,
    GRADES: GRADES,
    NAMES: GRADES.map(function (g) { return g.name; }),
    byId: byId,
    allWords: allWords,
    wordMap: wordMap,
    /* 年级 -> 旧版难度索引，用于 WORDS[level] 干扰项与拼词补位 */
    levelOf: function (id) { return byId(id).level; }
  };
});
