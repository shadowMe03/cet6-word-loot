import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import vm from "node:vm";
const read=name=>readFileSync(new URL("../src/"+name,import.meta.url),"utf8");
const app=read("app.js"),sc=read("js-order.txt").trim().split(/\s+/);
const context=vm.createContext({});
const run=expr=>vm.runInContext(expr,context);
run([...sc.slice(0,sc.indexOf("app.js")).map(read),
"const cards=new Map(CARDS.map(c=>[c.id,c])),maxHistory=60,storageKey='study'; function saveState(){}",
app.slice(app.indexOf("function emptyState()"),app.indexOf("function saveState()")),
"const state=emptyState();",
read("duet.js").split("\nsetupDuet();")[0],read("postcards.js").split("\nsetupPost();")[0],
read("contrasts.js"),read("exhibits.js"),read("harbor.js"),read("backup.js").split("\nsetupBackup();")[0],
read("profile.js").split("\nconst knownAwards")[0]].join("\n;\n"));
const {cleanLog,logPractice,reportRange,studyTimeline,studyAwards,drillItems,countTown,normalizeState,serializeProgress,validateSnapshot,freshHarbor,localDay}=run("({cleanLog,logPractice,reportRange,studyTimeline,studyAwards,drillItems,countTown,normalizeState,serializeProgress,validateSnapshot,freshHarbor,localDay})");
const day=localDay();
test("calendar deduplicates activities, retains yesterday's chain and remembers best after a break",()=>{
  const log=cleanLog();
  log.days[day-2]=[1,1,0,0,0,0,0,0];
  const extra={[day-3]:1,[day-2]:2,[day-1]:1,[day+1]:10};
  const a=studyTimeline(log,extra,day);
  assert.equal(a.days.length,3);assert.equal(a.run,3);
  delete extra[day+1];
  const b=studyTimeline(log,extra,day+1);
  assert.equal(b.run,0);assert.equal(b.best,3);
  assert.equal(studyTimeline(log,{...extra,[day+1]:1},day+1).run,1);
});
test("first response, form correction, wrong answers, pre-due repetitions and actual reviews stay separate",()=>{
  const l=cleanLog();
  const item={passed:true,streak:1,qualifyAt:5000,dueAt:6000};
  const p={scene:{1:item},listen:{}};
  logPractice(l,p,"scene",1,true,false,day-7,4999);
  logPractice(l,p,"scene",1,true,false,day-1,5001);
  logPractice(l,p,"listen",1,true,true,day,6000);
  logPractice(l,p,"scene",1,false,false,day,6001);
  item.streak=0;item.needsPractice=true;
  logPractice(l,p,"scene",1,true,false,day,900000);
  const r=reportRange(l,day-6,day);
  assert.equal(r.total,4);assert.equal(r.right,2);
  assert.equal(r.gained,1);assert.equal(l.errors[1][0],1);
  assert.deepEqual([...r.a],[3,2,1,0,1,0,1,1]);
  assert.equal(reportRange(l,day,day).total,3);
});
test("legacy progress awards existing achievements but cannot invent sessions",()=>{
  const s=normalizeState({collection:{1:1},practice:{scene:{1:{dueAt:777,passed:true}},listen:{1:{dueAt:777,passed:true}}}});
  const line=studyTimeline(s.stats,{},day);
  assert.equal(line.days.length,0);
  const awards=studyAwards(s,freshHarbor(),{stamps:[]},countTown(s.practice),line,reportRange(s.stats,0,day));
  assert.equal(awards.length,40);
  assert.equal(awards.filter(m=>m.earned).length,2);
  assert.equal(new Set(awards.map(m=>m.id)).size,40);
  for(const m of awards)assert.ok(statSync(new URL("../dist/assets/"+(m.id>36?"fable-"+[1,4,8,12][m.id-37]:"exhibit-"+m.id)+".webp",import.meta.url)).size);
});
test("wrong drills prefer recurring misses per mode, preserving edition and due time",()=>{
 const s=normalizeState({});
 s.practice.scene={1:{dueAt:2,needsPractice:true},2:{dueAt:7,needsPractice:true,alternate:true}};
 s.practice.listen={1:{dueAt:1,needsPractice:false}};
 s.stats.errors={1:[1,9],2:[3,0]};
 const w=drillItems(s,"wrong",3);
 assert.equal(w.length,2);assert.equal(w[0].card.id,2);assert.equal(w[0].alternate,true);
 const d=drillItems(s,"due",3);
 assert.equal(d.length,2);assert.equal(d[0].mode,"listen");
});
test("validated backup preserves new records, daily activity and equipped title through compact storage",()=>{
 const s=normalizeState({collection:{1:1},stats:{days:{[day]:[3,1,2,1,1,1,1,1]},errors:{1:[1,1]},title:1}});
 const restored=validateSnapshot({format:"wordloot-study-1",progress:s,mail:{},harbor:{active:{[day]:2}}});
 assert.equal(JSON.stringify(normalizeState(JSON.parse(restored.result[0][1])).stats),JSON.stringify(s.stats));
 assert.equal(JSON.parse(restored.result[1][1]).active[day],2);
 assert.equal(normalizeState(JSON.parse(serializeProgress(s))).stats.title,1);
 const dirty=cleanLog({days:{test:[4,1],[day]:[1,999,0,5,20,99,8,10]},title:"<bad>",errors:{999999:[1,2],foo:[],1:"no"}});
 assert.equal(dirty.title,0);assert.equal(Object.keys(dirty.errors).length,0);
 assert.deepEqual([...dirty.days[day]],[1,1,0,0,1,1,1,0]);
});

test("all story prompts are linked to unique real cards and both pronunciations",()=>{
 const {seaTale,fableItem,wordLookup}=run("({seaTale,fableItem,wordLookup})");
 assert.equal(seaTale.length,12);
 const words=new Set();
 for(let i=0;i<36;i++){
   const q=fableItem(i);
   assert.equal(q.line.split("___").length,2);
   assert.ok(q.zh&&q.sense&&q.phrase);
   assert.equal(new Set(q.choices).size,3);
   assert.equal(q.base.word.toLowerCase(),q.word);
   assert.ok(q.choices.every(w=>wordLookup.has(w)));
   assert.ok(!q.line.toLowerCase().split(/[^a-z]+/).includes(q.word));
   words.add(q.word);
   for(const lang of ["us","gb"])assert.ok(statSync(new URL("../dist/assets/audio/"+lang+"/"+q.base.id+"-word.mp3",import.meta.url)).size);
   assert.ok(statSync(new URL("../dist/assets/fable-"+(Math.floor(i/3)+1)+".webp",import.meta.url)).size);
 }
 assert.equal(words.size,36);
});
test("serial supports retry, save and resume, replay, and spelling every chapter with no skips or duplicates",()=>{
 const {fableItem,enterAnswer,restoreFable}=run("({fableItem,enterAnswer,restoreFable})");
 let f=restoreFable();
 assert.equal(f.done,0);
 for(let i=0;i<36;i++){
   const q=fableItem(i);
   assert.equal(enterAnswer(f,i+1,q.word,false),false);
   assert.equal(enterAnswer(f,i,q.choices[2],false),false);
   assert.equal(f.done,i);
   assert.equal(enterAnswer(f,i,q.word,false),true);
   f=restoreFable(JSON.parse(JSON.stringify(f)));
   assert.equal(f.done,i+1);
 }
 assert.equal(f.ink.length,0);
 for(let i=35;i>=0;i--){
   assert.equal(enterAnswer(f,i,fableItem(i).word.toUpperCase(),true),true);
   assert.equal(enterAnswer(f,i,fableItem(i).word,true),true);
 }
 assert.equal(f.ink.length,36);assert.equal(f.done,36);
 assert.equal(enterAnswer(f,36,"end",true),false);
});
test("room choices, story and ink survive backups; hidden kits and invalid ids do not",()=>{
 const raw={done:12,ink:[-1,1,1,2,11,12,15,"x"],kit:2,album:4,cat:5,spell:true};
 const data=validateSnapshot({format:"wordloot-study-1",progress:normalizeState({}),mail:{},harbor:{fable:raw}});
 const restored=freshHarbor(JSON.parse(data.result[1][1])).fable;
 assert.deepEqual({...restored,ink:[...restored.ink]},{...raw,ink:[1,2,11]});
 const bad=freshHarbor({fable:{...raw,cat:-1,album:5,kit:5}});
 assert.equal(bad.fable.kit,0);assert.equal(bad.fable.album,0);assert.equal(bad.fable.cat,0);
});
test("forty distinct achievements, permanent daily lights, story/challenge counts and longest chains",()=>{
 const s=normalizeState({}),p=freshHarbor({active:{[day-3]:5,[day-2]:4,[day-1]:1},fable:{done:36,ink:Array.from({length:36},(_,i)=>i)}});
 const awards=studyAwards(s,p,{stamps:[]},countTown(s.practice),studyTimeline(s.stats,p.active,day),reportRange(s.stats,0,day));
 assert.equal(new Set(awards.map(m=>m.name)).size,40);
 for(const id of [37,38,39,40,4,5,6,7,9])assert.ok(awards.find(a=>a.id===id).earned);
 assert.equal(awards.find(a=>a.id===10).n,1);
 assert.ok(run("contrasts.length")*2>=50);
});
test("telescope maps completed words only and orders by second skill",()=>{
 const mySky=run(read("coast.js").split("function setupCoast")[0]+";mySky");
 const word=n=>({passed:true,qualifyAt:n});
 const list=mySky({scene:{1:word(3),2:word(5),3:word(4)},listen:{1:word(10),2:word(3),4:word(1)}});
 assert.deepEqual(Array.from(list,v=>v.id),[2,1]);
});

test("refresh restores the next question, previous misses and edition without replaying a score",()=>{
  run(`const sessionStorage=new Map(); sessionStorage.getItem=sessionStorage.get;sessionStorage.setItem=sessionStorage.set;sessionStorage.removeItem=sessionStorage.delete;
  const testGroup={queue:[{card:cards.get(1),alternate:true},{card:cards.get(2),alternate:false}],outcomes:[{status:"已看答案"}],answered:true};
  rememberGroup(testGroup)`);
  const group=run("restoreGroup()");
  assert.equal(group.index,1);assert.equal(group.correct,0);
  assert.equal(group.misses[0].alternate,true);assert.equal(group.queue[1].card.id,2);
  assert.equal(group.outcomes[0].expected,run("contextItem(printCard(cards.get(1),true)).answer"));
  run('testGroup.outcomes.push({status:"答对"});rememberGroup(testGroup)');
  assert.equal(run("restoreGroup()"),undefined);
  run('sessionStorage.setItem(bookmarkKey,"broken")');
  assert.equal(run("restoreGroup()"),undefined);
});
test("reject damaged collection or practice records, accept old and compact backups",()=>{
  const progress=normalizeState({collection:{1:2},practice:{listen:{1:{dueAt:3,passed:true,streak:1}}}});
  const check=p=>validateSnapshot({format:"wordloot-study-1",progress:p,mail:{},harbor:{}});
  const packed=JSON.parse(serializeProgress(progress));
  assert.equal(check(packed).reviews,1);
  assert.equal(check(progress).count,1);
  for(const patch of [{collection:{1:0}},{collection:{99999:1}},{practice:{listen:[]}},
     {practice:{listen:{1:[3,4,1]}}},{practice:{listen:{1:[3,4,1,32]}}},{compact:99}])
     assert.throws(()=>check({...packed,...patch}));
});
test("accept full-width input, reject incorrect inflections, distinguish homophones",()=>{
  assert.ok(run('acceptedAnswer("　ＰＥＡＣＥ　","peace")'));
  assert.ok(!run('acceptedAnswer("fulfiled","fulfilled")'));
  assert.ok(!run('acceptedAnswer("enroling","enrolling")'));
  for(const w of ["principal","principle","desert","dessert"])
    assert.ok(run(`listeningClue(CARDS.find(c=>c.word==="${w}"))`));
});
test("no English example crosses word boundaries, including alternate art",()=>{
 const examples=run('CARDS.flatMap(c=>(alternatePrints[c.id]?[false,true]:[false]).map(alt=>[c.id,printCard(c,alt).example]))');
 assert.equal(examples.length,7214);
 const owner=new Map();
 for(const [id,line] of examples){
   const key=line.trim().toLowerCase();
   assert.equal(owner.get(key)??id,id,line);
   owner.set(key,id);
 }
 assert.equal(owner.size,6800+233);
});
