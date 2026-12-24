import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const files=['cards','new-cards','beta-cards','expansion','season','spotlight','core','reading','voyage','rail','mail','lexicon','evidence','grading','collections','series','mastery','practice','adventure','study-notes'];
const {CARDS,alternatePrints,matchesStudyWord,studyNotes,printCard,contextItem,classifySenses,lexicon,previousBacks,packStats,series,state} =
  runInNewContext(files.map(file=>readFileSync(new URL('../src/'+file+'.js',import.meta.url),'utf8')).join('\n')+`
    const cards=new Map(CARDS.map(c=>[c.id,c])),state={collection:{},alternates:{},practice:{}};
    function accentPicker(){return "";}
    ({CARDS,alternatePrints,matchesStudyWord,studyNotes,printCard,contextItem,classifySenses,lexicon,previousBacks,packStats,series,state})
  `);
const word=w=>CARDS.find(c=>c.word===w);
test('every edition has one illustrated meaning, its own example, translation, audio and collocation',()=>{
  let count=0;
  assert.equal(new Set(CARDS.map(c=>c.word.toLowerCase())).size,6800);
  for(const base of CARDS) for(const alt of alternatePrints[base.id]?[false,true]:[false]){
    const c=printCard(base,alt), item=contextItem(c);
    const html=studyNotes(c,alt,false);
    assert.ok(c.meaning && c.ipa && c.phrase && c.phraseZh && c.example && c.exampleZh,c.word);
    assert.ok(lexicon[c.id][0][c.pos],c.word);
    assert.equal(html.match(/class="sense-flag"/g)?.length,1,c.word);
    assert.ok(html.includes('<strong>'+c.meaning+'</strong>'),c.word);
    assert.equal(html.match(/<mark>/g)?.length,1,c.word);
    assert.equal(html.match(/<mark>(.*?)<\/mark>/)[1].toLowerCase(),item.answer.toLowerCase(),c.word);
    assert.ok(html.includes('data-audio="'+item.audio+'"'),c.word);
    assert.ok(html.includes(c.exampleZh)&&html.includes(c.phraseZh)&&html.includes(c.phrase),c.word);
    assert.doesNotMatch(html,/undefined|\[object Object\]/,c.word);
    count++;
  }
  assert.equal(count,7214);
});
test('clasp has the correct verb, noun contrast, inflected form and no duplicate primary gloss',()=>{
  const c=word('clasp'), html=studyNotes(c,false,false);
  assert.match(html,/<strong>紧握；握住<\/strong>/);
  assert.match(html,/<mark>clasped<\/mark>/);
  for (const s of ['搭扣','扣环','a necklace clasp','clasping','隐藏译文','词形变化']) assert.ok(html.includes(s));
  assert.ok(!classifySenses(c).some(([k,v])=>k==='v.'&&v.includes('紧握')));
  assert.ok(classifySenses(c).some(([k,v])=>k==='n.'&&v.includes('紧握')));
  assert.ok(classifySenses(word('virus')).some(([,v])=>v.some(t=>t.startsWith('病毒'))));
});
test('bank highlights the other sense and plays the alternate example when its edition changes',()=>{
  const c=word('bank'),a=studyNotes(c,false,false),b=studyNotes(printCard(c,true),true,false);
  assert.match(a,/<strong>把钱存入银行<\/strong>/);
  assert.match(a,/data-audio="example"/);
  assert.match(b,/<strong>河岸<\/strong>/);
  assert.match(b,/data-audio="sense"/);
  assert.doesNotMatch(b,/that check/);
  for (const h of [a,b]) for (const s of ['把钱存入银行','河岸','bank a check','river bank']) assert.ok(h.includes(s));
});
test('3300 word saves retain completed covers and report the actual expanded collection size',()=>{
  assert.equal(previousBacks({catalogSize:3300},state).length,0);
  for(const c of CARDS) if(c.id<=3300) state.collection[c.id]=1;
  for(const id of Object.keys(alternatePrints)) if(+id<=3300) state.alternates[id]=1;
  assert.equal(previousBacks({catalogSize:3300},state).length,Object.keys(series).length-3);
  assert.equal(previousBacks({catalogSize:6800},state).length,0);
  assert.equal(packStats(series.all).owned,3300);
  assert.equal(packStats(series.all).total,6800);
  assert.equal(packStats(series.all).complete,false);
});
test('album search finds verb forms, secondary glosses, contrast phrases and alternate editions',()=>{
  for(const q of ['clasped','扣环','项链搭扣','necklace clasp']) assert.ok(matchesStudyWord(word('clasp'),q));
  assert.ok(matchesStudyWord(word('bank'),'river bank'));
  assert.ok(!matchesStudyWord(word('clasp'),'river bank'));
});
