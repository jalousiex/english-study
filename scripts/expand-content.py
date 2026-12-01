#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""一次性脚本：按外研版（三起）2026 新教材主题扩充 content/grade-*.json。
只追加、不改动已有内容；严格满足 schema 约束。扩充完成后可删除本脚本。
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content")

# 每年级追加内容。词条五元组：[en, zh, emoji, ipa, example]
# 依据公开词汇表主题自编，不复制教材原文。
ADD = {
  1: {
    "words": [
      ["red","红色","🔴","/red/","The apple is red."],
      ["blue","蓝色","🔵","/bluː/","The sky is blue."],
      ["green","绿色","🟢","/ɡriːn/","The leaf is green."],
      ["yellow","黄色","🟡","/ˈjel.oʊ/","The sun is yellow."],
      ["cake","蛋糕","🍰","/keɪk/","I like cake."],
      ["rice","米饭","🍚","/raɪs/","I eat rice."],
      ["cat","小猫","🐈","/kæt/","The cat is small."],
      ["rabbit","兔子","🐰","/ˈræb.ɪt/","The rabbit can jump."],
      ["panda","熊猫","🐼","/ˈpæn.də/","The panda is cute."],
      ["tiger","老虎","🐯","/ˈtaɪ.ɡə/","The tiger is big."],
      ["star","星星","⭐","/stɑː/","I see a star."],
      ["tree","树","🌳","/triː/","The tree is tall."],
    ],
    "grammar": [
      {"q":"This ___ an apple.","options":["is","am","are","be"],"a":0,"zh":"这是一个苹果。","tip":"This is ... 介绍单个东西"},
      {"q":"I ___ a pupil.","options":["am","is","are","be"],"a":0,"zh":"我是一名小学生。","tip":"I 后面用 am"},
      {"q":"___ is a dog.","options":["It","I","You","They"],"a":0,"zh":"它是一只狗。","tip":"说动物用 It"},
      {"q":"I like ___ .","options":["bananas","banana","a banana","bananases"],"a":0,"zh":"我喜欢香蕉。","tip":"泛指一类东西用复数"},
      {"q":"___ you like milk?","options":["Do","Are","Is","Have"],"a":0,"zh":"你喜欢牛奶吗？","tip":"一般疑问句用 Do 开头"},
      {"q":"What ___ this?","options":["is","am","are","do"],"a":0,"zh":"这是什么？","tip":"this 配 is"},
      {"q":"Good ___, Miss Li!","options":["morning","mornings","a morning","the morning"],"a":0,"zh":"早上好，李老师！","tip":"Good morning 固定问候"},
      {"q":"___ name is Tom.","options":["My","I","Me","Mine"],"a":0,"zh":"我叫汤姆。","tip":"我的名字用 My name"},
    ],
    "notes": [
      {"title":"I am / You are / He is","body":"说自己用 I am，说对方用 You are，说他/她/它用 He / She / It is。","eg":["I am a pupil.","You are my friend.","It is a cat."]},
      {"title":"a 和 an 的选择","body":"辅音音素前用 a，元音音素前用 an，例如 a cat、an apple。","eg":["a dog","an egg","an apple"]},
    ],
    "sentences": [
      {"en":"Good afternoon!","zh":"下午好！","tip":"下午见到老师同学"},
      {"en":"What is your name?","zh":"你叫什么名字？","tip":"询问对方名字"},
      {"en":"My name is Lily.","zh":"我叫莉莉。","tip":"介绍自己的名字"},
      {"en":"Nice to meet you!","zh":"很高兴认识你！","tip":"第一次见面"},
      {"en":"I like bananas.","zh":"我喜欢香蕉。","tip":"说自己喜欢的水果"},
      {"en":"It is a rabbit.","zh":"它是一只兔子。","tip":"介绍小动物"},
    ],
  },
  2: {
    "words": [
      ["orange","橙子","🍊","/ˈɒrɪndʒ/","The orange is sweet."],
      ["grape","葡萄","🍇","/ɡreɪp/","I like grapes."],
      ["milk","牛奶","🥛","/mɪlk/","I drink milk."],
      ["pencil","铅笔","✏️","/ˈpensəl/","This is my pencil."],
      ["ruler","尺子","📏","/ˈruː.lə/","I have a ruler."],
      ["bag","书包","🎒","/bæɡ/","My bag is new."],
      ["four","四","4️⃣","/fɔː/","I see four birds."],
      ["five","五","5️⃣","/faɪv/","I have five pens."],
      ["six","六","6️⃣","/sɪks/","There are six cats."],
      ["cloud","云","☁️","/klaʊd/","The cloud is white."],
      ["rainbow","彩虹","🌈","/ˈreɪn.boʊ/","Look at the rainbow!"],
      ["flower","花","🌸","/ˈflaʊ.ə/","The flower is pretty."],
    ],
    "grammar": [
      {"q":"I have three ___ .","options":["books","book","a book","bookes"],"a":0,"zh":"我有三本书。","tip":"数量大于一，名词加复数"},
      {"q":"These ___ my pencils.","options":["are","is","am","be"],"a":0,"zh":"这些是我的铅笔。","tip":"These 后面用 are"},
      {"q":"___ is the book? — It is on the desk.","options":["Where","What","Who","How"],"a":0,"zh":"书在哪里？——在桌子上。","tip":"问地点用 Where"},
      {"q":"The cat is ___ the box.","options":["in","at","on","to"],"a":0,"zh":"猫在盒子里。","tip":"在……里面用 in"},
      {"q":"___ many apples do you have?","options":["How","What","Who","Where"],"a":0,"zh":"你有几个苹果？","tip":"问数量用 How many"},
      {"q":"Can you ___ ?","options":["swim","swims","swimming","swam"],"a":0,"zh":"你会游泳吗？","tip":"Can 后面用动词原形"},
      {"q":"It is a ___ day.","options":["sunny","sun","suns","sunning"],"a":0,"zh":"今天是晴天。","tip":"描述天气用形容词 sunny"},
      {"q":"The leaves ___ green.","options":["are","is","am","be"],"a":0,"zh":"叶子是绿色的。","tip":"复数 leaves 用 are"},
    ],
    "notes": [
      {"title":"名词复数怎么变","body":"一般情况直接加 s，如 book→books；以 s、x、ch、sh 结尾加 es，如 box→boxes。","eg":["cat→cats","bus→buses","box→boxes"]},
      {"title":"in / on / under","body":"in 在里面，on 在上面（接触），under 在下面。","eg":["in the box","on the desk","under the chair"]},
    ],
    "sentences": [
      {"en":"How many pencils do you have?","zh":"你有几支铅笔？","tip":"问数量"},
      {"en":"I have five books.","zh":"我有五本书。","tip":"说自己有多少"},
      {"en":"The cat is under the chair.","zh":"猫在椅子下面。","tip":"说方位"},
      {"en":"Look at the rainbow!","zh":"看那道彩虹！","tip":"惊喜地指给朋友看"},
      {"en":"Can you swim?","zh":"你会游泳吗？","tip":"问对方会不会"},
      {"en":"Yes, I can.","zh":"是的，我会。","tip":"肯定回答"},
    ],
  },
  3: {
    "words": [
      ["grandpa","爷爷","👴","/ˈɡræn.pɑː/","My grandpa is old."],
      ["grandma","奶奶","👵","/ˈɡræn.mɑː/","My grandma is kind."],
      ["uncle","叔叔","👨","/ˈʌŋ.kəl/","He is my uncle."],
      ["aunt","阿姨","👩","/ɑːnt/","She is my aunt."],
      ["nurse","护士","👩‍⚕️","/nɜːs/","My aunt is a nurse."],
      ["driver","司机","🚗","/ˈdraɪ.və/","My uncle is a driver."],
      ["classroom","教室","🏫","/ˈklɑːs.ruːm/","This is our classroom."],
      ["desk","课桌","🪑","/desk/","My book is on the desk."],
      ["pencil","铅笔","✏️","/ˈpensəl/","I write with a pencil."],
      ["window","窗户","🪟","/ˈwɪn.doʊ/","Open the window."],
      ["kitchen","厨房","🍳","/ˈkɪtʃ.ɪn/","Mum is in the kitchen."],
      ["sofa","沙发","🛋️","/ˈsoʊ.fə/","The cat is on the sofa."],
    ],
    "grammar": [
      {"q":"He ___ to school every day.","options":["goes","go","going","gone"],"a":0,"zh":"他每天去上学。","tip":"第三人称单数动词加 es"},
      {"q":"___ she like apples?","options":["Does","Do","Is","Are"],"a":0,"zh":"她喜欢苹果吗？","tip":"第三人称疑问句用 Does"},
      {"q":"___ is my bag? — It is on the bed.","options":["Where","What","Who","How"],"a":0,"zh":"我的包在哪儿？——在床上。","tip":"问地点用 Where"},
      {"q":"___ is that woman? — She is my mother.","options":["Who","What","Where","How"],"a":0,"zh":"那位女士是谁？——我妈妈。","tip":"问人用 Who"},
      {"q":"There ___ two books on the desk.","options":["are","is","am","be"],"a":0,"zh":"桌上有两本书。","tip":"复数用 There are"},
      {"q":"___ the window, please.","options":["Open","Opens","Opening","Opened"],"a":0,"zh":"请打开窗户。","tip":"祈使句用动词原形"},
      {"q":"This is ___ mother.","options":["my","I","me","mine"],"a":0,"zh":"这是我妈妈。","tip":"名词前用 my"},
      {"q":"We go to school ___ bus.","options":["by","on","in","at"],"a":0,"zh":"我们坐公交车上学。","tip":"交通方式用 by + 交通工具"},
    ],
    "notes": [
      {"title":"第三人称单数","body":"主语是 he / she / it 时，一般现在时动词加 s 或 es，如 go→goes、like→likes。","eg":["He likes milk.","She goes to school.","It eats fish."]},
      {"title":"Who 与 Where","body":"Who 问人（谁），Where 问地点（哪里），What 问东西（什么）。","eg":["Who is he?","Where is my bag?","What is this?"]},
    ],
    "sentences": [
      {"en":"Who is that boy?","zh":"那个男孩是谁？","tip":"询问人物身份"},
      {"en":"He is my brother.","zh":"他是我哥哥。","tip":"介绍家人"},
      {"en":"Where is my pencil?","zh":"我的铅笔在哪儿？","tip":"找东西"},
      {"en":"It is on the desk.","zh":"在桌子上。","tip":"说明位置"},
      {"en":"My mother is a doctor.","zh":"我妈妈是医生。","tip":"介绍职业"},
      {"en":"Glad to meet you!","zh":"很高兴见到你！","tip":"见面问候"},
    ],
  },
  4: {
    "words": [
      ["sunny","晴朗的","☀️","/ˈsʌn.i/","It is sunny today."],
      ["rainy","下雨的","🌧️","/ˈreɪn.i/","It is rainy today."],
      ["windy","有风的","🌬️","/ˈwɪn.di/","It is windy outside."],
      ["snowy","下雪的","❄️","/ˈsnoʊ.i/","It is snowy in winter."],
      ["nose","鼻子","👃","/noʊz/","I have a big nose."],
      ["face","脸","😊","/feɪs/","Wash your face."],
      ["arm","胳膊","💪","/ɑːm/","My arm is strong."],
      ["leg","腿","🦵","/leɡ/","The boy has long legs."],
      ["cool","凉爽的","🍃","/kuːl/","It is cool in autumn."],
      ["warm","温暖的","🌤️","/wɔːm/","It is warm in spring."],
      ["reader","读者","📖","/ˈriː.də/","I am a reader."],
      ["helpful","乐于助人的","🤝","/ˈhelp.fəl/","He is helpful."],
    ],
    "grammar": [
      {"q":"Look! It ___ now.","options":["is raining","rains","rained","rain"],"a":0,"zh":"看！现在正在下雨。","tip":"Look! 提示现在进行时"},
      {"q":"There ___ some clouds in the sky.","options":["are","is","am","be"],"a":0,"zh":"天上有些云。","tip":"复数 clouds 用 are"},
      {"q":"Are there ___ apples on the table?","options":["any","some","a","an"],"a":0,"zh":"桌上有苹果吗？","tip":"疑问句一般用 any"},
      {"q":"I ___ go to school at seven.","options":["usually","usual","usually am","am usually"],"a":0,"zh":"我通常七点上学。","tip":"频度副词放动词前"},
      {"q":"It ___ cold yesterday.","options":["was","is","are","were"],"a":0,"zh":"昨天很冷。","tip":"yesterday 用过去式 was"},
      {"q":"A train is ___ than a bike.","options":["faster","fast","fastest","more fast"],"a":0,"zh":"火车比自行车快。","tip":"两者比较用比较级 faster"},
      {"q":"I am happy ___ it is sunny.","options":["because","but","and","so"],"a":0,"zh":"我很开心，因为天晴了。","tip":"because 说原因"},
      {"q":"___ your hands before lunch.","options":["Wash","Washes","Washing","Washed"],"a":0,"zh":"午饭前洗手。","tip":"祈使句用动词原形"},
    ],
    "notes": [
      {"title":"现在进行时","body":"be + 动词-ing，表示正在做的事，常配 Look! / Listen! / now。","eg":["I am reading.","It is raining.","She is singing."]},
      {"title":"some 与 any","body":"肯定句用 some，否定句和疑问句一般用 any。","eg":["I have some apples.","Do you have any pens?"]},
    ],
    "sentences": [
      {"en":"It is sunny today.","zh":"今天是晴天。","tip":"描述天气"},
      {"en":"I am reading a book.","zh":"我正在读书。","tip":"说正在做的事"},
      {"en":"Wash your hands before lunch.","zh":"午饭前洗手。","tip":"提醒好习惯"},
      {"en":"It is cool in autumn.","zh":"秋天很凉爽。","tip":"描述季节"},
      {"en":"The train is faster than the bike.","zh":"火车比自行车快。","tip":"作比较"},
      {"en":"I am happy because it is sunny.","zh":"我很开心因为天晴了。","tip":"说明原因"},
    ],
  },
  5: {
    "words": [
      ["walk","走路","🚶","/wɔːk/","I walk to school."],
      ["climb","爬","🧗","/klaɪm/","We climb the hill."],
      ["draw","画画","🎨","/drɔː/","I can draw a cat."],
      ["write","写","✍️","/raɪt/","I write a letter."],
      ["excited","兴奋的","🤩","/ɪkˈsaɪ.tɪd/","I am excited."],
      ["worried","担心的","😟","/ˈwʌr.iːd/","She looks worried."],
      ["proud","自豪的","😌","/praʊd/","I am proud of you."],
      ["afraid","害怕的","😨","/əˈfreɪd/","The boy is afraid."],
      ["yesterday","昨天","📅","/ˈjes.tə.deɪ/","I was busy yesterday."],
      ["tomorrow","明天","📆","/təˈmɒr.oʊ/","See you tomorrow!"],
      ["homework","家庭作业","📝","/ˈhoʊm.wɜːk/","I do my homework."],
      ["together","一起","👫","/təˈɡeð.ə/","We play together."],
    ],
    "grammar": [
      {"q":"I ___ tired yesterday.","options":["was","am","is","were"],"a":0,"zh":"我昨天很累。","tip":"I + 过去式 was"},
      {"q":"We ___ to the park last Sunday.","options":["went","go","goes","going"],"a":0,"zh":"上周日我们去了公园。","tip":"go 的过去式是 went"},
      {"q":"We are ___ to the beach tomorrow.","options":["going","go","went","goes"],"a":0,"zh":"我们明天要去海边。","tip":"be going to 表将来"},
      {"q":"Can you swim ___ than me?","options":["faster","fast","fastest","more fast"],"a":0,"zh":"你游得比我快吗？","tip":"比较级 faster"},
      {"q":"You ___ finish your homework first.","options":["should","should to","shoulds","are should"],"a":0,"zh":"你应该先完成作业。","tip":"should 后接动词原形"},
      {"q":"I like singing ___ I cannot dance.","options":["but","and","so","because"],"a":0,"zh":"我喜欢唱歌但不会跳舞。","tip":"but 表转折"},
      {"q":"___ do you go swimming? — Twice a week.","options":["How often","How many","What","Where"],"a":0,"zh":"你多久游一次泳？——一周两次。","tip":"问频率用 How often"},
      {"q":"She dances very ___ .","options":["well","good","better","best"],"a":0,"zh":"她舞跳得很好。","tip":"修饰动词用副词 well"},
    ],
    "notes": [
      {"title":"一般过去时","body":"表示过去发生的事，be 动词用 was / were，规则动词加 ed，不规则动词如 go→went、see→saw。","eg":["I was tired.","We went to the park.","I played football."]},
      {"title":"be going to 将来时","body":"be going to + 动词原形，表示打算或将要做的事。","eg":["I am going to swim.","We are going to the beach."]},
    ],
    "sentences": [
      {"en":"I was tired yesterday.","zh":"我昨天很累。","tip":"说过去的状态"},
      {"en":"We are going to the beach.","zh":"我们打算去海边。","tip":"说将来的计划"},
      {"en":"You should finish your homework.","zh":"你应该完成作业。","tip":"给出建议"},
      {"en":"She dances very well.","zh":"她舞跳得很好。","tip":"夸奖别人"},
      {"en":"I am excited about the trip.","zh":"我对这次旅行很兴奋。","tip":"表达心情"},
      {"en":"Let us play together!","zh":"我们一起玩吧！","tip":"邀请伙伴"},
    ],
  },
  6: {
    "words": [
      ["tall","高的","📏","/tɔːl/","The boy is tall."],
      ["short","矮的","📐","/ʃɔːt/","The tree is short."],
      ["long","长的","➖","/lɒŋ/","The river is long."],
      ["expensive","昂贵的","💰","/ɪkˈspens.ɪv/","The car is expensive."],
      ["subway","地铁","🚇","/ˈsʌb.weɪ/","I take the subway."],
      ["bus","公交车","🚌","/bʌs/","The bus is slow."],
      ["rocket","火箭","🚀","/ˈrɒk.ɪt/","The rocket is fast."],
      ["island","岛屿","🏝️","/ˈaɪ.lənd/","We visit the island."],
      ["river","河流","🏞️","/ˈrɪv.ə/","The river is long."],
      ["museum","博物馆","🏛️","/mjuˈziː.əm/","Let us visit the museum."],
      ["hospital","医院","🏥","/ˈhɒs.pɪ.təl/","The hospital is nearby."],
      ["library","图书馆","📚","/ˈlaɪ.brer.i/","I read in the library."],
    ],
    "grammar": [
      {"q":"I ___ visit the city next week.","options":["will","am","was","did"],"a":0,"zh":"我下周要游览这座城市。","tip":"将来时用 will + 动词原形"},
      {"q":"This is the ___ mountain here.","options":["highest","high","higher","more high"],"a":0,"zh":"这是这里最高的山。","tip":"三者以上比较用最高级 the highest"},
      {"q":"If it ___, we will stay at home.","options":["rains","rain","will rain","rained"],"a":0,"zh":"如果下雨，我们就待在家。","tip":"if 从句用一般现在时表将来"},
      {"q":"Have you ever ___ to a forest?","options":["been","be","go","went"],"a":0,"zh":"你去过森林吗？","tip":"have been to 表示去过"},
      {"q":"The plane is ___ than the train.","options":["faster","fast","fastest","more fast"],"a":0,"zh":"飞机比火车快。","tip":"比较级 faster"},
      {"q":"Could you tell me where the station ___ ?","options":["is","are","was","were"],"a":0,"zh":"你能告诉我车站在哪儿吗？","tip":"宾语从句用陈述语序 where it is"},
      {"q":"The room ___ cleaned every day.","options":["is","are","was","were"],"a":0,"zh":"房间每天都被打扫。","tip":"被动语态 be + 过去分词"},
      {"q":"___ did you go last summer? — To the beach.","options":["Where","What","Who","How"],"a":0,"zh":"去年夏天你去哪儿了？——海边。","tip":"问地点用 Where"},
    ],
    "notes": [
      {"title":"一般将来时 will","body":"will + 动词原形，表示将要发生的动作，常配 tomorrow、next week 等。","eg":["I will visit the city.","It will rain tomorrow."]},
      {"title":"最高级","body":"三者及以上比较用 the + 形容词最高级，如 the tallest、the most beautiful。","eg":["the tallest boy","the biggest city"]},
    ],
    "sentences": [
      {"en":"I will visit the city next week.","zh":"我下周要游览这座城市。","tip":"说将来计划"},
      {"en":"This is the biggest mountain.","zh":"这是最大的山。","tip":"用最高级"},
      {"en":"If it rains, we will stay at home.","zh":"如果下雨我们就待在家。","tip":"条件句"},
      {"en":"Have you ever been to a forest?","zh":"你去过森林吗？","tip":"问经历"},
      {"en":"Let us take the subway.","zh":"我们坐地铁吧。","tip":"提议交通方式"},
      {"en":"The museum is near the library.","zh":"博物馆在图书馆附近。","tip":"说地点"},
    ],
  },
}

# scenes 追加（必须是 learn.js SCENES 中已有 id）
ADD_SCENES = {
  1: ["colors", "numbers"],
  2: ["nature"],
  3: ["study"],
  4: ["size"],
  5: ["travel"],
  6: ["places", "size"],
}

WORD_MAX, GRAMMAR_MAX, SENT_MAX = 24, 32, 12

def main():
    for n in range(1, 7):
        path = os.path.join(CONTENT, "grade-%d.json" % n)
        g = json.load(open(path, encoding="utf-8"))
        d = ADD[n]
        # 词条：按英文去重后追加，直到上限
        seen = {w[0] for w in g["words"]}
        for w in d["words"]:
            if len(g["words"]) >= WORD_MAX: break
            if w[0] not in seen:
                g["words"].append(w); seen.add(w[0])
        # 语法题：按题干去重
        seenq = {q["q"] for q in g["grammar"]}
        for q in d["grammar"]:
            if len(g["grammar"]) >= GRAMMAR_MAX: break
            if q["q"] not in seenq:
                g["grammar"].append(q); seenq.add(q["q"])
        # 情景句：按英文去重
        seens = {s["en"] for s in g["sentences"]}
        for s in d["sentences"]:
            if len(g["sentences"]) >= SENT_MAX: break
            if s["en"] not in seens:
                g["sentences"].append(s); seens.add(s["en"])
        # 知识点：按标题去重
        seent = {no["title"] for no in g["notes"]}
        for no in d["notes"]:
            if no["title"] not in seent:
                g["notes"].append(no); seent.add(no["title"])
        # scenes 追加去重
        for sc in ADD_SCENES[n]:
            if sc not in g["scenes"]:
                g["scenes"].append(sc)
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(g, f, ensure_ascii=False, indent=2)
            f.write("\n")
        print("grade %d: words=%d grammar=%d sentences=%d notes=%d scenes=%s" % (
            n, len(g["words"]), len(g["grammar"]), len(g["sentences"]), len(g["notes"]), g["scenes"]))

if __name__ == "__main__":
    main()
