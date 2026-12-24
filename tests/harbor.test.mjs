import {test} from 'node:test';
import {readFileSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const r=f=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
const sc=r("js-order.txt").trim().split(/\s+/), app=r('app.js'),v=vm.createContext({});
const run=expr=>vm.runInContext(expr,v);
run([...sc.slice(0,sc.indexOf('app.js')).map(r),
"const cards=new Map(CARDS.map(c=>[c.id,c])),maxHistory=60,storageKey='study'; function saveState(){}",
app.slice(app.indexOf('function emptyState()'),app.indexOf('function saveState()')),
"const state=emptyState();",
r("duet.js").split("\nsetupDuet();")[0],r("postcards.js").split("\nsetupPost();")[0],
r("contrasts.js"),r("exhibits.js"),r("harbor.js"),r("backup.js").split("\nsetupBackup();")[0]].join("\n;\n"));
const api=run("({CARDS,alternatePrints,cards,localDay,freshHarbor,writeLetter,answerLetter,waitingLetters,stampDay,tourWords,plate,dailyQuestion,contrasts,pairClue,pairQueue,recallPrompt,state,nextStudy,wordMastery,recordPractice,normalizeState,serializeProgress,validateSnapshot,applySnapshot,countTown})");
test("the daily route covers all 6800 words in 1360 completed challenges without repeats",()=>{
 const seen=new Set();
 const b=api.freshHarbor(null,1);
 for(let i=0;i<1360;i++){
  const day=i*3+1;
  const group=api.tourWords(i);
  assert.equal(group.length,5);
  group.forEach((id,k)=>{
   assert.ok(api.stampDay(b,i,k,day));
   assert.equal(api.stampDay(b,i,k,day),false);
   assert.ok(!seen.has(id));seen.add(id);
   const q=api.dailyQuestion(id,i);
   assert.equal(new Set(q.options).size,4);
   assert.ok(q.options.includes(q.card.word));
  });
  assert.equal(b.completed,i+1);
  assert.equal(api.stampDay(b,i+1,0,day),false);
 }
 assert.equal(seen.size,6800);
 assert.notDeepEqual(api.tourWords(1360),api.tourWords(0));
});
test("36 illustrated stories and all subsequent exhibition titles have actual files",()=>{
 const sources=new Set();
 for(let i=0;i<6836;i++){
  const p=api.plate(i);
  assert.ok(p.title&&p.id&&p.en&&p.zh&&p.sense,p.title);
  assert.ok(!sources.has(p.src),p.src);sources.add(p.src);
  assert.ok(statSync(new URL('../dist/'+p.src,import.meta.url)).size>200);
 }
});
test("next day letters preserve their original date, are unique, and cannot earn a same-day stamp",()=>{
 let b=api.freshHarbor(null,30);
 api.writeLetter(b,1,false,30);api.writeLetter(b,1,true,30);
 api.answerLetter(b,1,30);
 assert.equal(api.waitingLetters(b,30).length,0);
 assert.equal(api.waitingLetters(b,31).length,1);
 b=api.freshHarbor(JSON.parse(JSON.stringify(b)),50);
 api.writeLetter(b,1,false,50);api.answerLetter(b,1,50);
 api.writeLetter(b,1,true,50);
 assert.equal(b.gold[1],50);
 assert.equal(api.waitingLetters(b,51).length,0);
 api.writeLetter(b,1,true,51);assert.equal(api.waitingLetters(b,52).length,1);
});
test("all headwords and their editions have a real recall gap with the opposite sense where available",()=>{
 for(const c of api.CARDS)for(const a of api.alternatePrints[c.id]?[true,false]:[false]){
   const q=api.recallPrompt(c,a);
   assert.equal(q.line.split("___").length,2,c.word);
   assert.ok(q.zh&&q.line.replace("___","").trim(),c.word);
   if(api.alternatePrints[c.id]?.sense)assert.notEqual(q.side,a);
 }
});
test("all contrast pairs support both directions, miss priority and no double appearance",()=>{
 const b=api.freshHarbor(null);
 const seen=new Set();
 for(let i=0;i<360;i++){
  const clue=api.pairClue(i);
  assert.equal(clue.line.split("___").length,2);
  assert.notEqual(clue.word,clue.other);
  assert.ok(clue.zh&&clue.sense&&clue.tip);
  seen.add(clue.line);
 }
 assert.equal(seen.size,360);
 b.pairs={2:99,3:-100,0:-114};
 const q=api.pairQueue(b);
 assert.equal(q[0],3);assert.equal(q[1],0);
 assert.equal(new Set(q.map(k=>k>>1)).size,5);
 assert.equal(api.pairQueue(b,true).length,2);
});
test("two skills build the town, early practice does not unlock a fifth rank and the unlock persists",()=>{
 const study=api.state.practice;
 api.recordPractice('scene',1,true);assert.equal(api.countTown(study).half,1);
 assert.equal(api.nextStudy(api.state).mode,"listen");
 api.recordPractice('listen',1,true);
 assert.equal(api.countTown(study).total,1);
 api.recordPractice('listen',1,true);assert.equal(study.listen[1].streak,1);
 study.listen[1].qualifyAt=Date.now()-8*86400000;
 for(let i=0;i<3;i++){study.listen[1].dueAt=1;api.recordPractice("listen",1,true)}
 assert.equal(api.wordMastery(1).level,5);
 api.recordPractice("listen",1,false);
 assert.equal(api.wordMastery(1).level,5);
 const restored=api.normalizeState(JSON.parse(api.serializeProgress(api.state)));
 assert.ok(restored.practice.listen[1].veteran&&restored.practice.listen[1].needsPractice);
});
test("full practice ledger fits, import validates the file and rolls back a failed write",()=>{
 const p=api.normalizeState({});
 for(const c of api.CARDS)for(const mode of ["listen","scene"])p.practice[mode][c.id]={dueAt:1800000000000,qualifyAt:1799999999999,passed:true,reviewed:true,veteran:true,streak:4};
 assert.ok(api.serializeProgress(p).length<1000000);
 assert.throws(()=>api.validateSnapshot({}));
 const clean=api.validateSnapshot({format:"wordloot-study-1",progress:p,mail:{},harbor:{}});
 assert.equal(clean.total,6800);
 assert.equal(api.countTown(api.normalizeState(JSON.parse(clean.result[0][1])).practice).total,6800);
 const map=new Map([["a","before"]]);
 const store={getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(k==="b")throw Error();map.set(k,v)},removeItem:k=>map.delete(k)};
 assert.throws(()=>api.applySnapshot(store,[["a","new data"],["b","bad"]]));
 assert.equal(map.get("a"),"before");
});


test("learning relay carries forward only correct words that lack the other skill, keeping the original edition",()=>{
 const pick=run("crossPractice");
 const session={queue:[{card:api.CARDS[0],alternate:true},{card:api.CARDS[1]},{card:api.CARDS[2]}],outcomes:[{correct:true},{correct:false},{correct:true}]};
 const first=pick(session,"scene",{listen:{3:{passed:true}}});
 assert.equal(first.mode,"listen");assert.equal(first.queue.length,1);
 assert.ok(first.queue[0].alternate);
 const second=pick(session,"listen",{scene:{1:{passed:true},3:{passed:true}}});
 assert.equal(second.mode,"scene");assert.equal(second.queue.length,0);
});
test("daily exercise can pause across midnight and wrong answers do not unlock the day's picture",()=>{
 let b=api.freshHarbor(null,15);
 for(let i=0;i<4;i++)api.stampDay(b,0,i,15);
 b=api.freshHarbor(JSON.parse(JSON.stringify(b)),17);
 assert.equal(b.step,4);assert.equal(b.completed,0);
 assert.ok(api.stampDay(b,0,4,17));
 assert.equal(b.last,17);assert.equal(b.completed,1);
 assert.ok(!api.stampDay(b,1,0,17));
 assert.ok(api.stampDay(b,1,0,18));
});
test("100 new alternate scenes have fresh local clips for both English accents",()=>{
 const records=Object.entries(api.alternatePrints).filter(([id,a])=>a.debut===6801);
 assert.equal(records.length,100);
 for(const [id,a]of records)for(const accent of ["us","gb"]){
  assert.ok(statSync(new URL("../dist/assets/audio/"+accent+"/"+id+"-sense.mp3",import.meta.url)).size>1000);
  assert.equal(a.sense.answer,api.cards.get(+id).word);
 }
});
