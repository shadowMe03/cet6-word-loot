"use strict";

// Calendar days follow the learner's clock, including daylight saving transitions.
const harborKey="cet6-harbor-1";
function localDay(date=new Date()){
  return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
}
const locationsBay=[
  [30,"海边小屋","窗户上的木板拆掉了，橘猫终于有了一个暖和的窝。",10,50,"hut"],
  [100,"引航灯塔","远方的小船看见了你点亮的光。",90,20,"lamp"],
  [300,"海上车站","汽笛声穿过隧道，星轨列车停靠海湾。",49,32,"railway"],
  [500,"渔港夜市","摊主挂起灯笼，橘猫正排队等一串烤鱼。",33,58,"bazaar"],
  [1000,"星海花火","今晚的烟花，为每一个重新想起的词绽放。",68,20,"festival"],
  [2000,"海面流星","今晚有流星落向海面。许个愿吧。",70,59,"meteor"],
  [4000,"极光之约","云层散去，一条绿色的光带从海面升起。",23,15,"aurora"],
  [6800,"满天星图","海湾里的每颗星，都记得你学过的一个词。",55,78,"cosmos"]
];
const wordLookup=new Map(CARDS.map(c=>[c.word.toLowerCase(),c]));
const artEditions=CARDS.filter(c=>alternatePrints[c.id]);
const artOrder=[...artEditions,...CARDS.filter(c=>!alternatePrints[c.id])];
const positiveInt=(x,max=1e6)=>Number.isSafeInteger(x)&&x>0&&x<=max?x:0;
const tourSize=5;
function freshHarbor(raw,day=localDay()){
  const seen={},gold={},pairs={};
  for(const [id,stamp] of Object.entries(raw?.seen||{})){
    if(cards.has(+id)&&String(+id)===id&&Array.isArray(stamp)&&positiveInt(stamp[0],day+1))
      seen[id]=[stamp[0],!!stamp[1]&&!!alternatePrints[id]];
  }
  for(const [id,n]of Object.entries(raw?.gold||{}))
    if(cards.has(+id)&&String(+id)===id&&positiveInt(n,day+1))gold[id]=n;
  for(const [i,answer] of Object.entries(raw?.pairs||{})){
    if(Number.isInteger(+i) && String(+i)===i && +i>=0 && +i<contrasts.length*2 && Number.isSafeInteger(answer) && positiveInt(Math.abs(answer),9e14))pairs[i]=answer;
  }
  const active={};
  for(const [d,n] of Object.entries(raw?.active||{})){
    if(String(+d)===d&&positiveInt(+d,day+1)&&positiveInt(n,CARDS.length))active[d]=n;
  }
  return {fable:restoreFable(raw?.fable),active,seen,gold,pairs,completed:positiveInt(raw?.completed),last:positiveInt(raw?.last,day+1),
    step:positiveInt(raw?.step,4),phase:["day","night"].includes(raw?.phase)?raw.phase:"auto",
    weather:["sun","rain","snow"].includes(raw?.weather)?raw.weather:"auto"};
}
let portBook=freshHarbor(),portTransient=false;
function readHarbor(){
  if(!portTransient)try{portBook=freshHarbor(JSON.parse(localStorage.getItem(harborKey)));}catch{}
}
function persistHarbor(){
  try{localStorage.setItem(harborKey,JSON.stringify(portBook));portTransient=false}
  catch{portTransient=true;byId("save-status").textContent="小镇进度暂时只能保存在本页，请导出备份。"}
}
function changeHarbor(fn){
  readHarbor();fn(portBook);persistHarbor();
}
function writeLetter(book,id,alt,day=localDay()){
  if(!cards.has(id)||book.seen[id]||book.gold[id]>=day)return;
  book.seen[id]=[day,!!alt&&!!alternatePrints[id]];
}
function enqueueLetter(id,alt){
  changeHarbor(b=>{
    const day=localDay();
    b.active[day]=Math.max(b.active[day]||0,journal.today.length);
    writeLetter(b,id,alt,day);
  });
  refreshTrips();
}
function waitingLetters(book,day=localDay()){
  return Object.keys(book.seen).map(Number).filter(id=>book.seen[id][0]<day)
    .sort((a,b)=>book.seen[a][0]-book.seen[b][0]||a-b);
}
function answerLetter(b,id,day=localDay()){
  if(!b.seen[id]||b.seen[id][0]>=day)return;
  b.gold[id]=day;delete b.seen[id];
}
// Shuffle using a fixed seed per 1360 completed days. Missed days never consume a group.
function tourOrder(lap){
  let seed=(300817+lap*107)>>>0;
  const list=CARDS.map(c=>c.id);
  for(let i=list.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const k=Math.floor((seed/4294967296)*(i+1));
    [list[i],list[k]]=[list[k],list[i]];
  }
  return list;
}
function tourWords(n){
  const start=n*tourSize % CARDS.length;
  return tourOrder(Math.floor(n*tourSize/CARDS.length)).slice(start,start+tourSize);
}
function stampDay(b,n,step,day=localDay()){
  if(b.last>=day||b.completed!==n||b.step!==step)return false;
  if(++b.step===tourSize){b.completed++;b.step=0;b.last=day}
  return true;
}
function plate(i){
  if(i<exhibitions.length){
    const [title,en,zh,word,sense]=exhibitions[i];
    return {title,en,zh,word,sense,id:wordLookup.get(word.toLowerCase())?.id,src:`assets/exhibit-${i+1}.webp`,
      category:["春日来信","盛夏漂流","秋野漫游","冬夜重逢"][Math.floor(i/9)]};
  }
  const base=artOrder[(i-exhibitions.length)%artOrder.length];
  const alt=alternatePrints[base.id],c=printCard(base,!!alt);
  return {id:c.id,title:alt?.title||c.word,en:c.example,zh:c.exampleZh,word:c.word,sense:c.meaning,
    src:`assets/card-${String(c.id).padStart(2,"0")}${alt?"-alt":""}.webp`,category:alt?"异画展厅":"词卡旅行",audio:alt?.sense?"sense":"example"};
}
function pairQueue(b,missOnly=false,random=Math.random){
  const all=contrasts.flatMap((p,i)=>[2*i,2*i+1]).filter(k=>!missOnly||b.pairs[k]<0);
  const rank=k=>b.pairs[k]<0?0:b.pairs[k]?2:1;
  const randoms=Object.fromEntries(all.map(k=>[k,random()]));
  all.sort((a,c)=>rank(a)-rank(c)||Math.abs(b.pairs[a]||0)-Math.abs(b.pairs[c]||0)||randoms[a]-randoms[c]);
  const used=new Set();
  return all.filter(k=>{
    const pair=Math.floor(k/2);if(used.has(pair))return false;used.add(pair);return true;
  }).slice(0,5);
}
function pairClue(key){
  const row=contrasts[Math.floor(key/2)],idx=key%2,at=3+idx*3;
  return {word:row[idx],other:row[1-idx],tip:row[2],sense:row[at],line:row[at+1],zh:row[at+2],id:wordLookup.get(row[idx])?.id};
}
// Always ask for the headword. For inflected collocations, mask the attested form.
function recallPrompt(base,alt){
  const switchSide=!!alternatePrints[base.id]?.sense;
  const side=switchSide?!alt:!!(alt&&alternatePrints[base.id]);
  const card=printCard(base,side);
  const normalize=s=>normalizedAnswer(s).toLowerCase();
  let line=card.phrase,form=card.word;
  if(switchSide){
    line=card.example;form=contextItem(card).answer;
  }else if(!normalize(line).includes(normalize(form))||!line.toLowerCase().match(new RegExp("\\b"+form+"\\b","i"))){
    const words=line.match(/[a-zà-ž]+/gi)||[];
    const norm=normalize(form);
    form=words.find(x=>normalize(x)===norm) || words.find(x=>normalize(x).startsWith(norm.replace(/(e|y)$/,""))) || form;
  }
  let blank=line.replace(new RegExp("\\b"+form+"\\b","ig"),"___");
  if(blank===line)blank=line.replace(form,"___");
  return {id:card.id,card,side,word:card.word,form,line:blank,zh:switchSide?card.exampleZh:card.phraseZh,switchSide};
}
function dailyQuestion(id,n){
  const base=cards.get(id);
  const alt=!!alternatePrints[id]?.sense && Math.floor(n*tourSize/CARDS.length)%2===1;
  const card=printCard(base,alt),item=contextItem(card);
  const options=[card.word],initial=card.word[0].toLowerCase();
  let k=(id*31+n*71)%CARDS.length;
  for(let j=0;j<CARDS.length&&options.length<4;j++){
    k=(k+223)%CARDS.length;
    const option=CARDS[k];
    if(option.pos!==card.pos||options.includes(option.word)||acceptedAnswer(option.word,card.word)||option.meaning===card.meaning)continue;
    if(j<250&&option.word.toLowerCase()[0]!==initial)continue;
    if(item.example.toLowerCase().includes(option.word.toLowerCase()))continue;
    options.push(option.word);
  }
  if(options.length<4)for(const o of CARDS){
    if(options.length===4)break;
    if(!options.includes(o.word)&&!acceptedAnswer(o.word,card.word))options.push(o.word);
  }
  return {id,base,card,alt,item,options:shufflePractice(options)};
}
function countTown(practice){
  let total=0,half=0,expert=0;
  for(const {id} of CARDS){
    const a=practice.scene?.[id],b=practice.listen?.[id];
    if(a?.passed&&b?.passed){total++;if((a.veteran||b.veteran)&&(a.reviewed||b.reviewed))expert++;}
    else if(a?.passed||b?.passed)half++;
  }
  return {total,half,expert};
}
function nextStudy(progress,now=Date.now()){
  const scored=CARDS.map(card=>{
    const a=progress.practice.scene?.[card.id],b=progress.practice.listen?.[card.id];
    const mode=a?.passed&&!b?.passed?"listen":b?.passed&&!a?.passed?"scene":
      a?.passed&&b?.passed&&b.dueAt<a.dueAt?"listen":"scene";
    const due=progress.practice[mode]?.[card.id]?.dueAt||0;
    const rank=!!a?.passed!==!!b?.passed?0:a?.passed&&b?.passed?(due<=now?1:5):progress.collection[card.id]?2:referenceIds.has(card.id)?3:4;
    return {card,mode,due,rank,alternate:false};
  });
  scored.sort((a,b)=>a.rank-b.rank||a.due-b.due||a.card.id-b.card.id);
  const mode=scored[0].mode;
  return {mode,queue:scored.filter(r=>r.mode===mode&&r.rank===scored[0].rank).slice(0,5)};
}
function printGlow(id,level){
  const stars=Array.from({length:level===5?16:7},(_,n)=>`<i style="left:${3+(id*43+n*37)%94}%;top:${3+(id*67+n*23)%89}%;animation-delay:-${(n*3+id)%17/5}s"></i>`).join("");
  return `<span class="star-dust" aria-hidden="true">${stars}</span>`;
}

