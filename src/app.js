"use strict";

const byId = (id) => document.getElementById(id);
const cards = new Map(CARDS.map((card) => [card.id, card]));
let selectedSeries = Object.hasOwn(series,"mail") ? "mail" : Object.keys(series)[0];
let soundEnabled = true;
let autoUS = true;
let pronunciationAccent = "us";
try {
  if (localStorage.getItem("cet6-pronunciation-accent") === "gb") pronunciationAccent = "gb";
  const choice = localStorage.getItem("cet6-pack-theme");
  if (Object.hasOwn(series, choice)) selectedSeries = choice;
  autoUS = localStorage.getItem("cet6-auto-us") !== "off";
  soundEnabled = localStorage.getItem("cet6-pack-sound") !== "off";
} catch { /* Preferences can stay in memory. */ }
const sounds = new Map(["select","tear","rustle","collect","foil", ...Object.keys(RARITIES)].map(name => {
  const player = new Audio(`assets/sfx/${name}.wav`);
  player.preload = "auto";
  player.volume = 0.9;
  return [name, player];
}));
let playingEffect = null;
function stopEffect() {
  if (playingEffect) playingEffect.pause();
  playingEffect = null;
}

function rememberPreference(name, value) {
  try { localStorage.setItem(name, value); } catch { /* Browser storage is optional. */ }
}

function soundEffect(name, volume = .85) {
  if (!soundEnabled) return;
  stopEffect();
  const player = sounds.get(name);
  player.volume = volume;
  playingEffect = player;
  player.currentTime = 0;
  player.play().catch(error => {
    if (error.name !== "AbortError" && playingEffect === player) announce("音效未能播放，可以重新开启音效试听。");
  });
}
const storageKey = "cet6-word-loot-v1";
const maxHistory = 60;
const revealDialog = byId("reveal-dialog");
const cardDialog = byId("card-dialog");
const pronunciation = byId("pronunciation");
const dateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });

let saveAvailable = true;
let state = readState();
let ownedFilter = "all";
let albumPage = 0;
const albumPageSize = 36;
let activeCardId = null;
let showingAlternate = false;
let shownPackId = null;

function emptyState() {
  return { harborEdition:true, catalogSize: CARDS.length, earnedBacks: [], collection: {}, alternates: {}, favorites: [], packs: 0, draws: 0, history: [], pending: null, practice: {}, stats: cleanLog() };
}

function readState() {
  let raw;
  try {
    raw = localStorage.getItem(storageKey);
  } catch {
    saveAvailable = false;
    return emptyState();
  }
  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    return emptyState();
  }
}

// A compact ledger keeps two modes for all 6800 words within local storage.
function serializeProgress(progress) {
  const practice={};
  for(const [mode,entries] of Object.entries(progress.practice)){
    practice[mode]=Object.fromEntries(Object.entries(entries).map(([id,v])=>[id,
      [v.dueAt,v.qualifyAt,v.streak,+!!v.passed+2*!!v.needsPractice+4*!!v.reviewed+8*!!v.alternate+16*!!v.veteran]]));
  }
  return JSON.stringify({...progress,compact:1,practice});
}
function normalizeState(saved) {
  const normalized = emptyState();
  if (!saved || typeof saved !== "object") return normalized;
  let raw=saved.practice;
  if(saved.compact===1){
    raw={};
    for(const mode of ["listen","scene","recall","context"]){
      raw[mode]={};
      for(const [id,v]of Object.entries(saved.practice?.[mode]??{})){
        if(!Array.isArray(v)||!cards.has(+id)||String(+id)!==id)continue;
        const [dueAt,qualifyAt,streak,f]=v;
        raw[mode][id]={dueAt,qualifyAt,streak,passed:!!(f&1),needsPractice:!!(f&2),reviewed:!!(f&4),alternate:!!(f&8),veteran:!!(f&16)};
      }
    }
  }
  normalized.practice = normalizePractice(raw);
  normalized.stats = cleanLog(saved.stats);

  const count = (value) => Number.isSafeInteger(value) && value > 0 ? value : 0;
  for (const card of CARDS) {
    const copies = count(saved.collection?.[card.id]);
    if (copies) normalized.collection[card.id] = copies;
    const altCopies = Math.min(copies, count(saved.alternates?.[card.id]));
    if (alternatePrints[card.id] && altCopies) normalized.alternates[card.id] = altCopies;
  }
  normalized.earnedBacks = previousBacks(saved, normalized);
  const favorites = Array.isArray(saved.favorites) ? saved.favorites : [];
  normalized.favorites = [...new Set(favorites.filter((id) => normalized.collection[id] && cards.has(id)))];

  const history = Array.isArray(saved.history) ? saved.history : [];
  const packIds = new Set();
  for (const pack of history.slice(0, maxHistory)) {
    if (!count(pack?.id) || packIds.has(pack.id) || !Array.isArray(pack.pulls)) continue;
    const date = new Date(pack.date);
    if (!Number.isFinite(date.getTime())) continue;
    const pulls = pack.pulls.slice(0, 3).filter((pull) => cards.has(pull?.cardId)).map((pull) => ({
      cardId: pull.cardId,
      isNew: pull.isNew === true,
      alternate: Boolean(normalized.alternates[pull.cardId] && pull.alternate === true),
    }));
    if (!pulls.length) continue;
    normalized.history.push({ id: pack.id, theme: Object.hasOwn(series, pack.theme) ? pack.theme : "all", date: date.toISOString(), pulls });
    packIds.add(pack.id);
  }
  normalized.packs = Math.max(count(saved.packs), ...packIds);
  const ownedCopies = Object.values(normalized.collection).reduce((sum, copies) => sum + copies, 0);
  const recordedDraws = normalized.history.reduce((sum, pack) => sum + pack.pulls.length, 0);
  normalized.draws = Math.max(count(saved.draws), ownedCopies, recordedDraws);
  const pendingPack = normalized.history.find((pack) => pack.id === saved.pending?.id);
  if (pendingPack) {
    const visible = Math.min(pendingPack.pulls.length, count(saved.pending.visible));
    normalized.pending = {
      id: pendingPack.id,
      visible,
      summary: visible === pendingPack.pulls.length && saved.pending.summary === true,
    };
  }
  return normalized;
}

function saveState() {
  try {
    localStorage.setItem(storageKey,serializeProgress(state));
    saveAvailable = true;
  } catch {
    saveAvailable = false;
  }
  byId("save-status").textContent = saveAvailable ? "进度保存在当前浏览器" : "当前浏览器无法保存进度";
}

function updateProgress(change) {
  const apply = () => {
    if (saveAvailable) {
      const latest = readState();
      if (saveAvailable) state = latest;
    }
    change();
  };
  if (saveAvailable && navigator.locks) {
    navigator.locks.request(storageKey, apply).catch(() => announce("进度更新失败，请再试一次。"));
  } else {
    apply();
  }
}

function announce(message) {
  byId("announcement").textContent = message;
}

function tierBadge(tier) {
  return `<span class="tier tier-${tier}" title="${RARITIES[tier].label}">${tier}</span>`;
}

function cardButton(card, detail, alternate = false) {
  return `<button type="button" class="shelf-card tier-${card.tier}" data-card="${card.id}" data-alternate="${alternate}">
    ${cardImage(card, true, alternate)}<span><b lang="en">${card.word}</b><small>${detail}${alternate ? " · 异画" : ""}</small></span>${tierBadge(card.tier)}
  </button>`;
}

function emptyMessage(message, drawLink = false) {
  return `<div class="panel empty"><p>${message}</p>${drawLink ? '<button class="text-btn" type="button" data-page="home">前往开包</button>' : ""}</div>`;
}

function renderHome() {
  const pending = activePack();
  renderPackGroups();
  const theme = selectedSeries;
  const pack = series[theme];
  const stage = byId("pack-stage");
  stage.dataset.theme = theme;
  stage.parentElement.dataset.landscape = ["mail","rail"].includes(theme)?theme:"summit";
  stage.style.setProperty("--wrapper", `url("assets/${pack.cover}.webp")`);
  byId("pack-title").textContent = pack.name;
  showProgress(pack);
  const totalRate = pack.pools.reduce((n,p) => n + p.rate, 0);
  byId("odds").innerHTML = pack.pools.map(pool => {
    const tier = pool.entries[0].card.tier;
    const chance=+(100*pool.rate/totalRate).toFixed(1);
    return `<li class="tier-${tier}">${tierBadge(tier)}<span class="tier-label">${RARITIES[tier].label}</span><i style="--rate:${chance}%"></i><strong>${chance}%</strong></li>`;
  }).join("");
  byId("rule-rates").innerHTML=byId("odds").innerHTML;
  byId("pack-odds-note").textContent =
    "三连抽不重复。相同词义累计抽到 5、8、12 次后，同档权重降至 70%、50%、35%。同义异画合计。";
  if (theme !== "meme" && pack.pools.some(pool => pool.entries.some(entry => entry.alternate))) {
    byId("pack-odds-note").textContent += " 两版均可抽时，异画初始占 25%。";
  }
  if (pack.description) byId("pack-odds-note").textContent = pack.description + " " + byId("pack-odds-note").textContent;
  for (const button of byId("pack-picker").querySelectorAll("[data-theme]")) {
    button.setAttribute("aria-pressed", String(button.dataset.theme === theme));
    button.disabled = opening;
  }
  renderCollection();
  byId("pack-hit").setAttribute("aria-label", `拆开${pack.name}`);
  const resume = byId("resume-pack");
  resume.hidden = !pending;
  byId("stage-note").hidden=Boolean(pending);
  if (pending) resume.textContent = `继续查看上包 · ${series[pending.theme].name} ${state.pending.visible}/${pending.pulls.length}`;
  byId("stage-note").textContent = theme === "meme" ? "每张都是梗图 · 点击或右滑撕开封口" : "点击卡包或向右滑动撕开封口";
  const recent = state.history.flatMap((pack) => {
    const pulls = pack.id === pending?.id ? pack.pulls.slice(0, state.pending.visible) : pack.pulls;
    return [...pulls].reverse();
  }).filter((pull, index, list) => list.findIndex((item) => item.cardId === pull.cardId && item.alternate === pull.alternate) === index).slice(0, 3);
  const showRecent = theme === "all" && recent.length;
  byId("shelf-title").textContent = showRecent ? "最近掉落" : `${pack.name} · 卡面预览`;
  const shelf = (showRecent ? recent : pack.preview.map(cardId => ({cardId}))).map((pull) => {
    const card = printCard(cards.get(pull.cardId), pull.alternate);
    return cardButton(card, card.meaning, pull.alternate);
  });
  byId("shelf-grid").innerHTML = shelf.join("");
}

function renderAlbum() {
  const query = normalizedAnswer(byId("search").value);
  const rarity = byId("rarity-filter").value;
  const owned = CARDS.filter((card) => state.collection[card.id]).length;
  byId("album-summary").textContent = `已收集 ${owned} / ${CARDS.length} 个词 · ${Object.keys(state.alternates).length} / ${Object.keys(alternatePrints).length} 款异画 · 已收藏 ${state.favorites.length} 个词`;
  const selectedPack=series[byId("series-filter").value];
  albumMeter(selectedPack);
  const visible = CARDS.filter((card) => {
    if (ownedFilter === "master" && wordMastery(card.id).level<5) return false;
    if (ownedFilter === "trained" && wordMastery(card.id).level === 1) return false;
    if (ownedFilter === "owned" && !state.collection[card.id]) return false;
    if (ownedFilter === "favorite" && !state.favorites.includes(card.id)) return false;
    const mask=printIndex.get(selectedPack).get(card.id);
    if (!mask || (ownedFilter==="alternate" && !(mask & 2))) return false;
    if (rarity !== "all" && card.tier !== rarity) return false;
    return matchesStudyWord(card,query);
  });

  const pages = Math.ceil(visible.length / albumPageSize);
  albumPage = Math.min(albumPage, Math.max(0, pages - 1));
  byId("album-pager").hidden = pages <= 1;
  byId("album-page").textContent = `${albumPage + 1} / ${pages} 页 · ${visible.length} 词`;
  byId("album-prev").disabled = albumPage === 0;
  byId("album-next").disabled = albumPage + 1 >= pages;
  const pageCards = visible.slice(albumPage * albumPageSize, (albumPage + 1) * albumPageSize);
  byId("album-grid").innerHTML = visible.length ? pageCards.map((card) => {
    const onlyAlt=ownedFilter==="alternate" || printIndex.get(selectedPack).get(card.id)===2;
    const amount = (onlyAlt ? state.alternates : state.collection)[card.id] ?? 0;
    const favorite = state.favorites.includes(card.id);
    const edition = alternatePrints[card.id];
    const showOther = onlyAlt || (edition?.meme && (byId("series-filter").value === "meme" || (query && edition.meme.includes(query)))) || !series[byId("series-filter").value].includes(card) ||
      (query && edition?.sense?.meaning.includes(query));
    const level = wordMastery(card.id).level;
    const alternate = Boolean(showOther && edition && (state.alternates[card.id]||level===5));
    return `<button type="button" class="album-card rank-${level} tier-${card.tier}${amount ? "" : " missing"}" data-card="${card.id}" data-alternate="${alternate}">
      <span class="album-art">${cardImage(card, true, alternate)}${amount?"":ico("lock")}${tierBadge(card.tier)}${edition ? `<small class="edition-chip">${state.alternates[card.id] ? "✦ 异画已获得" : level===5?"✵ 精通解锁":"◇ 含异画"}</small>` : ""}</span>
      <span class="album-word"><b lang="en">${card.word}</b>${favorite ? '<span class="favorite-mark" aria-label="已收藏">★</span>' : ""}</span>
      ${printLabel(level)}
      <span class="album-info"><span>${printCard(card, onlyAlt || alternate).meaning}</span><span>${amount ? `×${amount}` : "未收集"}</span></span>
    </button>`;
  }).join("") : emptyMessage("没有符合当前筛选的词卡。", ownedFilter === "owned" && owned === 0);
}

function renderHistory() {
  const summary = `已开 ${state.packs} 包 · 累计抽到 ${state.draws} 张词卡`;
  byId("history-summary").textContent = state.packs > maxHistory ? `${summary} · 显示最近 ${maxHistory} 包` : summary;
  byId("history-list").innerHTML = state.history.length ? state.history.map((pack) => `
    <article class="panel history-entry">
      <div class="history-date"><strong>${series[pack.theme].name} · ${pack.pulls.length} 张</strong><time datetime="${pack.date}">${dateFormat.format(new Date(pack.date))}</time></div>
      <div class="history-cards">${pack.pulls.map(({ cardId, alternate }) => {
        const card = cards.get(cardId);
        return `<button type="button" class="tier-${card.tier}" data-card="${card.id}" data-alternate="${alternate}">${tierBadge(card.tier)}<span lang="en">${card.word}</span>${alternate ? " · 异画" : ""}</button>`;
      }).join("")}</div>
    </article>`).join("") : emptyMessage("你的第一包词卡还在等你。", true);
}

function renderPage(focus = false) {
  stopPronunciation();
  const requested = location.hash.slice(1);
  const innerPages = ["album", "practice", "town", "profile", "history"];
  const page = innerPages.includes(requested) ? requested : "home";
  byId("beta-feedback").href = feedbackUrl(page);
  for (const id of ["home", ...innerPages]) byId(id).hidden = id !== page;
  for (const nav of document.querySelectorAll(".nav-btn")) {
    if (nav.dataset.page === page) nav.setAttribute("aria-current", "page");
    else nav.removeAttribute("aria-current");
  }
  if (page === "home") renderHome();
  else renderCollection();
  if (page === "album") renderAlbum();
  if (page === "practice") renderPractice();
  if (page === "history") renderHistory();
  if (focus) {
    byId(`${page}-title`).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

function wordCard(baseCard, animated = false, alternate = false) {
  const card = printCard(baseCard, alternate);
  const copies = senseCopies(card, alternate, state);
  const favorite = state.favorites.includes(card.id);
  const edition = alternatePrints[card.id];
  const meme = alternate ? edition?.meme : card.meme;
  const level = wordMastery(card.id).level;
  const ext = !card.audio && level >= 3 && extendedSenses[card.id];
  return `<article class="word-card rank-${level} tier-${card.tier}${animated ? " revealed" : ""}${alternate ? " alt-print" : ""}">
    <div class="tilt"><div class="turn">
    <section class="face front" aria-label="词卡正面">
      <div class="word-card-top"><span>${tierBadge(card.tier)} <small>${RARITIES[card.tier].label}</small></span><small>CET-6 · ${String(card.id).padStart(4, "0")}</small></div>
      <figure class="print-window">${level>=4?printGlow(card.id,level):""}${cardImage(card, false, alternate)}${alternate ? `<figcaption>✦ 异画 · ${edition.title}</figcaption>` : ""}</figure>
      <div class="word-body">
        ${meme ? `<span class="meme-tag">${meme}</span>` : ""}
        <div class="word-heading"><h3 lang="en">${card.word}</h3>
          <button type="button" class="card-icon-btn" data-say="${card.id}" data-edition="${alternate?1:0}" aria-label="播放 ${card.word} 的发音">${ico("sound")} 发音</button></div>
        <span class="word-ipa" lang="en">${card.ipa}</span>
        <p class="meaning"><i lang="en">${card.pos}</i>${card.meaning}</p>
      </div>
      <div class="face-foot">
        <button type="button" data-flip>${ico("switch")} 翻面看例句与练习</button>
        ${state.collection[card.id] ? `<button type="button" class="card-icon-btn" data-favorite="${card.id}" aria-pressed="${favorite}">${favorite ? "★ 已收藏" : "☆ 收藏"}</button>` : ""}
      </div>
    </section>
    <section class="face back" inert aria-hidden="true" aria-label="词卡背面">
      ${studyNotes(card,alternate,animated && autoUS)}
      ${ext ? `<details class="sense-note"><summary>银箔解锁 · ${ext[0]}</summary><p lang="en">${ext[1]}</p><p>${ext[2]}</p><button type="button" class="text-btn" data-say="${card.id}" data-audio="extended">听拓展例句</button></details>` : ""}
      ${edition?.sense?`<button type="button" class="compare-prints" data-compare="${card.id}">${ico("switch")} 一词两境 · 对照两种用法</button>`:""}
      ${masteryPanel(card.id, alternate)}
      <div class="notes-meta">
        <div class="edition-ribbon">${printLabel(level)}<small>该词义 ×${copies}${copies >= 5 ? " · 已降权" : ""}</small></div>
        <p class="rating-line">${baseCard.rating.length} 个字母 · ${baseCard.rating.level?"难度参考 "+baseCard.rating.level:"按拼写估算难度"}</p>
      </div>
      <div class="word-actions">
        <a class="text-btn beta-link" href="${feedbackUrl("card",card.id,null,alternate)}" target="_blank" rel="noopener">反馈这张词卡</a>
        ${state.collection[card.id]?`<button type="button" class="text-btn" data-pin="${card.id}" data-alt="${alternate}">${pinLabel(card.id,alternate)}</button>`:""}
      </div>
    </section>
    </div></div>
  </article>`;
}

function showCard(id, alternate = false) {
  stopPronunciation();
  const card = cards.get(id);
  if (!card) return;
  activeCardId = id;
  const mastered = wordMastery(id).level===5;
  const canAlternate = state.alternates[id] || (mastered && alternatePrints[id]);
  showingAlternate = Boolean(alternate && canAlternate);
  byId("card-dialog-title").textContent = state.collection[id] ? `单词卡 · 已收集 ${state.collection[id]} 张` : "单词卡 · 预览";
  const edition = alternatePrints[id];
  const switcher = !edition ? "" : `<div class="print-options" aria-label="卡面版本">
    <button type="button" data-card="${id}" aria-pressed="${!showingAlternate}">基础画</button>
    <button type="button" data-card="${id}" data-alternate="true" aria-pressed="${showingAlternate}" ${canAlternate ? "" : "disabled"}>${edition.title}${edition.sense ? " · " + edition.sense.meaning : ""} · ${state.alternates[id] ? "异画" : mastered ? "精通解锁" : "抽取或精通解锁"}</button>
  </div>`;
  byId("card-slot").innerHTML = switcher + wordCard(card, false, showingAlternate);
  if (!cardDialog.open) cardDialog.showModal();
}

function activePack() {
  return state.pending && state.history.find((pack) => pack.id === state.pending.id);
}

const packetButton = byId("pack-hit");
let opening = false;
let dragOrigin = null;
let suppressClick = false;

function startOpening(size) {
  if (opening || revealDialog.open || cardDialog.open) return;
  const previousPackId = state.pending?.id;
  opening = true;
  const theme = selectedSeries;
  const simple = simplifyMotion();
  packetButton.dataset.amount = size;
  soundEffect(simple ? "rustle" : "tear");
  foilBurst(packetButton.querySelector(".shards"), 24);
  packetButton.classList.add("tearing");
  const delay = simple ? 0 : 840;
  setTimeout(() => {
    packetButton.classList.remove("tearing");
    opening = false;
    if (!byId("home").hidden) updateProgress(() => openPack(size, theme, previousPackId));
  }, delay);
}

packetButton.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || opening) return;
  dragOrigin = event.clientX;
  if (!simplifyMotion()) soundEffect("rustle", .46);
  suppressClick = false;
  packetButton.setPointerCapture(event.pointerId);
});
packetButton.addEventListener("pointermove", (event) => {
  if (dragOrigin === null || !event.isPrimary) return;
  const distance = Math.max(0, Math.min(58, event.clientX - dragOrigin));
  packetButton.style.setProperty("--drag", distance + "px");
  packetButton.style.setProperty("--progress", distance / 58);
  if (distance < 58) return;
  dragOrigin = null;
  suppressClick = true;
  packetButton.style.removeProperty("--drag"); packetButton.style.removeProperty("--progress");
  startOpening(1);
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
  packetButton.addEventListener(type, () => {
    dragOrigin = null;
    packetButton.style.removeProperty("--drag"); packetButton.style.removeProperty("--progress");
  });
}
packetButton.addEventListener("click", (event) => {
  if (suppressClick && event.detail) event.stopPropagation();
  suppressClick = false;
});

function openPack(size, theme, previousPackId) {
  if (revealDialog.open || cardDialog.open) return;
  if (activePack() && state.pending.id !== previousPackId) {
    showReveal();
    return;
  }

  const pulls = collectPack(theme, state, size);
  const { packs } = state;
  const pack = { id: packs + 1, theme, date: new Date().toISOString(), pulls };
  state.packs += 1;
  state.draws += size;
  state.history = [pack, ...state.history].slice(0, maxHistory);
  state.pending = { id: pack.id, visible: 0, summary: false };
  saveState();
  renderPage();
  showReveal();
}

function showReveal() {
  stopPronunciation();
  const pack = activePack();
  if (!pack) return;
  shownPackId = pack.id;
  renderReveal();
  if (!revealDialog.open) revealDialog.showModal();
  revealDialog.querySelector("[data-reveal], [data-finish-pack]")?.focus({ preventScroll: true });
}

function renderReveal() {
  const pack = activePack();
  if (!pack) return;
  const { visible, summary } = state.pending;
  const { pulls } = pack;
  const title = byId("reveal-title");
  const slot = byId("reveal-slot");
  const actions = byId("reveal-actions");
  const theme = series[pack.theme];
  revealDialog.dataset.theme = pack.theme;
  const skin=equippedBack();
  revealDialog.style.setProperty("--wrapper", `url("assets/${(skin||theme).cover}.webp")`);
  revealDialog.classList.toggle("commemorative",!!skin);
  byId("pack-steps").innerHTML = pulls.map((_, index) => `<i class="${index < visible ? "opened" : ""}"></i>`).join("");
  const revealButton = (label) => `<button type="button" class="pixel-btn primary" data-reveal>${label}</button>`;
  const closeButton = '<button type="button" class="pixel-btn primary" data-finish-pack>收下词卡</button>';
  if (!visible) {
    title.textContent = `${theme.name} · ${pulls.length} 张待揭晓`;
    slot.innerHTML = `<div class="reveal-theatre">${pulls.length>1 ? '<div class="deck-wings" aria-hidden="true"><i></i><i></i></div>' : ""}<button type="button" class="reveal-back" data-reveal>
      <span class="deck-cover" aria-hidden="true"></span><strong>${skin ? skin.name+" · 纪念" : theme.name}</strong><small>点击翻开第一张</small>
    </button></div>`;
    actions.replaceChildren();
    return;
  }
  if (summary) {
    title.textContent = `本包收获 · ${pulls.length} 张`;
    slot.innerHTML = `<div class="reveal-summary">${pulls.map(({ cardId, isNew, alternate }) => {
      const card = printCard(cards.get(cardId), alternate);
      return cardButton(card, `${card.meaning} · ${isNew ? "新词" : "已收集的词"}`, alternate);
    }).join("")}</div>`;
    actions.innerHTML = closeButton + '<button type="button" class="pixel-btn secondary" data-study-pack>练习本包</button>';
    return;
  }
  const { cardId, isNew, alternate } = pulls[visible - 1];
  title.textContent = `${theme.name} · ${visible} / ${pulls.length}`;
  const tier = alternate ? "SSR" : cards.get(cardId).tier;
  slot.innerHTML = `<div class="reveal-moment tier-${tier}${alternate ? " foil-moment":""}"><div class="confetti" aria-hidden="true"></div><div class="arrival-rays" aria-hidden="true"></div>${wordCard(cards.get(cardId), true, alternate)}</div>` +
    `<p class="drop-status">${alternate ? '<span class="pull-notice">✦ 异画入册</span>' : isNew ? '<span class="pull-notice">新词入册</span>' : "重复词卡 · 已增加持有数量"}</p>`;
  actions.innerHTML = visible < pulls.length ? revealButton("翻下一张") :
    pulls.length > 1 ? revealButton("查看本包") : closeButton;
}

function advanceReveal(expectedId, expectedVisible) {
  const pack = activePack();
  if (!revealDialog.open || !pack || pack.id !== expectedId || state.pending.visible !== expectedVisible) return;
  if (state.pending.summary) return;
  if (state.pending.visible < pack.pulls.length) {
    state.pending.visible += 1;
  }
  else state.pending.summary = true;
  saveState();
  renderReveal();
  revealDialog.scrollTop = 0;
  const say = revealDialog.querySelector("[data-say]");
  if (autoUS && say && !state.pending.summary) playPronunciation(say, "us");
  else stopPronunciation();
  revealCue(pack, state.pending);
  const next = revealDialog.querySelector("#reveal-actions button");
  next?.focus({ preventScroll: true });
}

function dismissReveal() {
  const packId = shownPackId;
  updateProgress(() => finishReveal(packId));
}

revealDialog.addEventListener("cancel", event => {
  event.preventDefault();
  dismissReveal();
});

function finishReveal(expectedId) {
  if (state.pending?.id !== expectedId) {
    if (shownPackId === expectedId && revealDialog.open) revealDialog.close();
    return;
  }
  state.pending = null;
  soundEffect("collect");
  saveState();
  revealDialog.close();
  renderPage();
}

function toggleFavorite(button) {
  const id = Number(button.dataset.favorite);
  if (!state.collection[id]) return;
  const add = !state.favorites.includes(id);
  state.favorites = add ? [...state.favorites, id] : state.favorites.filter((value) => value !== id);
  saveState();
  button.setAttribute("aria-pressed", String(add));
  button.textContent = add ? "★ 已收藏" : "☆ 收藏";
  announce(add ? "已收藏词卡" : "已取消收藏");
  if (!byId("album").hidden) renderAlbum();
}

const networkVoice = byId("network-voice");
networkVoice.checked = preferNetwork;
networkVoice.addEventListener("change", () => {
  preferNetwork = networkVoice.checked;
  rememberPreference("cet6-network-voice", preferNetwork ? "on" : "off");
  offlineUntil = 0;
  selectAccent(pronunciationAccent);
  announce(preferNetwork ? "仅在缺少随站真人录音时，联网获取读音。" : "已切换为仅使用本站音频。");
});

let playRequest = 0;

function stopPronunciation() {
  playRequest += 1;
  cancelVoiceTransfer();
  pronunciation.onerror = null;
  pronunciation.pause();
}

function wordVoiceLabel(id, alternate = false) {
  if (alternate && alternateVoiceIds.has(id)) return "合成语音";
  if (preferNetwork && onlineClips[pronunciationAccent][id]) return "联网真人 · 本地备用";
  return humanWordClips[pronunciationAccent].has(id) ? "真人录音" : "合成语音";
}

function accentPicker(id, manual = false, alternate = false) {
  const source = id ? `<span class="voice-source" data-word-voice="${id}" data-alternate="${Number(alternate)}">${wordVoiceLabel(id, alternate)}</span>` : "";
  return `<label class="accent-choice"><span>${manual ? "手动发音" : "口音"}</span>
    <select data-pronunciation-accent aria-label="朗读口音">
      <option value="us"${pronunciationAccent === "us" ? " selected" : ""}>美式</option>
      <option value="gb"${pronunciationAccent === "gb" ? " selected" : ""}>英式</option>
    </select></label>${source}`;
}

document.addEventListener("change", (event) => {
  if (!event.target.matches("[data-pronunciation-accent]")) return;
  selectAccent(event.target.value);
});
function selectAccent(accent){
  stopPronunciation();
  pronunciationAccent = accent === "gb" ? "gb" : "us";
  for (const button of document.querySelectorAll("[data-listen-accent]")){
    button.setAttribute("aria-pressed",String(button.dataset.listenAccent===pronunciationAccent));
  }
  rememberPreference("cet6-pronunciation-accent", pronunciationAccent);
  for (const select of document.querySelectorAll("[data-pronunciation-accent]")) select.value = pronunciationAccent;
  for (const label of document.querySelectorAll("[data-word-voice]")) {
    label.textContent = wordVoiceLabel(Number(label.dataset.wordVoice), label.dataset.alternate === "1");
  }
}

function playPronunciation(button, accent = pronunciationAccent) {
  const card = cards.get(Number(button.dataset.say));
  if (!card) return;
  stopEffect();
  stopPronunciation();
  const request = playRequest;
  if (button.dataset.playLabel) {
    button.textContent = button.dataset.playLabel;
    delete button.dataset.playLabel;
  }
  let kind = ["example", "extended", "sense"].includes(button.dataset.audio) ? button.dataset.audio : "word";
  if (kind === "word" && button.dataset.edition === "1" && alternateVoiceIds.has(card.id)) kind="alternate";
  // Only the new headword recordings have a separate original Piper file.
  const remote = preferNetwork && kind === "word" && onlineClips[accent][card.id];
  const hasBackup = remote || (kind === "word" && extraHumanClips[accent].has(card.id));
  function showSource(value) {
    if (!hasBackup || accent !== pronunciationAccent) return;
    for (const label of document.querySelectorAll(`[data-word-voice="${card.id}"]`)) {
      if (label.dataset?.alternate === "1" && alternateVoiceIds.has(card.id)) continue;
      label.textContent = value;
    }
  }
  function playClip(suffix, objectURL) {
    const url = objectURL || new URL(`assets/audio/${accent}/${card.id}-${suffix}.mp3`, location.href).href;
    let failed = false;
    function fail(error) {
      // A media error may also reject play(). Handle it once and never revive a stopped request.
      if (failed || request !== playRequest || error?.name === "AbortError") return;
      failed = true;
      pronunciation.onerror = null;
      if (suffix === "human" && error?.name !== "NotAllowedError") {
        announce("真人录音暂不可用，已切换到同口音合成语音。");
        playClip("word");
        return;
      }
      if (!button.dataset.listenAccent) {
        button.dataset.playLabel = button.textContent;
        button.textContent = "重试播放";
      }
      announce("发音播放失败，请再试一次。");
    }
    showSource(suffix === "human" ? "真人录音" : "合成语音（备用）");
    if (pronunciation.src !== url || pronunciation.error) pronunciation.src = url;
    else pronunciation.currentTime = 0;
    pronunciation.onerror = () => { if (pronunciation.error) fail(pronunciation.error); };
    pronunciation.play().catch(fail);
  }
  if (remote) {
    showSource("加载真人录音…");
    getRecording(remote).then(url => {
      if (request === playRequest) playClip("human", url);
    }, () => {
      if (request === playRequest) playClip("word");
    });
  } else playClip(hasBackup ? "human" : kind);
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { page, draw, card, filter, close, favorite, say, trainCard } = button.dataset;
  if (button.hasAttribute("data-field")){
    const group=button.closest(".field-panels");
    for(const tab of group.querySelectorAll("[data-field]"))tab.setAttribute("aria-pressed",String(tab===button));
    for(const panel of group.querySelectorAll("[data-pane]"))panel.hidden=panel.dataset.pane!==button.dataset.field;
    return;
  }
  if (button.hasAttribute("data-translation")) {
    const line=button.closest(".example-note").querySelector(".sentence-zh");
    line.hidden=!line.hidden;
    button.setAttribute("aria-expanded",String(!line.hidden));
    button.textContent=line.hidden?"显示译文":"隐藏译文";
  } else if (button.dataset.theme) {
    switchPack(button.dataset.theme);
  } else if (button.id === "resume-pack") {
    if (!opening) updateProgress(showReveal);
  } else if (button.id === "auto-us") {
    autoUS = !autoUS;
    rememberPreference("cet6-auto-us", autoUS ? "on" : "off");
    if (!autoUS) stopPronunciation();
    renderCollection();
  } else if (button.id === "sound-toggle") {
    soundEnabled = !soundEnabled;
    if (soundEnabled) soundEffect("C");
    else stopEffect();
    rememberPreference("cet6-pack-sound", soundEnabled ? "on" : "off");
    renderCollection();
  } else if (page) {
    if (button.classList.contains("total")) {
      byId("search").value="";
      byId("series-filter").value=byId("rarity-filter").value="all";
      document.querySelector('[data-filter="all"]').click();
    }
    const hash = page === "home" ? "" : `#${page}`;
    if (location.hash !== hash) location.hash = hash;
    else renderPage(true);
  } else if (draw) {
    startOpening(Number(draw));
  } else if (card) {
    const inSwitcher = button.closest(".print-options");
    showCard(Number(card), button.dataset.alternate === "true");
    if (inSwitcher) byId("card-slot").querySelector('[aria-pressed="true"]')?.focus();
  } else if (filter) {
    ownedFilter = filter;
    albumPage = 0;
    for (const option of document.querySelectorAll("[data-filter]")) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    renderAlbum();
  } else if (close) {
    if (close === "reveal") dismissReveal();
    else cardDialog.close();
  } else if (favorite) {
    updateProgress(() => toggleFavorite(button));
  } else if (say) {
    if(button.dataset.listenAccent)selectAccent(button.dataset.listenAccent);
    playPronunciation(button);
  } else if (trainCard) {
    const word = cards.get(Number(trainCard));
    if (!word) return;
    if (cardDialog.open) cardDialog.close();
    if (revealDialog.open) dismissReveal();
    if (location.hash !== "#practice") location.hash = "#practice";
    if (button.dataset.mode && Object.hasOwn(practiceModes, button.dataset.mode)) setPracticeMode(button.dataset.mode);
    startPractice(word, false, button.dataset.alternate === "true");
  } else if (button.hasAttribute("data-reveal")) {
    const visible = state.pending?.visible;
    const packId = shownPackId;
    updateProgress(() => advanceReveal(packId, visible));
  } else if (button.hasAttribute("data-study-pack")) {
    const pack = activePack();
    if (pack && state.pending.summary) studyPulls(pack);
  } else if (button.hasAttribute("data-finish-pack")) {
    const packId = shownPackId;
    updateProgress(() => finishReveal(packId));
  }
});

revealDialog.addEventListener("close", () => {
  shownPackId = null;
  renderPage();
});
cardDialog.addEventListener("close", () => {
  stopPronunciation();
  activeCardId = null;
  if (!byId("album").hidden) {
    const trigger = document.querySelector(".album-card[data-card]:focus");
    if (!trigger && document.activeElement === document.body) byId("album-title").focus({ preventScroll: true });
  }
});
function resetAlbumPage() {
  albumPage = 0;
  renderAlbum();
}
byId("search").addEventListener("input", resetAlbumPage);
byId("rarity-filter").addEventListener("change", resetAlbumPage);
byId("series-filter").addEventListener("change", resetAlbumPage);
for (const [key, pack] of Object.entries(series)) {
  if (key !== "all") byId("series-filter").add(new Option(pack.name, key));
}
for (const [id, step] of [["album-prev", -1], ["album-next", 1]]) {
  byId(id).addEventListener("click", () => {
    albumPage += step;
    renderAlbum();
    byId("album-grid").querySelector("button")?.focus();
  });
}
window.addEventListener("hashchange", () => renderPage(true));
window.addEventListener("storage", (event) => {
  if (event.key !== storageKey && event.key !== null) return;
  if (!saveAvailable) return;
  const latest = readState();
  if (!saveAvailable) return;
  state = latest;
  renderPage();
  if (revealDialog.open && activePack()?.id !== shownPackId) revealDialog.close();
  else if (revealDialog.open) renderReveal();
  if (cardDialog.open && activeCardId) showCard(activeCardId, showingAlternate);
});

setupPackGroups();
byId("pack-picker").innerHTML = Object.entries(series).map(([key, pack]) => `
  <button type="button" data-theme="${key}" aria-pressed="false">
    <img alt="" src="assets/${pack.cover}.webp" width="28" height="40">
    <span><b>${pack.name}</b><small>${pack.count} 词</small></span>
  </button>`).join("");
for (const [tier, { label }] of Object.entries(RARITIES)) {
  byId("rarity-filter").add(new Option(`${tier} · ${label}`, tier));
}
if (!saveAvailable) byId("save-status").textContent = "当前浏览器无法保存进度";
setupAdventure();
initPractice();
renderPage();
document.body.classList.remove("loading");
byId("loading-status").remove();

// Shared links open a preview without claiming the card or changing study progress.
window.addEventListener("DOMContentLoaded",()=>{
  const url=new URL(location.href);
  const word=url.searchParams.get("word");
  const entry=word&&cardsBySpelling.get(word.trim().toLowerCase());
  if(!entry || url.hash!=="#album" || document.querySelector("dialog[open]"))return;
  showCard(entry.id);
  const card=byId("card-slot").querySelector(".word-card");
  card.classList.add("flipped");
  for(const face of card.querySelectorAll(".face")){
    face.inert=face.classList.contains("front");
    face.setAttribute("aria-hidden",String(face.inert));
  }
  cardDialog.scrollTop=0;
  card.querySelector(".back [data-flip]").focus({preventScroll:true});
  cardDialog.addEventListener("close",()=>{
    const here=new URL(location.href);
    here.searchParams.delete("word");
    history.replaceState(history.state,"",here);
  },{once:true});
},{once:true});
