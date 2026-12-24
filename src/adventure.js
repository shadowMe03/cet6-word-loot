"use strict";

const ico = name => `<svg class="px" aria-hidden="true"><use href="#px-${name}"></use></svg>`;
const packLore = {
  mail:"收集 800 个新词，跟海鸥去送信。",
  rail:"沿着星光穿过山谷，收集 1000 个新词。",
  voyage:"从校园生活读到科学探索，收录第 4001 至 5000 词。",
  meme:"把网络热梗装进像素卡。每抽一张，用一个笑点记住一个词。",
  focus:"精选跨越至少 3 个考月、出现 5 次以上的六级真题词。",
  all:"收录 6800 个词头，涵盖六级常见话题与基础词汇。",
  verb:"从日常动作到抽象表达，掌握句子里的关键动词。",
  noun:"收藏事物与概念的名字，积累写作和阅读常用名词。",
  wild:"翻越山峰，潜入深海，邂逅自然与地理词汇。",
  campus:"走进校园与实验室，收集论文、研究和课堂里的常用词。",
  port:"跟随货轮驶入港湾，认识市场、贸易和经济词汇。",
  works:"从零件到机器，拆解工业、制造与工程术语。",
  culture:"从舞台到书页，在故事中认识艺术、社会与文化。"
};
const groups = { every:{ title:"全部", keys:Object.keys(series) }, ...packGroups };
let currentGroup = "every";
function railEdges() {
  const el = byId("pack-picker");
  document.querySelector('[data-rail="-1"]').disabled = el.scrollLeft < 2;
  document.querySelector('[data-rail="1"]').disabled = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
}
function packGroupFor(theme) {
  return Object.keys(packGroups).find(key => packGroups[key].keys.includes(theme)) || "every";
}
function renderPackGroups() {
  if (!Object.hasOwn(series,selectedSeries)) selectedSeries = groups.every.keys[0];
  const group = packGroupFor(selectedSeries);
  if (!groups[currentGroup]?.keys.includes(selectedSeries)) currentGroup = "every";
  rememberedPacks[group] = selectedSeries;
  byId("pack-series").textContent = groups[group].title;
  for (const button of byId("pack-groups").children) {
    button.setAttribute("aria-pressed", button.dataset.group === currentGroup);
  }
  const fast = byId("quick-open");
  fast.setAttribute("aria-pressed", quickOpen);
  fast.textContent = "快速开包";
  document.documentElement.classList.toggle("quick-open",quickOpen);
  const picker = byId("pack-picker");
  for (const button of picker.children) button.hidden = !groups[currentGroup].keys.includes(button.dataset.theme);
  requestAnimationFrame(() => {
    if (!picker.clientWidth) return;
    const tile = picker.querySelector('[aria-pressed=true]');
    const box = tile.getBoundingClientRect(), track = picker.getBoundingClientRect();
    if (box.left < track.left || box.right > track.right) {
      picker.scrollBy({left:box.left-track.left+(box.width-track.width)/2,behavior:simplifyMotion()?"instant":"smooth"});
    }
    railEdges();
  });
}
function setupPackGroups() {
  byId("pack-groups").innerHTML = Object.entries(groups).map(([key,g]) =>
    `<button type="button" data-group="${key}">${g.title}</button>`).join("");
  byId("pack-groups").addEventListener("click", e => {
    const group = e.target.closest("[data-group]")?.dataset.group;
    if (!group || opening) return;
    currentGroup = group;
    const keys = groups[group].keys;
    if (keys.includes(selectedSeries)) renderPackGroups();
    else switchPack(rememberedPacks[group] || keys[0]);
  });
  const picker = byId("pack-picker");
  picker.addEventListener("scroll",railEdges,{passive:true});
  window.addEventListener("resize",railEdges);
  for (const button of document.querySelectorAll("[data-step],[data-rail]")) {
    button.addEventListener("click", () => {
      const {step,rail} = button.dataset;
      if (rail) return picker.scrollBy({left:rail*picker.clientWidth*.83,behavior:simplifyMotion()?"instant":"smooth"});
      const keys = groups[currentGroup].keys;
      switchPack(keys[(keys.indexOf(selectedSeries)+Number(step)+keys.length)%keys.length]);
    });
  }
  byId("quick-open").addEventListener("click", () => {
    if (opening) return;
    quickOpen = !quickOpen;
    rememberPreference("cet6-quick-open", quickOpen ? "yes" : "no");
    renderPackGroups();
  });
}

// Count words once per pack, including packs with alternate-only entries.
const printIndex = new Map(Object.values(series).map(pack=>{
  const ids = new Map();
  for (const {entries} of pack.pools) for (const {card,alternate} of entries) {
    ids.set(card.id, (ids.get(card.id)||0) | (alternate ? 2 : 1));
  }
  return [pack,ids];
}));
// Old saves predate the catalog-size field. Reconstruct only awards earned
// in those packs, while the collection meter always uses the full catalog.
// The previous noun and verb packs used a few broader or different POS tags.
const earlierPacks = new Map(printIndex);
for (const pack of [series.noun,series.verb]) {
  const index = new Map(printIndex.get(pack));
  for (const [id,oldPos] of priorPositions) {
    const old = {...CARDS.find(c => c.id===id),pos:oldPos};
    const bit = Number(pack.includes(old)) |
      (alternatePrints[id] && pack.includes(printCard(old,true)) ? 2 : 0);
    if (bit) index.set(id,bit);
    else index.delete(id);
  }
  earlierPacks.set(pack,index);
}
function previousBacks(saved, progress) {
  const limit = saved.catalogSize ?? 2300;
  const awards = new Set(Array.isArray(saved.earnedBacks) ? saved.earnedBacks : []);
  return Object.keys(series).filter(key => {
    if (awards.has(key)) return true;
    if (limit===6800 && !saved.harborEdition) {
      const index=printIndex.get(series[key]);
      for(const [id,mask] of index){
        if(alternatePrints[id]?.debut===6801 && mask===2)continue;
        if(!(mask===2?progress.alternates[id]:progress.collection[id]))return false;
      }
      return [...index].some(([id,mask])=>mask===2&&alternatePrints[id]?.debut===6801&&!progress.alternates[id]);
    }
    if (limit !== 2300 && limit !== 3300 && limit !== 4000 && limit !== 5000 && limit !== 6000) return false;
    let count = 0;
    for (const [id,available] of (limit >= 4000 ? printIndex : earlierPacks).get(series[key])) {
      // New editions cannot be required for older awards.
      const mask = alternatePrints[id]?.debut > limit ? available & 1 : available;
      if (id > limit || !mask) continue;
      if (!(mask === 2 ? progress.alternates[id] : progress.collection[id])) return false;
      count++;
    }
    return count > 0;
  });
}
function packStats(pack, special=false) {
  let total=0,owned=0;
  for (const [id,mask] of printIndex.get(pack)) {
    if (special && !(mask & 2)) continue;
    total++;
    if ((special || mask===2) ? state.alternates[id] : state.collection[id]) owned++;
  }
  const complete = total>0 && total===owned;
  const unlocked = !special && (complete || !!state.earnedBacks?.some(key=>series[key]===pack));
  return {total,owned,complete,unlocked};
}
function renderCollection() {
  byId("owned-count").textContent = Object.keys(state.collection).length;
  byId("total-count").textContent = CARDS.length;
  const sound = byId("sound-toggle");
  sound.innerHTML = ico(soundEnabled?"sound":"mute");
  sound.setAttribute("aria-label",sound.title = soundEnabled?"关闭音效":"开启音效");
  sound.setAttribute("aria-pressed",soundEnabled);
  byId("auto-us").textContent = "翻卡时自动播放美音";
  byId("auto-us").setAttribute("aria-pressed",autoUS);
  byId("quick-open").setAttribute("aria-pressed",quickOpen);
  document.documentElement.classList.toggle("quick-open",quickOpen);
}
function showProgress(pack) {
  const {total,owned} = packStats(pack);
  byId("pack-count").textContent = `${total} 词`;
  byId("pack-owned").textContent = `${owned} / ${total}`;
  byId("pack-progress").max=total;
  byId("pack-progress").value=owned;
  byId("theme-description").textContent = packLore[selectedSeries] || pack.description;
}
function albumMeter(pack) {
  const alt=ownedFilter==="alternate";
  const {total,owned,unlocked}=packStats(pack,alt);
  byId("album-meter").innerHTML=`<span>${pack===series.all?"全部卡包":pack.name} · ${alt?"异画":"收集"}进度</span><progress max="${total||1}" value="${owned}" aria-label="图鉴进度"></progress><b>${owned} / ${total}</b>${unlocked?'<button class="text-btn" data-backs>纪念卡背已解锁</button>':""}`;
}
function readWall() {
  let items;
  try { items = JSON.parse(localStorage.getItem("cet6-display-v2")); } catch {}
  if (!Array.isArray(items)) return [];
  return items.filter((p,i) => cards.has(p?.id) && state.collection[p.id] &&
    typeof p.alt==="boolean" && (!p.alt||state.alternates[p.id]||(typeof wordMastery==="function"&&wordMastery(p.id).level===5)) &&
    items.findIndex(x=>x?.id===p.id && x.alt===p.alt)===i).slice(0,9);
}
let wall = [], backKey = "";
function equippedBack() {
  return Object.hasOwn(series,backKey) && packStats(series[backKey]).unlocked ? series[backKey] : null;
}
function pinLabel(id,alt) {
  return wall.some(p=>p.id===id&&p.alt===alt)?"移出展示墙":"加入展示墙";
}
function showTools(view,title) {
  const dialog=byId("utility-dialog");
  for(const id of ["preferences","drop-rules","showroom"]) byId(id).hidden=id!==view;
  byId("tool-title").textContent=title;
  dialog.classList.toggle("wide",view==="showroom");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function showWall() {
  const tiles=wall.map(({id,alt})=>{
    const c=cards.get(id);
    return `<button class="tier-${c.tier}" data-card="${id}" data-alternate="${alt}">${cardImage(c,true,alt)}<b>${alt?"✦ ":""}${c.word}</b></button>`;
  });
  while(tiles.length<9) tiles.push(`<button data-pick aria-label="选择展示词卡">＋</button>`);
  byId("showroom").innerHTML=`<p>点击空位前往图鉴，在已收集的卡片背面添加或移除。基础画和异画可分别展示。</p><div class="exhibits">${tiles.join("")}</div>`;
  showTools("showroom",`我的展示墙 · ${wall.length} / 9`);
}
function showBacks() {
  const current=equippedBack();
  byId("showroom").innerHTML=`<p>集齐一个卡包的全部单词后即可装备纪念卡背。词库扩充后，已解锁的卡背仍可使用。</p>
    <button class="text-btn" data-equip="" ${current?"":"disabled"}>${current?"恢复默认卡背":"正在使用默认卡背"}</button>
    <div class="exhibits backs">${Object.entries(series).map(([key,pack])=>{
      const {total,owned,unlocked}=packStats(pack);
      return `<button data-equip="${key}" aria-pressed="${current===pack}" ${unlocked?"":"disabled"}><img src="assets/${pack.cover}.webp" alt=""><b>${pack.name}</b><small>${current===pack?"已装备":unlocked?"点击装备":ico("lock")+owned+" / "+total}</small></button>`;
    }).join("")}</div>`;
  showTools("showroom","纪念卡背");
}
function setupAdventure() {
  wall=readWall();
  try { backKey=localStorage.getItem("cet6-back-v2")||""; } catch {}
  window.addEventListener("storage",e=>{
    if(e.key==="cet6-display-v2" || e.key===null) {
      wall=readWall();
      for (const pin of document.querySelectorAll("[data-pin]")) pin.textContent=pinLabel(+pin.dataset.pin,pin.dataset.alt==="true");
      if(document.querySelector("#utility-dialog[open] #showroom:not([hidden]) .exhibits:not(.backs)")) showWall();
    }
    if(e.key==="cet6-back-v2" || e.key===null) backKey=e.newValue||"";
  });
  const dialog=byId("utility-dialog");
  byId("tool-close").onclick=()=>dialog.close();
  byId("settings-open").onclick=()=>showTools("preferences","开包设置");
  byId("showroom").addEventListener("click",e=>{
    if(e.target.closest("[data-card]")) dialog.close();
  });
  document.addEventListener("click",e=>{
    const button=e.target.closest("button");
    const data=button?.dataset||{};
    if ("rules" in data) showTools("drop-rules",series[selectedSeries].name+" · 掉落规则");
    if ("backs" in data) showBacks();
    if ("wall" in data) showWall();
    if ("equip" in data) {
      if (data.equip && !packStats(series[data.equip]).unlocked) return;
      backKey=data.equip;
      rememberPreference("cet6-back-v2",backKey);
      const top=dialog.scrollTop;
      showBacks();
      dialog.scrollTop=top;
      dialog.querySelector(`[data-equip="${backKey}"]`)?.focus({preventScroll:true});
    }
    if ("pick" in data) {
      dialog.close();
      byId("search").value="";
      byId("series-filter").value=byId("rarity-filter").value="all";
      document.querySelector('[data-filter="owned"]').click();
    }
    if ("pin" in data) {
      const id=Number(data.pin),alt=data.alt==="true";
      const i=wall.findIndex(p=>p.id===id&&p.alt===alt);
      if (i>=0) wall.splice(i,1);
      else if(wall.length<9) wall.push({id,alt});
      else {button.textContent="展示墙已满，请先移除一张";return;}
      rememberPreference("cet6-display-v2",JSON.stringify(wall));
      button.textContent=pinLabel(id,alt);
      announce(i>=0?"已移出展示墙":"已加入展示墙");
    }
    const card=e.target.closest(".word-card");
    if (!card || (!("flip" in data) && (e.target.closest("button,a,select,label,summary,details,input") || window.getSelection()?.toString()))) return;
    if (card.classList.contains("flipped") && !("flip" in data)) return;
    card.querySelector(".tilt").removeAttribute("style");
    const flipped=card.classList.toggle("flipped");
    for (const face of card.querySelectorAll(".face")) {
      face.inert=face.classList.contains("front")===flipped;
      face.setAttribute("aria-hidden",String(face.inert));
    }
    const action=card.querySelector(flipped?".back [data-flip]":".front [data-flip]");
    if(e.detail===0) action.focus({preventScroll:true});
    card.closest("dialog").scrollTop=0;
    soundEffect("rustle",.3);
  });
  for(const el of [byId("card-slot"),byId("reveal-slot")]){
    const reset=()=>el.querySelector(".tilt")?.removeAttribute("style");
    el.addEventListener("pointerleave",reset);
    el.addEventListener("pointercancel",reset);
    el.addEventListener("pointerup",e=>{if(e.pointerType==="touch") reset();});
    el.addEventListener("pointermove",e=>{
      if (simplifyMotion()) return;
      const card=e.target.closest(".word-card");
      if(!card || card.classList.contains("flipped")) return reset();
      const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      const style=card.querySelector(".tilt").style;
      style.setProperty("--rx",(0.5-y)*8+"deg");
      style.setProperty("--ry",(x-.5)*10+"deg");
      style.setProperty("--shine",x*100+"% "+y*100+"%");
    },{passive:true});
  }
}
