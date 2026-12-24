"use strict";
let coastView="bay",floatingUntil=0,reading=null,nightPage=0,nightPoint=0;
const chapterCount=()=>Math.floor(portBook.fable.done/3);
const bulbCount=()=>Math.min(5,portBook.active[localDay()]||0);
const fableArt=k=>`assets/fable-${k+1}.webp`;
const kitColor=()=>skyKits[portBook.fable.kit][2];
const resident=()=>catNames[portBook.fable.cat];
const coastBtn=(act,text,cls="primary")=>`<button type="button" class="pixel-btn ${cls}" data-coast="${act}">${text}</button>`;
const coastLink=(act,text)=>`<button type="button" class="text-btn" data-coast="${act}">${text}</button>`;
function lampReceipt(){
  const n=bulbCount();
  return n===5?"✦ 港灯已点满 · 看海湾灯会 →":`今日港灯 ${n} / 5 · 去小镇 →`;
}
function waterLights(){
  const n=bulbCount(),points=[[41,80],[54,88],[61,76],[73,81],[80,68]];
  const left=floatingUntil-Date.now();
  const parade=n===5&&left>0?Array.from({length:24},(_,i)=>
    `<i class="sky-light" style="--x:${11+(i*41)%77}%;--delay:${(i*211)%3750+left-11000}ms;--scale:${.48+(i*17)%79/100};--dx:${-8+i%4*5}%;--start:${62+(i*17)%31}%;--shade:${i%3?"#ffd66e":kitColor()}"></i>`).join(""):"";
  return `<div class="water-lights" style="--tint:${kitColor()}" aria-hidden="true">${parade}${points.slice(0,n).map(([x,y],i)=>`<i class="sea-light" style="left:${x}%;top:${y}%;animation-delay:-${i*.61}s"><b></b></i>`).join("")}
  ${n===5?Array.from({length:18},(_,i)=>`<i class="floating-spark" style="left:${20+(i*37)%65}%;bottom:${8+(i*41)%24}%;animation-delay:-${i*.81}s"></i>`).join(""):""}</div>`;
}
function lightsPanel(){
  const n=bulbCount(),days=Object.values(portBook.active).filter(x=>x>=5).length;
  const lights=Array.from({length:5},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("");
  return `<div class="lights-panel" style="--tint:${kitColor()}"><div><h3>今日港灯 <small>${n} / 5</small></h3>
    <p>${n===5?"灯会开始了！你已点满 "+days+" 天。":"每天答对 5 个不同的词，点亮海湾灯会。故事答题也算。"}</p></div>
    <div class="bulbs" aria-hidden="true">${lights}</div>
    ${n===5?coastBtn("festival","放飞天灯","secondary"):coastBtn("read",chapterCount()===12?"重温故事":"读故事点灯","secondary")}</div>`;
}
function renderCoast(){
  const b=portBook.fable,k=Math.min(11,chapterCount());
  const tabs=[["bay","海湾全景","今日港灯 "+bulbCount()+" / 5","assets/harbor-"+landscape()+".webp"],
    ["room","橘猫书屋",resident()+"在等你","assets/attic.webp"],
    ["book","漂流瓶奇遇",chapterCount()===12?"已读完 · 再读一次":`第 ${k+1} 章 · ${seaTale[k][0]}`,fableArt(k)]];
  byId("coast-tabs").innerHTML=tabs.map(([key,name,sub,pic])=>`<button type="button" aria-pressed="${key===coastView}" data-coast="${key}"><img alt="" src="${pic}"><span><b>${name}</b><small>${key==="book"&&chapterCount()<12?'第 '+(k+1)+' 章<span class="subchapter"> · '+seaTale[k][0]+'</span>':sub}</small></span></button>`).join("");
  const area=byId("inner-coast"),bay=coastView==="bay";
  if(!bay)floatingUntil=0;
  byId("harbor-view").hidden=byId("climate").hidden=!bay;
  area.hidden=bay;
  if(bay){area.innerHTML="";return false}
  cancelAnimationFrame(fireworks);
  area.innerHTML=coastView==="book"?chapterShelf(b,k):studyRoom(b);
  return true;
}
function changeView(key){
  if(trip.open)trip.close();
  coastView=key;paintTown();
  byId("coast-tabs").querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  byId("coast-tabs").scrollIntoView({block:"nearest"});
}
function studyRoom(b){
  const kit=skyKits[b.kit],n=chapterCount();
  const dots=Array.from({length:b.kit?24:9},(_,i)=>`<i style="left:${(i*39+4)%97}%;top:${(i*57+7)%97}%;animation-delay:-${i*.53}s;animation-duration:${4+i%5}s"></i>`).join("");
  const pins=[["book",17,48,"读故事"],["pet",50,76,"找"+resident()],["stars",81,36,"观星"],["decorate",88,89,"装扮"]];
  return `<div class="attic-wrap" style="--tint:${kit[2]}">
    <div class="attic attic-${b.kit}"><img width="1320" height="587" src="assets/attic.webp" alt="夕阳下的海边书屋，橘猫守在窗边，桌上放着航海图和望远镜">
    <div class="attic-sky" aria-hidden="true">${dots}</div>
    ${b.album?`<button type="button" data-read="${b.album-1}" class="hanging-print" aria-label="回看第 ${b.album} 章"><img src="${fableArt(b.album-1)}" alt=""></button>`:""}
    ${pins.map(([key,x,y,text])=>`<button class="room-pin" data-coast="${key}" style="left:${x}%;top:${y}%"><i aria-hidden="true">✦</i>${text}</button>`).join("")}
    </div>
    <div class="room-note"><div><h2>${resident()}的海边书屋</h2><p>${n?`已收好 ${n} 张故事画片。点开装扮，换一换窗景和挂画。`:"书桌上有一张潮湿的地图。打开第一个漂流瓶，收集一幅挂画。"}</p></div>
      ${coastBtn("decorate","窗景 · "+kit[0],"secondary")}</div>
    </div>
    <div class="room-actions">
    <button data-coast="stars"><img src="assets/exhibit-26.webp" alt=""><span><b>我的单词星空</b><small>已掌握 ${countTown(state.practice).total} 词 · 每 5 词连成一座星座</small></span></button>
    <button data-coast="pet"><img src="assets/exhibit-8.webp" alt=""><span><b>橘猫的便签</b><small>给橘猫取名，听听它今天想说什么</small></span></button>
    <button data-page="profile"><img src="assets/exhibit-35.webp" alt=""><span><b>成就手册</b><small>看看新称号 · 佩戴你喜欢的那一个</small></span></button>
    </div>`;
}
function decorateRoom(){
  const b=portBook.fable,n=chapterCount();
  present("书屋装扮",`<h3>窗外的风景</h3><p>完成对应章节解锁。港灯也会随窗景改变颜色。</p>
    <div class="kit-grid">${skyKits.map(([name,need,tint],i)=>`<button type="button" data-kit="${i}" aria-pressed="${b.kit===i}" ${n<need?"disabled":""}><i style="background:${tint}"></i>${name}<small>${n<need?"第 "+need+" 章":b.kit===i?"使用中":"已解锁"}</small></button>`).join("")}</div>
    <h3>墙上的画片</h3>
    ${n?`<div class="hang-grid"><button type="button" data-hang="0" aria-pressed="${!b.album}">取下挂画</button>${seaTale.slice(0,n).map(([name],i)=>`<button type="button" data-hang="${i+1}" aria-pressed="${b.album===i+1}"><img src="${fableArt(i)}" alt="">${name}</button>`).join("")}</div>`:"<p>读完第一章，就能把画片挂在书架上。</p>"}
    <div class="actions">${tripButton("close","回书屋看看")}${coastLink("book","去读故事")}</div>`);
}
function meetCat(){
  const mood=["今天海风很好，去捡个漂流瓶吧。","亮一盏了！我把小鱼干先放下。","第二盏亮了，海鸥看得到回家的路了。","我数到第三盏，就被自己的尾巴绊倒了。","再来一个不同的词，我就陪你去放天灯。","五盏都亮了！我来陪你放天灯。"];
  present("书屋里的橘猫",`<div class="cat-greeting"><img src="assets/exhibit-16.webp" alt="在海边休息的橘猫"><div><h3>${resident()}</h3><p>${mood[bulbCount()]}</p></div></div>
    ${catNote()}<h3>给我起个名字吧</h3>
    <div class="name-grid">${catNames.map((v,i)=>`<button type="button" aria-pressed="${portBook.fable.cat===i}" data-nickname="${i}">${v}</button>`).join("")}</div>
    <div class="actions">${bulbCount()===5?coastBtn("festival","一起放天灯"):coastBtn("read","一起读故事")}${smallTrip("close","下次再来")}</div>`);
}
function chapterShelf(b,k){
  const finished=chapterCount()===seaTale.length;
  return `<section class="book-intro"><img src="${fableArt(k)}" alt="${seaTale[k][0]}"><div>
    <span class="story-tag">海湾故事　·　${chapterCount()} / 12 章</span>
    <h2>寄往明天的信</h2>
    <p>${finished?"灯塔重新亮起。回到任意一章，试着不看选项，亲手拼出所有词。":"午夜迟迟不来。跟着橘猫和海鸥，找回灯塔丢失的一分钟。"}</p>
    <div class="actions">${coastBtn("read",finished?"从头重读":b.done?"继续第 "+(k+1)+" 章":"打开漂流瓶")}${coastLink("mode",b.spell?"拼写挑战 ▾":"选词模式 ▾")}</div></div></section>
    <div class="shelf-heading"><h2>故事画册</h2><span>拼写通过 ${b.ink.length} / 36 题</span></div>
    <div class="tale-grid">${seaTale.map(([name],i)=>{
      const done=i<chapterCount(),locked=i>chapterCount();
      const written=b.ink.filter(j=>Math.floor(j/3)===i).length;
      return `<button type="button" data-read="${i}" class="${locked?"sealed":done?"read":"reading"}" ${locked?"disabled":""}>
        <img loading="lazy" alt="" src="${fableArt(i)}"><small>${String(i+1).padStart(2,"0")}</small>
        <div><b>${name}</b><span>${locked?"读完上一章开启":done?written===3?"✦ 拼写全通":"已收藏 · 拼写 "+written+"/3":"读到这里 · "+b.done%3+"/3"}</span></div></button>`
    }).join("")}</div>`;
}
function selectReadingMode(){
  present("故事练习方式",`<h3>这次想怎么读？</h3><p>两种方式共用章节进度。答对的词可以点亮港灯，主练习的正确率和复习时间不受影响。</p>
    <div class="mode-grid">${["选词模式","拼写挑战"].map((name,i)=>`<button data-reading="${i}" aria-pressed="${Number(portBook.fable.spell)===i}"><b>${name}</b><small>${i?"根据故事和词义输入答案，可听发音。":"从三个单词中选出最符合句意的一个。"}</small></button>`).join("")}</div>
    <div class="actions">${smallTrip("close","回到画册")}</div>`);
}
