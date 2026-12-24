"use strict";
let quickOpen = false;
try { quickOpen = localStorage.getItem("cet6-quick-open") === "yes"; } catch {}
const rememberedPacks = {};
function simplifyMotion() {
  return quickOpen || matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function switchPack(theme) {
  if (opening || !Object.hasOwn(series, theme)) return;
  selectedSeries = theme;
  rememberPreference("cet6-pack-theme", theme);
  soundEffect("select");
  renderHome();
}
// Every fragment has its own initial speed, spin and ballistic path.
function foilBurst(target, count, reveal = false) {
  if (simplifyMotion() || !target || !target.animate) return;
  const center = target.clientWidth / 2;
  const pieces = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("i");
    dot.className = "spark" + (i % 4 === 0 ? " star" : "");
    dot.style.left = (reveal ? 12 + Math.random()*76 : 9 + i/count*82) + "%";
    dot.style.top = (reveal ? 12 + Math.random()*26 : 10) + "%";
    dot.style.backgroundColor = i%3 === 0 ? "#fffde1" : i%3 === 1 ? "var(--spark, #ffbe43)" : "#f9d273";
    const vx = (Math.random() - .5) * center * (reveal ? 1.3 : 2.1);
    const vy = 95 + 245 * Math.random();
    const spin = 160 + Math.random()*540;
    const frames = [];
    for (let j=0;j<=16;j++) {
      const t = j/16;
      frames.push({
        transform:`translate3d(${vx*t}px,${310*t*t - vy*t}px,0) rotate(${spin*t}deg) rotateY(${spin*t*.8}deg) scale(${1.25 - .7*t})`,
        opacity: j === 0 ? 0 : Math.min(1, 3*(1-t))
      });
    }
    const anim = dot.animate(frames, {duration:(reveal?700:540)+Math.random()*240,
      delay:(reveal ? 145 : 50)+i/count*(reveal?250:165), fill:"both"});
    anim.onfinish = anim.oncancel = () => dot.remove();
    pieces.append(dot);
  }
  target.append(pieces);
}

function revealCue(pack, pending) {
  if (pending.summary) return;
  const pull = pack.pulls[pending.visible-1];
  const tier = cards.get(pull.cardId).tier;
  const type = pull.alternate ? "foil" : tier;
  soundEffect(type, autoUS ? .19 : .82);
  foilBurst(revealDialog.querySelector(".confetti"), {C:7,R:14,SR:23,SSR:34,foil:40}[type], true);
}
function studyPulls(pack) {
  const unique = new Map();
  for (const {cardId,alternate} of pack.pulls) {
    if (!unique.has(cardId) || alternate) unique.set(cardId,{card:cards.get(cardId),alternate});
  }
  dismissReveal();
  setPracticeMode("scene");
  beginPracticeGroup(shufflePractice([...unique.values()]));
  location.hash = "#practice";
}
