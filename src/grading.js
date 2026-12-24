"use strict";

// Rarity is stable across illustrations and independent of earned mastery.
function gradeWord(word, [hits, months, level]) {
  const key = word.toLowerCase();
  const length = key.replace(/[^a-z]/g, "").length;
  const frequency = hits === null ? 10 : Math.min(50, Math.round(8 * Math.log2(1 + hits) + 1.65 * months));
  const difficulty = level ? { A1:6, A2:12, B1:18, B2:24, C1:30, C2:36 }[level] :
    Math.min(32, 14 + 4 * (key.match(/[aeiouy]+/g) || []).length);
  const score = frequency + difficulty + Math.min(14, 3 * (length - 6));
  const tier = score >= 60 && difficulty >= 18 && length >= 6 && hits >= 3 ? "SSR" :
    score >= 51 ? "SR" : score >= 39 ? "R" : "C";
  return { tier, hits, months, level, length };
}

for (const card of CARDS) {
  card.rating = gradeWord(card.word, examEvidence[card.word.toLowerCase()]);
  card.tier = card.rating.tier;
}
function ratingLine({ hits, months, level, length }) {
  return [
    hits === null ? "样本词表未收录" : "真题样本 " + hits + " 次 · " + months + " 个考月",
    level ? "难度参考 " + level : "按拼写估算难度",
    length + " 个字母"
  ].join(" · ");
}
