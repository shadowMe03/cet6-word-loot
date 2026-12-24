import {readFileSync,statSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const src=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const scripts=src('js-order.txt').trim().split(/\s+/);
const ui=vm.createContext({});
vm.runInContext(scripts.slice(0,scripts.indexOf('app.js')).map(src).join('\n;\n')+
 '\nconst state={practice:{},collection:{},alternates:{}}, cards=new Map(CARDS.map(c=>[c.id,c]));\n'+
 src('postcards.js').split('\nsetupPost();')[0],ui);
const api=vm.runInContext('({routeState,normalizePost,addPost,mailQueue,mailDay,series,state,practiceSchedule,referenceIds,previousBacks,listeningClue,acceptedAnswer,matchesStudyWord,mailRoute,cardImage,CARDS,alternatePrints,printCard})',ui);
test('the reference list has 2078 cards, the new set has 800 and both modes honor scope',()=>{
  assert.equal(api.referenceIds.size,2078);
  assert.equal(api.series.mail.count,800);
  assert.equal(api.series.mail.pools.reduce((n,p)=>n+p.rate,0),800);
  for(const mode of ['listen','scene']){
    api.state.practice[mode]={1:{dueAt:5},6001:{dueAt:7},6800:{dueAt:30}};
    const mail=api.practiceSchedule(mode,10,'mail');
    assert.equal(mail.due[0].id,6001);
    assert.equal(mail.future[0].id,6800);
    assert.equal(mail.unseen.length,798);
    const {due,unseen,future}=api.practiceSchedule(mode,10,'reference');
    const ids=new Set([...due,...unseen,...future].map(c=>c.id));
    assert.equal(ids.size,2078);
    for(const id of api.referenceIds)assert.ok(ids.has(id));
  }
  for(const pair of [['waggon','wagon'],['fulfil','fulfill'],['jewellery','jewelry'],['litre','liter'],['sulphur','sulfur']]){
    assert.ok(api.acceptedAnswer(...pair));
    assert.ok(api.acceptedAnswer(...pair.reverse()));
  }
  assert.ok(api.matchesStudyWord(api.CARDS[28],'criteria'));
  assert.ok(!api.acceptedAnswer('criteria','criterion'));
});
test('a completed 6000-card collection keeps existing awards without obtaining the new back',()=>{
  const progress={alternates:{},collection:{}};
  for(let i=1;i<=6000;i++)progress.collection[i]=1;
  for(const [id,edition]of Object.entries(api.alternatePrints))if(edition.debut!==6800)progress.alternates[id]=1;
  const retained=api.previousBacks({catalogSize:6000},progress);
  assert.equal(retained.length,14);
  assert.ok(!retained.includes('mail'));
});
test('postmarks are distinct words across modes and days, progress survives reloads and a missed day',()=>{
  let post=api.normalizePost(null,'day1');
  for(const id of [1529,1529,200,201,202,202])post=api.addPost(post,id,true,'day1');
  post=api.addPost(post,1529,false,'day1');
  assert.equal(post.today.length,4);
  assert.equal(post.stamps.length,4);
  assert.equal(post.stamps[0].alternate,true);
  post=api.normalizePost(JSON.parse(JSON.stringify(post)),'day4');
  assert.equal(post.today.length,0);
  post=api.addPost(post,1529,true,'day4');
  assert.equal(api.routeState(post).earned,0);
  post=api.addPost(post,6800,false,'day4');
  assert.equal(api.routeState(post).unread,0);
  assert.equal(post.today.length,2);
  post.opened.push(0);
  assert.equal(api.routeState(post).current,1);
  for(let id=10;id<70;id++)post=api.addPost(post,id,false,'day4');
  assert.ok(api.routeState(post).done);
  assert.equal(api.routeState(post).earned,9);
  assert.equal(api.routeState(post).unread,1);
  assert.equal(post.stamps.length,45);
  assert.equal(post.today.length,62);
  assert.ok(Object.keys(api.state.collection).length===0);
  for(let i=1;i<=9;i++)assert.ok(statSync(new URL('../dist/assets/postcard-'+i+'.webp',import.meta.url)).size>1000);
});
test('resuming a route never proposes previously stamped IDs and prioritizes due words',()=>{
  let post=api.normalizePost({stamps:[{id:6002},{id:6002},{id:99999},null],opened:[11,0,-1]});
  assert.equal(post.stamps.length,1);assert.equal(post.opened.length,0);
  api.state.practice.scene={6001:{dueAt:5}};
  const group=api.mailQueue(post,'scene');
  assert.equal(group.length,5);assert.equal(group[0].card.id,6001);
  assert.ok(group.every(({card})=>card.id>6000&&card.id!==6002));
});
test('different stress and vowel alternates have their own clips in each accent',()=>{
  for(const [id,ipa] of [[1361,'/rəʊ/'],[2430,'/əbˈdʒekt/'],[2686,'/led/']]){
    const c=api.CARDS[id-1];
    assert.equal(api.printCard(c,true).ipa,ipa);assert.notEqual(c.ipa,ipa);
    for(const lang of ['us','gb'])for(const kind of ['alternate','sense'])
      assert.ok(statSync(new URL('../dist/assets/audio/'+lang+'/'+id+'-'+kind+'.mp3',import.meta.url)).size>900);
  }
});
test('homophones have a listening clue, cheque only works for the bank payment',()=>{
  const payment=api.CARDS[6607], bill=api.CARDS[1603];
  assert.match(api.listeningClue(payment),/支票/);
  assert.match(api.listeningClue(bill),/餐费/);
  assert.ok(api.acceptedAnswer('check','cheque'));
  assert.ok(api.acceptedAnswer('checks','cheques'));
  assert.ok(!api.acceptedAnswer('cheque','check'));
  assert.ok(!api.acceptedAnswer('cheques','checks'));
});
