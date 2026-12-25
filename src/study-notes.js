"use strict";

// Short contrasts are specific to the illustrated sense. Other editions use
// their own phrase and recording; they never become a second cloze answer.
const phraseContrasts = {
  aggravate:[["aggravate a problem","使问题恶化"],["aggravate someone","惹恼某人"]],
  counterfeit:[["detect counterfeit money", "识别假钞"]],
  display:[["display confidence", "表现出自信"]],
  fruitful:[["a fruitful discussion", "富有成效的讨论"]],
  entitlement:[["a sense of entitlement", "觉得自己理应享有特权的心态"]],
  affair:[["current affairs", "时事"]],
  facet:[["a different facet of the problem", "问题的另一个方面"]],
  placement:[["a work placement", "实习岗位"]],
  figure:[["a public figure", "公众人物"], ["figure out a solution", "想出解决办法"]],
  class:[["the working class", "工人阶层"]],
  intimate:[["intimate knowledge of the area", "对该地区的深入了解"]],
  handle:[["handle criticism", "应对批评"], ["a door handle", "门把手"]],
  instant:[["in an instant", "转眼之间"], ["instant coffee", "速溶咖啡"]],
  setting:[["the setting of a novel", "小说的背景"], ["privacy settings", "隐私设置"]],
  review:[["a book review", "书评"], ["review a decision", "重新审查决定"]],
  tame:[["tame inflation", "抑制通货膨胀"]],
  reception:[["a warm reception", "热情接待"], ["poor phone reception", "手机信号差"]],
  alarm:[["raise the alarm", "发出警报"]],
  immunity:[["diplomatic immunity", "外交豁免权"]],
  sympathy:[["in sympathy with", "赞同，支持"]],
  bargain:[["strike a bargain", "达成协议"]],
  readily:[["readily available", "随手可得的"]],
  edition:[["a revised edition", "修订版"]],
  drift:[["drift apart", "渐渐疏远"]],
  vacuum:[["a power vacuum", "权力真空"]],
  settle:[["settle a dispute", "解决争议"], ["settle the bill", "结账"]],
  fault:[["be at fault", "有过错"], ["a fault in the system", "系统故障"]],
  abuse:[["abuse of power", "滥用职权"]],
  parallel:[["draw a parallel between A and B", "将甲和乙作类比"]],
  harness:[["harness solar energy", "利用太阳能"]],
  register:[["a cash register", "收银机"], ["register for a course", "报名参加课程"]],
  moor:[["moor a boat", "停泊小船"]],
  depth:[["in depth", "深入地"]],
  footprint:[["reduce one's carbon footprint", "减少个人碳足迹"]],
  hedge:[["hedge against inflation", "防范通货膨胀风险"]],
  analysis:[["in the final analysis", "归根结底"]],
  appearance:[["make an appearance", "露面"]],
  pride:[["take pride in one's work", "以自己的工作为荣"]],
  bind:[["be bound by a contract", "受合同约束"]],
  escape:[["escape one's attention", "没有引起某人的注意"]],
  gravity:[["the gravity of the situation", "形势的严重性"]],
  outstanding:[["outstanding debts", "尚未偿还的债务"]],
  premium:[["pay a premium for quality", "为品质支付更高的价格"]],
  contact:[["keep in contact with", "与……保持联系"]],
  original:[["the original plan", "原来的计划"]],
  express:[["express concern", "表示担忧"], ["an express train", "特快列车"]],
  period:[["a trial period", "试用期"]],
  major:[["major in economics", "主修经济学"], ["a major obstacle", "一大障碍"]],
  turnover:[["staff turnover", "员工流动率"], ["annual turnover", "年营业额"]],
  permit:[["weather permitting", "天气允许的话"], ["a parking permit", "停车许可证"]],
  discharge:[["discharge a duty", "履行职责"], ["discharge a patient", "准许病人出院"]],
  right:[["the right to privacy", "隐私权"], ["right away", "马上"]],
  principal:[["the principal cause", "主要原因"], ["a school principal", "校长"]],
  exposure:[["exposure to sunlight", "日晒"]],
  promise:[["show great promise", "展现出巨大潜力"]],
  fortune:[["cost a fortune", "价格高昂"]],
  associate:[["associate A with B", "由甲联想到乙"]],
  exercise:[["exercise one's right to vote", "行使投票权"]],
  capital:[["venture capital", "风险投资"], ["a capital letter", "大写字母"]],
  water:[["water the plants", "给植物浇水"]],
  judge:[["judging by the evidence", "从证据来看"]],
  bold:[["in bold type", "用粗体字"]],
  branch:[["a branch of science", "科学的一个分支"], ["a bank branch", "银行分行"]],
  rent:[["for rent", "供出租"]],
  raw:[["raw data", "原始数据"]],
  separate:[["separate fact from opinion", "区分事实与观点"]],
  court:[["go to court", "提起诉讼"], ["a tennis court", "网球场"]],
  notice:[["at short notice", "在临时通知的情况下"]],
  host:[["host a conference", "主办会议"], ["a host of reasons", "许多原因"]],
  affix:[["affix a stamp", "贴上邮票"]],
  plunge:[["take the plunge", "下定决心冒险尝试"]],
  character:[["a leading character", "主角"], ["build character", "磨炼品格"]],
  entrance:[["an entrance exam", "入学考试"]],
  zoom:[["zoom in on a detail", "放大一个细节"]],
  converse:[["the converse is true", "反过来也成立"]],
  overhaul:[["a major overhaul", "大规模改革"]],
  means:[["by no means", "绝不"], ["live within one's means", "量入为出"]],
  refund:[["a full refund", "全额退款"], ["refund the purchase price", "退还购货款"]],
  clasp:[["clasp someone in one's arms","把某人紧紧抱住"],["a necklace clasp","项链搭扣"]],
  overload:[["information overload","信息过载"]],
  software:[["a software update","软件更新"]],
  motive:[["a motive for doing something","做某事的动机"]],
  evidence:[["in the absence of evidence","缺乏证据时"]],
  sustainability:[["environmental sustainability","环境可持续性"]],
  bearing:[["lose one's bearings","迷失方向"]],
  record:[["break a record","打破纪录"]],
  charge:[["in charge of","负责，主管"]],
  interest:[["an interest rate","利率"]],
  bank:[["bank on someone","指望某人"]],
  pupil:[["a primary school pupil","小学生"]],
  digest:[["a news digest","新闻摘要"]],
  pressure:[["under pressure","在压力下"]],
  issue:[["the latest issue","最新一期"],["issue a statement","发表声明"]],
  compound:[["a chemical compound","化合物"]],
  minute:[["at the last minute","在最后一刻"]],
  refuse:[["household refuse","生活垃圾"]],
  present:[["at present","目前"],["present a report","提交报告"]],
  conduct:[["a code of conduct","行为准则"]],
  criterion:[["meet the criteria","符合各项标准"]],
  harbour:[["a sheltered harbour","避风港"]],
  vice:[["a bench vise","台钳（美式拼写）"]],
  lead:[["take the lead","取得领先"]],
  light:[["travel light","轻装出行"]],
  break:[["break a promise","失信"]],
  seal:[["seal an envelope","封好信封"]],
  estimate:[["a rough estimate","粗略估算"]],
  close:[["a close friend","亲密的朋友"]],
  project:[["project an image","投射图像"]],
  content:[["be content with","对……感到满意"]],
  abstract:[["an abstract of a paper","论文摘要"]],
};
const formLabels = {"3":"三单",p:"过去式",d:"过去分词",i:"现在分词",s:"复数",r:"比较级",t:"最高级"};
function classifySenses(card) {
  const [meanings] = lexicon[card.id];
  const chosen = card.meaning.split(/[，；、;,](?![^（()）]*[）)])/u).map(v=>v.trim());
  const rest = [];
  for (const [pos, line] of Object.entries(meanings)) {
    const words = line.split("；").filter(v => pos !== card.pos ||
      !chosen.some(t => v===t || v===t.replace(/（[^）]*）/g,"") || t==="计算机"+v && ["软件","硬件"].includes(v)));
    if (words.length) rest.push([pos,words]);
  }
  return rest;
}
function spellingNote(card) {
  const other=spellingsByWord.get(card.word.toLowerCase());
  return other ? `<div class="spelling-note">也可拼作 <b lang="en">${other==="muslim"?"Muslim":other}</b><span>练习时两种拼写都算对</span></div>` : "";
}
const otherReadings = {
  object:{"n.":"ˈɒbdʒɪkt","v.":"əbˈdʒekt"},
  permit:{"n.":"ˈpɜːmɪt","v.":"pəˈmɪt"},
  intimate:{"v.":"ˈɪntɪmeɪt"}, abuse:{"n.":"əˈbjuːs","v.":"əˈbjuːz"},
  refund:{"n.":"ˈriːfʌnd","v.":"rɪˈfʌnd"}, discharge:{"n.":"ˈdɪstʃɑːdʒ"},
  affix:{"n.":"ˈæfɪks"}, separate:{"adj.":"ˈseprət"},
  associate:{"n.":"əˈsəʊsiət","adj.":"əˈsəʊsiət"},
  converse:{"n.":"ˈkɒnvɜːs","adj.":"ˈkɒnvɜːs"},
  entrance:{"v.":"ɪnˈtrɑːns"}, intrigue:{"n.":"ˈɪntriːɡ"},
  overhaul:{"n.":"ˈəʊvəhɔːl"}
};
function senseReading(card,pos) {
  const ipa=pos!==card.pos && otherReadings[card.word.toLowerCase()]?.[pos];
  return ipa ? `<span class="other-reading" lang="en">/${ipa}/</span> ` : "";
}

// All controls stay local to this card, including the copy inside the reveal dialog.
function fieldPanels(label, groups, className) {
  const items=groups.filter(([,html])=>html);
  if(!items.length)return "";
  return `<section class="field-panels ${className}" aria-label="${label}">
    <div class="field-tabs" role="group" aria-label="${label}">${items.map(([name],i)=>
    `<button type="button" data-field="${i}" aria-pressed="${i===0}">${name}</button>`).join("")}</div>
    ${items.map(([name,html],i)=>`<div class="field-pane" data-pane="${i}" aria-label="${name}" role="region"${i?" hidden":""}>${html}</div>`).join("")}
    </section>`;
}
const alternateUS={1361:"roʊ",2430:"əbˈdʒɛkt",2440:"ˈædrɛs",2686:"lɛd",4359:"pərˈmɪt"};
function wordSounds(card){
  const us=card.audio==="sense"&&alternateUS[card.id] || wordAtlas[card.id][0];
  const current=typeof pronunciationAccent==="string"?pronunciationAccent:"us";
  return `<div class="sound-pair" role="group" aria-label="选择口音并播放">${[["us","美",`/${us}/`],["gb","英",card.ipa]].map(([key,label,ipa])=>
    `<button type="button" data-say="${card.id}" data-listen-accent="${key}" data-edition="${Number(card.audio==="sense")}" aria-pressed="${key===current}" aria-label="${label}式发音 ${card.word} ${ipa}">
      <b>${label}${ico("sound")}</b><span lang="en">${ipa}</span></button>`).join("")}</div>`;
}
function examStrip(card) {
  const {hits,months,level,length}=card.rating;
  const freq=hits===null?"词频样本未收录":`六级样本 <b>${hits}</b> 次 · ${months} 个考月`;
  return `<details class="exam-strip"><summary><span>${ico("book")}${freq}</span><span>${level||length+" 个字母"}</span></summary>
    <p>2020–2025 年 35 套六级真题样本，按词头统计，不区分词义。${hits===null?"未收录不代表没有考过。":""}${level?"难度参考 CEFR "+level+"。":""}</p></details>`;
}
function meaningsPanel(card) {
  const rest=classifySenses(card);
  const line=([pos,words])=>`<div class="other-gloss"><i lang="en">${pos}</i><span>${senseReading(card,pos)}${words}</span></div>`;
  const rows=rest.map(([pos,words])=>line([pos,words.join("；")])).join("");
  const focus=wordAtlas[card.id][7];
  const flag=`<div class="primary-gloss"><span class="sense-flag">本图义</span><i lang="en">${card.pos}</i><strong>${card.meaning}</strong></div>`;
  if(!focus.length&&!rows)return `<section class="sense-list" aria-label="单词释义">${flag}</section>`;
  // Keep the pictured sense visible while selecting other meanings.
  if(!focus.length)return `<section class="sense-list" aria-label="单词释义">${flag}<details class="full-gloss"><summary>全部释义</summary>${rows}</details></section>`;
  return `<section class="sense-list" aria-label="单词释义">${flag}${fieldPanels("释义范围",[
    ["全部释义",rows||'<small>本词条收录了上方这一义。</small>'],
    ["六级参考义",focus.map(line).join("")+'<small>选自 CET6_2 参考词表</small>']
    ],"sense-panes")}</section>`;
}
function memoryCue(card,alternate) {
  const cue=wordAtlas[card.id][6];
  let label="画面联想",content="";
  if(typeof cue==="string"){
    content=cue;label="联想助记";
    if(card.word==="characterize"){
      label="构词助记";
      content=`<span class="word-parts"><b>character</b> 特征 <em>+</em> <b>-ize</b> 动词后缀</span>红屋顶是这座村庄的标志。说「某地以……为特征」时，试试 <b>be characterized by</b>。`;
    }
  }else if(cue){
    const [base,meaning,ending]=cue;
    label="构词联想";
    content=`<b>${base}</b>（${meaning}）<em>→</em> <b>${card.word.slice(0,-ending.length)}<u>${card.word.slice(-ending.length)}</u></b>（${card.meaning.split("；")[0]}）`;
  }else if(!alternate){
    content=`${card.art.replace(/[。.]$/,"")}。<span class="cue-tail">试着用 <b>${card.word}</b> 描述这一幕。</span>`;
  }else{
    label="搭配回想";
    content=`看着异画想一想，「${card.phraseZh}」用英语怎么说？<details><summary>核对搭配</summary><b>${card.phrase}</b></details>`;
  }
  return `<aside class="memory-cue"><h4>${label}</h4><div>${content}</div></aside>`;
}
function termRows(rows){
  return rows.map(([word,pos,meaning])=>`<div class="term-row"><b lang="en">${word}</b><i>${pos}</i><span>${meaning}</span></div>`).join("");
}
function noteExtensions(card,alternate){
  const [,definitions,,family,synonyms,neighbors]=wordAtlas[card.id];
  const lines=definitions.map(([pos,text])=>`<div class="term-row" lang="en"><i>${pos}</i><span>${text}</span></div>`).join("");
  const near=neighbors.map(id=>cards.get(id)).filter(Boolean);
  const contrast=typeof contrasts!=="undefined"&&contrasts.find(([a,b])=>[a,b].includes(card.word.toLowerCase()));
  const contrastWord=contrast&&cardsBySpelling.get(contrast[0]===card.word.toLowerCase()?contrast[1]:contrast[0]);
  if(contrastWord&&!near.includes(contrastWord))near.unshift(contrastWord);
  const similar=(contrast?`<p class="contrast-text">${contrast[2]}</p>`:"")+termRows(near.map(c=>[c.word,c.pos,c.meaning]));
  return fieldPanels("词汇拓展",[
    ["词组搭配",phraseList(card,alternate)],
    ["关联词",termRows(family)],
    ["词形变化",inflections(card)],
    ["英文释义",`<small>词典选义 · 可能包含其他用法</small>${lines}`],
    ["近义词",synonyms.length?termRows(synonyms)+"<small>只在部分语境中意思相近</small>":""],
    [contrast?"易混词":"形近词",similar]
  ],"word-extras");
}
const cardsBySpelling=new Map(CARDS.map(c=>[c.word.toLowerCase(),c]));
function phraseList(card,alternate) {
  const pairs=[[card.phrase,card.phraseZh]];
  if (alternatePrints[card.id]?.sense) {
    const opposite=printCard(cards.get(card.id), !alternate);
    pairs.push([opposite.phrase,opposite.phraseZh]);
  }
  pairs.push(...(phraseContrasts[card.word.toLowerCase()]||[]),...wordAtlas[card.id][2]);
  const seen=new Set();
  const lines=pairs.filter(([s,t])=>{
    if (!s||!t||seen.has(s.toLowerCase())) return false;
    seen.add(s.toLowerCase());
    return true;
  });
  return `<section class="phrase-bank" aria-label="常用搭配">

    ${lines.map(([s,t])=>`<div class="phrase-pair"><span lang="en">${s}</span><span>${t}</span></div>`).join("")}
    ${!lines.length && card.definition?`<div lang="en">${card.definition}</div>`:""}
  </section>`;
}
function inflections(card) {
  const forms=lexicon[card.id][1], rows=new Map();
  if(card.audio && cards.get(card.id).pos!==card.pos) return "";
  for (const [tag,form] of Object.entries(forms)) {
    if (!rows.has(form)) rows.set(form,[]);
    rows.get(form).push(formLabels[tag]);
  }
  if (!rows.size) return "";
  return `<div class="inflections">
    <dl>${[...rows].map(([form,tags])=>`<div><dt>${tags.join(" / ")}</dt><dd lang="en">${form}</dd></div>`).join("")}</dl>
  </div>`;
}
function sceneNote(card) {
  const item=contextItem(card);
  return `<section class="example-note" aria-label="卡面例句">
    <div class="note-line"><h4>卡面例句</h4>
      <button type="button" data-translation aria-expanded="true">隐藏译文</button>
      <button type="button" data-say="${card.id}" data-audio="${item.audio}">${ico("sound")}听例句</button>
    </div>
    <p lang="en">${sceneSentence(item,true)}</p>
    <p class="sentence-zh">${item.translation}</p>
  </section>`;
}
function studyNotes(card,alternate,manual) {
  return `<div class="note-head">
    <div class="note-title">
      <div class="note-word"><h3 lang="en" class="${card.word.length>=15?"longest":card.word.length>=11?"long":""}">${card.word}</h3>
      </div>
      ${wordSounds(card)}
    </div>
    <button type="button" data-flip aria-label="返回正面" class="picture-return">${cardImage(card,true,alternate)}<span>${ico("switch")} 正面</span></button>
  </div>
  <div class="sample-row">${examStrip(card)}<span class="voice-source" data-word-voice="${card.id}" data-alternate="${Number(card.audio==="sense")}">${typeof wordVoiceLabel==="function"?wordVoiceLabel(card.id,card.audio==="sense"):""}</span></div>
  ${meaningsPanel(card)}
  ${spellingNote(card)}
  ${sceneNote(card)}
  ${memoryCue(card,alternate)}
  ${noteExtensions(card,alternate)}`;
}

// Build once on first search. A student can look up a form or phrase even
// before collecting the card, without disclosing the answer in practice.
const albumSearchText = new Map();
function matchesStudyWord(card,query) {
  if (!query) return true;
  if (!albumSearchText.has(card.id)) {
    const [meanings,forms]=lexicon[card.id];
    const edition=alternatePrints[card.id];
    const sense=edition?.sense;
    const phrases=phraseContrasts[card.word.toLowerCase()] || [];
    const fields=[card.word,spellingsByWord.get(card.word.toLowerCase()),card.meaning,card.phrase,card.phraseZh,contextItem(card).answer,
      ...Object.values(meanings),...Object.values(forms),...phrases.flat(),...wordAtlas[card.id][2].flat(),
      sense?.meaning,sense?.phrase,sense?.phraseZh,sense?.answer,card.meme,edition?.meme,edition?.title];
    albumSearchText.set(card.id,normalizedAnswer(fields.filter(Boolean).join("\n")));
  }
  return albumSearchText.get(card.id).includes(query);
}
