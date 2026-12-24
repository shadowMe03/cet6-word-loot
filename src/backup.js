"use strict";
// Only the explicitly named study records travel with a backup. No settings, arbitrary keys or HTML.
function takeSnapshot(){
  let duels={};
  try{duels=duetHistory(JSON.parse(localStorageSafe(duetKey)||"{}"))}catch{}
  return {format:"wordloot-study-1",date:Date.now(),progress:JSON.parse(serializeProgress(state)),harbor:portBook,
    mail:journal,duet:duels,wall,back:backKey};
}
function validateSnapshot(data){
  if(data?.format!=="wordloot-study-1" || data.progress?.catalogSize!==CARDS.length ||
      !data.progress.collection||!data.progress.practice||!data.mail||!data.harbor)throw Error("文件格式不符");
  for(const entry of [data.progress.collection,data.progress.practice,data.mail,data.harbor]){
    if(typeof entry!=="object"||Array.isArray(entry))throw Error("进度缺失");
  }
  const {collection,practice,compact}=data.progress;
  const validId=id=>String(+id)===id&&cards.has(+id);
  const validDate=n=>Number.isFinite(n)&&n>=0&&n<=8.64e15;
  if(compact!==undefined&&compact!==1)throw Error("存档版本不兼容");
  for(const [id,count] of Object.entries(collection)){
    if(!validId(id)||!Number.isSafeInteger(count)||count<1)throw Error("收藏记录损坏");
  }
  for(const [mode,entries] of Object.entries(practice)){
    if(!["scene","listen","recall","context","picture","spell"].includes(mode)||
       !entries||typeof entries!=="object"||Array.isArray(entries))throw Error("练习记录缺失");
    for(const [id,v] of Object.entries(entries)){
      if(!validId(id))throw Error("题号损坏");
      if(compact===1){
        if(!Array.isArray(v)||v.length!==4||!validDate(v[0])||!validDate(v[1])||
          !Number.isInteger(v[2])||v[2]<0||v[2]>reviewDays.length||
          !Number.isInteger(v[3])||v[3]<0||v[3]>31)throw Error("练习数据损坏");
      }else if(!validDate(v?.dueAt))throw Error("复习时间损坏");
    }
  }
  const clean=normalizeState(data.progress);
  const harbor=freshHarbor(data.harbor);
  const cleanWall=Array.isArray(data.wall)?data.wall.filter(p=>cards.has(p?.id)&&clean.collection[p.id]&&typeof p.alt==="boolean")
    .slice(0,9).map(({id,alt})=>({id,alt})):[];
  const result=[
    [storageKey,serializeProgress(clean)],
    [harborKey,JSON.stringify(harbor)],
    [postalKey,JSON.stringify(normalizePost(data.mail))],
    [duetKey,JSON.stringify(duetHistory(data.duet))],
    ["cet6-display-v2",JSON.stringify(cleanWall)],
    ["cet6-back-v2",typeof data.back==="string"&&Object.hasOwn(series,data.back)?data.back:""]
  ];
  return {result,...tripSummary(clean,harbor)};
}
function tripSummary(progress,harbor){
  return {count:Object.keys(progress.collection).length,total:countTown(progress.practice).total,
    chapters:Math.floor(harbor.fable.done/3),reviews:Object.keys(progress.practice.scene||{}).length+Object.keys(progress.practice.listen||{}).length};
}
function applySnapshot(store,items){
  const previous=items.map(([k])=>[k,store.getItem(k)]);
  try{for(const [key,value] of items)store.setItem(key,value)}
  catch(error){
    for(let i=0;i<items.length;i++)if((previous[i][1]?.length||0)<items[i][1].length)store.removeItem(items[i][0]);
    for(const [k,v]of previous)if(v===null)store.removeItem(k);else store.setItem(k,v);
    throw error;
  }
}
function setupBackup(){
  const field=byId("backup-file"),msg=byId("backup-msg");
  function exportTrip(){
    const link=document.createElement("a");
    const data=new Blob([JSON.stringify(takeSnapshot())],{type:"application/json"});
    const url=URL.createObjectURL(data);link.href=url;link.download="WordLoot-"+mailDay()+".json";
    link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  byId("save-trip").onclick=()=>{
    exportTrip();
    msg.textContent="已生成进度文件，请保存好 JSON，在新网址打开「学习进度备份」即可导入。";
  };
  byId("load-trip").onclick=()=>field.click();
  field.onchange=async()=>{
    const [file]=field.files;if(!file)return;
    field.value="";msg.textContent="";
    if(file.size>8*1024*1024){msg.textContent="文件过大，请选择补给站导出的 JSON 进度文件。";return}
    let clean;
    try{clean=validateSnapshot(JSON.parse(await file.text()))}
    catch{msg.textContent="无法读取这份备份，原进度已保留。";return}
    const current=tripSummary(state,portBook);
    const describe=({count,total,chapters,reviews})=>`收集 ${count} 词 · 掌握 ${total} 词 · 练习 ${reviews} 项 · 读完 ${chapters} 章`;
    msg.textContent="导入会替换此网址的进度，两份记录无法合并。";
    const comparison=document.createElement("span");
    comparison.className="move-ledger";
    comparison.textContent=`本机　${describe(current)}\n文件　${describe(clean)}`;
    const yes=document.createElement("button"),no=document.createElement("button"),keep=document.createElement("button");
    keep.textContent="先导出本机进度";
    keep.onclick=()=>{exportTrip();keep.textContent="重新导出本机进度"};
    yes.textContent="确认替换并刷新";yes.className="move-accept";
    no.textContent="取消";msg.append(comparison,keep,yes,no);
    no.onclick=()=>msg.textContent="已取消导入。";
    yes.onclick=()=>{
      try{applySnapshot(localStorage,clean.result);rememberGroup(null);location.reload()}
      catch{msg.textContent="浏览器空间不足或无法写入，未完成导入。"}
    };
  };
}
setupBackup();

