import { test } from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

const sources = ["cards","new-cards","beta-cards","expansion","season","spotlight","core","reading","voyage","rail","mail","lexicon","evidence","grading","collections","series","mastery","practice"]
  .map(file=>readFileSync(new URL("../src/"+file+".js",import.meta.url),"utf8")).join("\n");
function sandbox() {
  return runInNewContext(sources + `
    const state={practice:{},collection:{},alternates:{}};
    const dateFormat={format:String};
    function saveState(){}
    const restore = prev => state.practice=normalizePractice(prev);
    ({CARDS,alternatePrints,state,restore,wordMastery,printCard,contextItem,practicePrompt,sceneSentence,
      gradeEntry,recordPractice,practiceSchedule,practiceQueue,formHint});`);
}

test("each illustrated print uses its own example, sense, word form and illustration at all ranks",()=>{
  const a=sandbox();
  let total=0,forms=0;
  for(const base of a.CARDS) {
    for(const alt of a.alternatePrints[base.id] ? [false,true] : [false]) {
      const card=a.printCard(base,alt);
      const item=a.contextItem(card);
      const prompt=a.practicePrompt(card,"scene",alt,item);
      const path="card-"+String(card.id).padStart(2,"0")+(alt?"-alt":"")+".webp";
      assert.ok(prompt.includes(path),card.word);
      assert.ok(prompt.includes(card.meaning));
      assert.ok(prompt.includes(card.exampleZh));
      assert.equal(prompt.match(/class="practice-blank"/g)?.length,1,card.word);
      assert.equal(a.sceneSentence(item,true).replace(/<\/?mark>/g,""),card.example);
      assert.equal(a.gradeEntry(card,item,"scene",item.answer,false,false).correct,true);
      assert.equal(a.gradeEntry(card,item,"listen",card.word,false,false).correct,true);
      if(!alt && a.gradeEntry(card,item,"scene",card.word,false,false).retry) forms++;
      a.state.practice.scene = {[card.id]:{passed:true,reviewed:true}};
      a.state.practice.listen = {[card.id]:{passed:true}};
      assert.equal(a.wordMastery(card.id).level,4);
      assert.equal(a.contextItem(card).example,item.example);
      total++;
    }
  }
  assert.equal(total,7214);
  assert.equal(forms,419);
});

test("overload permits a single form retry, accepts overloaded, and showing the solution never scores",()=>{
  const a=sandbox(), c=a.CARDS.find(c=>c.id===449), item=a.contextItem(c);
  assert.equal(item.answer,"overloaded");
  const score=(answer,again=false,reveal=false)=>a.gradeEntry(c,item,"scene",answer,again,reveal);
  assert.equal(score("overload").retry,true);
  assert.equal(score("overload",true).retry,false);
  assert.equal(score("overload",true).correct,false);
  assert.equal(score("overloaded",true).status,"修正词形");
  assert.equal(score("overloaded",true,true).correct,false);
  assert.equal(score("overload",false,true).retry,false);
  assert.equal(score("overloading").correct,false);
  assert.match(a.formHint(c,item.answer),/过去分词/);
});

test("old progress is preserved, double reviews merge and the alternate mistake can be cleared once",()=>{
  const a=sandbox(), past=Date.now()-2*86400000;
  const passed={streak:1,passed:true,reviewed:false,dueAt:past,qualifyAt:past,needsPractice:false};
  const mistake={...passed,streak:0,needsPractice:true,alternate:true,dueAt:past+123};
  a.restore({recall:{319:passed,5:passed},context:{319:mistake,5:passed},listen:{5:{...passed,reviewed:true}}});
  assert.equal(a.wordMastery(319).level,3);
  assert.equal(a.wordMastery(5).level,4);
  const wrong=a.practiceSchedule("scene",Date.now(),"mistakes");
  assert.equal(wrong.due.length,1);
  assert.equal(wrong.due[0].id,319);
  assert.equal(a.state.practice.scene[319].dueAt,past);
  a.state.alternates[319]=1;
  assert.ok(a.practiceQueue(wrong,true)[0].alternate);
  a.recordPractice("scene",319,true,true);
  a.restore(a.state.practice);
  assert.equal(a.practiceSchedule("scene",Date.now(),"mistakes").due.length,0);
  assert.equal(a.state.practice.scene[319].needsPractice,false);
  assert.equal(a.wordMastery(319).level,3);
  a.recordPractice("listen",319,true);
  // The legacy error was corrected, not a successful spaced review.
  assert.equal(a.wordMastery(319).level,3);
  assert.ok(a.state.practice.scene[319].dueAt>Date.now()+86000000);
  a.state.practice.scene[319].dueAt=Date.now()-1;
  a.recordPractice("scene",319,true,true);
  assert.equal(a.wordMastery(319).level,4);
});

test("new grades require both practice modes and a spaced review for gold",()=>{
  const a=sandbox();
  assert.equal(a.wordMastery(449).level,1);
  a.recordPractice("scene",449,true);
  assert.equal(a.wordMastery(449).level,2);
  a.recordPractice("listen",449,true);
  assert.equal(a.wordMastery(449).level,3);
  a.recordPractice("scene",449,true);
  assert.equal(a.wordMastery(449).level,3);
  a.state.practice.scene[449].dueAt=Date.now()-1;
  a.state.practice.scene[449].qualifyAt=Date.now()-1;
  a.recordPractice("scene",449,true);
  assert.equal(a.wordMastery(449).level,4);
});
