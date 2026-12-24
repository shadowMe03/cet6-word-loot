"use strict";

const series = {
  ...spotlightPacks,
  all: { name: "基础词汇包", short: "综合", cover: "field-pack", preview: [484, 1037, 449], includes: () => true },
  verb: { name: "动词工坊", short: "动词", cover: "pack-verb", preview: [72, 73, 74], includes: card => card.pos.split(" / ").includes("v.") },
  noun: { name: "名词藏馆", short: "名词", cover: "pack-noun", preview: [71, 77, 78], includes: card => card.pos.split(" / ").includes("n.") },
  wild: { name: "山海远征", short: "风景", cover: "pack-wild", preview: [61, 1197, 1366], includes: card => (card.id >= 61 && card.id <= 69) || [429, 826, 1513].includes(card.id) || card.theme === "wild" },
  campus: { name: "学术书院", short: "学研", cover: "pack-campus", preview: [124, 249, 271], includes: card => card.theme === "campus" },
  port: { name: "商贸港湾", short: "商贸", cover: "pack-port", preview: [305, 325, 346], includes: card => card.theme === "port" },
  works: { name: "百工机房", short: "工程", cover: "pack-works", preview: [410, 475, 491], includes: card => card.theme === "works" },
  culture: { name: "人文剧场", short: "人文", cover: "pack-culture", preview: [512, 546, 571], includes: card => card.theme === "culture" },
};
const alternateChance = 0.25;

function printCard(card, alternate) {
  const sense = alternate && alternatePrints[card.id]?.sense;
  return sense ? { ...card, ...sense, audio: "sense" } : card;
}

// A change of illustration alone never resets a meaning's draw count.
function senseCopies(card, alternate, progress) {
  const total = progress.collection[card.id] ?? 0;
  if (!alternatePrints[card.id]?.sense) return total;
  const other = progress.alternates[card.id] ?? 0;
  return alternate ? other : total - other;
}

function repeatWeight(copies) {
  if (copies >= 12) return 0.35;
  if (copies >= 8) return 0.5;
  if (copies >= 5) return 0.7;
  return 1;
}

// Each word starts with one unit of weight. Only eligible senses enter a POS pack.
for (const pack of Object.values(series)) {
  const entries = [];
  pack.count = 0;
  for (const card of CARDS) {
    const base = pack.includes(card) && (!pack.allows || pack.allows(card, false));
    const alt = alternatePrints[card.id] && pack.includes(printCard(card, true)) && (!pack.allows || pack.allows(card, true));
    if (!base && !alt) continue;
    pack.count++;
    if (base) entries.push({ card, alternate: false, share: alt ? 1 - alternateChance : 1 });
    if (alt) entries.push({ card, alternate: true, share: base ? alternateChance : 1 });
  }
  if (!pack.preview) {
    const candidates = entries.filter(entry => !entry.alternate);
    const unique = candidates.filter(({card}) => card.art);
    pack.preview = [0.14, 0.48, 0.83].map(f => unique[Math.floor(unique.length * f)]?.card.id).filter(Boolean);
  }
  pack.pools = Object.entries(RARITIES).map(([tier, rarity]) => ({
    rate: rarity.rate,
    entries: entries.filter(entry => entry.card.tier === tier),
  })).filter(pool => pool.entries.length);
  if (pack.byCount) {
    for (const pool of pack.pools) pool.rate = new Set(pool.entries.map(e => e.card.id)).size;
  }
}

function drawPrint(theme, progress, random = Math.random, excluded) {
  let pools = series[theme].pools;
  if (excluded?.size) {
    const available = pools.map(pool => ({
      rate: pool.rate, entries: pool.entries.filter(e => !excluded.has(e.card.id))
    })).filter(p => p.entries.length);
    if (available.length) pools = available;
  }
  let roll = random() * pools.reduce((sum, pool) => sum + pool.rate, 0);
  const pool = pools.find(entry => {
    roll -= entry.rate;
    return roll < 0;
  }) ?? pools.at(-1);
  const weights = pool.entries.map(({ card, alternate, share }) =>
    share * repeatWeight(senseCopies(card, alternate, progress)));
  let ticket = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [index, weight] of weights.entries()) {
    ticket -= weight;
    if (ticket < 0) return pool.entries[index];
  }
  return pool.entries.at(-1);
}

function collectPrint(theme, progress, random = Math.random, excluded) {
  const { card, alternate } = drawPrint(theme, progress, random, excluded);
  const copies = progress.collection[card.id] ?? 0;
  if (alternate) progress.alternates[card.id] = (progress.alternates[card.id] ?? 0) + 1;
  progress.collection[card.id] = copies + 1;
  return { cardId: card.id, isNew: copies === 0, alternate };
}


function collectPack(theme, progress, size, random = Math.random) {
  const seen = new Set();
  return Array.from({length:size}, () => {
    const pull = collectPrint(theme, progress, random, seen);
    seen.add(pull.cardId);
    return pull;
  });
}
