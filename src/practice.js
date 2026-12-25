"use strict";

const practiceModes = {
  listen: { title: "听音拼写", instruction: "听一遍单词，拼写你听到的词。可以重复播放。" },
  scene: { title: "看图填词", instruction: "看图想词，读句子决定词形。想不起来时，可以打开提示。" },
};
const exampleForms = {
  5: "transforms", 7: "allocated", 10: "emerged", 11: "coincides", 12: "illuminated",
  15: "assessed", 19: "defined", 20: "encountered", 22: "evaluated", 23: "exposed",
  24: "generated", 27: "attributed", 33: "negotiated", 35: "accommodates",
  38: "deteriorated", 39: "implemented", 48: "undermined",
};
const reviewDays = [1, 3, 7, 14, 30];
const dayMs = 86_400_000;
const retryMs = 600_000;
const practiceGroupSize = 5;

let practiceMode = "scene";
let practiceSession = null;
let practiceScope = "all";
const scopeLabels = { all: "全部词汇", mail: "灯塔邮局 · 800 词", reference: "六级参考词表 · 2078 词", rail: "星轨列车 · 1000 词", voyage: "阅读远航 · 1000 词", frequent: "真题高频词", owned: "已收集词", mistakes: "错词本" };

function feedbackUrl(page, id, mode, alternate = false) {
  const url = new URL("https://cet6-student-feedback.ktwq232-7297.chatgpt.site/feedback");
  url.searchParams.set("page", page);
  if (id) url.searchParams.set("card", id);
  if (mode) url.searchParams.set("mode", mode === "scene" ? "context" : mode);
  if (alternate) url.searchParams.set("alt", "1");
  return url.href;
}

const spellingPairs = [
  ["dialogue","dialog"],["fulfil","fulfill"],["gaol","jail"],["maths","math"],["waggon","wagon"],
  ["aeroplane","airplane"],["centimetre","centimeter"],["gramme","gram"],
  ["grey","gray"],["jewellery","jewelry"],["litre","liter"],["marvellous","marvelous"],
  ["millimetre","millimeter"],["neighbouring","neighboring"],["odour","odor"],["rumour","rumor"],
  ["sulphur","sulfur"],["towards","toward"],["vigour","vigor"],["pedlar","peddler"],
  ["moslem","muslim"],
  ["reorganise","reorganize"], ["crystallise","crystallize"], ["counselling","counseling"],
  ["mechanise","mechanize"], ["modernise","modernize"],
  ["mould","mold"], ["neutralise","neutralize"], ["popularise","popularize"],
  ["skilful","skillful"], ["sympathise","sympathize"], ["tranquillity","tranquility"],
  ["licence","license"],
  ["sceptic","skeptic"], ["sceptical","skeptical"], ["rigour","rigor"],
  ["revolutionise","revolutionize"], ["subsidise","subsidize"], ["fulfilment","fulfillment"],
  ["ageing","aging"], ["favourable","favorable"], ["enrolment","enrollment"],
  ["aluminium","aluminum"], ["visualise","visualize"], ["behavioural","behavioral"],
  ["apologise","apologize"], ["publicise","publicize"], ["polarisation","polarization"],
  ["personalise","personalize"], ["modernisation","modernization"], ["counsellor","counselor"],
  ["maximise","maximize"], ["criticise","criticize"], ["visualisation","visualization"],
  ["realise","realize"], ["summarise","summarize"], ["industrialise","industrialize"],
  ["jeopardise","jeopardize"], ["co-worker","coworker"], ["by-product","byproduct"],
  ["colour","color"], ["favour","favor"], ["flavour","flavor"], ["harbour","harbor"],
  ["behaviour","behavior"], ["honour","honor"], ["labour","labor"], ["centre","center"],
  ["metre","meter"], ["theatre","theater"], ["fibre","fiber"], ["neighbour","neighbor"],
  ["offence","offense"], ["defence","defense"], ["analyse","analyze"], ["paralyse","paralyze"],
  ["generalise","generalize"], ["organise","organize"], ["recognise","recognize"],
  ["specialise","specialize"], ["recognisable","recognizable"], ["enrol","enroll"],
  ["artefact","artifact"], ["catalogue","catalog"], ["manoeuvre","maneuver"],
  ["cosy","cozy"], ["cosier","cozier"], ["organisation","organization"],
  ["organiser","organizer"], ["authorise","authorize"], ["stabilise","stabilize"],
  ["neighbourhood","neighborhood"], ["characterisation","characterization"],
  ["utilise","utilize"], ["categorisation","categorization"], ["urbanisation","urbanization"],
  ["scrutinise","scrutinize"], ["adviser","advisor"], ["afterwards","afterward"],
  ["fertiliser","fertilizer"], ["prioritise","prioritize"], ["humour","humor"],
  ["socialise","socialize"], ["civilisation","civilization"], ["non-professional","nonprofessional"],
  ["judgement","judgment"], ["travelled","traveled"], ["travelling","traveling"],
];
const spellingsByWord = new Map();
const answerVariants = new Map();
for (const [uk, us] of spellingPairs) {
  spellingsByWord.set(uk,us);
  spellingsByWord.set(us,uk);
  for (const ending of ["","s","ly","ed","ing"]) {
    const withSuffix = w => {
      if(ending!=="ing" && ending!=="ed")return w+ending;
      return (/^(fulfil|enrol)$/.test(w) ? w+"l" : w.replace(/e$/,""))+ending;
    };
    const a=withSuffix(uk), b=withSuffix(us);
    answerVariants.set(a,b);
    answerVariants.set(b,a);
  }
}
// Only the bank payment has both spellings. A restaurant check and the verb check never use "cheque".
spellingsByWord.set("cheque","check");
answerVariants.set("cheque","check");
answerVariants.set("cheques","checks");
function normalizedAnswer(value) {
  return value.normalize("NFKC").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘]/g, "'");
}
function acceptedAnswer(value, expected) {
  const entered = normalizedAnswer(value), target = normalizedAnswer(expected);
  if (entered === target) return true;
  if (target==="vice" && entered==="vise") return true;
  return answerVariants.get(target)===entered;
}
function spellingHint(entered, expected) {
  const correct = normalizedAnswer(expected);
  let pos = 0;
  while (pos < Math.min(entered.length, correct.length) && entered[pos] === correct[pos]) pos++;
  if (pos === entered.length) return `前 ${pos} 个字母都对，词尾还少 ${correct.length-pos} 个字母。`;
  if (pos === correct.length) return `正确拼写到第 ${pos} 个字母结束，你多写了词尾。`;
  return `从第 ${pos+1} 个字母开始核对，正确答案共有 ${correct.length} 个字母。`;
}


function normalizePractice(saved) {
  const practice = {};
  for (const mode of [...Object.keys(practiceModes), "recall", "context"]) {
    const review = {};
    for (const { id } of CARDS) {
      const sources = mode === "recall" ? ["recall", "picture", "spell"] : [mode];
      const entries = sources.map(key => saved?.[key]?.[id]).filter(e => Number.isFinite(e?.dueAt) && e.dueAt >= 0 && e.dueAt <= 8.64e15);
      if (!entries.length) continue;
      // Preserve the earliest outstanding review and achievements from both legacy modes.
      const next = entries.reduce((a, b) => a.dueAt <= b.dueAt ? a : b);
      const passed = entries.filter(e => e.passed === true || e.streak > 0);
      const deadlines = passed.map(e => Number.isFinite(e.qualifyAt) && e.qualifyAt > 0 ? e.qualifyAt : e.dueAt);
      review[id] = {
        dueAt: next.dueAt,
        alternate: next.alternate === true && Boolean(alternatePrints[id]),
        needsPractice: next.needsPractice === true || (next.needsPractice === undefined && next.streak === 0),
        streak: Number.isSafeInteger(next.streak) ? Math.max(0, Math.min(reviewDays.length, next.streak)) : 0,
        passed: Boolean(passed.length),
        veteran: passed.some(e=>e.veteran===true || e.streak>=4),
        reviewed: passed.some(e => e.reviewed === true || (e.reviewed === undefined && e.streak >= 2)),
        qualifyAt: deadlines.length ? Math.min(...deadlines) : 0,
      };
    }
    practice[mode] = review;
  }
  // Retain both legacy ledgers. A scene record supersedes them after the first merge.
  for (const {id} of CARDS) {
    if (practice.scene[id]) continue;
    const older = [practice.recall[id], practice.context[id]].filter(Boolean);
    if (!older.length) continue;
    const [first] = older.sort((a,b) => a.dueAt-b.dueAt);
    const mistake = older.find(entry => entry.needsPractice);
    const certified = older.filter(entry => entry.passed);
    practice.scene[id] = {
      ...(mistake || first), dueAt:first.dueAt, passed:certified.length>0,
      reviewed:certified.some(entry => entry.reviewed),
      qualifyAt:certified.length ? Math.min(...certified.map(entry=>entry.qualifyAt)) : 0,
    };
  }
  return practice;
}

function practiceSchedule(mode, now = Date.now(), scope = practiceScope) {
  const review = state.practice[mode === "recall" || mode === "context" ? "scene" : mode] ?? {};
  const due = [];
  const unseen = [];
  const future = [];
  for (const card of CARDS) {
    const record = review[card.id];
    if (scope === "mail" && !inMail(card)) continue;
    if (scope === "reference" && !referenceIds.has(card.id)) continue;
    if (scope === "rail" && !inRail(card)) continue;
    if (scope === "voyage" && !inVoyage(card)) continue;
    if (scope === "frequent" && !isFrequent(card)) continue;
    if (scope === "owned" && !state.collection[card.id]) continue;
    if (scope === "mistakes" && !record?.needsPractice) continue;
    if (!record) unseen.push(card);
    else (record.dueAt <= now ? due : future).push(card);
  }
  const byDueDate = (a, b) => review[a.id].dueAt - review[b.id].dueAt;
  due.sort(byDueDate);
  future.sort(byDueDate);
  return { due, unseen, future, nextAt: review[future[0]?.id]?.dueAt };
}

function shufflePractice(cardsToShuffle) {
  for (let index = cardsToShuffle.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [cardsToShuffle[index], cardsToShuffle[other]] = [cardsToShuffle[other], cardsToShuffle[index]];
  }
  return cardsToShuffle;
}

function qualifiesForReview(prev,now){
  return prev?.passed && prev.streak>0 && !prev.needsPractice && prev.qualifyAt>0 && prev.qualifyAt<=now && prev.dueAt<=now;
}
function recordPractice(mode, id, correct, alternate = false) {
  const review = state.practice[mode === "recall" || mode === "context" ? "scene" : mode] ??= {};
  const previous = review[id];
  const now = Date.now();
  // Practising ahead of schedule can reinforce a word without advancing its review interval.
  if (correct && previous?.passed && previous.streak>0 && !previous.needsPractice && previous.dueAt > now) {
    saveState();
    return;
  }
  const streak = correct ? Math.min((previous?.streak ?? 0) + 1, reviewDays.length) : 0;
  // Correcting a mistake starts a new interval. It is not a spaced review.
  const dueAt = correct ? now + dayMs * reviewDays[streak - 1] : now + retryMs;
  review[id] = {
    alternate, needsPractice: !correct, streak, dueAt, passed: correct || Boolean(previous?.passed),
    veteran: !!previous?.veteran || (correct && streak>=4 && previous?.qualifyAt>0 && now>=previous.qualifyAt+6*dayMs),
    reviewed: Boolean(previous?.reviewed || (correct && qualifiesForReview(previous,now))),
    qualifyAt: previous?.qualifyAt || (correct ? now + dayMs : 0),
  };
  saveState();
}

function renderPracticeStats() {
  const { due, unseen, nextAt } = practiceSchedule(practiceMode);
  byId("review-mode").textContent = `${practiceModes[practiceMode].title} · ${scopeLabels[practiceScope]}`;
  const count = Object.values(state.practice[practiceMode] || {}).filter(x => x.needsPractice).length;
  const book = byId("mistake-book");
  book.textContent = `练习错词本（${count}）`;
  book.disabled = !count;
  byId("review-due").textContent = due.length;
  byId("review-new").textContent = unseen.length;
  byId("review-next").textContent = !due.length && nextAt
    ? `下个复习时间：${dateFormat.format(nextAt)}`
    : "";
}

function renderPractice() {
  if (!practiceSession || !byId("practice-body").hasChildNodes()) renderPracticeBoard();
  renderPracticeStats();
}

// Always use the sentence from the illustrated edition. Unillustrated bonus
// senses remain on the card back, even after an upgrade.
function contextItem(card) {
  return { sense: card.meaning, example: card.example, translation: card.exampleZh,
    answer: card.answer ?? exampleForms[card.id] ?? card.word, audio: card.audio ?? "example" };
}

function formHint(card, expected) {
  if (/ing$/i.test(expected)) return "试试动词的 -ing 形式。";
  if (/ed$/i.test(expected)) return "检查过去式或过去分词的词尾。";
  if (/s$/i.test(expected) && card.pos === "n.") return "句子里需要名词复数。";
  if (/s$/i.test(expected) && card.pos === "v.") return "看看主语是否需要动词的第三人称单数形式。";
  return "再看看句子中的时态和单复数。";
}

function gradeEntry(card, item, mode, submitted, retried, reveal) {
  const expected = mode === "listen" ? card.word : item.answer;
  const matches = acceptedAnswer(submitted,expected);
  const rootOnly = mode !== "listen" && !matches && acceptedAnswer(submitted,card.word);
  const retry = !reveal && !retried && rootOnly;
  const correct = matches && !reveal;
  const status = reveal ? "已看答案" : correct ? (retried ? "修正词形" : "答对") :
    rootOnly ? "词形待练" : "待巩固";
  return {expected,correct,retry,status};
}

function sceneSentence(item, solved = false) {
  const pattern = new RegExp(`\\b${item.answer}\\b`, "gi");
  return item.example.replace(pattern, match => solved ? `<mark>${match}</mark>` :
    '<span class="practice-blank" aria-label="填空处">____</span>');
}

function scenePanel(card, alternate, item, preview = false) {
  const length = item.answer.length;
  const variant = answerVariants.get(normalizedAnswer(item.answer));
  const otherLength = variant && variant.length!==length ? ` 或 ${variant.length}` : "";
  const help = [["词义",item.sense],["译文",item.translation],
    ["拼写",`以 <b lang="en">${item.answer[0].toUpperCase()}</b> 开头，共 ${length}${otherLength} 个字母`]];
  return `<div class="scene-panel${preview?" scene-preview":""}">
    <figure class="question-art">${cardImage(card,false,alternate)}</figure>
    <div class="scene-copy">
      <div class="scene-caption">${preview ? "首题预览" : "看图填词"} <span lang="en">${card.pos}</span>${alternate?"<small>✦ 异画</small>":""}</div>
      <p class="question-line" lang="en">${sceneSentence(item)}</p>
      ${preview ? "" : `<div class="hint-panel">
        <div class="hint-tools" role="group" aria-label="答题提示">${help.map(([title],i)=>`<button type="button" data-hint="${i}" aria-expanded="false" aria-controls="clue-${i}">${title}提示</button>`).join("")}</div>
        ${help.map(([,content],i)=>`<p id="clue-${i}" hidden>${content}</p>`).join("")}
      </div>`}
    </div>
  </div>`;
}

function listeningClue(card) {
  const key=ipa=>ipa?.replace(/[ˈˌ.'’\s/]/g,"").replace(/ə(l|n)$/,"$1");
  const sound=key(card.ipa);
  if(!sound || !CARDS.some(c=>c.id!==card.id && key(c.ipa)===sound))return "";
  return `<p class="review-note">同音词提示 · 本题取「${card.meaning}」这一义。</p>`;
}
function practicePrompt(card, mode, alternate = false, item = contextItem(card)) {
  if (mode === "listen") {
    return `<p class="question-line">听发音，写下这个词。</p>${listeningClue(card)}
      <p><button type="button" class="pixel-btn secondary" data-say="${card.id}" data-audio="word" data-edition="${card.audio==="sense"?1:0}">播放发音</button></p>
      <div class="audio-options">${accentPicker(card.id,false,card.audio==="sense")}</div>`;
  }
  return scenePanel(card,alternate,item);
}

function practiceQueue({due,unseen,future}, free) {
  const newWords = shufflePractice([...unseen]).sort((a,b) =>
    Number(Boolean(state.collection[b.id])) - Number(Boolean(state.collection[a.id])));
  const scheduled = [...due,...newWords];
  const batch = scheduled.length ? scheduled : free ? shufflePractice([...future]) : [];
  return batch.slice(0,practiceGroupSize).map(card => ({
    card, alternate:Boolean(state.alternates[card.id] && state.practice[practiceMode]?.[card.id]?.alternate)
  }));
}
let previewQueue = [];
function crossPractice(session,mode,practice) {
  const second=mode==="listen"?"scene":"listen";
  const queue=session.queue.filter((item,i)=>session.outcomes[i]?.correct && !practice[second]?.[item.card.id]?.passed);
  return {mode:second,queue};
}
function completionPanel(session){
  const next=crossPractice(session,practiceMode,state.practice);
  const total=countTown(state.practice).total;
  const goal=locationsBay.find(([n])=>n>total);
  return `<section class="town-receipt">
    <div><strong>小镇 · 已掌握 ${total} 词</strong><small>${goal?"再掌握 "+(goal[0]-total)+" 词开放"+goal[1]:"所有地标均已开放"}</small></div>
    ${next.queue.length ? `<button class="text-btn" type="button" data-other-mode>接着练${practiceModes[next.mode].title} · ${next.queue.length} 词</button>` : '<button class="text-btn" type="button" data-page="town">回小镇看看</button>'}
    </section><button type="button" class="text-btn lights-receipt" data-page="town">${lampReceipt()}</button> <button type="button" class="text-btn" data-page="profile">查看学习档案与成就 →</button>`;
}

function renderPracticeBoard(focus) {
  stopPronunciation();
  const body = byId("practice-body");
  const mode = practiceModes[practiceMode];
  const { due, unseen, future } = practiceSchedule(practiceMode);
  const session = practiceSession;
  if (!session || session.index >= session.queue.length) {
    const left = due.length + unseen.length + future.length;
    const heading = session ? "本组结果" : mode.title;
    const misses = session?.misses || [];
    const description = session
      ? `本轮 ${session.queue.length} 题，答对 ${session.correct} 题，待巩固 ${misses.length} 题。`
      : mode.instruction;
    const scope = Object.entries(scopeLabels).map(([key,label]) =>
      `<option value="${key}"${key===practiceScope?" selected":""}>${label}</option>`).join("");
    previewQueue = practiceQueue({due,unseen,future},true);
    const lead = !session && practiceMode==="scene" && previewQueue[0];
    const first = lead && printCard(lead.card,lead.alternate);
    body.innerHTML = `<div class="practice-intro">
      ${session?"":bookmarkPanel()}
      <h2 tabindex="-1">${heading}</h2><p>${description}</p>
      ${session ? `<ul class="results-list">${session.outcomes.map(({card,correct,expected,status}) =>
        `<li><span class="result-mark">${correct?"✓":"↻"}</span><b lang="en">${expected}</b>${!acceptedAnswer(expected,card.word) ? `<small>原形 ${card.word}</small>` : ""}<span>${status}</span></li>`).join("")}</ul>` : ""}
      ${misses.length ? '<button class="pixel-btn primary" type="button" data-retry-group>只重做本组错词</button>' : ""}
      <div class="practice-options"><label class="scope-picker">出题范围 <select id="practice-scope">${scope}</select></label>
      ${practiceMode === "listen" ? `<div class="audio-options">${accentPicker()}</div>` : ""}</div>
      ${practiceScope === "reference" ? '<p class="review-note">取自项目使用的 CET6_2 词表，异体拼写归入同一张词卡。</p>' : ""}
      ${session ? completionPanel(session)+postalReceipt() : ""}
      ${practiceScope === "frequent" ? '<p class="review-note">真题样本累计出现至少 5 次，覆盖至少 3 个考月。</p>' : ""}
      ${first ? scenePanel(first,lead.alternate,contextItem(first),true) : ""}
      <div class="practice-actions">
      ${left ? `<button type="button" class="pixel-btn ${misses.length?"secondary":"primary"}" data-practice-start="ready">${session?"开始下一组":"开始练习"} · ${previewQueue.length} 题</button>` :
        `<p class="review-note">${practiceScope==="owned"?"还没有收集词卡。先去开包，或切换到全部词汇。":"当前题型的错词本是空的，可以切换到全部词汇继续练习。"}</p>`}
      ${(session ? session.queue.length : left) >= 2 ? `<button type="button" class="pixel-btn secondary match-start" data-match>${session?"本组速配":"词义速配"} · ${Math.min(5,session ? session.queue.length : left)} 对</button>` : ""}
      </div>
      <a class="beta-link" href="${feedbackUrl("practice",null,practiceMode)}" target="_blank" rel="noopener">反馈练习体验</a>
    </div>`;
    if (focus) body.querySelector("h2").focus();
    return;
  }

  const { card: base, alternate } = session.queue[session.index];
  const card = printCard(base, alternate);
  session.item = contextItem(card);
  session.retried = !!session.retried;
  body.innerHTML = `<div class="practice-track"><p class="practice-position">${mode.title} · 第 ${session.index + 1} / ${session.queue.length} 题</p>
    <progress value="${session.index+1}" max="${session.queue.length}" aria-label="本组进度"></progress></div>
    <div class="practice-question">${practicePrompt(card, practiceMode, alternate, session.item)}</div>
    <form id="practice-form" novalidate>
      <label for="practice-answer">${practiceMode==="scene" ? "填入句中所需的词形" : "英文答案"}</label>
      <input id="practice-answer" type="text" lang="en" aria-describedby="practice-feedback" placeholder="输入英文单词" maxlength="40" spellcheck="false" autocomplete="off" autocapitalize="none" autocorrect="off" required>
      <p id="practice-feedback" aria-live="polite">${session.retried?formHint(card,session.item.answer)+" 还可再改一次。":""}</p>
      <div class="practice-actions">
        <button type="submit" class="pixel-btn primary">检查答案</button>
        <button type="button" class="text-btn" data-practice-answer>查看答案</button>
      </div>
    </form>
    <div id="practice-result" hidden></div>
    <a class="beta-link" href="${feedbackUrl("practice",card.id,practiceMode,alternate)}" target="_blank" rel="noopener">反馈这道题</a>`;
  if (focus) {
    body.querySelector(practiceMode === "listen" ? "[data-say]" : "input").focus({preventScroll:true});
    body.querySelector(".practice-track").scrollIntoView({block:"nearest"});
  }
}

function startPractice(preferred, free = false, alternate = false) {
  beginPracticeGroup(preferred ? [{card:preferred,alternate}] : practiceQueue(practiceSchedule(practiceMode),free));
}
// Store only the question references and grade codes, never the learner's text.
const bookmarkKey="cet6-practice-bookmark-1";
const gradeCodes=["答对","修正词形","待巩固","已看答案","词形待练"];
function rememberGroup(session){
  try{
    if(!session || session.outcomes.length>=session.queue.length)return sessionStorage.removeItem(bookmarkKey);
    sessionStorage.setItem(bookmarkKey,JSON.stringify({
      time:Date.now(), mode:practiceMode, scope:practiceScope,
      questions:session.queue.map(q=>[q.card.id,!!q.alternate]),
      grades:session.outcomes.map(o=>gradeCodes.indexOf(o.status)),
      retried:!!session.retried && !session.answered
    }));
  }catch{} // Storage can be disabled.
}
function restoreGroup(){
  try {
    const {time,mode,scope,questions,grades,retried}=JSON.parse(sessionStorage.getItem(bookmarkKey));
    if(!Number.isFinite(time)||Math.abs(Date.now()-time)>dayMs ||
       typeof mode!=="string" || !Object.hasOwn(practiceModes,mode) ||
       typeof scope!=="string" || !Object.hasOwn(scopeLabels,scope) ||
       !Array.isArray(questions)||questions.length>practiceGroupSize||
       !Array.isArray(grades)||grades.length>=questions.length)return;
    const queue=questions.map(([id,alternate])=>{
      if(!cards.has(id)||typeof alternate!=="boolean"||(alternate&&!alternatePrints[id]))throw Error();
      return {card:cards.get(id),alternate};
    });
    const misses=[];
    const outcomes=grades.map((code,i)=>{
      if(!Number.isInteger(code)||!gradeCodes[code])throw Error();
      const q=queue[i],card=printCard(q.card,q.alternate);
      if(code>=2)misses.push(q);
      return {card,correct:code<2,expected:mode==="listen"?card.word:contextItem(card).answer,status:gradeCodes[code]};
    });
    return {mode,scope,queue,index:grades.length,correct:grades.length-misses.length,
      misses,outcomes,answered:false,retried:retried===true};
  }catch{}
}
function bookmarkPanel(){
  const pending=restoreGroup();
  if(!pending)return "";
  return `<aside class="return-ticket"><div><b>上次练到这里</b>
    <span>${practiceModes[pending.mode].title} · 第 ${pending.index+1} / ${pending.queue.length} 题</span></div>
    <button type="button" class="pixel-btn primary" data-resume>继续练习</button>
    <button type="button" class="text-btn" data-dismiss-group>放弃本组</button></aside>`;
}
function beginPracticeGroup(queue) {
  practiceSession = queue.length ? {queue, index:0, correct:0, misses:[], outcomes:[], answered:false} : null;
  rememberGroup(practiceSession);
  renderPracticeBoard(!byId("practice").hidden);
  renderPracticeStats();
}

function answerPractice(showAnswer) {
  const session = practiceSession;
  const current = session?.queue[session.index];
  if (!current || session.answered) return;
  const { alternate } = current;
  const card = printCard(current.card, alternate);
  const input = byId("practice-answer");
  const submitted = normalizedAnswer(input.value);
  if (!submitted && !showAnswer) {
    byId("practice-feedback").textContent = "先输入英文答案。";
    input.focus();
    return;
  }
  const mode = practiceMode;
  const item = session.item;
  const {expected,correct,retry,status} = gradeEntry(card,item,mode,submitted,session.retried,showAnswer);
  const feedback = byId("practice-feedback");
  const form = byId("practice-form");
  if (retry) {
    session.retried = true;
    rememberGroup(session);
    feedback.textContent = `词选对了！${formHint(card,expected)} 可以再改一次。`;
    form.querySelector('[type="submit"]').textContent = "再试一次";
    input.focus();
    input.setSelectionRange(input.value.length,input.value.length);
    return;
  }
  const retried = !!session.retried, answeredAt = Date.now();
  session.answered = true;
  if (correct) {session.correct += 1; deliverWord(card.id,alternate); }
  else session.misses.push(current);
  session.outcomes.push({card,correct,expected,status});
  form.hidden = true;
  const result = byId("practice-result");
  const scene = mode === "scene";
  const message = correct ? (session.retried ? "词形修正正确" : "回答正确") :
    showAnswer ? "已看答案，记入错词本" : status === "词形待练" ? "注意句中的词形" : spellingHint(submitted,expected);
  if (scene) {
    const panel = byId("practice-body").querySelector(".scene-panel");
    panel.querySelector(".question-line").innerHTML = sceneSentence(item,true);
    panel.querySelector(".hint-panel").innerHTML = `<p>${item.translation}</p>`;
  }
  result.innerHTML = `<div class="practice-solution ${correct ? "solved" : ""}">
    <p role="status">${message}</p>
    <div class="reference-answer">
      ${!correct && submitted ? '<span>你的答案 <s lang="en"></s></span>' : ""}
      <span>正确答案 <strong lang="en">${expected}</strong></span>
      ${!acceptedAnswer(expected,card.word) ? `<span>原形 <b lang="en">${card.word}</b></span>` : ""}
    </div>
    ${scene ? "" : `<p lang="en">${sceneSentence(item,true)}</p><p class="review-note">${item.translation}</p>`}
    <div class="answer-audio"><span>${card.pos} ${item.sense}</span>
      <button type="button" class="text-btn" data-say="${card.id}" data-audio="word" data-edition="${card.audio==="sense"?1:0}">听单词</button>
      <button type="button" class="text-btn" data-say="${card.id}" data-audio="${item.audio}">听例句</button>
    </div>
  </div>
  <div class="practice-actions">
    <button type="button" class="pixel-btn primary" data-practice-next>${session.index + 1 === session.queue.length ? "查看结果" : "下一题"}</button>
    <button type="button" class="text-btn" data-card="${card.id}" data-alternate="${alternate}">查看词卡</button>
  </div>
  <div id="earned-print" aria-live="polite"></div>`;
  if(!correct && session.outcomes.length>=3 && session.outcomes.slice(-3).every(r=>!r.correct)){
    const split=expected.toLowerCase().match(/.{1,3}/g).join(" · ");
    result.insertAdjacentHTML("beforeend",`<div class="cat-advice"><span class="cat-face" aria-hidden="true"></span><div>
      <b>橘猫陪你拆开记</b><p>先分段拼读 <strong lang="en">${split}</strong>，再合起来拼一遍。组末可以只重做错词。</p></div></div>`);
  }
  const attempt=result.querySelector("s");
  if (attempt) attempt.textContent=input.value.trim();
  result.hidden = false;
  result.querySelector("[data-practice-next]").focus({preventScroll:true});
  result.querySelector(".practice-actions").scrollIntoView({block:"nearest"});
  const receipt = result.querySelector("#earned-print");
  updateProgress(() => {
    const before = wordMastery(card.id).level;
    logPractice(state.stats,state.practice,mode,card.id,correct,retried,localDay(new Date(answeredAt)),answeredAt);
    recordPractice(mode, card.id, correct, alternate);
    rememberGroup(session);
    const skill = wordMastery(card.id);
    const promoted = skill.level > before;
    receipt.className = `earned-print rank-${skill.level}${promoted ? " promoted" : ""}`;
    const followup = session.queue.length === 1 && skill.passed.length < Object.keys(skillNames).length && correct
      ? `<button type="button" class="text-btn" data-train-card="${card.id}" data-mode="${skill.nextMode}" data-alternate="${alternate}">接着练${skillNames[skill.nextMode]}</button>` : "";
    receipt.innerHTML = `<strong>${promoted ? "解锁新卡面" : "当前卡面"} · ${printLabel(skill.level)}</strong><small>${skill.hint}</small>${followup}`;
    checkMilestone(receipt);
    renderPracticeStats();
  });
}

function setPracticeMode(mode) {
  practiceMode = mode;
  practiceSession = null;
  for (const option of byId("practice").querySelectorAll("[data-practice-mode]")) {
    option.setAttribute("aria-pressed", String(option.dataset.practiceMode === mode));
  }
}

function initPractice() {
  byId("practice").addEventListener("change", event => {
    if (event.target.id !== "practice-scope" || !Object.hasOwn(scopeLabels,event.target.value)) return;
    practiceScope=event.target.value;
    practiceSession=null;
    renderPracticeBoard(true);
    renderPracticeStats();
  });
  byId("practice").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { practiceMode: requested, practiceStart } = button.dataset;
    if(button.hasAttribute("data-dismiss-group")){
      rememberGroup(null);
      renderPracticeBoard(true);
    } else if(button.hasAttribute("data-resume")){
      const pending=restoreGroup();
      if(!pending)return renderPracticeBoard(true);
      practiceScope=pending.scope;
      setPracticeMode(pending.mode);
      practiceSession=pending;
      renderPracticeBoard(true);
      renderPracticeStats();
    } else if (button.hasAttribute("data-hint")) {
      const tip = byId(button.getAttribute("aria-controls"));
      tip.hidden = !tip.hidden;
      button.setAttribute("aria-expanded",String(!tip.hidden));
    } else if (requested && requested !== practiceMode) {
      setPracticeMode(requested);
      renderPracticeBoard();
      renderPracticeStats();
    } else if (button.hasAttribute("data-other-mode") && practiceSession) {
      const next=crossPractice(practiceSession,practiceMode,state.practice);
      if(!next.queue.length)return renderPracticeBoard(true);
      setPracticeMode(next.mode);
      if(practiceScope==="mistakes")practiceScope="all";
      beginPracticeGroup(shufflePractice(next.queue));
    } else if (button.hasAttribute("data-retry-group") && practiceSession?.misses.length) {
      beginPracticeGroup([...practiceSession.misses]);
    } else if (button.id === "mistake-book") {
      practiceScope="mistakes";
      startPractice(null,true);
    } else if (practiceStart) {
      beginPracticeGroup(previewQueue);
    } else if (button.hasAttribute("data-practice-answer")) {
      answerPractice(true);
    } else if (button.hasAttribute("data-practice-next") && practiceSession?.answered) {
      practiceSession.index += 1;
      practiceSession.retried = false;
      practiceSession.answered = false;
      renderPracticeBoard(true);
      renderPracticeStats();
    }
  });
  byId("practice").addEventListener("submit", (event) => {
    if (event.target.id !== "practice-form") return;
    event.preventDefault();
    answerPractice(false);
  });
}

// Daily counters: [scene attempts, first try, listen attempts, first try,
// qualifying reviews, first try at review, newly mastered, corrected forms].
// Keep only aggregates and miss counts. Never save typed answers.
function cleanLog(raw){
  const days={},errors={};
  const safe=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000?n:0;
  for(const [key,a] of Object.entries(raw?.days||{})){
    if(!Array.isArray(a)||String(+key)!==key||!Number.isInteger(+key)||+key<19000||+key>59000)continue;
    const [s,x,l,y,d,r,m,c]=Array.from({length:8},(_,i)=>safe(a[i]));
    if(!s&&!l)continue;
    const first=Math.min(x,s)+Math.min(y,l),due=Math.min(s+l,d);
    days[key]=[s,Math.min(x,s),l,Math.min(y,l),due,Math.min(first,due,r),Math.min(m,s+l,CARDS.length),Math.min(c,s+l-first)];
  }
  for(const [key,a] of Object.entries(raw?.errors||{})){
    if(Array.isArray(a)&&cards.has(+key)&&String(+key)===key&&(safe(a[0])||safe(a[1])))
      errors[key]=[safe(a[0]),safe(a[1])];
  }
  return {days,errors,title:safe(raw?.title)};
}
function logPractice(log,practice,mode,id,correct,retried,day,now){
  const row=log.days[day]??=Array(8).fill(0);
  const idx=mode==="listen"?2:0;
  const prev=practice[mode]?.[id],other=practice[idx?"scene":"listen"]?.[id];
  const first=correct&&!retried;
  row[idx]++;
  if(first)row[idx+1]++;
  else if(correct)row[7]++;
  else (log.errors[id]??=[0,0])[idx/2]++;
  if(correct&&!prev?.passed&&other?.passed)row[6]++;
  if(qualifiesForReview(prev,now)){
    row[4]++;
    if(first)row[5]++;
  }
}
