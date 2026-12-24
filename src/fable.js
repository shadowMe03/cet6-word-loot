"use strict";
// Each chapter is a continuous scene. Options share the grammatical form of the answer.
const seaTale=[
 ["沙滩上的瓶子","海浪把一只玻璃瓶推到橘猫爪边。瓶塞里卡着一小片红布，和它的围巾一模一样。",
  "纸条只有一句话。『今晚十二点以前，替我找回灯塔丢失的那一分钟。』",
  ["tide route shelter","As the ___ went out, more and more of the beach appeared.","潮水退去，沙滩露出的部分越来越多。","潮汐","the tide goes out · 退潮"],
  ["transparent urgent distant","The glass was so ___ that the cat could read the note inside.","玻璃很透明，橘猫能读到里面的纸条。","透明的","transparent glass · 透明玻璃"],
  ["fragment forecast voyage","A tiny ___ of red cloth was caught in the cork.","一小片红布卡在软木塞里。","碎片","a fragment of · 一小片"]],
 ["倒着读的海图","纸条背面有一幅小小的地图。橘猫把它举到窗前，发现岛上的字全是反的。",
  "镜子里的路线指向山坡上的红邮筒。邮筒顶上，站着一只背蓝包的海鸥。",
  ["reverse voyage entrance","On the ___ of the note was a tiny map.","纸条背面有一张小地图。","背面","on the reverse of · 在……背面"],
  ["trace interrupt abandon","The cat used a claw to ___ the dotted line from one end to the other.","橘猫用爪子从头到尾沿着虚线描了一遍。","沿着描画","trace a line · 描线"],
  ["reflection instrument departure","Only in the map’s ___ in a mirror could the cat read the names.","只有看着地图在镜子里的映像，橘猫才能读出那些地名。","映像","a reflection in a mirror · 镜中的映像"]],
 ["迟到的邮差","『我已经把这封信送过来一百遍啦。』海鸥抖抖羽毛。『每次刚送到，时间就跳回十一点五十九分。』",
  "这一次，橘猫把信藏进围巾。海鸥领它抄近路去钟楼，抄到一半，却发现脚下已经没路了。",
  ["deliver imitate confuse","The gull had tried a hundred times to ___ the letter to its reader.","海鸥已经尝试了一百次，要把信送到收信人手里。","递送","deliver a letter · 送信"],
  ["envelope vibration mineral","The gull slid the folded letter into a blue paper ___ and sealed it.","海鸥把折好的信装入蓝色纸信封，封好口。","信封","seal an envelope · 封好信封"],
  ["urgent shallow vacant","The job was so ___ that even a minute’s delay could ruin it.","这项任务十分紧急，哪怕耽搁一分钟也会搞砸。","紧急的","an urgent task · 紧急任务"]],
 ["雾里的黄船","桥还没修好，码头只剩一条小黄船。雾里传来一声叹息。『这次别再忘了解绳子了。』",
  "橘猫耳朵发烫。小船这次顺利到岸，钟楼的大门正好打开。",
  ["dense reliable ordinary","The fog was so ___ that the far end of the boat vanished.","雾浓得连船的另一头都看不见了。","浓厚的","dense fog · 浓雾"],
  ["current luggage gratitude","A strong ___ swept the little boat downstream.","一股急流把小船冲向下游。","水流","a strong current · 急流"],
  ["anchor diary lens","To stop the boat from drifting away, the gull dropped the ___ into the water.","为了不让船漂走，海鸥把锚抛进水里。","锚","drop anchor · 抛锚"]],
 ["少响了一声","铜钟一共响了十一声。第十二下，钟锤敲在一团柔软的红线上。橘猫伸爪一勾，扯出了一张车票。",
  "车票上印着明天的日期。山那边传来汽笛声，海鸥叫道，『快！去赶昨天的末班车！』",
  ["strike translate inspect","At noon the great clock should ___ twelve, but it stopped at eleven.","大钟在正午应该敲十二下，却在第十一下停住了。","敲响","strike twelve · 敲十二下"],
  ["interval passage parcel","The time ___ between successive chimes was exactly one second.","每相邻两声钟响之间的时间间隔正好是一秒。","间隔","time interval · 时间间隔"],
  ["vibration reward owner","The cat could feel the ___ of the ringing bell through the wooden floor.","橘猫隔着木地板也能感到钟响时的振动。","振动","feel the vibration · 感到振动"]],
 ["昨天的末班车","一列红色火车从晚霞里开出来。车上每个座位都放着一条红围巾，只有最前面空着。",
  "列车员收走车票，说，『你的行李还在终点站。上次来，你说只离开一分钟。』",
  ["steam evidence heritage","As the water boiled inside the engine, it turned into ___.","机车里的水烧开了，变成了蒸汽。","蒸汽","steam engine · 蒸汽机"],
  ["tunnel calendar shore","The train entered a dark ___ cut through the mountain.","列车驶入一条凿穿山体的黑暗隧道。","隧道","enter a tunnel · 进入隧道"],
  ["vacant precious frequent","Only one seat was ___, so the cat took it.","只有一个座位空着，橘猫坐了上去。","空着的","a vacant seat · 空座位"]],
 ["无人认领","站台上，一只蓝箱子在等它。箱子里装着九十九张合影。每一张里，橘猫都在灯塔前笑，身边的人却越来越淡。",
  "箱底有一个星形的凹槽。一缕湿漉漉的青苔从缝隙里冒了出来。",
  ["suitcase ceremony signal","The blue ___ had a handle, two straps and a gold star on its lid.","蓝色手提箱有一个提手、两条搭带，箱盖上还有一颗金星。","手提箱","a suitcase handle · 手提箱提手"],
  ["label horizon storm","A paper ___ tied to the handle bore the cat’s name.","系在提手上的纸标签写着橘猫的名字。","标签","a luggage label · 行李标签"],
  ["identify estimate repair","The faces were too faint to ___ the people in the photos.","照片上的面孔太模糊，认不出里面的人。","辨认","identify a person · 认出某人"]],
 ["月光下的钥匙","橘猫循着青苔的气味跑到海边。月光在草丛里闪了一下。海鸥小声说，『那是你一直戴在脖子上的东西。』",
  "钥匙嵌进凹槽，箱底弹开，一串发光的爪印通向海蚀洞。",
  ["beneath despite towards","The cat found a key buried ___ a thick layer of moss.","橘猫在厚厚的青苔下发现了一把钥匙。","在……下方","beneath a layer of · 在一层……下面"],
  ["reflect transport erase","The polished metal began to ___ the moonlight like a mirror.","擦亮的金属开始像镜子一样反射月光。","反射","reflect light · 反射光线"],
  ["fit predict avoid","The key was just the right size to ___ into the star-shaped slot.","钥匙大小正好，能插进星形凹槽。","放得进","fit into · 正好放进"]],
 ["洞穴里的日记","蓝色矿石把洞穴照得透亮。木箱里除了半块镜片，还有一本日记，第一页印着熟悉的爪印。",
  "『守塔人明天就要出海了。我把最后一分钟藏了起来。这样，明天就永远不会来。』落款是橘猫自己。",
  ["entrance interval departure","The paw prints led to the ___ of a cave, just wide enough to crawl through.","爪印通向一个刚好能爬进去的洞口。","入口","the entrance to · ……的入口"],
  ["glow delay clue","Blue stones filled the cave with a soft, steady ___.","蓝色的石头让洞里充满了柔和而稳定的微光。","微光","a soft glow · 柔和的光"],
  ["diary tower instrument","In a little ___, the cat had written down its thoughts every night.","橘猫曾把每晚的心事写在一本小日记里。","日记本","keep a diary · 记日记"]],
 ["灯塔的另一半","橘猫把半块镜片送回灯塔。原来藏起来的那一分钟，就卡在裂缝里。它的爪子悬在开关上。",
  "『要是明天不来，他写的信也到不了呀。』海鸥说。橘猫按下了开关。",
  ["lens anchor parcel","The keeper had used a glass ___ to focus the light.","守塔人曾用一块玻璃透镜聚光。","透镜","a glass lens · 玻璃透镜"],
  ["adjust imitate divide","The cat turned a small dial to ___ the angle of the lamp.","橘猫转动小旋钮，调整灯的角度。","调节","adjust the angle · 调整角度"],
  ["beam fragment layer","A narrow ___ of light swept across the sea.","一束细长的光扫过海面。","光束","a beam of light · 一束光"]],
 ["第一百零一封信","分针第一次越过了十二点。海鸥冲进星空，回来的时候，蓝包里多了一封皱巴巴的信。",
  "『海上太黑，我差点找不到家。谢谢你给我留了灯。』橘猫抬头，远处一艘小船闪了三下灯。",
  ["horizon passage shelf","Far away, the sea and the sky seemed to meet at the ___.","远处，海天似乎在地平线上相接。","地平线","on the horizon · 在地平线上"],
  ["illuminate interrupt imitate","The lighthouse was bright enough to ___ the rocks at night.","灯塔的光足以在夜间照亮礁石。","照亮","illuminate the rocks · 照亮礁石"],
  ["gratitude evidence steam","The keeper wrote a letter to express his ___ for the guiding light.","守塔人为引路的灯光写了一封感谢信。","感激","express gratitude · 表达感激"]],
 ["明天见","守塔人推开书屋的门，带来一条新围巾。窗外的烟花绽开时，橘猫终于想起了合影里那张脸。",
  "它在第一百张合影背后写下两个字。『明天。』然后把纸条塞回瓶子。要是有谁也害怕告别，希望他能捡到。",
  ["reunion departure delay","After so long apart, the friends celebrated their ___ with a feast.","分别这么久，朋友们用一顿大餐庆祝重聚。","重聚","a joyful reunion · 欢乐的重聚"],
  ["annual temporary shallow","The town decided to hold the festival once a year, making it an ___ event.","小镇决定每年办一次庆典，让它成为一年一度的活动。","每年的","an annual event · 年度活动"],
  ["promise forecast portrait","“I’ll always leave a light on for you.” It was a ___ the cat meant to keep.","『我会一直为你留一盏灯。』这是橘猫决心信守的承诺。","承诺","keep a promise · 信守承诺"]]
];
const catNames=["橘子","麦芽","年糕","船长","布丁","小满","阿灯","团子"];
const skyKits=[
  ["旧时灯火",0,"#ffbf59"],["樱花来信",1,"#ffa5bc"],["萤火之森",3,"#89ffc4"],
  ["蓝潮星屑",6,"#86dfff"],["月色凝霜",9,"#e6edff"],["极光之夜",12,"#c6a0ff"]
];
function restoreFable(raw){
  const limit=seaTale.length*3,done=positiveInt(raw?.done,limit);
  const ink=Array.from(new Set((Array.isArray(raw?.ink)?raw.ink:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<done)));
  const kit=positiveInt(raw?.kit,skyKits.length-1);
  return {done,ink,kit:skyKits[kit][1]*3<=done?kit:0,cat:positiveInt(raw?.cat,catNames.length-1),
    spell:raw?.spell===true,album:positiveInt(raw?.album,Math.floor(done/3))};
}
function fableItem(index){
  const chapter=seaTale[Math.floor(index/3)];
  const [options,line,zh,sense,phrase]=chapter[3+index%3],choices=options.split(" ");
  const word=choices[0];
  return {index,chapter,word,choices,line,zh,sense,phrase,base:wordLookup.get(word)};
}
function enterAnswer(record,index,answer,write){
  if(!Number.isInteger(index)||index<0||index>record.done||index>=seaTale.length*3)return false;
  const {word}=fableItem(index);
  if(!acceptedAnswer(answer,word))return false;
  if(index===record.done)record.done++;
  if(write&&!record.ink.includes(index))record.ink.push(index);
  return true;
}
