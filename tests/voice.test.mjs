import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {runInNewContext} from "node:vm";

const root=new URL("../",import.meta.url);
const bytes=p=>readFileSync(new URL(p,root));
const text=p=>bytes(p).toString();
const voice=text("src/voice-index.js");
const app=text("src/app.js");
const records=JSON.parse(text("docs/voice-100.json"));
const full=JSON.parse(text("docs/voice-all.json"));
const accents=["us","gb"];

test("CET6_2 and frequent intersection, ordered by hits, months and stable ID",()=>{
  const files=text("src/js-order.txt").split("practice.js")[0].trim().split(/\s+/);
  const rows=runInNewContext(files.map(f=>text("src/"+f)).join("\n;\n")+`
    CARDS.filter(c=>referenceIds.has(c.id)&&isFrequent(c))
      .sort((a,b)=>b.rating.hits-a.rating.hits||b.rating.months-a.rating.months||a.id-b.id)
      .slice(0,100).map(c=>[c.id,c.word,c.pos,c.rating.hits,c.rating.months])`);
  assert.deepEqual(JSON.parse(JSON.stringify(rows)),records.map(r=>[r.id,r.word,r.pos,r.hits,r.months]));
});

test("every additional clip has its own credit, content hash and separate original",()=>{
  const {extraHumanClips,humanWordClips}=runInNewContext(voice+";({extraHumanClips,humanWordClips})");
  const credits=text("dist/audio-credits.html");
  const hashes=new Set();
  const table=new Map(credits.split("\n").filter(l=>l.includes("data-clip=")).map(l=>[l.match(/data-clip="([^"]+)"/)[1],l]));
  assert.equal(full.length,6800);
  for(const a of accents){
    const dir="dist/assets/audio/"+a+"/";
    const files=readdirSync(new URL(dir,root)).filter(f=>f.endsWith("-human.mp3"));
    const ids=[];
    for(const r of full){
      const slot=r[a];
      assert.equal(humanWordClips[a].has(r.id),slot.status==="new"||slot.status==="existing",a+" "+r.word);
      if(slot.status!=="new")continue;
      ids.push(r.id);
      const file=bytes(dir+r.id+"-human.mp3");
      const hash=createHash("sha256").update(file).digest("hex");
      assert.equal(hash,slot.sha256);
      assert.ok(!hashes.has(hash)&&file.length>1000);
      hashes.add(hash);
      assert.ok(bytes(dir+r.id+"-word.mp3").length>500);
      const row=table.get(a+"-"+r.id);
      assert.ok(row && [slot.author.replaceAll('&','&amp;').replaceAll(/\x27/g,'&#x27;'),slot.source,slot.licenseUrl,slot.license,">"+r.word+"<"].every(x=>row.includes(x)),r.word);
    }
    assert.deepEqual(new Set(files),new Set(ids.map(id=>id+"-human.mp3")));
    assert.deepEqual(new Set(extraHumanClips[a]),new Set(ids));
    assert.equal(humanWordClips[a].size,(a==="us"?115:12)+ids.length);
  }
  for(const w of ["perfect","subject"]){
    const r=records.find(x=>x.word===w);
    assert.equal(r.pos,"v.");
    assert.ok(r.us.source.endsWith(w+"-verb.ogg") && r.gb.source.endsWith(w+"2.wav"));
  }
  assert.equal(records.find(r=>r.word==="implement").us.status,"hold");
});

function player(){
  const calls=[],messages=[],labels=[{}];
  const pronunciation={pause(){},play(){
    return new Promise((resolve,reject)=>calls.push({file:this.src.split("/audio/")[1],reject,resolve,fail:this.onerror}));
  }};
  const api=runInNewContext(voice+"\n"+app.slice(app.indexOf("let playRequest"),app.indexOf('document.addEventListener("click"',app.indexOf("function playPronunciation(")))+
    "\n({playPronunciation,stopPronunciation,selectAccent})",{
    URL, location:{href:"https://example.org/path/dist/?word=subject#album"},
    document:{addEventListener(){},querySelectorAll:q=>q.startsWith("[data-word-voice=")?labels:[]},
    cards:new Map([...full,{id:1361},{id:5}].map(r=>[r.id,r])),
    pronunciation,pronunciationAccent:"us",rememberPreference(){},stopEffect(){},announce:m=>messages.push(m)
  });
  return {calls,messages,labels,pronunciation,...api};
}
const tick=()=>new Promise(r=>setImmediate(r));

test("media error and rejected promise cause only one fallback in the selected accent",async()=>{
  for(const accent of accents){
    const p=player(),button={dataset:{say:"1116"},textContent:"播放"};
    p.selectAccent(accent);
    p.playPronunciation(button);
    p.pronunciation.error={code:4};
    p.calls[0].fail();
    p.calls[0].reject(new Error("decode"));
    await tick();
    assert.deepEqual(p.calls.map(c=>c.file),[accent+"/1116-human.mp3",accent+"/1116-word.mp3"]);
    assert.match(p.labels[0].textContent,/合成/);
    p.calls[1].reject(new Error("missing"));
    await tick();
    assert.equal(p.calls.length,2);
    assert.equal(button.textContent,"重试播放");
    p.playPronunciation(button);
    assert.equal(button.textContent,"播放");
    assert.equal(p.labels[0].textContent,"真人录音");
  }
});
test("stopping, switching accent, autoplay denial and stale errors cannot restart playback",async()=>{
  for(const action of ["stop","switch","AbortError","NotAllowedError","next"]){
    const p=player();
    p.playPronunciation({dataset:{say:1116}});
    if(action==="stop")p.stopPronunciation();
    if(action==="switch")p.selectAccent("gb");
    if(action==="next")p.playPronunciation({dataset:{say:625}});
    p.calls[0].reject({name:action});
    await tick();
    assert.equal(p.calls.length,action==="next"?2:1);
  }
});
test("legacy files, missing accents, heteronyms and sentences stay on their original routes",()=>{
  const p=player();
  for(const dataset of [{say:5},{say:39},{say:1361,edition:"1"},...["example","sense","extended"].map(audio=>({say:1116,audio}))]){
    p.playPronunciation({dataset});
  }
  assert.deepEqual(p.calls.map(c=>c.file),["us/5-word.mp3","us/39-word.mp3","us/1361-alternate.mp3","us/1116-example.mp3","us/1116-sense.mp3","us/1116-extended.mp3"]);
});

test("offline and on-demand voice slots are disjoint and match all 13600 headword slots",()=>{
  const {onlineClips,humanWordClips}=runInNewContext(voice+";({onlineClips,humanWordClips})");
  const keys=new Set();
  for(const r of full)for(const a of accents){
    const s=r[a],ref=onlineClips[a][r.id];
    assert.equal(!!ref,s.status==="online");
    if (!ref) continue;
    assert.equal(humanWordClips[a].has(r.id),false);
    assert.equal(s.url,"https://upload.wikimedia.org/wikipedia/commons/"+ref[0]);
    assert.equal(ref[1],s.sourceSha1);
    assert.match(ref[1],/^[a-f0-9]{40}$/);
    assert.ok(s.author&&s.region&&s.license&&s.licenseUrl.startsWith("https://creativecommons.org/"));
    assert.ok(!keys.has(ref[1])); keys.add(ref[1]);
  }
  assert.ok(keys.size>0);
});

test("trusted audio plays from a bounded cache, replaced and offline files are rejected",async()=>{
  const bytes=new TextEncoder().encode("voice"),hash=createHash("sha1").update(bytes).digest("hex");
  let requests=0;
  const navigator={onLine:true};
  const ctx={navigator,Blob,crypto,URL,AbortController,setTimeout,clearTimeout,fetch:async(url,opts)=>{
    assert.equal(opts.credentials,"omit");assert.equal(opts.referrerPolicy,"no-referrer");
    requests++;return {ok:true,arrayBuffer:async()=>bytes.buffer};
  }};
  const api=runInNewContext(voice+";({getRecording,voiceBuffer})",ctx);
  const url=await api.getRecording(["a.wav",hash]);
  assert.ok(url.startsWith("blob:"));
  assert.equal(await api.getRecording(["a.wav",hash]),url);
  assert.equal(requests,1);
  await assert.rejects(api.getRecording(["b.wav","0".repeat(40)]),/changed/);
  navigator.onLine=false;
  await assert.rejects(api.getRecording(["c.wav","1".repeat(40)]),/local/);
  assert.equal(requests,2); URL.revokeObjectURL(url);
});

test("an unavailable online word plays its own fallback, never after stop", async()=>{
  for (const accent of accents) for (const stop of [false,true]) {
    const p=player(), r=full.find(r=>r[accent].status==="online");
    p.selectAccent(accent);
    p.playPronunciation({dataset:{say:r.id}});
    if(stop)p.stopPronunciation();
    await tick();
    assert.deepEqual(p.calls.map(c=>c.file),stop?[]:[accent+"/"+r.id+"-word.mp3"]);
  }
});

test("alternate sense audio and voice labels use the right edition",()=>{
  const api=runInNewContext(voice+";let pronunciationAccent='us';"+app.slice(app.indexOf("function wordVoiceLabel"),app.indexOf("function accentPicker"))+";({wordVoiceLabel})");
  for(const id of [1361,2430,2440,2686,4359])assert.equal(api.wordVoiceLabel(id,true),"合成语音");
  const byWord=w=>full.find(r=>r.word===w);
  for (const [word,file] of [["record","record-verb"],["minute","minute-adjective"],["object","object-noun"],["live","live-verb"],["wind","wind-air"],["lead","lead-guide"],["row","row-fight"]]) {
    assert.ok(byWord(word).us.source.includes(file),word);
  }
});

test("original level and silence repairs are reproducible",()=>{
  const changes=JSON.parse(text("docs/voice-levels.json"));
  for(const [key,info] of Object.entries(changes)){
    assert.equal(createHash("sha256").update(bytes("dist/assets/audio/"+key)).digest("hex"),info.sha256);
    assert.ok(info.now[1]<1 && info.now[2]>0.01);
  }
});
