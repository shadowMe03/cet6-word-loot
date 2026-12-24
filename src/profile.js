"use strict";

// The day keys are local civil dates, stored as UTC day indices. No midnight time offsets.
function studyTimeline(log,active,today){
  const days=[...new Set([...Object.keys(log.days),...Object.keys(active)].map(Number))]
    .filter(n=>n<=today).sort((a,b)=>a-b);
  let run=0,best=0,prev;
  for(const d of days){
    run=d===prev+1?run+1:1;
    best=Math.max(best,run);prev=d;
  }
  return {days,run:prev>=today-1?run:0,best};
}
function reportRange(log,from,to){
  const a=Array(8).fill(0);
  for(const [key,v] of Object.entries(log.days)){
    if(+key<from||+key>to)continue;
    for(let j=0;j<a.length;j++)a[j]+=v[j];
  }
  return {a,total:a[0]+a[2],right:a[1]+a[3],gained:a[6]};
}
function studyAwards(s,port,post,town,line,all){
  const own=Object.keys(s.collection).length,art=Object.keys(s.alternates).length;
  const gold=Object.keys(port.gold).length;
  const chapters=Math.floor(port.fable.done/3),ink=port.fable.ink.length;
  const lights=Object.values(port.active).filter(n=>n>=5).length;
  const mixed=Object.values(s.stats.days).filter(a=>a[1]&&a[3]).length;
  const familiar=Object.values(port.pairs).filter(Boolean).length;
  // Each threshold is cumulative. A missed day never revokes a title.
  return [
    [1,"春日旅人","收集不同词卡",own,1],
    [3,"风筝信使","首次答对看图填词",all.a[1],5],
    [14,"听雨者","首次答对听音拼写",all.a[3],5],
    [2,"双星学徒","两种题型都通过的词",town.total,1],
    [8,"午后画师","完成每日画廊",port.completed,1],
    [9,"暮色守望者","连续学习天数",line.best,3],
    [13,"运河邮差","获得金色邮戳",gold,5],
    [11,"海岛藏家","收集不同异画",art,5],
    [12,"拾贝人","收集不同词卡",own,100],
    [17,"萤火向导","到期复习首次答对",all.a[5],10],
    [21,"缆车领航员","连续学习天数",line.best,7],
    [25,"远行诗人","邮路投递不同词汇",post.stamps.length,45],
    [18,"花火守塔人","两种题型都通过的词",town.total,100],
    [20,"秋日策展人","完成每日画廊",port.completed,36],
    [26,"星图观测员","获得星海珍藏",town.expert,10],
    [33,"星轨列车长","累计学习天数",line.days.length,30],
    [27,"千灯引路人","两种题型都通过的词",town.total,1000],
    [31,"深海探险家","获得金色邮戳",gold,500],
    [35,"极光旅行家","累计学习天数",line.days.length,100],
    [36,"海湾守护者","两种题型都通过的词",town.total,CARDS.length],
    [37,"拾瓶人","读完故事章节",chapters,1],
    [38,"雾港船长","读完故事章节",chapters,4],
    [39,"星钥收藏家","读完故事章节",chapters,8],
    [40,"明日守灯人","读完故事章节",chapters,12],
    [4,"花房学徒","拼写通过不同故事题",ink,3],
    [5,"山谷抄写员","拼写通过不同故事题",ink,18],
    [6,"时光修补师","拼写通过不同故事题",ink,36],
    [7,"初夜掌灯人","点满五盏港灯的天数",lights,1],
    [10,"向阳园丁","点满五盏港灯的天数",lights,7],
    [15,"瀑布巡游者","点满五盏港灯的天数",lights,30],
    [16,"落日同伴","两种题型都一次答对的天数",mixed,1],
    [19,"热气球领航员","两种题型都一次答对的天数",mixed,14],
    [22,"枫叶侦探","尝试不同易混词题",familiar,10],
    [23,"峡谷探路人","尝试不同易混词题",familiar,50],
    [24,"丰收季店长","收集不同词卡",own,500],
    [28,"堆雪人高手","两种题型都通过的词",town.total,30],
    [29,"冰川领队","两种题型都通过的词",town.total,500],
    [30,"雪橇快递员","获得金色邮戳",gold,50],
    [32,"温泉常客","到期复习首次答对",all.a[5],100],
    [34,"冬夜许愿者","获得星海珍藏",town.expert,100]
  ].map(([id,name,task,n,goal])=>({id,name,task,n,goal,earned:n>=goal}));
}
function drillItems(s,kind,now=Date.now()){
  const list=[];
  for(const [i,mode] of ["scene","listen"].entries()){
    for(const [id,entry] of Object.entries(s.practice[mode]||{})){
      if(kind==="due"?entry.dueAt>now:!entry.needsPractice)continue;
      list.push({card:cards.get(+id),mode,alternate:entry.alternate,due:entry.dueAt,miss:s.stats.errors[id]?.[i]||0});
    }
  }
  return list.sort((a,b)=>(kind==="due"?a.due-b.due:b.miss-a.miss)||a.due-b.due||a.card.id-b.card.id);
}

function unlockedNow(){
  const day=localDay();
  return studyAwards(state,portBook,journal,countTown(state.practice),
    studyTimeline(state.stats,portBook.active,day),reportRange(state.stats,0,day)).filter(m=>m.earned);
}
const knownAwards=new Set(unlockedNow().map(m=>m.id)),freshAwards=[];
function checkMilestone(receipt){
  const extras=unlockedNow().filter(m=>!knownAwards.has(m.id));
  if(!extras.length)return;
  extras.forEach(m=>knownAwards.add(m.id));
  freshAwards.push(...extras);
  document.querySelector('.nav-btn[data-page="profile"]').classList.add("new-medal");
  const label="点亮新称号 · "+extras.map(m=>m.name).join("、");
  if(receipt){
    const link=document.createElement("button");
    link.type="button";link.className="text-btn award-earned";link.dataset.page="profile";
    link.textContent="✦ "+label+" →";receipt.append(link);
  }
  announce(label);
}

function setupProfile(){
  const page=byId("profile");
  let arrivals=[];
  let today=localDay(),chosen=today,span=7,filter="all",studyKind="",line,awards,wear,all,town;
  const date=d=>new Date(d*dayMs);
  const short=d=>`${date(d).getUTCMonth()+1}月${date(d).getUTCDate()}日`;
  const stamp=d=>date(d).getUTCFullYear()+"年"+short(d);
  const floorMonth=d=>Date.UTC(date(d).getUTCFullYear(),date(d).getUTCMonth(),1)/dayMs;
  const jump=(d,k)=>Date.UTC(date(d).getUTCFullYear(),date(d).getUTCMonth()+k,1)/dayMs;
  const pic=id=>`<img width="56" height="56" src="assets/${id>36?"fable-"+[1,4,8,12][id-37]:"exhibit-"+id}.webp" alt="">`;
  const rate=(n,k)=>k?Math.round(n/k*100)+"%":"—";
  const stat=(label,n,hint)=>`<div><span>${label}</span><b>${n.toLocaleString("en-US")}</b><small>${hint}</small></div>`;
  function hero(){
    const title=wear?.name||"海湾新旅人";
    const n=awards.filter(m=>m.earned).length;
    const touched=line.days.at(-1)===today;
    if(freshAwards.length){
      arrivals=freshAwards.splice(0);
      filter="all";
      document.querySelector('.nav-btn[data-page="profile"]').classList.remove("new-medal");
    }
    byId("study-pass").innerHTML=`<div class="pass-scene">
      <div class="pass-kicker"><span class="tiny-star"></span> 学习档案 <i></i> CET-6</div>
      <h2>${title}</h2>
      <button type="button" class="badge-link" data-log="badges">${pic(wear?.id||6)}<span>${arrivals.length?"新称号 +"+arrivals.length:"成就手册"} <b>${n} / ${awards.length}</b></span> ›</button>
    </div><div class="pass-stats">
      ${stat("连续学习",line.run,touched?"今天已记录":line.run?"今天练习可延续":"今天练一题吧")}
      ${stat("累计学习",line.days.length,"最长连续 "+line.best+" 天")}
      ${stat("已掌握",town.total,"两种题型都通过")}
      ${stat("星海珍藏",town.expert,"完成多轮复习")}
      ${stat("收集词卡",Object.keys(state.collection).length,"共 "+CARDS.length+" 词")}
      ${stat("收集异画",Object.keys(state.alternates).length,"共 "+artEditions.length+" 款")}
    </div>`;
  }
  function calendar(){
    const start=floorMonth(chosen),end=jump(start,1);
    const before=(date(start).getUTCDay()+6)%7;
    let grid=Array.from("一二三四五六日",d=>`<span>${d}</span>`).join("")+"<i></i>".repeat(before);
    for(let d=start;d<end;d++){
      const a=state.stats.days[d],count=a?a[0]+a[2]:0;
      const lit=!!(count||portBook.active[d]),grade=!lit?0:count>=20?4:count>=10?3:count>=5?2:1;
      const label=stamp(d)+(d>today?"":lit?"，练习 "+count+" 题，答对 "+(portBook.active[d]||0)+" 词":"，无记录");
      grid+=`<button data-date="${d}" type="button" class="lit-${grade}" aria-label="${label}" title="${label}" aria-pressed="${chosen===d}" ${today===d?'aria-current="date"':""} ${d>today?"disabled":""}>${d-start+1}</button>`;
    }
    const studied=line.days.filter(d=>d>=start&&d<end).length;
    byId("log-month").innerHTML=`<div class="log-head"><h2>学习日历</h2><button class="log-back" data-log="today">回到今天</button></div>
      <div class="log-head log-date"><button type="button" data-log="prev" aria-label="上个月" ${start<=floorMonth(Math.min(today-366,line.days[0]??today))?"disabled":""}>‹</button>
        <b>${date(start).getUTCFullYear()} 年 ${date(start).getUTCMonth()+1} 月 <small>· 已学 ${studied} 天</small></b>
        <button type="button" data-log="next" aria-label="下个月" ${end>today?"disabled":""}>›</button></div>
      <div class="log-grid">${grid}</div>
      <div class="log-legend">点击日期看当日统计 <span>少 <i class="lit-1"></i><i class="lit-2"></i><i class="lit-3"></i><i class="lit-4"></i> 多</span></div>`;
  }
  function report(){
    const from=span?today-span+1:chosen,to=span?today:chosen;
    const {a,total,right,gained}=reportRange(state.stats,from,to);
    const previous=span&&reportRange(state.stats,from-span,from-1);
    const diff=total-(previous?.total||0);
    const compare=span&&previous.total?`比前 ${span} 天${diff===0?"持平":(diff>0?"多 ":"少 ")+Math.abs(diff)+" 题"}`:"";
    const row=(name,ok,n,tone)=>`<div class="rate-row ${tone}"><div><b>${name}</b><small>${n?ok+" / "+n:"暂无答题"}</small><strong>${rate(ok,n)}</strong></div><div class="rate-track"><i style="width:${n?ok*100/n:0}%"></i></div></div>`;
    const tabs=[[0,chosen===today?"今天":short(chosen)],[7,"近 7 天"],[30,"近 30 天"]];
    byId("log-report").innerHTML=`<div class="log-head"><h2>练习报告</h2><div class="pass-filter">${tabs.map(([k,label])=>`<button data-span="${k}" aria-pressed="${span===k}">${label}</button>`).join("")}</div></div>
    <p class="report-period">${span?short(from)+" – "+short(to):stamp(chosen)}${compare?" · "+compare:!span?" · 各项活动答对 "+(portBook.active[chosen]||0)+" 个不同词":""}</p>
    <div class="report-numbers">${stat("答题数",total,"")}${stat("首次正确率",rate(right,total),"")}${stat("新掌握词数",gained,"")}</div>
    ${row("看图填词",a[1],a[0],"sky")}${row("听音拼写",a[3],a[2],"lilac")}${row("到期复习",a[5],a[4],"mint")}
    <p class="log-explain">${total?`首次答对 ${right} 题，修正词形后答对 ${a[7]} 题，答错或看答案 ${total-right-a[7]} 题。`:"这段时间还没有填词或听写记录。"} </p>
    <details><summary>统计从哪天开始？</summary><p>${line.days.length?"学习日历从 "+stamp(line.days[0])+" 开始记录。":"新版开始记录学习日历。"}旧版的收集和掌握进度已保留。完成一道填词、听写或在其他活动中答对一个词，都会记为学习一天。日历色块越亮，表示填词和听写题量越多。</p>
    <p>正确率只统计看图填词和听音拼写，每次出题以第一次作答为准。到期复习是其中已通过且到了复习时间的题，不含提前练习和答错后的短时重试。</p></details>`;
  }

  function drill(){
    const wrong=drillItems(state,"wrong"),due=drillItems(state,"due");
    const tab=studyKind||(wrong.length?"wrong":"due");
    const items=tab==="due"?due:wrong;
    const mode=items[0]?.mode;
    const group=items.filter(t=>t.mode===mode).slice(0,5);
    const unfinished=practiceSession&&practiceSession.index<practiceSession.queue.length;
    const rows=group.map(t=>`<button type="button" class="log-word" data-card="${t.card.id}" data-alternate="${t.alternate}"><b lang="en">${t.card.word}</b><small>${tab==="due"?"查看词卡":t.miss?"累计错 "+t.miss+" 次":"待巩固"}</small></button>`).join("");
    const label=unfinished?"继续上组":group.length?"练这 "+group.length+" 题":town.half?"补齐另一种题型":"练一组";
    byId("log-drill").innerHTML=`<div class="log-head"><h2>下一组练什么</h2>
      <div class="pass-filter"><button data-list="wrong" aria-pressed="${tab==="wrong"}">错题 ${wrong.length}</button><button data-list="due" aria-pressed="${tab==="due"}">到期 ${due.length}</button></div></div>
      <div class="log-route"><div><p>${unfinished?"上组练习还没做完，进度已留在当前页面。":group.length?skillNames[mode]+" · "+(tab==="wrong"?"优先巩固反复出错的词":"按复习时间从早到晚排列"):(tab==="due"?"暂时没有到期题。":"错词本已清空。")+(town.half?"还有 "+town.half+" 词只差另一种题型。":"去小镇练一组新词吧。")}</p>
      ${rows&&!unfinished?`<div class="log-words">${rows}</div>`:""}</div>
      <button type="button" class="pixel-btn primary" ${!unfinished&&group.length?'data-batch="'+tab+'"':'data-act="build"'}>${label}</button></div>`;
  }
  function medals(){
    const show=awards.filter(m=>filter==="all"||(filter==="bay"?m.id>36||[4,5,6,7,10,15].includes(m.id):m.earned===(filter==="ready")))
      .sort((a,b)=>Number(arrivals.includes(b))-Number(arrivals.includes(a))||Number(b.earned)-Number(a.earned)||(!a.earned?b.n/b.goal-a.n/a.goal:0));
    const count=awards.filter(m=>m.earned).length;
    byId("medals").innerHTML=`<div class="log-head"><h2 id="medal-title" tabindex="-1">成就手册 <small>${count} / ${awards.length}</small></h2>
    <div class="pass-filter">${[["all","全部"],["bay","书屋与港灯"],["ready","已点亮"],["waiting","未点亮"]].map(([k,label])=>`<button data-medals="${k}" aria-pressed="${filter===k}">${label}</button>`).join("")}</div></div>
    <p class="log-explain">${arrivals.length?'<strong class="award-earned">新点亮 · '+arrivals.map(m=>m.name).join("、")+'</strong>　':""}点亮成就后，可以把喜欢的称号佩戴在学习档案上。</p>
    <div class="medal-grid">${show.map(m=>`<article class="medal-tile ${m.earned?"unlocked":""} ${wear===m?"worn":""}">
      <div class="medal-art">${pic(m.id)}${m.earned?"<i>✦</i>":""}</div>
      <div><h3>${m.name}</h3><p>${m.task} · ${m.goal}</p>
      ${m.earned?`<button type="button" aria-label="${wear===m?"卸下":"佩戴"}称号${m.name}" data-title="${m.id}" aria-pressed="${wear===m}">${wear===m?"✓ 佩戴中":"佩戴称号"}</button>`:`<div class="medal-progress"><progress max="${m.goal}" value="${m.n}" aria-label="${m.name}进度"></progress><small>${m.n} / ${m.goal}</small></div>`}</div>
    </article>`).join("")||`<p class="log-explain">${filter==="ready"?"开一包词卡，点亮第一个称号。":"所有成就都已点亮！"}</p>`}</div>`;
  }
  function refresh(){
    if(page.hidden)return;
    if(today!==localDay()){today=chosen=localDay();span=7}
    line=studyTimeline(state.stats,portBook.active,today);
    town=countTown(state.practice);
    all=reportRange(state.stats,0,today);
    awards=studyAwards(state,portBook,journal,town,line,all);
    wear=awards.find(m=>m.id===state.stats.title&&m.earned);
    hero();calendar();report();drill();medals();
  }
  const focus=selector=>page.querySelector(selector)?.focus({preventScroll:true});
  page.addEventListener("click",e=>{
    const btn=e.target.closest("button");
    if(!btn||btn.disabled)return;
    const d=btn.dataset;
    if(d.log==="backup"){
      showTools("preferences","开包设置");
      byId("preferences").querySelector("details").open=true;
      byId("save-trip").focus();
    }else if(d.log==="badges"){
      byId("medal-title").focus({preventScroll:true});
      byId("medals").scrollIntoView({block:"start"});
    }else if(d.title){
      const m=awards.find(m=>m.id===+d.title&&m.earned);
      if(!m)return;
      const equip=wear!==m;
      updateProgress(()=>{
        state.stats.title=equip?m.id:0;
        saveState();refresh();
        focus(`[data-title="${m.id}"]`);
        announce(equip?"已佩戴称号 "+m.name:"称号已卸下");
        if(equip)soundEffect("collect",.34);
      });
    }else if(d.medals){
      filter=d.medals;medals();focus(`[data-medals="${filter}"]`);
    }else if(d.list){
      studyKind=d.list;drill();focus(`[data-list="${studyKind}"]`);
    }else if(d.batch){
      const items=drillItems(state,d.batch);
      if(!items.length)return drill();
      const mode=items[0].mode;
      practiceScope=d.batch==="wrong"?"mistakes":"all";
      setPracticeMode(mode);
      beginPracticeGroup(items.filter(t=>t.mode===mode).slice(0,5));
      location.hash="#practice";
    }else if(d.span){
      span=+d.span;report();focus(`[data-span="${span}"]`);
    }else if(d.date||["prev","next","today"].includes(d.log)){
      const step=d.log==="prev"?-1:1;
      chosen=d.date?+d.date:d.log==="today"?today:Math.min(today,jump(chosen,step+1)-1);
      span=0;calendar();report();
      focus(`[data-date="${chosen}"]`);
    }
  });
  window.addEventListener("hashchange",()=>{
    arrivals=[];
    if(!page.hidden){chosen=today=localDay();span=7;studyKind="";refresh()}
  });
  window.addEventListener("storage",e=>{if([storageKey,harborKey,postalKey,null].includes(e.key))refresh()});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
  document.addEventListener("close",()=>{checkMilestone();refresh()},true);
  setInterval(()=>{if(!page.hidden){if(today!==localDay())refresh();else if(!byId("log-drill").contains(document.activeElement))drill()}},60000);
  refresh();
}
setupProfile();
