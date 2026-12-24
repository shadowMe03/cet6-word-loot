"use strict";

// Local postal album, independent of ownership, grades and spaced review.
const mailRoute = [
  ["晨光灯塔","清晨，海鸥在灯塔旁的红邮筒取信","The lighthouse keeper left a letter for me at dawn.","天刚亮，守塔人就给我留了一封信。"],
  ["屋顶之上","海鸥飞过沿海小镇的粉色屋顶","From up here, every roof looks like a folded envelope.","从这里往下看，每个屋顶都像一只折好的信封。"],
  ["海豚领航","海豚在邮船边跃出水面","I lost sight of the coast, but the dolphins knew the way.","海岸消失在视野里，好在海豚认得路。"],
  ["竹林听雨","海鸥在竹林里用大叶子挡雨","One broad leaf kept both me and your letter dry.","一片宽大的叶子，护住了我，也护住了你的信。"],
  ["彩虹航线","海鸥在瀑布前穿过彩虹","A rainbow stretched across the waterfall like a bridge.","一道彩虹像桥一样横跨瀑布。"],
  ["渔港夜市","灯火下，海鸥和橘猫一起休息","A sleepy cat saved me a seat under the lanterns.","一只困倦的猫在灯笼下给我留了个座位。"],
  ["星轨重逢","海鸥飞过雪山间的夜班列车","I raced the last train until the stars came out.","我跟末班列车赛跑，一直跑到繁星亮起。"],
  ["极光邮戳","极光下，海鸥把信交给小白熊","Under the northern lights, a little bear finally got your letter.","在北极光下，小白熊终于收到了你的信。"],
  ["一封回信","海鸥在灯塔旁的壁炉前读回信","The bear wrote back. Every word you sent made the journey possible.","小白熊回信了。你寄出的每个词，都让这趟旅程又往前走了一点。"]
];
const postalKey = "cet6-postcard-journey-v1";
const postage = 5;
const routeGoal = postage * mailRoute.length;
function mailDay(now=new Date()) {
  return [now.getFullYear(),now.getMonth()+1,now.getDate()].join("-");
}
function normalizePost(raw,day=mailDay()) {
  const unique=(entries,max)=>{
    const seen=new Set(),list=[];
    for(const e of Array.isArray(entries)?entries:[]){
      if(!Number.isSafeInteger(e?.id)||!cards.has(e.id)||seen.has(e.id)) continue;
      seen.add(e.id);
      list.push({id:e.id,alternate:e.alternate===true&&Boolean(alternatePrints[e.id]?.sense)});
      if(list.length===max)break;
    }
    return list;
  };
  const stamps=unique(raw?.stamps,routeGoal);
  return {day,stamps,today:unique(raw?.day===day?raw.today:[],cards.size),
    opened:[...new Set((Array.isArray(raw?.opened)?raw.opened:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<Math.floor(stamps.length/postage)))]};
}
function addPost(post,id,alternate,day=mailDay()) {
  const next=normalizePost(post,day);
  if(!cards.has(id))return next;
  const entry={id,alternate:!!(alternate&&alternatePrints[id]?.sense)};
  if(!next.today.some(e=>e.id===id))next.today.push(entry);
  if(next.stamps.length<routeGoal && !next.stamps.some(e=>e.id===id))next.stamps.push(entry);
  return next;
}
function routeState(post) {
  const earned=Math.floor(post.stamps.length/postage),unread=mailRoute.findIndex((_,i)=>i<earned&&!post.opened.includes(i));
  const done=earned===mailRoute.length;
  return {earned,unread,done,progress:done?postage:post.stamps.length%postage,
    current:unread>=0?unread:Math.min(earned,mailRoute.length-1)};
}
let journal=normalizePost(null),mailInMemory=false;
function readPost() {
  if (!mailInMemory) try {journal=normalizePost(JSON.parse(localStorage.getItem(postalKey)));return;} catch {}
  journal=normalizePost(journal);
}
function writePost() {
  try {localStorage.setItem(postalKey,JSON.stringify(journal));}
  catch {mailInMemory=true; announce("本次邮路进度只能在当前页面保留。");}
}
const stampArt=(n,small=false)=>`<span class="post-stamp${small?" mini":""}"><img src="assets/postcard-${n+1}.webp" width="374" height="374" alt="${mailRoute[n][1]}"></span>`;
const stampMeter=progress=>`<span class="post-meter" aria-hidden="true">${Array.from({length:postage},(_,i)=>`<i class="${i<progress?"lit":""}"></i>`).join("")}</span>`;
function deliverWord(id,alternate=false) {
  readPost();
  journal=addPost(journal,id,alternate);
  if(typeof enqueueLetter==="function")enqueueLetter(id,alternate);
  writePost();
  refreshPost();
}
function postalReceipt() {
  const {unread,done,progress}=routeState(journal);
  return `<button type="button" class="postal-receipt${unread>=0?" delivery":""}" data-postbox>
    ${stampArt(routeState(journal).current,true)}<span>${unread>=0?"收到「"+mailRoute[unread][0]+"」的来信":done?"9 张明信片已集齐":"再答对 "+(postage-progress)+" 个不同的词就能收信"}</span><b>${unread>=0?"拆信":"看邮册"}</b></button>`;
}
function refreshPost() {
  const {current,done,unread,earned,progress}=routeState(journal);
  const label=unread>=0?"你有新来信":done?"邮册已集齐":"海鸥邮路";
  const detail=unread>=0?"拆开明信片":done?"查看 9 张明信片":`已投递 ${progress} / 5 词`;
  const home=byId("mail-home"),bar=byId("mail-banner");
  home.innerHTML=`${stampArt(current)}<span class="mail-home-text"><b>${label}</b><small>${detail}</small></span>${stampMeter(progress)}`;
  home.classList.toggle("delivery",unread>=0);
  home.setAttribute("aria-label",label+"，"+detail+"，打开邮册");
  bar.innerHTML=`${stampArt(current,true)}<span><b>${label}</b><small>今天答对 ${journal.today.length} 词 · 已收集 ${earned} / 9 张</small></span>
   <span class="meter-copy">${stampMeter(progress)}<small>${detail}</small></span><span class="post-link">${unread>=0?"拆信":"我的邮册"}</span>`;
  for(const node of document.querySelectorAll(".postal-receipt"))node.outerHTML=postalReceipt();
}
function mailQueue(post,mode) {
  const used=new Set(post.stamps.map(e=>e.id));
  const {due,unseen,future}=practiceSchedule(mode,Date.now(),"mail");
  const series=[...due,...shufflePractice([...unseen]),...future];
  return series.filter(c=>!used.has(c.id)).slice(0,postage).map(card=>({card,alternate:false}));
}
function setupPost() {
  const dialog=byId("post-dialog"),panel=byId("post-content");
  let page=0,backToRound=false;
  function refresh() {readPost();refreshPost();}
  function openPost(index) {
    refresh();
    const {earned,current,progress,done}=routeState(journal);
    page=Number.isInteger(index)?Math.max(0,Math.min(index,earned,mailRoute.length-1)):current;
    const received=page<earned,arrived=received&&!journal.opened.includes(page);
    const list=journal.stamps.slice(page*postage,page*postage+postage);
    if(arrived){journal.opened.push(page);writePost();refreshPost();}
    const [place,,line,zh]=mailRoute[page];
    const active=practiceSession && practiceSession.index<practiceSession.queue.length;
    const action=backToRound?"返回结果":active?"继续本组":done?"继续练习":"开始投递 · 5 题";
    const pills=rows=>rows.map(({id,alternate})=>`<button type="button" data-post-word="${id}" data-side="${alternate?1:0}" aria-expanded="false">${typeof portBook!=="undefined"&&portBook.gold[id]?"✦ ":""}${cards.get(id).word}</button>`).join("");
    const route=mailRoute.map(([name],i)=>{
      const status=i<earned?(journal.opened.includes(i)?"已读":"新来信"):i===earned?"下一站":"未解锁";
      return `<button type="button" data-letter="${i}" ${i>earned?"disabled":""} aria-label="${i+1} · ${name} · ${status}" aria-pressed="${i===page}" class="${i<earned?"sent":""}">${i<earned?`<img alt="" src="assets/postcard-${i+1}.webp">`:i+1}${i<earned&&!journal.opened.includes(i)?"<i></i>":""}</button>`;
    }).join("");
    byId("post-count").textContent="已收集 "+earned+" / "+mailRoute.length+" 张";
    panel.innerHTML=`<div class="stamp-list" role="group" aria-label="邮路站点">${route}</div>
      <article class="letter${arrived?" delivered":""}">
        ${stampArt(page)}
        <div><small>${received?"海鸥的第 "+(page+1)+" 封信":"下一站 · 第 "+(page+1)+" 站"}</small>
        <h3 tabindex="-1">${place}</h3>
        ${received?`<p lang="en">${line}</p><p class="post-zh">${zh}</p>`:
        `<p>再答对 <b>${postage-progress}</b> 个不同的词，海鸥就会把这张明信片寄给你。</p>${stampMeter(progress)}<p class="post-zh">看图填词、听音拼写、一词两境和词义速配都算。每个单词只盖一次章，进度跨天保留。</p>`}
        </div>
      </article>
      ${list.length?`<div class="post-vocab"><b>${received?"随信寄出的词":"已盖章的词"}</b>
        <div>${pills(list)}</div><section class="mail-meaning" hidden></section></div>`:""}
      ${journal.today.length?`<details class="daily-list"><summary>今日词单 · ${journal.today.length} 个词</summary>
        <div class="post-vocab"><div>${pills([...journal.today].reverse())}</div><section class="mail-meaning" hidden></section></div></details>`:""}
      <div class="post-bottom">
      <span>今天已答对 ${journal.today.length} 个不同的词</span>
      <div>${received&&!backToRound&&!active?`<button type="button" class="text-btn" data-post-review>重练这 5 词</button>`:""}
      <button type="button" class="pixel-btn primary" data-post-start>${action}</button></div></div>`;
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    panel.querySelector("h3").focus({preventScroll:true});
  }
  function train(replay) {
    dialog.close();
    if(backToRound)return;
    if(location.hash!=="#practice")location.hash="#practice";
    if(practiceSession&&practiceSession.index<practiceSession.queue.length)return;
    const selected=replay?journal.stamps.slice(page*postage,page*postage+postage)
      .map(({id,alternate})=>({card:cards.get(id),alternate})):mailQueue(journal,practiceMode);
    practiceScope=replay?"all":"mail";
    beginPracticeGroup(selected);
    if(!byId("practice").hidden)byId("practice-body").scrollIntoView({block:"nearest"});
  }
  document.addEventListener("click",event=>{
    const b=event.target.closest("button");
    if(!b||b.disabled)return;
    if(b.hasAttribute("data-postbox")) {
      if(opening)return;
      stopPronunciation();
      backToRound=!!b.closest("#duet-dialog,#match-dialog");
      openPost();
    }
    else if(b.hasAttribute("data-post-close"))dialog.close();
    else if(b.dataset.letter!==undefined)openPost(Number(b.dataset.letter));
    else if(b.hasAttribute("data-post-start"))train(false);
    else if(b.hasAttribute("data-post-review"))train(true);
    else if(b.dataset.postWord) {
      const holder=b.closest(".post-vocab"),note=holder.querySelector(".mail-meaning");
      const expand=b.getAttribute("aria-expanded")!=="true";
      for (const el of holder.querySelectorAll("button[data-post-word]")) el.setAttribute("aria-expanded",String(expand && b===el));
      note.hidden=!expand;
      stopPronunciation();
      if(!expand)return;
      const alt=b.dataset.side==="1",base=cards.get(Number(b.dataset.postWord)),c=printCard(base,alt),context=contextItem(c);
      note.innerHTML=`${cardImage(base,false,alt)}<div><strong>${c.pos} ${c.meaning}</strong>
        <p lang="en">${sceneSentence(context,true)}</p><p>${context.translation}</p>
        <button type="button" class="text-btn" data-say="${c.id}" data-edition="${Number(alt)}">听单词</button>
        <button type="button" class="text-btn" data-say="${c.id}" data-audio="${context.audio}">听例句</button></div>`;
      note.scrollIntoView({block:"nearest"});
    }
  });
  dialog.addEventListener("close",stopPronunciation);
  window.addEventListener("storage",e=>{if(e.key===postalKey||e.key===null)refresh();});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
  window.addEventListener("hashchange",()=>{if(dialog.open)dialog.close();refresh();});
  refresh();
}
setupPost();
