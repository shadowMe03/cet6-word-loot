
function readChapter(k,restart=false){
  if(!Number.isInteger(k)||k<0||k>=seaTale.length||k>chapterCount())return;
  if(k<chapterCount()&&!restart)return chapterEnding(k,false);
  readPage(k<chapterCount()?k*3:portBook.fable.done);
}
function readPage(i){
  if(i<0||i>=seaTale.length*3||i>portBook.fable.done)return;
  const q=fableItem(i),k=Math.floor(i/3),spell=portBook.fable.spell;
  reading={i,spell,q,answered:false};
  const speak=`<button class="text-btn" type="button" data-say="${q.base.id}">听发音</button>`;
  const controls=spell?`<form id="story-form"><div class="line-input"><input id="story-fill" lang="en" aria-label="拼写故事单词" placeholder="${q.sense} · ${q.word.length} 个字母" maxlength="40" required autocomplete="off" autocapitalize="none" spellcheck="false" autofocus><button type="submit" class="pixel-btn primary">填入</button></div></form>`:
    `<div class="story-choice">${shufflePractice([...q.choices]).map(w=>`<button type="button" lang="en" data-tale-choice="${w}">${w}</button>`).join("")}</div>`;
  present(`第 ${k+1} 章 · ${q.chapter[0]}`,`<div class="story-open"><img alt="${q.chapter[0]}" src="${fableArt(k)}"><div><div class="story-tag">${spell?"拼写挑战":"选词填空"}　${i%3+1} / 3</div><p>${q.chapter[1]}</p></div></div>
    <h3 lang="en" class="journey-question" id="story-sentence">${q.line.replace("___","<em>____</em>")}</h3>
    <div id="story-controls">${controls}
    <div class="actions">${coastLink("hint","译文提示")}${spell?speak+coastLink("answer","查看答案"):""}${coastLink("switch",spell?"改为选词":"挑战拼写")}</div>
    <p hidden id="story-translation">${q.zh}</p></div>
    <div id="story-result" aria-live="polite"></div>`);
}
function resolvePage(attempt){
  const s=reading;
  if(!s||s.answered||!trip.open||!byId("story-controls"))return;
  s.answered=true;
  const {i,spell,q}=s;
  let ok=false;
  changeHarbor(b=>{
    const first=b.fable.done===2;
    ok=enterAnswer(b.fable,i,attempt,spell);
    if(ok&&i===2&&first)b.fable.album=1;
  });
  if(ok)deliverWord(q.base.id,false);
  const n=bulbCount();
  const area=byId("story-result");
  byId("story-controls").hidden=true;
  byId("story-sentence").innerHTML=q.line.replace("___",`<mark>${q.word}</mark>`);
  const complete=i%3===2;
  const picked=wordLookup.get(attempt);
  let note=ok?`回答正确 · 今日港灯 ${n} / 5`:!attempt?"先看看答案，再自己拼一次":`再试一次 · ${!spell&&picked?picked.word+" 是「"+picked.meaning.split(/[；，]/)[0]+"」":"这一题还没通过"}`;
  area.innerHTML=`<div class="story-feedback"><b class="${ok?"nice":"again"}">${note}</b><p>${q.zh}</p>
    <strong lang="en">${q.word}</strong>　${q.sense}　<button type="button" class="text-btn" data-say="${q.base.id}">听发音</button>
    <p>${q.phrase}</p></div><div class="actions">${coastBtn(ok?"next":"retry",ok?complete?"收下画片":"下一句":"重试本题")}${smallTrip("close","稍后再读")}</div>`;
  soundEffect(ok?complete?"foil":"collect":"select",.42);
  area.querySelector("[data-coast]").focus({preventScroll:true});
  area.scrollIntoView({block:"nearest"});
}
function chapterEnding(k,newly){
  reading=null;
  const ch=seaTale[k],ink=portBook.fable.ink.filter(j=>Math.floor(j/3)===k).length;
  const kit=skyKits.find(([,need])=>need===k+1);
  const last=k===seaTale.length-1;
  present(`第 ${k+1} 章 · 画片已收藏`,`<div class="story-open ending"><img alt="${ch[0]}" src="${fableArt(k)}"><div><div class="story-tag">${last?"全书完":"寄往明天的信"}</div><h3>${ch[0]}</h3><p>${ch[2]}</p></div></div>
    ${kit?`<p class="kit-news">✦ 已解锁书屋窗景「${kit[0]}」</p>`:""}
    <div class="chapter-notes">${[0,1,2].map(j=>{
      const q=fableItem(k*3+j);
      return `<details><summary><b>${q.word}</b>　${q.sense}${portBook.fable.ink.includes(q.index)?"　✓":""}</summary>
        <p lang="en">${q.line.replace("___","<mark>"+q.word+"</mark>")}</p><p>${q.zh}</p>
        <button type="button" class="text-btn" data-say="${q.base.id}">听发音</button>　${q.phrase}</details>`
    }).join("")}</div>
    <div class="actions">${last?coastBtn("room","回到橘猫书屋"):coastBtn("continue-"+(k+1),newly?"读下一章":"下一章")}
      ${coastLink("spell-"+k,"拼写挑战 "+ink+"/3")}${coastLink("replay-"+k,"重读本章")}${coastLink("mount-"+k,"挂到书屋")}</div>`);
}
function mySky(practice){
  return CARDS.filter(({id})=>practice.scene?.[id]?.passed&&practice.listen?.[id]?.passed)
    .map(c=>({card:c,time:Math.max(practice.scene[c.id].qualifyAt,practice.listen[c.id].qualifyAt)}))
    .sort((a,b)=>a.time-b.time||a.card.id-b.card.id).map(r=>r.card);
}
const starLines=[
  ["纸船",[[13,45],[32,78],[68,78],[87,45],[50,15]],"M13 45H87L68 78H32ZM50 45V15L68 45"],
  ["山脊",[[12,76],[30,36],[48,66],[68,19],[88,76]],"M12 76L30 36 48 66 68 19 88 76"],
  ["信封",[[16,20],[50,53],[84,20],[84,77],[16,77]],"M16 20L50 53 84 20V77H16ZM16 20H84"],
  ["风筝",[[47,14],[77,33],[55,64],[27,36],[72,86]],"M47 14L77 33 55 64 27 36ZM55 64L72 86M47 14L55 64"],
  ["灯塔",[[50,12],[68,34],[76,82],[24,82],[32,34]],"M50 12L68 34 76 82H24L32 34ZM32 34H68"]
];
function showSky(page,point=0){
  const words=mySky(state.practice),pages=Math.max(1,Math.ceil(words.length/5));
  nightPage=Math.min(pages-1,Math.max(0,page??pages-1));
  const batch=words.slice(nightPage*5,nightPage*5+5);
  nightPoint=Math.max(0,Math.min(point,batch.length-1));
  const [name,xy,path]=starLines[nightPage%starLines.length];
  const word=batch[nightPoint];
  const sky=`<div class="personal-sky"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="none" d="${path}" stroke="${batch.length===5?"#ffdc8e":"#9ad3ff"}" stroke-dasharray="${batch.length===5?"none":"4 5"}" vector-effect="non-scaling-stroke" /></svg>
  ${xy.map(([x,y],i)=>`<button type="button" style="left:${x}%;top:${y}%" ${!batch[i]?"disabled":""} data-star="${i}" aria-pressed="${!!word&&i===nightPoint}" aria-label="${batch[i]?.word||"待点亮的星"}">${batch[i]?"✦":"✧"}</button>`).join("")}</div>`;
  present("我的单词星空",`<div class="sky-strip"><button class="text-btn" data-coast="previous-sky" ${nightPage===0?"disabled":""}>上一座</button>
    <h3>${name}座 · ${nightPage+1} / ${pages}</h3><button class="text-btn" data-coast="next-sky" ${nightPage+1>=pages?"disabled":""}>下一座</button></div>
    ${sky}${word?`<div class="star-text"><h3 lang="en">${word.word} <button type="button" class="text-btn" data-say="${word.id}">听发音</button></h3><p>${word.pos} ${word.meaning}</p><p lang="en">${word.example}</p><p>${word.exampleZh}</p></div>`:"<p>在看图填词和听音拼写里各答对同一个词一次，第一颗星就会亮起。</p>"}
    <p>${batch.length===5?"星座已连成。点击星星，重温它对应的词。":"还差 "+(5-batch.length)+" 词连成这座星座。"} 已点亮 ${words.length} 颗星。</p>
    <div class="actions">${tripButton("build","继续点星")}${pages>2?coastLink("latest","最新星座"):""}${smallTrip("close","回到书屋")}</div>`);
}

function setupCoast(){
  const host=byId("trip");
  host.addEventListener("close",()=>{reading=null});
  host.addEventListener("submit",e=>{
    if(e.target.id!=="story-form")return;
    e.preventDefault();
    const val=byId("story-fill").value.trim();
    if(val)resolvePage(val);
  });
  document.addEventListener("click",e=>{
    if(e.target.closest(".lights-receipt"))coastView="bay";
    const btn=e.target.closest("#town button, #trip button");
    if(!btn||btn.disabled)return;
    const d=btn.dataset,a=d.coast;
    if(d.taleChoice)return resolvePage(d.taleChoice);
    if(d.read!==undefined)return readChapter(+d.read);
    if(d.star!==undefined)return showSky(nightPage,+d.star);
    if(d.nickname!==undefined){
      changeHarbor(b=>b.fable.cat=+d.nickname);
      meetCat();paintTown();
      mainTrip.querySelector('[data-nickname][aria-pressed="true"]').focus({preventScroll:true});
      return;
    }
    if(d.kit!==undefined||d.hang!==undefined){
      changeHarbor(b=>{
        if(d.kit!==undefined&&skyKits[+d.kit]?.[1]*3<=b.fable.done)b.fable.kit=+d.kit;
        if(d.hang!==undefined&&+d.hang*3<=b.fable.done)b.fable.album=+d.hang;
      });
      soundEffect("select",.35);
      paintTown();decorateRoom();
      mainTrip.querySelector((d.kit!==undefined?"[data-kit]":"[data-hang]")+'[aria-pressed="true"]').focus();
      return;
    }
    if(d.reading!==undefined){
      changeHarbor(b=>b.fable.spell=!!+d.reading);
      host.close();paintTown();return;
    }
    if(!a)return;
    if(["room","bay","book"].includes(a))return changeView(a);
    if(a==="read")return readChapter(chapterCount()===seaTale.length?0:chapterCount(),true);
    if(a==="mode")return selectReadingMode();
    if(a==="decorate")return decorateRoom();
    if(a==="pet")return meetCat();
    if(a==="stars"||a==="latest")return showSky();
    if(a==="previous-sky"||a==="next-sky")return showSky(nightPage+(a==="next-sky"?1:-1));
    if(a==="festival"&&bulbCount()===5){
      floatingUntil=Date.now()+11000;
      changeView("bay");
      byId("harbor-view").scrollIntoView({block:"nearest"});
      soundEffect("foil",.48);
      announce("五盏港灯已亮，天灯正从海面升起。");
      return;
    }
    const [what,number]=a.split("-");
    const k=+number;
    if(what==="continue")return readChapter(k,true);
    if(what==="chapter")return readChapter(k);
    if(what==="replay"||what==="spell"){
      changeHarbor(b=>b.fable.spell=what==="spell");
      return readChapter(k,true);
    }
    if(what==="mount"&&k<chapterCount()){
      changeHarbor(b=>b.fable.album=k+1);
      soundEffect("collect",.45);
      return changeView("room");
    }
    if(!reading)return;
    if(a==="hint"){
      const zh=byId("story-translation");
      zh.hidden=!zh.hidden;btn.textContent=zh.hidden?"译文提示":"隐藏译文";
    }
    if(a==="answer")return resolvePage("");
    if(a==="switch"){
      changeHarbor(b=>b.fable.spell=!reading.spell);
      return readPage(reading.i);
    }
    if(a==="retry")return readPage(reading.i);
    if(a==="next"&&reading.answered){
      if(reading.i%3===2)return chapterEnding(Math.floor(reading.i/3),true);
      return readPage(reading.i+1);
    }
  });
}
setupCoast();
