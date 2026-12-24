import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function session() {
  const scope = vm.createContext({});
  const run = code => vm.runInContext(code,scope);
  for (const file of ["cards","new-cards","beta-cards","expansion","season","spotlight","core","reading","voyage","rail","mail","lexicon","evidence","grading","collections","series","adventure"]) {
    run(readFileSync(new URL("../src/"+file+".js",import.meta.url),"utf8"));
  }
  run("const cards=new Map(CARDS.map(c=>[c.id,c])), state={collection:{},alternates:{}};");
  return run;
}

test("collection meter matches all 15 pools without duplicating variants",()=>{
  const run=session();
  assert.equal(run("groups.every.keys.length"),15);
  assert.ok(run("Object.values(series).every(p=>p.count===packStats(p).total && !packStats(p).complete)"));
  assert.equal(run("packStats(series.all,true).total"),414);
  run("for(const card of CARDS) state.collection[card.id]=1");
  assert.equal(run("packStats(series.all).owned"),6800);
  assert.equal(run("packStats(series.all,true).owned"),0);
  assert.ok(!run("packStats(series.meme).complete"));
  run("for(const id of Object.keys(alternatePrints)) state.alternates[id]=1");
  assert.ok(run("Object.values(series).every(p=>packStats(p).complete)"));
});
test("commemorative covers require a complete series and ignore invalid preferences",()=>{
  const run=session();
  assert.equal(run("backKey='future'; equippedBack()"),null);
  run("for(const id of printIndex.get(series.future).keys()) state.collection[id]=1");
  assert.ok(run("equippedBack()===series.future"));
  assert.equal(run("backKey='unknown'; equippedBack()"),null);
});
test("showcase restores only owned editions, removes duplicates, and stops at nine",()=>{
  const run=session();
  run("let raw; const localStorage={getItem:()=>raw}; state.collection[1]=1");
  assert.equal(run("raw='broken';readWall().length"),0);
  run("raw=JSON.stringify([null,{id:1,alt:false},{id:1,alt:false},{id:1,alt:true},{id:2,alt:false}])");
  assert.equal(run("readWall().length"),1);
  assert.equal(run("state.alternates[1]=1;readWall().length"),2);
  run("raw=JSON.stringify(CARDS.slice(0,15).map(({id})=>{state.collection[id]=1;return {id,alt:false}}))");
  assert.equal(run("readWall().length"),9);
});

test("a previously completed pack keeps its back while new profiles need the entire expanded pack",()=>{
  const run=session();
  run("for(const id of printIndex.get(series.focus).keys()) if(id<=2300) state.collection[id]=1");
  assert.equal(run("packStats(series.focus).owned"),528);
  assert.equal(run("packStats(series.focus).total"),1340);
  assert.equal(run("backKey='focus'; equippedBack()"),null);
  assert.equal(run("previousBacks({catalogSize:6800},state).includes('focus')"),false);
  run("state.earnedBacks=previousBacks({},state)");
  assert.equal(run("packStats(series.focus).complete"),false);
  assert.ok(run("equippedBack()===series.focus"));
  assert.ok(run("previousBacks({...state,catalogSize:6800},state).includes('focus')"));
  assert.equal(run("packStats(series.all).unlocked"),false);
  assert.equal(run("packStats(series.meme).unlocked"),false);
});

test("rail is highlighted with no saved preferences and unclassified packs use the full list",()=>{
  const run = session();
  assert.equal(run('packGroupFor("rail")'),"spotlight");
  assert.equal(run('packGroupFor("unknown")'),"every");
  assert.equal(run('Object.keys(series).every(k=>packGroupFor(k)!=="every")'),true);
});
