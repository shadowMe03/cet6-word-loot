import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const src = file => readFileSync(new URL("../src/" + file + ".js", import.meta.url),"utf8");
const names = ["cards","new-cards","beta-cards","expansion","season","spotlight","core","reading","voyage","rail","mail","lexicon","evidence","grading","collections","series","mastery","practice","adventure","atlas","study-notes"];
const app = src("app");
const run = vm.createContext({});
const data = names.map(src).join("\n");
const {CARDS,alternatePrints,series,normalizeState,practiceSchedule,state,acceptedAnswer,studyNotes,matchesStudyWord} =
 vm.runInContext(data+'\nconst cards=new Map(CARDS.map(c=>[c.id,c])),maxHistory=20; function accentPicker(){return "";}\n' +
  app.slice(app.indexOf("function emptyState("),app.indexOf("function saveState("))+
  '\nconst state=emptyState(); ({CARDS,alternatePrints,series,normalizeState,practiceSchedule,state,acceptedAnswer,studyNotes,matchesStudyWord})',run);

test("reading pack is exactly the new thousand, with matching scene and listening scopes",()=>{
 const p=series.voyage;
 const ids=new Set(p.pools.flatMap(pool=>pool.entries.map(e=>e.card.id)));
 assert.equal(ids.size,1000);
 for(let i=4001;i<=5000;i++) assert.ok(ids.has(i));
 for(const pool of p.pools) {
   const weights=new Map();
   for(const {card,share} of pool.entries) weights.set(card.id,(weights.get(card.id) || 0)+share);
   assert.equal(pool.rate,weights.size);
   for(const weight of weights.values()) assert.equal(weight,1);
 }
 for(const mode of ["scene","listen"]){
   state.practice[mode]={1:{dueAt:1},4001:{dueAt:2},5000:{dueAt:12}};
   const {due,unseen,future}=practiceSchedule(mode,5,"voyage");
   assert.deepEqual(Array.from(due,c=>c.id),[4001]);
   assert.deepEqual(Array.from(future,c=>c.id),[5000]);
   assert.equal(unseen.length,998);
   assert.ok(unseen.every(c=>ids.has(c.id)));
 }
});
test("upgrading the 4000-word release keeps cards, favorites, reviews, pending pulls and earned covers",()=>{
 const collection=Object.fromEntries(CARDS.filter(c=>c.id<=4000).map(c=>[c.id,1]));
 const alternates=Object.fromEntries(Object.keys(alternatePrints).filter(id=>!alternatePrints[id].debut).map(id=>[id,1]));
 collection[4000]=7;
 const saved={catalogSize:4000,collection,alternates,favorites:[4000,484],practice:{scene:{484:{dueAt:222,streak:2,passed:true}}},
  history:[{id:7,theme:"focus",date:"2026-12-12",pulls:[{cardId:484},{cardId:4000}]}],pending:{id:7,visible:1}};
 const upgraded=normalizeState(saved);
 assert.equal(upgraded.catalogSize,6800);
 assert.equal(Object.keys(upgraded.collection).length,4000);
 assert.equal(upgraded.collection[4000],7);
 assert.deepEqual([...upgraded.favorites],[4000,484]);
 assert.equal(upgraded.practice.scene[484].dueAt,222);
 assert.equal(upgraded.pending.visible,1);
 assert.equal(upgraded.history[0].pulls[1].cardId,4000);
 assert.equal(upgraded.earnedBacks.length,12);
 assert.ok(!upgraded.earnedBacks.includes("voyage"));
 assert.equal(normalizeState(upgraded).earnedBacks.length,12);
 delete saved.collection[4000];
 assert.ok(!normalizeState(saved).earnedBacks.includes("all"));
});
test("common British spellings work both ways and contrast phrases and irregular forms are searchable",()=>{
 for(const [a,b] of [["sceptical","skeptical"],["rigour","rigor"],["enrolment","enrollment"],["counsellor","counselor"],["analyse","analyze"],["analysing","analyzing"],["catalogued","cataloged"],["specialised","specialized"]]){
   assert.ok(acceptedAnswer(a,b));
   assert.ok(acceptedAnswer(b,a));
 }
 assert.ok(!acceptedAnswer("permit","permission"));
 const word=w=>CARDS.find(c=>c.word===w);
 assert.ok(matchesStudyWord(word("skeptical"),"sceptical"));
 assert.ok(studyNotes(word("skeptical"),false,false).includes("sceptical"));
 assert.ok(matchesStudyWord(word("analysis"),"analyses"));
 assert.ok(matchesStudyWord(word("means"),"量入为出"));
 assert.ok(matchesStudyWord(word("permit"),"停车许可证"));
 const html=studyNotes(word("permit"),false,false);
 for(const s of ["本图义","许可证","允许","weather permitting","/pəˈmɪt/"]) assert.ok(html.includes(s));
});
