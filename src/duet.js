"use strict";

// A record is tied to a particular illustrated meaning, not to a spelling.
const duetCards = CARDS.filter(c=>alternatePrints[c.id]?.sense);
const duetKey = "cet6-illustrated-senses-v1";
const sideKey = (base,alt)=>base.id+"-"+Number(alt);
function duetHistory(raw) {
  const result = {};
  for(const card of duetCards) for(const alt of [false,true]) {
    const key=sideKey(card,alt);
    const item=raw?.[key];
    if(item && typeof item.ok==="boolean" && Number.isSafeInteger(item.time) && item.time>=0)
      result[key]={ok:item.ok,time:item.time};
  }
  return result;
}
function duetQuestions(history, random=Math.random) {
  // Revisit missed contexts, then try unseen senses before familiar ones.
  const sides=duetCards.flatMap(base=>[false,true].map(alt=>{
    const answer=history[sideKey(base,alt)];
    return {base,alt,priority: !answer ? 1 : answer.ok ? 2 : 0,seen:answer?.time || 0,draw:random()};
  }));
  sides.sort((a,b)=>a.priority-b.priority || a.seen-b.seen || a.draw-b.draw);
  const used=new Set(), group=[];
  for(const {base,alt} of sides) {
    if(used.has(base.id)) continue;
    used.add(base.id);
    group.push({base,alt,first:random()<.5});
    if(group.length===5) break;
  }
  return group;
}
function duelPanel(base,alt) {
  const card=printCard(base,alt);
  const context=contextItem(card);
  return `<section class="contrast-side">
    ${cardImage(base,false,alt)}
    <div class="contrast-copy"><div class="contrast-word">
      <b lang="en">${card.pos}</b><strong>${card.meaning}</strong>
    </div>
    <div class="duet-voice"><button type="button" data-say="${base.id}" data-edition="${Number(alt)}" aria-label="听单词，${card.meaning}">${ico("sound")} ${card.ipa}</button></div>
    <p class="context-en" lang="en">${sceneSentence(context,true)}</p>
    <p>${context.translation}</p>
    <button type="button" class="read-line" data-say="${base.id}" data-audio="${context.audio}">${ico("sound")} 听例句</button>
    </div>
  </section>`;
}
function setupDuet() {
  const dialog=byId("duet-dialog"), body=byId("duet-body"), counter=byId("duet-counter");
  let history={}, group=[], index=0, results=[], answered=false;
  function loadHistory() {
    try { history=duetHistory(JSON.parse(localStorage.getItem(duetKey))); } catch {}
  }
  function progress() {
    const score=Object.values(history).filter(h=>h.ok).length;
    for(const label of document.querySelectorAll("[data-duet-score]"))
      label.textContent=`已辨对 ${score} / ${duetCards.length*2} 个词义`;
    return score;
  }
  function display(html,label) {
    stopPronunciation();
    counter.textContent=label;
    body.innerHTML=html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    body.querySelector("[tabindex]")?.focus({preventScroll:true});
  }
  function stations() {
    return '<div class="duet-track" aria-hidden="true">'+group.map((_,n)=>
      `<span class="${n===index?"current":""} ${results[n] ? results[n].ok?"pass":"miss" : ""}">${results[n]?(results[n].ok?"✓":"×"):n+1}</span>`).join("")+'</div>';
  }
  function start(batch) {
    group=batch;
    index=0;
    results=[];
    question();
  }
  function question() {
    answered=false;
    const {base,alt,first}=group[index];
    const card=printCard(base,alt), context=contextItem(card);
    const choices=[first,!first].map((isAlt,i)=>`<button type="button" data-pick-side="${Number(isAlt)}" aria-label="选择图 ${i?"B":"A"}，${isAlt?alternatePrints[base.id].art:base.art}">
        ${cardImage(base,false,isAlt)}<span>${i?"B":"A"}</span>
      </button>`).join("");
    display(`${stations()}
      <h3 tabindex="-1">哪幅图符合这句话？</h3>
      <div class="duet-sentence"><p lang="en">${sceneSentence(context,true)}</p>
        <button type="button" class="read-line" data-say="${base.id}" data-audio="${context.audio}">${ico("sound")} 听例句</button>
      </div>
      <div class="duet-choices">${choices}</div>
      <div class="duet-feedback" role="status"></div>
      <div class="duet-footer"><span>一词两种用法 · 选图后看解析</span>${accentPicker()}</div>`,`第 ${index+1} / ${group.length} 题`);
  }
  function choose(picked) {
    if(answered || !group[index]) return;
    answered=true;
    stopPronunciation();
    const {base,alt,first}=group[index],ok=picked===alt;
    results.push({base,alt,ok});
    loadHistory();
    history[sideKey(base,alt)]={ok,time:Date.now()};
    try {localStorage.setItem(duetKey,JSON.stringify(history));} catch {announce("当前浏览器无法保存辨义进度。");}
    progress();
    if(ok) {deliverWord(base.id,alt); soundEffect("collect",.38);}
    for(const b of body.querySelectorAll("[data-pick-side]")) {
      const side=b.dataset.pickSide==="1", card=printCard(base,side);
      b.disabled=true;
      b.classList.add(side===alt?"correct":"other");
      b.insertAdjacentHTML("beforeend",`<strong>${side===alt?"✓ ":""}${card.pos} ${card.meaning}</strong>`);
    }
    body.querySelector(".duet-track").outerHTML=stations();
    body.querySelector(".duet-feedback").innerHTML=`<strong>${ok?"答对了":`正确的是图 ${first===alt?"A":"B"}`}</strong><p>${printCard(base,alt).exampleZh}</p>`;
    body.querySelector(".duet-footer").innerHTML=`
      <button class="text-btn" type="button" data-compare="${base.id}">对照两种用法</button>
      <button type="button" class="pixel-btn primary" data-duet-next>${index+1===group.length?"查看结果":"下一题"}</button>`;
    const next=body.querySelector("[data-duet-next]");
    next.focus({preventScroll:true});
    next.scrollIntoView({block:"nearest"});
  }
  function finish() {
    const missed=results.filter(r=>!r.ok);
    const count=results.length-missed.length;
    display(`<div class="duet-result">
      <h3 tabindex="-1">${missed.length?"本组答对":"全答对了"} <b>${count} / ${group.length}</b></h3>
      <p>已辨对 ${progress()} / ${duetCards.length*2} 个词义</p>
      ${postalReceipt()}
      ${results.map(({base,alt,ok})=>`<button type="button" data-compare="${base.id}" class="review-pair">
        <span class="${ok?"good":"again"}">${ok?"✓":"×"}</span>${cardImage(base,false,alt)}
        <span><b lang="en">${base.word}</b><small>${printCard(base,alt).meaning}</small></span><span>对照</span></button>`).join("")}
      <div class="duet-footer">${missed.length?'<button type="button" class="text-btn" data-duet-retry>重做错题</button>':""}
      <button type="button" class="pixel-btn primary" data-duet>再来 5 题</button></div></div>`,"辨义结果");
  }
  function compare(id) {
    const base=cards.get(id);
    if(!base || !alternatePrints[id]?.sense)return;
    const fromGame=dialog.open;
    if (fromGame) {
      const holder=byId("duet-session");
      holder.hidden=true;
      holder.append(...body.childNodes);
      holder.dataset.label=counter.textContent;
    }
    display(`<div class="compare-head"><h3 tabindex="-1" lang="en">${base.word}</h3>${accentPicker()}</div>
      <div class="contrast-grid">${duelPanel(base,false)}${duelPanel(base,true)}</div>
      <div class="duet-footer"><span>预览不计入收集进度</span>
      <button class="pixel-btn secondary" type="button" ${fromGame?"data-duet-back":"data-duet-close"}>${fromGame?"返回本组":"返回词卡"}</button></div>`,"用法对照");
  }
  const holder=document.createElement("div");
  holder.id="duet-session";
  holder.hidden=true;
  dialog.append(holder);
  dialog.addEventListener("close",()=>{stopPronunciation();holder.replaceChildren();body.replaceChildren();});
  document.addEventListener("click",e=>{
    const btn=e.target.closest("button");
    if(!btn)return;
    const d=btn.dataset;
    if("duet"in d && !opening){loadHistory();start(duetQuestions(history));}
    else if("pickSide"in d) choose(d.pickSide==="1");
    else if("duetNext"in d && answered) {if(++index<group.length)question();else finish();}
    else if("duetRetry"in d) start(results.filter(r=>!r.ok).map(({base,alt})=>({base,alt,first:Math.random()<.5})));
    else if("duetClose"in d)dialog.close();
    else if("compare"in d)compare(Number(d.compare));
    else if("duetBack"in d) {
      stopPronunciation();
      body.replaceChildren(...holder.childNodes);
      counter.textContent=holder.dataset.label;
      body.querySelector("[data-duet-next],h3")?.focus({preventScroll:true});
    }
  });
  window.addEventListener("storage",e=>{if(e.key===duetKey||e.key===null){loadHistory();progress();}});
  loadHistory();progress();
}
setupDuet();
