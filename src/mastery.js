"use strict";

const printNames = ["初见纸卡", "青铜铭印", "银箔刻印", "鎏金典藏", "星海珍藏"];
const skillNames = { scene: "看图填词", listen: "听音拼写" };

// Each edition is earned once per word and shared by all its illustrations.
function wordMastery(id) {
  const modes = Object.keys(skillNames);
  const passed = modes.filter(mode => state.practice[mode]?.[id]?.passed);
  const reviewed = passed.some(mode => state.practice[mode][id].reviewed);
  // Two old visual skills could already have earned silver before listening.
  const oldSilver = state.practice.recall?.[id]?.passed && state.practice.context?.[id]?.passed;
  const level = passed.length===2 && reviewed && passed.some(m=>state.practice[m][id].veteran) ? 5 : Math.max(oldSilver ? 3 : 1, passed.length === modes.length && reviewed ? 4 : passed.length + 1);
  const missing = modes.find(mode => !passed.includes(mode));
  const reviewMode = passed.slice().sort((a, b) => {
    const next = mode => Math.max(state.practice[mode][id].qualifyAt, state.practice[mode][id].dueAt);
    return next(a) - next(b);
  })[0];
  const nextMode = missing ?? reviewMode ?? "scene";
  const record = state.practice[nextMode]?.[id];
  const at = record ? Math.max(record.qualifyAt, record.dueAt) : 0;
  const hint = missing ? `下一步 · 完成${skillNames[missing]}` : level===5 ? "长期间隔复习已达成 · 星海珍藏已点亮" : reviewed ? "下一步 · 同一题型连续答对 4 次，提前复习不计次" :
    `下一步 · ${at > Date.now() ? dateFormat.format(at) + " 起" : "现在"}复习${skillNames[nextMode]}`;
  return { level, passed, reviewed, nextMode, hint };
}

function printLabel(level) {
  return `<span class="print-label"><i aria-hidden="true">${["◇","◆","✧","✦","✵"][level - 1]}</i> Lv.${level} · ${printNames[level - 1]}</span>`;
}

function masteryPanel(id, alternate) {
  const skill = wordMastery(id);
  const stamps = Object.entries(skillNames).map(([mode, name]) => {
    const done = skill.passed.includes(mode);
    return `<button type="button" data-train-card="${id}" data-mode="${mode}" data-alternate="${alternate}" class="${done ? "earned" : ""}" aria-label="练习${name}${done ? "（已达标）" : ""}">${done ? "✓" : "○"} ${name}</button>`;
  }).join("");
  return `<section class="mastery-panel" aria-label="卡面养成">
    <div class="stamp-row">${stamps}<span class="${skill.reviewed ? "earned" : ""}">${skill.reviewed ? "✓" : "○"} 到期复习</span></div>
    <div class="mastery-next"><small>${skill.hint}</small>
      <button type="button" class="text-btn" data-train-card="${id}" data-mode="${skill.nextMode}" data-alternate="${alternate}">${skill.level >= 4 ? "再练一次" : "去练习"}</button>
    </div></section>`;
}

// Secondary senses have their own examples and recordings.
const extendedSenses = {
  1: ["培养", "Schools can cultivate curiosity through open-ended questions.", "学校可以通过开放式提问培养好奇心。", "cultivate"],
  4: ["应对复杂情况", "A mentor can help new teachers navigate difficult conversations.", "导师可以帮助新教师应对棘手的谈话。", "navigate"],
  12: ["阐明", "The survey results illuminate the reasons for the decline.", "调查结果阐明了下降的原因。", "illuminate"],
  13: ["理解并记住", "Readers need time to absorb unfamiliar ideas.", "读者需要时间来理解并记住陌生的概念。", "absorb"],
  57: ["检索", "The librarian used a keyword to retrieve the article.", "图书管理员用关键词检索到了那篇文章。", "retrieve"],
  62: ["峰会", "Leaders will attend a summit on water security.", "各国领导人将出席一场关于水安全的峰会。", "summit"],
  64: ["逐渐削弱", "Delays led to a gradual erosion of public confidence.", "接连延误导致公众信心逐渐减弱。", "erosion"],
  68: ["使黯然失色", "A small team's discovery can eclipse the work of a larger lab.", "小团队的发现也可能让大实验室的成果黯然失色。", "eclipse"],
};
