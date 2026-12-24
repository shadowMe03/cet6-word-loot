"use strict";
const trip=byId("trip"),mainTrip=byId("trip-content");
const journeyNames={reply:"海鸥回信",daily:"每日画廊",pair:"易混词对决",build:"小镇建设"};
const landscape=()=>portBook.phase==="auto"?(new Date().getHours()>=18||new Date().getHours()<6?"night":"day"):portBook.phase;
const climate=()=>portBook.weather==="auto"?(localDay()%8===2?"rain":localDay()%11===0?"snow":"sun"):portBook.weather;
const tripButton=(action,text,cls="primary")=>`<button type="button" class="pixel-btn ${cls}" data-act="${action}">${text}</button>`;
const smallTrip=(action,text)=>`<button type="button" class="text-btn" data-act="${action}">${text}</button>`;
const meter=(value,total)=>`<progress aria-label="当前进度" value="${value}" max="${total}"></progress>`;
function present(name,content,focus=true){
  stopPronunciation();
  byId("trip-name").textContent=name;
  mainTrip.innerHTML=content;
  if(!trip.open)trip.showModal();
  trip.scrollTop=0;
  if(focus){
    const target=mainTrip.querySelector("[autofocus],h3")||byId("trip-name");
    if(target.tagName!=="INPUT")target.tabIndex=-1;
    target.focus({preventScroll:true});
  }
}
const poster=(p,alt="")=>`<img class="poster" alt="${alt}" src="${p.src}" loading="lazy">`;
function badgeLine(){
  const ready=waitingLetters(portBook).length;
  const closed=portBook.last>=localDay();
  const correct=Object.values(portBook.pairs).filter(n=>n>0).length;
  return {
    reply:[ready?`${ready} 词待回信`:Object.keys(portBook.seen).length?"明天有新信":"答对新词后寄出","assets/postcard-1.webp"],
    daily:[closed?"已入画 · 查看收藏":`今日进度 ${portBook.step} / 5`,plate(Math.max(0,portBook.completed-(closed?1:0))).src],
    pair:[`已辨对 ${correct} / ${contrasts.length*2} 题`,"assets/card-14.webp"]
  };
}
function refreshTrips(){
  const badges=badgeLine();
  const entries=Object.entries(badges).map(([type,[detail,url]])=>`<button type="button" class="trip-entry" data-act="${type}"><img src="${url}" alt=""><span><b>${journeyNames[type]}</b><small>${detail}</small></span></button>`).join("");
  byId("quick-trips").innerHTML=entries;
  byId("excursions").innerHTML=entries;
  if(!byId("town").hidden)paintTown();
}
function paintTown(){
  if(renderCoast())return;
  const bare=byId('harbor-view').querySelector('.bay-map.bare')!==null;
  const {total,half,expert}=countTown(state.practice);
  const next=locationsBay.find(([n])=>total<n);
  const phase=landscape(),weather=climate();
  function select(prop,items,label){
    return `<select class="sky-select" aria-label="${label}" data-sky="${prop}">${Object.entries(items).map(([k,t])=>`<option value="${k}" ${portBook[prop]===k?"selected":""}>${t}</option>`).join("")}</select>`;
  }
  byId("climate").innerHTML=select("phase",{auto:"跟随昼夜",day:"白昼",night:"星夜"},"昼夜")+select("weather",{auto:"每日天气",sun:"晴朗",rain:"小雨",snow:"飘雪"},"天气");
  const layers=locationsBay.map(([goal,name,info,x,y,cls],i)=>{
    const available=total>=goal;
    return `${available?`<div class="town-layer ${cls}" aria-hidden="true"></div>`:""}<button aria-label="${name} · ${available?"已开放":goal+" 词开放"}" data-act="place-${i}" type="button" class="town-pin ${available?"open":""} ${next?.[0]===goal?"near":""}" style="left:${x}%;top:${y}%"><i>${available?"✦":i+1}</i><b>${name}</b></button>`;
  }).join("");
  byId("harbor-view").innerHTML=`
    <div class="bay-map ${phase} ${weather} ${bare?"bare":""}" style="--harbor:url('assets/harbor-${phase}.webp')">
      <img class="panorama" width="1392" height="696" alt="海湾中的小屋、石桥和灯塔" src="assets/bay-${phase}.webp">
      ${layers}
      ${total>=100?'<i class="lamp-ray"></i>':""}
      <div class="weather" aria-hidden="true"></div>
      ${waterLights()}
      <button class="cat-spot" aria-label="探访橘猫" data-act="guest"></button>
      <canvas aria-hidden="true"></canvas>
      <button type="button" class="hide-pins" data-hide="map" aria-pressed="${bare}">${bare?"显示地标":"隐藏地标"}</button>
    </div>
    ${lightsPanel()}
    <div class="dock-progress">
      <div><span>${next?"下一站 · "+next[1]:"小镇已全部点亮"}</span><h2>已掌握 ${total} 词 <small>${next?"还差 "+(next[0]-total)+" 词":"星海珍藏 "+expert+" 词"}</small></h2>
      ${meter(total,next?.[0]||CARDS.length)}</div>
      <div><p>看图填词和听音拼写各答对一次，就算掌握一个词。</p>
      <small>${half?half+" 个词只差一种练习，优先补齐。":"先练一组看图填词，再试试听音拼写。"}</small></div>
      ${tripButton("build",half?"继续建设":"开始建设")}
    </div>`;
  if(total>=1000)launchFestival();
}
let fireworks=0;
function launchFestival(){
  const canvas=byId("harbor-view").querySelector("canvas");
  if(!canvas)return;
  const ctx=canvas.getContext("2d");
  canvas.width=900;canvas.height=450;
  let particles=[],start=performance.now(),t0=start,last=-900;
  cancelAnimationFrame(fireworks);
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function draw(time){
    if(!canvas.isConnected||byId("town").hidden)return;
    const dt=Math.min((time-t0)/1000,.05);t0=time;
    ctx.clearRect(0,0,900,450);
    if(time-start-last>800&&time-start<4900){
      last=time-start;
      const x=220+Math.random()*485,y=48+Math.random()*80;
      const color=["#ffdf82","#f6a7ec","#8ffff6","#fcf3bc"][Math.floor(Math.random()*4)];
      for(let i=0;i<64;i++){
        const theta=i*Math.PI/32,v=32+Math.random()*78;
        particles.push({x,y,vx:Math.cos(theta)*v,vy:Math.sin(theta)*v,t:reduce?.65:0,color});
      }
    }
    for(const p of particles){
      p.t+=dt;ctx.fillStyle=p.color;ctx.globalAlpha=Math.max(0,1-p.t/1.6);
      ctx.fillRect(Math.round(p.x+p.vx*p.t),Math.round(p.y+p.vy*p.t+50*p.t*p.t),3,3);
    }
    particles=particles.filter(p=>p.t<1.6);
    if(!reduce&&time-start<6800)fireworks=requestAnimationFrame(draw);
  }
  draw(start);
}
function place(i){
  const [threshold,name,desc]=locationsBay[i],{total}=countTown(state.practice);
  const unlocked=total>=threshold;
  const link=["reply","daily","build","pair","celebrate","daily","gallery","gallery"][i];
  present(name,`<div class="trip-poster"><img src="assets/harbor-${landscape()}.webp" alt="海湾全景"></div>
    <h3>${unlocked?"已开放 · "+name:"掌握 "+threshold+" 词后开放"}</h3>
    <p>${unlocked?desc:"已掌握 "+total+" 词，再掌握 "+(threshold-total)+" 词。看图和听音都要答对一次。"}</p>
    <div class="actions">${tripButton(unlocked?link:"build",unlocked?["查看回信","每日画廊","搭车去练习","易混词对决","再看一次烟花","每日画廊","我的画廊","我的画廊"][i]:"继续建设")}${smallTrip("close","回到小镇")}</div>`);
}
function continueTown(){
  trip.close();
  if(!(practiceSession&&practiceSession.index<practiceSession.queue.length)){
    const next=nextStudy(state);
    practiceScope="all";setPracticeMode(next.mode);beginPracticeGroup(next.queue);
  }
  if(location.hash!=="#practice")location.hash="#practice";
  byId("practice-body").scrollIntoView({block:"nearest"});
}
function catNote(){
  const featured=[["nap","打个盹","The cat curled up for a nap."],["stretch","伸懒腰","Watch the cat stretch in the sun."],["purr","发出呼噜声","Can you hear the kitten purr?"],["sneak","溜进","I saw the cat sneak into the kitchen."],["curious","好奇的","The curious cat sniffed my pencil case."]][localDay()%5];
  return `<div class="cat-advice"><span class="cat-face" aria-hidden="true"></span><div><b>橘猫的便签 · ${featured[0]} ${featured[1]}</b><p lang="en">${featured[2]}</p></div></div>`;
}
function drawGallery(page=0){
  const count=portBook.completed;
  const pages=Math.max(1,Math.ceil(count/12));
  page=Math.min(Math.max(0,page),pages-1);
  const start=count-1-page*12;
  const pieces=Array.from({length:Math.min(start+1,12)},(_,i)=>{
    const k=start-i,p=plate(k);
    return `<button type="button" data-act="art-${k}">${poster(p)}<span>${p.title}</span></button>`;
  }).join("");
  present("我的画廊",`<h3>已收藏 ${count} 幅</h3><p>前 36 幅是海鸥和橘猫的四季旅行，之后依次展出异画与词卡。</p>
    <div class="print-gallery">${pieces}</div><div class="actions">${page>0?smallTrip("page-"+(page-1),"较新作品"):""}${page+1<pages?smallTrip("page-"+(page+1),"较早作品"):""}${tripButton("daily","今日挑战")}</div>`);
}
function artwork(i){
  if(i<0||i>=portBook.completed)return;
  const p=plate(i);
  present("每日画廊",`<div class="painting">${poster(p,p.title)}<div><small>${p.category} · 第 ${i+1} 幅</small>
    <h3>${p.title}</h3><p lang="en">${p.en}</p><p>${p.zh}</p>
    <b>${p.word} · ${p.sense}</b></div></div><div class="actions">
    ${tripButton("gallery","我的画廊")}${p.audio?`<button class="text-btn" data-say="${p.id}" data-audio="${p.audio}">听例句</button>`:""}
    ${p.id?`<button class="text-btn" data-card="${p.id}">查看词卡</button>`:""}${smallTrip("close","完成")}</div>`);
}
function dailyHome(){
  if(portBook.last>=localDay()&&portBook.completed)return artwork(portBook.completed-1);
  const p=plate(portBook.completed);
  present("每日画廊",`<div class="painting">${poster(p,p.title)}<div><small>${p.category} · 第 ${portBook.completed+1} 幅</small><h3>${p.title}</h3>
    <p>看图读句，选出能填进句子的单词原形。答对 5 题，把这幅画带回家。</p><p>今日 ${portBook.step} / 5 · 每天一幅，漏练不跳号。</p>${meter(portBook.step,5)}
    </div></div><div class="actions">${tripButton("go-day",portBook.step?"继续挑战":"开始挑战")}${smallTrip("gallery","我的画廊 · "+portBook.completed)}</div>`);
}
function replyHome(){
  const ids=waitingLetters(portBook);
  const pending=Object.keys(portBook.seen).length;
  const stamped=Object.keys(portBook.gold).sort((a,b)=>portBook.gold[b]-portBook.gold[a]);
  present("海鸥回信",`<div class="painting">${poster({src:"assets/postcard-9.webp"})}<div><small>来自灯塔邮局</small>
    <h3>${ids.length?ids.length+" 个词等你回信":pending?"海鸥正飞过海面":"寄出第一封信"}</h3>
    <p>${ids.length?"还记得寄给我的那些词吗？这次，试着用新搭配或另一个词义把它们拼出来。":"答对的词会在下一个自然日回来。换个语境再拼对，就能盖上金色邮戳。"}</p>
    <p>在途 ${pending-ids.length} 词 · 已盖金戳 ${stamped.length} 词</p></div></div>
    <div class="actions">${ids.length?tripButton("go-post","回信 · "+Math.min(ids.length,5)+" 词"):tripButton("build","去练习")}${smallTrip("close","稍后再来")}</div>
    ${stamped.length?`<div class="gold-list">${stamped.slice(0,25).map(id=>`<button data-card="${id}">✦ ${cards.get(+id).word}</button>`).join("")}</div>`:""}`);
}
function pairHome(){
  const stats=Object.values(portBook.pairs),errors=stats.filter(t=>t<0).length,ok=stats.length-errors;
  present("易混词对决",`<div class="pair-opening"><span>${contrasts.length} 组 · 双向辨析</span><h3 lang="en">affect <i> / </i> effect</h3>
    <p>读语境，二选一。选完就能比较两种用法。每轮 5 题，错题优先。</p>
    <p>已辨对 ${ok} / ${contrasts.length*2} 题 · 待巩固 ${errors} 题</p>${meter(ok,contrasts.length*2)}</div>
    <div class="actions">${tripButton("go-pair","开始对决")}${tripButton("go-timed","限时挑战 · 每题 15 秒","secondary")}${errors?smallTrip("go-errors","只练错题"):""}</div>`);
}


let challenge=null,clock=null;
function startTrip(kind,timed=false,wrongOnly=false,batch=null){
  const n=portBook.completed;
  if(kind==="daily"&&portBook.last>=localDay())return dailyHome();
  const keys=batch||(kind==="daily"?tourWords(n):kind==="pair"?pairQueue(portBook,wrongOnly):waitingLetters(portBook).slice(0,5));
  if(!keys.length)return kind==="pair"?pairHome():replyHome();
  challenge={kind,keys,timed,n,index:kind==="daily"?portBook.step:0,answers:[],misses:[],fumbles:0};
  showQuestion();
}
function showQuestion(){
  clearInterval(clock);
  const s=challenge,{kind,index,keys,timed}=s,key=keys[index];
  s.done=false;s.current=key;
  const trail=`<div class="trail"><span>第 ${index+1} / ${keys.length} 题</span>${meter(index,keys.length)}<span id="countdown"></span></div>`;
  let html="";
  if(kind==="pair"){
    const q=pairClue(key);s.q=q;
    html=`<h3 class="journey-question" lang="en">${q.line.replace("___","<em>____</em>")}</h3><div class="two-words">${shufflePractice([q.word,q.other]).map((w,i)=>`<button class="word-option" data-option="${w}" lang="en"><small>${"AB"[i]}</small>${w}</button>`).join("")}</div>`;
  }else if(kind==="daily"){
    const q=dailyQuestion(key,s.n);s.q=q;
    html=`<div class="picture-quiz">${cardImage(q.base,false,q.alt)}<div><small>选出单词原形 · ${q.card.pos}</small><h3 class="journey-question" lang="en">${sceneSentence(q.item)}</h3><p>${q.item.translation}</p></div></div>
      <div class="two-words">${q.options.map((w,i)=>`<button data-option="${w}" class="word-option" lang="en"><small>${"ABCD"[i]}</small>${w}</button>`).join("")}</div>`;
  }else{
    if(!portBook.seen[key])return replyHome();
    const q=recallPrompt(cards.get(key),portBook.seen[key][1]);s.q=q;
    html=`<div class="picture-quiz">${cardImage(cards.get(key),false,q.side)}<div><small>${q.switchSide?"换个词义":"搭配回想"} · 填写单词原形</small><h3 class="journey-question" lang="en">${q.line.replace("___","<em>____</em>")}</h3><p>${q.zh}</p></div></div>
      <form id="reply-form"><div class="line-input">
        <input id="recall-word" lang="en" aria-label="单词原形" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="none" required maxlength="45" placeholder="输入单词原形" autofocus>
        <button class="pixel-btn primary" type="submit">回信</button></div>
        <div class="actions">${smallTrip("clue","首字母提示")}${smallTrip("skip","查看答案")}</div></form>`;
  }
  present(journeyNames[kind],trail+html+'<section aria-live="polite" id="review-slip"></section>');
  if(timed){
    const deadline=performance.now()+15000;
    function refresh(){
      if(!trip.open||challenge!==s||s.done){clearInterval(clock);return}
      const left=Math.ceil((deadline-performance.now())/1000);
      byId("countdown").textContent=Math.max(0,left)+" 秒";
      if(left<=0)resolveTrip("",true);
    }
    clock=setInterval(refresh,200);refresh();
  }
}
function explainPair(k){
  const q=pairClue(k);
  return `<section><b lang="en">${q.word}</b> <span>${q.sense}</span><p lang="en">${q.line.replace("___",`<mark>${q.word}</mark>`)}</p><p>${q.zh}</p></section>`;
}
function resolveTrip(attempt,timeout=false){
  const s=challenge;
  if(!s||s.done||!trip.open)return;
  const {kind,keys,index,current:key,q}=s;
  clearInterval(clock);s.done=true;
  const answer=kind==="daily"?q.card.word:q.word;
  const correct=kind==="reply"?acceptedAnswer(attempt,answer):answer===attempt;
  s.fumbles=correct?0:s.fumbles+1;
  if(!correct)s.misses.push(key);
  s.answers.push({word:answer,correct,key});
  let solution="";
  if(kind==="pair"){
    changeHarbor(b=>{b.pairs[key]=(correct?1:-1)*Date.now()});
    solution=`<p class="contrast-note">${q.tip}</p><div class="explain-grid">${explainPair(key)}${explainPair(key^1)}</div>`;
    if(correct&&q.id)deliverWord(q.id,false);
  }else{
    const base=q.card,alt=kind==="daily"?q.alt:q.side,item=contextItem(base);
    solution=`<div class="trip-answer"><p><strong>${base.word}</strong> · ${base.meaning}</p><p lang="en">${sceneSentence(item,true)}</p><p>${item.translation}</p><p><b lang="en">${base.phrase}</b> · ${base.phraseZh}</p>
      <button class="text-btn" type="button" data-say="${base.id}" data-edition="${Number(alt)}">听单词</button>
      <button class="text-btn" type="button" data-say="${base.id}" data-audio="${item.audio}">听例句</button></div>`;
    if(correct){
      if(kind==="daily"){
        let advanced=false;
        changeHarbor(b=>{advanced=stampDay(b,s.n,index)});
        if(!advanced){challenge=null;refreshTrips();return dailyHome()}
      }else{
        changeHarbor(b=>answerLetter(b,base.id));
      }
      deliverWord(base.id,alt);
    }
  }
  for(const btn of mainTrip.querySelectorAll("[data-option]")){
    btn.disabled=true;
    btn.classList.toggle("good",btn.dataset.option===answer);
    btn.classList.toggle("wrong",!correct&&btn.dataset.option===attempt);
  }
  if(kind==="reply")byId("reply-form").hidden=true;
  const retry=!correct&&kind==="daily";
  const last=index+1===keys.length;
  const next=retry?"再试这题":last?(kind==="daily"?"收藏这幅画":"查看结果"):"下一题";
  const message=correct?(kind==="reply"?"回信成功 · 金色邮戳":"回答正确"):timeout?"时间到了":retry?"再试一次，进度已保留":"记下这一题，稍后再练";
  const area=byId("review-slip");
  area.innerHTML=`<div class="answer-title"><b class="${correct?"nice":"again"}">${message}</b>${tripButton(retry?"redo":"forward",next)}</div>
   ${s.fumbles>=3?catNote():""}${solution}`;
  soundEffect(correct?(last?"foil":"collect"):"select",.38);
  area.querySelector("button").focus({preventScroll:true});
  area.scrollIntoView({block:"nearest"});
  refreshTrips();
}
function finishSet(){
  const s=challenge;
  if(!s?.done)return;
  if(++s.index<s.keys.length)return showQuestion();
  if(s.kind==="daily"){challenge=null;return artwork(s.n)}
  present(journeyNames[s.kind],`<h3>${s.answers.length-s.misses.length} / ${s.answers.length} ${s.kind==="pair"?"辨析正确":"枚金色邮戳"}</h3>
    <div class="round-sum">${s.answers.map(r=>`<span class="${r.correct?"nice":"again"}">${r.correct?"✓":"↻"} ${r.word}</span>`).join("")}</div>
    <p>${s.kind==="reply"?"答错的词会留在信箱里。金色邮戳保存在海鸥回信中。":"每组词的两个用法分别计分，可以随时回来练习。"}</p>
    <div class="actions">${s.misses.length?tripButton("retry-wrong","重做错题"):""}${tripButton(s.kind==="pair"?"go-pair":"reply",s.kind==="pair"?"继续对决":"查看信箱",s.misses.length?"secondary":"primary")}${smallTrip("close","完成")}</div>`);
  s.done=false;
}
function startHarbor(){
  readHarbor();
  // Restore yesterday's unposted words once on migration, without creating fictional study dates.
  if(!localStorageSafe(harborKey)){
    try{
      const prev=JSON.parse(localStorage.getItem(postalKey));
      if(prev?.day&&/^\d+-\d+-\d+$/.test(prev.day)){
        const [y,m,d]=prev.day.split("-").map(Number),day=Math.floor(Date.UTC(y,m-1,d)/dayMs);
        if(day>0&&day<=localDay())for(const e of normalizePost(prev,prev.day).today)writeLetter(portBook,e.id,e.alternate,day);
      }
    }catch{}
    persistHarbor();
  }
  refreshTrips();
  byId("trip-x").onclick=()=>trip.close();
  trip.addEventListener("close",()=>{clearInterval(clock);challenge=null;stopPronunciation();refreshTrips()});
  byId("climate").onchange=e=>{
    const k=e.target.dataset.sky;
    if(k==="phase"||k==="weather"){
      changeHarbor(b=>b[k]=e.target.value);
      paintTown();
    }
  };
  mainTrip.addEventListener("submit",e=>{
    e.preventDefault();
    if(e.target.id==="reply-form"&&byId("recall-word").value.trim())resolveTrip(byId("recall-word").value);
  });
  document.addEventListener("click",e=>{
    const btn=e.target.closest("button");if(!btn||btn.disabled)return;
    const action=btn.dataset.act;
    if(btn.dataset.hide==="map"){
      const hide=btn.parentElement.classList.toggle("bare");
      btn.setAttribute("aria-pressed",String(hide));btn.textContent=hide?"显示地标":"隐藏地标";
    }
    if(btn.dataset.option)return resolveTrip(btn.dataset.option);
    if(!action)return;
    if(action==="close")return trip.close();
    if(action==="daily")return dailyHome();
    if(action==="pair")return pairHome();
    if(action==="reply")return replyHome();
    if(action==="gallery")return drawGallery();
    if(action==="go-day")return startTrip("daily");
    if(action==="go-post")return startTrip("reply");
    if(["go-pair","go-timed","go-errors"].includes(action))return startTrip("pair",action==="go-timed",action==="go-errors");
    if(action==="redo")return showQuestion();
    if(action==="forward")return finishSet();
    if(action==="retry-wrong")return startTrip(challenge.kind,false,false,challenge.misses);
    if(action==="clue"){btn.textContent=challenge.q.word[0]+" · 共 "+challenge.q.word.length+" 个字符";byId("recall-word").focus();return}
    if(action==="skip")return resolveTrip("");
    if(action==="build")return continueTown();
    if(action==="guest")return present("灯塔下的访客",catNote()+`<div class="actions">${tripButton("daily","去画廊找橘猫")}${smallTrip("close","让它再睡会儿")}</div>`);
    if(action==="celebrate"){trip.close();soundEffect("foil");launchFestival();return}
    const [what,key]=action.split("-");
    if(what==="place")place(+key);
    if(what==="art")artwork(+key);
    if(what==="page")drawGallery(+key);
  });
  window.addEventListener("hashchange",()=>{if(trip.open)trip.close();refreshTrips()});
  window.addEventListener("storage",e=>{if([harborKey,storageKey,null].includes(e.key)){readHarbor();refreshTrips()}});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){readHarbor();refreshTrips()}});
  let day=localDay(),phase=landscape();
  setInterval(()=>{if(day!==localDay()||phase!==landscape()){day=localDay();phase=landscape();refreshTrips()}},60000);
}
function localStorageSafe(key){try{return localStorage.getItem(key)}catch{return null}}
startHarbor();

