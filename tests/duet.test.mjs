import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import vm from "node:vm";
const dist=new URL("../dist/",import.meta.url);
const file=name=>readFileSync(new URL('../src/'+name+'.js',dist),"utf8");
const scripts=["cards","new-cards","beta-cards","expansion","season","spotlight","core","reading","voyage","rail","mail","lexicon","evidence","grading","collections","series","mastery","practice","adventure","atlas","study-notes"];
const api=vm.runInNewContext(scripts.map(file).join("\n")+"\n"+file("duet").split("\nsetupDuet();")[0]+`
function accentPicker(){return "";}
const state={practice:{},collection:{},alternates:{}};
const cards=new Map(CARDS.map(c=>[c.id,c]));
({CARDS,duetCards,duetQuestions,duetHistory,duelPanel,sideKey,printCard,contextItem,series,practiceSchedule,previousBacks,state,alternatePrints,practicePrompt,studyNotes})`);
test("Star Railway only contains the new thousand and keeps due and unseen pools separate",()=>{
 const {series,practiceSchedule,state}=api;
 assert.equal(series.rail.count,1000);
 for (const mode of ["listen","scene"]) {
   state.practice[mode]={2000:{dueAt:1},5001:{dueAt:7},6000:{dueAt:15}};
   const {due,unseen,future}=practiceSchedule(mode,12,"rail");
   assert.equal(unseen.length,998);
   assert.equal(due[0].id,5001);
   assert.equal(future[0].id,6000);
   assert.ok([...unseen,...due,...future].every(c=>series.rail.includes(c)&&c.id>5000));
 }
});
test("before the rail expansion, none of the new editions were needed to unlock prior packs",()=>{
 const full={collection:{},alternates:{}};
 for(const card of api.CARDS.slice(0,5000))full.collection[card.id]=1;
 for(const [id,edition] of Object.entries(api.alternatePrints))if(!edition.debut)full.alternates[id]=1;
 const earned=api.previousBacks({catalogSize:5000},full);
 assert.equal(earned.length,13);
 assert.ok(!earned.includes("rail"));
 assert.ok(earned.includes("noun")&&earned.includes("verb")&&earned.includes("voyage"));
 delete full.collection[4999];
 assert.ok(!api.previousBacks({catalogSize:5000},full).includes("voyage"));
});
test("all 233 pairs have distinct meanings and render both illustrated sentences with matching audio",()=>{
 assert.equal(api.duetCards.length,233);
 for(const c of api.duetCards){
   const other=api.printCard(c,true);
   assert.notEqual(c.meaning,other.meaning,c.word);
   for(const isAlt of [false,true]){
     const printed=api.printCard(c,isAlt), context=api.contextItem(printed);
     const html=api.duelPanel(c,isAlt);
     assert.ok(html.includes(isAlt?"-alt.webp":".webp"));
     assert.ok(html.includes(printed.exampleZh)&&html.includes(printed.meaning)&&html.includes("<mark>"),c.word);
     assert.ok(html.includes('data-audio="'+context.audio+'"'));
   }
 }
 const permit=api.CARDS.find(c=>c.word==="permit");
 assert.match(api.duelPanel(permit,true),/pəˈmɪt/);
 assert.match(api.practicePrompt(api.printCard(permit,true),"listen",true),/data-edition="1"/);
 for(const lang of ["gb","us"]) for(const id of [4359,2440])assert.ok(statSync(new URL("assets/audio/"+lang+"/"+id+"-alternate.mp3",dist)).size>900);
});
test("five distinct prompts prioritize wrong answers, then unseen senses, and never award collection progress",()=>{
 const {duetQuestions,duetHistory,state,sideKey,duetCards}=api;
 const saved=JSON.stringify(state);
 const history=duetHistory({"bad":1,"1-0":{ok:false,time:5},"13-1":{ok:true,time:12},"13-0":{ok:"bad",time:4}});
 assert.equal(Object.keys(history).length,2);
 const batch=duetQuestions(history,()=>0.25);
 assert.equal(new Set(batch.map(q=>q.base.id)).size,5);
 assert.equal(batch[0].base.id,1);
 assert.ok(!batch[0].alt);
 for(const c of duetCards)for(const alt of [true,false]) history[sideKey(c,alt)]={ok:true,time:20};
 delete history["1529-1"];
 assert.equal(duetQuestions(history)[0].base.id,1529);
 assert.equal(duetQuestions(history)[0].alt,true);
 assert.equal(JSON.stringify(state),saved);
});
