import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';

const script = n => readFileSync(new URL('../src/'+n+'.js',import.meta.url),'utf8');
const data = ['cards','new-cards','beta-cards','expansion','season','spotlight','core','reading','voyage','rail','mail','lexicon','evidence','grading', 'collections','series','practice'].map(script).join('\n');
const run=vm.createContext({URL});
vm.runInContext(data+'\nconst state={practice:{}};\n'+script('match').split('\ninitMatch();')[0],run);
const api=vm.runInContext('({ CARDS, gradeWord, series, matchingGroup, matchBoard, pickTile, practiceSchedule })',run);
test('sample coverage, high-frequency scope, difficulty and short word penalties',()=>{
  const {CARDS,gradeWord,series,practiceSchedule}=api;
  assert.equal(CARDS.filter(c=>c.rating.hits!==null).length,4000);
  assert.equal(CARDS.filter(c=>c.rating.level).length,5269);
  const high=practiceSchedule('recall',Date.now(),'frequent').unseen;
  assert.ok(high.length>100 && high.every(c=>c.rating.hits>=5 && c.rating.months>=3));
  for(const p of Object.values(series)) assert.equal(p.pools.length,4);
  const tier=(word,hits,months,level)=>gradeWord(word,[hits,months,level]).tier;
  assert.equal(tier('longterm',12,6,'C1'),'SSR');
  assert.notEqual(tier('longterm',1,1,'C1'),'SSR');
  assert.notEqual(tier('short',12,6,'C1'),'SSR');
  assert.notEqual(tier('longterm',12,6,'A1'),'SSR');
  console.log('High frequency:',high.length,'tiers:',Object.fromEntries(['C','R','SR','SSR'].map(k=>[k,CARDS.filter(c=>c.tier===k).length])));
});
test('match prevents duplicate hints, retains mixed pairs, supports either order and replay',()=>{
  const {CARDS,matchingGroup,matchBoard,pickTile}=api;
  const queue=CARDS.slice(0,6).map(card=>({card,alternate:false}));
  const group=matchingGroup([queue[0],...queue]);
  assert.equal(group.length,5);
  const board=matchBoard(group);
  const [a,b]=group.map(c=>c.card.id);
  pickTile(board,'meaning',b);
  assert.equal(pickTile(board,'word',a),false);
  assert.equal(board.errors,1);
  assert.deepEqual([...board.misses],[a,b]);
  for(const {card} of group){
    pickTile(board,'word',card.id);
    assert.equal(pickTile(board,'meaning',card.id),true);
  }
  assert.equal(board.solved.size,5);
  assert.equal(matchBoard(group).solved.size,0);
});
test('flip speaks US once per new card, respects off and preserves manual British preference',()=>{
  const app=script('app');
  const fn=(start,end)=>app.slice(app.indexOf('function '+start+'('),app.indexOf(end,app.indexOf('function '+start+'(')));
  const played=[];
  const scope=vm.createContext({URL,played,document:{querySelectorAll:()=>[]}});
  vm.runInContext(`
    const location={href:'https://example.org/index.html'};
    const state={pending:{visible:0,summary:false}}, pack={id:5,pulls:[1,2,3]};
    const cards=new Map([1116,625,965].map(id=>[id,{id}]));
    const button={dataset:{say:1}};
    const revealDialog={open:true,querySelector:q=>q==='[data-say]'?button:null};
    const pronunciation={play(){played.push(this.src);return Promise.resolve()},pause(){}};
    function activePack(){return pack}
    function renderReveal(){button.dataset.say=[0,1116,625,965][state.pending.visible]}
    function saveState(){} function revealCue(){}
    function stopEffect(){}
    let autoUS=true,pronunciationAccent='gb',playRequest=0;
    ${script('voice-index')}
    ${fn('advanceReveal','function dismissReveal')}
    ${fn('stopPronunciation','function wordVoiceLabel')}
    ${fn('playPronunciation','document.addEventListener')}
    advanceReveal(5,0);advanceReveal(5,0);advanceReveal(5,1);
    autoUS=false;advanceReveal(5,2);playPronunciation(button);
    autoUS=true;advanceReveal(5,3);
  `,scope);
  assert.deepEqual(played.map(url=>url.split('/audio/')[1]),['us/1116-human.mp3','us/625-human.mp3','gb/965-human.mp3']);
});

test('15 packs have valid art, previews, selectable items and no rating mismatches',()=>{
  const keys=vm.runInContext('Object.values(packGroups).flatMap(g=>g.keys)',run);
  assert.equal(new Set(keys).size,15);
  for (const id of keys) {
    const pack=api.series[id];
    assert.ok(readFileSync(new URL('../dist/assets/'+pack.cover+'.webp',import.meta.url)).length>10000);
    const entries=pack.pools.flatMap(p=>p.entries);
    const ids=new Set(entries.map(e=>e.card.id));
    assert.equal(ids.size,pack.count);
    assert.equal(new Set(pack.preview).size,3);
    for(const n of pack.preview)assert.ok(ids.has(n));
    for(const pool of pack.pools)assert.ok(pool.entries.every(e=>e.card.tier===pool.entries[0].card.tier));
  }
});

test('meme pack only gives the correct meme version and focus matches the exam scope',()=>{
  const {series,practiceSchedule}=api;
  const alts=vm.runInContext('alternatePrints',run);
  const draws=series.meme.pools.flatMap(p=>p.entries);
  assert.equal(draws.length,88);
  assert.equal(draws.filter(e=>e.alternate).length,50);
  for(const e of draws){
    assert.ok(e.alternate?alts[e.card.id].meme:e.card.meme);
    assert.equal(e.share,1);
  }
  const high=practiceSchedule('recall',Date.now(),'frequent').unseen;
  assert.equal(high.length,1340);
  assert.equal(series.focus.count,high.length);
  const allowed=new Set(high.map(card=>card.id));
  for(const pool of series.focus.pools){
    assert.equal(pool.rate,new Set(pool.entries.map(e=>e.card.id)).size);
    for(const e of pool.entries)assert.ok(allowed.has(e.card.id));
  }
});
test('all nine local cues are PCM WAV files containing non-silent audio',()=>{
  for (const name of ['tear','rustle','select','collect','foil','C','R','SR','SSR']){
    const src=readFileSync(new URL('../dist/assets/sfx/'+name+'.wav',import.meta.url));
    assert.equal(src.toString('ascii',0,4),'RIFF');
    assert.equal(src.toString('ascii',8,12),'WAVE');
    assert.ok(src.length>5000 && src.subarray(100).some(v=>v));
  }
});

test('three draws never repeat a word even at identical random values, in every theme',()=>{
  const collect=vm.runInContext('collectPack',run);
  for (const theme of Object.keys(api.series)) {
    for(const seed of [0,0.57,0.92,0.999999]) {
      const state={collection:{},alternates:{}};
      const pulls=collect(theme,state,3,()=>seed);
      assert.equal(new Set(pulls.map(p=>p.cardId)).size,3);
      assert.equal(Object.keys(state.collection).length,3);
    }
  }
});
