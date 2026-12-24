"use strict";

// Speed rounds don't grant mastery. A missed word can go straight to a graded retry.
function matchingGroup(queue) {
  const seen = new Set();
  const result = [];
  for (const item of queue) {
    const printed = printCard(item.card, item.alternate);
    if (seen.has(printed.meaning)) continue;
    result.push({ ...item, printed });
    seen.add(printed.meaning);
    if (result.length === 5) break;
  }
  return result;
}

function matchBoard(group) {
  const right = shufflePractice([...group]);
  if (right.every((item, i) => item === group[i])) right.push(right.shift());
  return { group, right, selected: {}, solved: new Set(), misses: new Set(), errors: 0 };
}

function pickTile(round, side, id) {
  if (round.solved.has(id)) return;
  if (round.selected[side] === id) delete round.selected[side];
  else round.selected[side] = id;
  const { word, meaning } = round.selected;
  if (!word || !meaning) return;
  round.selected = {};
  if (word === meaning) {
    round.solved.add(word);
    return true;
  }
  round.errors++;
  round.misses.add(word);
  round.misses.add(meaning);
  return false;
}

function initMatch() {
  const dialog = byId("match-dialog");
  const body = byId("match-content");
  let round, timer, start;
  function tick() {
    const elapsed = (performance.now() - start) / 1000 + round.errors * 2;
    byId("match-time").textContent = elapsed.toFixed(1) + " 秒";
    return elapsed;
  }
  function begin(group) {
    clearInterval(timer);
    round = matchBoard(group);
    const tile = ({ printed }, side) =>
      `<button type="button" data-tile="${side}" data-id="${printed.id}" aria-pressed="false" lang="${side === "word" ? "en" : "zh-Hans"}">${printed[side]}</button>`;
    body.innerHTML = `<div class="match-score"><b id="match-progress">0 / ${group.length}</b><span id="match-time" role="timer"></span></div>
      <p id="match-hint" role="status">左右各选一张，配错加 2 秒。</p>
      <div class="match-grid">${group.map((item, i) => tile(item, "word") + tile(round.right[i], "meaning")).join("")}</div>`;
    if (!dialog.open) dialog.showModal();
    body.querySelector("button").focus({preventScroll:true});
    start = performance.now();
    tick();
    timer = setInterval(tick, 100);
  }
  function finish() {
    clearInterval(timer);
    const time = tick().toFixed(1);
    const { errors, group, misses } = round;
    body.innerHTML = `<div class="match-score"><b tabindex="-1">${errors ? "全部配对" : "全对过关！"}</b><span>${time} 秒</span></div>
      <p>完成 ${group.length} 对 · 错配 ${errors} 次${errors ? "，已计入 " + errors * 2 + " 秒罚时" : ""}</p>
      ${postalReceipt()}
      <ul class="results-list">${group.map(({ printed: c }) => `<li><span class="result-mark">${misses.has(c.id) ? "↻" : "✓"}</span><b lang="en">${c.word}</b><span>${c.meaning}</span></li>`).join("")}</ul>
      <div class="match-buttons">${misses.size ? '<button type="button" class="pixel-btn primary" data-consolidate>练习混淆词</button>' : ""}
      <button type="button" class="pixel-btn secondary" data-rematch>再战本组</button></div>`;
    body.querySelector("b").focus();
  }
  byId("practice").addEventListener("click", event => {
    if (!event.target.closest("[data-match]")) return;
    stopPronunciation();
    let queue = practiceSession?.queue;
    if (!queue) {
      const { due, unseen, future } = practiceSchedule(practiceMode);
      queue = shufflePractice([...due, ...unseen, ...future]).map(card => ({
        card, alternate: Boolean(state.practice[practiceMode]?.[card.id]?.alternate)
      }));
    }
    const group = matchingGroup(queue);
    if (group.length < 2) {
      body.innerHTML = "<p>请选一个至少包含两种不同释义的范围。</p>";
      dialog.showModal();
      return;
    }
    begin(group);
  });
  byId("match-close").onclick = () => dialog.close();
  dialog.addEventListener("close", () => clearInterval(timer));
  window.addEventListener("hashchange", () => { if (dialog.open) dialog.close(); });
  body.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button.hasAttribute("data-rematch")) return begin(shufflePractice([...round.group]));
    if (button.hasAttribute("data-consolidate")) {
      dialog.close();
      beginPracticeGroup(round.group.filter(item => round.misses.has(item.card.id))
        .map(({card, alternate}) => ({card, alternate})));
      return;
    }
    const result = pickTile(round, button.dataset.tile, Number(button.dataset.id));
    if (result) {
      const item=round.group.find(v=>v.card.id===Number(button.dataset.id));
      if (item) deliverWord(item.card.id,item.alternate);
    }
    for (const tile of body.querySelectorAll("[data-tile]")) {
      const id = Number(tile.dataset.id);
      tile.disabled = round.solved.has(id);
      tile.setAttribute("aria-pressed", String(round.selected[tile.dataset.tile] === id));
    }
    byId("match-progress").textContent = round.solved.size + " / " + round.group.length;
    byId("match-hint").textContent = result === false ? "这两个不匹配，已加 2 秒。再试一次！" :
      result ? "配对成功！" : "左右各选一张，配错加 2 秒。";
    if (round.solved.size === round.group.length) finish();
    else if (result) body.querySelector("button:enabled").focus({ preventScroll:true });
  });
}

initMatch();
