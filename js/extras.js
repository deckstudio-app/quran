// extras.js - Q2.5: verse notes, share-as-image, Hijri calendar + Ramadan.
import{S,META,Q,TRS,trText}from"./state.js";
import{T,LANG}from"./i18n.js";
import{$,ar,esc,toast,openSheet,closeSheet}from"./ui.js";
import{idbGet,idbPut,idbDel,idbAll}from"./db.js";

/* ---------------- notes ---------------- */
export async function noteGet(k){return idbGet("notes",k)}
export async function notesAll(){return (await idbAll("notes")).sort((a,b)=>{const[x1,y1]=a.k.split(":").map(Number),[x2,y2]=b.k.split(":").map(Number);return x1-x2||y1-y2})}
export function noteEditor(s,a,box,onchange){
  const k=s+":"+a;
  noteGet(k).then(n=>{
    box.innerHTML=`<div class="taf"><span class="tn">${T("noteT")}</span><br>
    <textarea id="ntx" rows="4" placeholder="${T("notePh")}" style="width:100%;box-sizing:border-box;margin-top:8px;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;font-size:15px">${n?esc(n.text):""}</textarea>
    <div class="btns"><button class="btn sm" id="nsv">${T("save")}</button>${n?`<button class="btn sm ghost" id="ndl">${T("delete")}</button>`:""}</div></div>`;
    $("#nsv").onclick=async()=>{const t=$("#ntx").value.trim();if(!t){if(n)await idbDel("notes",k);}else await idbPut("notes",{k,text:t,ts:Date.now()});toast(T("noteSaved"));onchange&&onchange(!!t);closeSheet()};
    const d=$("#ndl");if(d)d.onclick=async()=>{await idbDel("notes",k);toast(T("noteDeleted"));onchange&&onchange(false);closeSheet()};
  });
}
export async function notesList(box){
  const all=await notesAll();
  if(!all.length){box.innerHTML=`<div class="empty">${T("noNotes")}</div>`;return}
  box.innerHTML=all.map(n=>{const[s,a]=n.k.split(":").map(Number);return `<div class="row" data-go="${s}/${a}" style="align-items:flex-start"><div class="num">${ar(a)}</div><div class="t"><b>${META[s-1][1]}</b><small class="qq">${esc(Q[s-1][a-1].join(" ").slice(0,50))}…</small><div style="margin-top:4px;font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(n.text)}</div></div></div>`}).join("")+
  `<div class="btns"><button class="btn sm ghost" id="nexp">${T("noteExport")}</button></div>`;
  box.querySelectorAll(".row").forEach(r=>r.onclick=()=>location.hash="#/s/"+r.dataset.go);
  $("#nexp").onclick=()=>{const t=all.map(n=>{const[s,a]=n.k.split(":").map(Number);return `${META[s-1][1]} ${a}: ${n.text}`}).join("\n\n");(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast(T("copied")),()=>toast("✕"))};
}

/* ---------------- share as image ---------------- */
function themeColors(){const cs=getComputedStyle(document.documentElement);const g=n=>cs.getPropertyValue(n).trim();return{bg:g("--bg")||"#fbf8f1",fg:g("--fg")||"#1d2a26",ac:g("--accent")||"#0f5c4a",ac2:g("--accent2")||"#d6aa46",mu:g("--muted")||"#6b7a74",card:g("--card")||"#fff"}}
function wrap(ctx,text,maxW){
  const words=text.split(" "),lines=[];let cur="";
  for(const w of words){const t=cur?cur+" "+w:w;if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t}
  if(cur)lines.push(cur);return lines;
}
export async function verseImage(s,a,withTr){
  try{await document.fonts.load('40px "AmiriQuran"');await document.fonts.load('28px "NotoNaskhQ"')}catch(e){}
  const W=1080,pad=90,c=themeColors();
  const arTxt=Q[s-1][a-1].join(" ");
  const tr=withTr&&S.tr!=="off"?trText(s,a):"";
  const cv=document.createElement("canvas");cv.width=W;
  const ctx=cv.getContext("2d");
  const trInfo=TRS[S.tr]||null,trRtl=trInfo&&trInfo[2]==="rtl";
  // choose the largest Arabic size that keeps the verse within a limit
  let fs=70,lines,lh;
  const maxArH=tr?820:1000;
  for(;fs>=30;fs-=2){ctx.font=`${fs}px "AmiriQuran", serif`;lines=wrap(ctx,arTxt,W-2*pad);lh=fs*1.95;if(lines.length*lh<=maxArH)break}
  const trFs=30;let trLines=[];
  if(tr){ctx.font=`${trFs}px ${trRtl?'"NotoNaskhQ"':"system-ui, sans-serif"}`;trLines=wrap(ctx,tr,W-2*pad)}
  const top=150,arH=lines.length*lh,trH=trLines.length?trLines.length*trFs*1.6+60:0;
  const H=Math.max(1080,Math.round(top+arH+trH+260));
  cv.height=H;
  ctx.fillStyle=c.bg;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle=c.ac2;ctx.lineWidth=4;ctx.strokeRect(34,34,W-68,H-68);
  ctx.strokeStyle=c.ac;ctx.lineWidth=1.5;ctx.strokeRect(48,48,W-96,H-96);
  ctx.textAlign="center";ctx.direction="rtl";
  ctx.fillStyle=c.ac;ctx.font='44px "AmiriQuran", serif';ctx.fillText("بسم الله الرحمن الرحيم",W/2,120);
  ctx.fillStyle=c.fg;ctx.font=`${fs}px "AmiriQuran", serif`;
  let y=top+(H-260-top-arH-trH)/2+lh*0.9;
  for(const l of lines){ctx.fillText(l,W/2,y);y+=lh}
  if(trLines.length){
    y+=10;ctx.strokeStyle=c.ac2;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W/2-60,y-20);ctx.lineTo(W/2+60,y-20);ctx.stroke();y+=20;
    ctx.fillStyle=c.mu;ctx.font=`${trFs}px ${trRtl?'"NotoNaskhQ"':"system-ui, sans-serif"}`;ctx.direction=trRtl?"rtl":"ltr";
    for(const l of trLines){ctx.fillText(l,W/2,y);y+=trFs*1.6}
    ctx.direction="rtl";
  }
  ctx.fillStyle=c.ac;ctx.font='46px "AmiriQuran", serif';
  ctx.fillText(`﴿ ${META[s-1][1]} : ${a} ﴾`,W/2,H-150);
  ctx.fillStyle=c.mu;ctx.font='28px system-ui, sans-serif';ctx.direction="ltr";
  ctx.fillText((trInfo&&tr?trInfo[0]+" · ":"")+"deckstudio-app.github.io/quran",W/2,H-100);
  return cv;
}
export async function shareVerse(s,a,withTr){
  toast("…");
  const cv=await verseImage(s,a,withTr);
  const blob=await new Promise(r=>cv.toBlob(r,"image/png"));
  const name=`quran-${s}-${a}.png`;
  // native (APK): Capacitor Filesystem + Share when present
  const cap=window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform();
  if(cap&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Share&&window.Capacitor.Plugins.Filesystem){
    try{
      const dataUrl=cv.toDataURL("image/png");const b64=dataUrl.split(",")[1];
      const fsP=window.Capacitor.Plugins.Filesystem;
      const w=await fsP.writeFile({path:name,data:b64,directory:"CACHE"});
      await window.Capacitor.Plugins.Share.share({title:`${META[s-1][1]} ${a}`,url:w.uri,dialogTitle:T("shareVerse")});
      return;
    }catch(e){if(e&&/cancel/i.test(String(e.message||e)))return}
  }
  try{
    const f=new File([blob],name,{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:`${META[s-1][1]} ${a}`});return}
  }catch(e){if(e&&e.name==="AbortError")return}
  const u=URL.createObjectURL(blob);const l=document.createElement("a");l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
  toast(T("imgSaved"));
}
export async function shareSheet(s,a){
  const hasTr=S.tr!=="off";
  openSheet(`<div class="chips"><span class="chip">${T("shareVerse")} · ${META[s-1][1]} ${ar(a)}</span></div>
  <div style="text-align:center"><canvas id="shpv" style="width:100%;max-width:340px;border-radius:12px;border:1px solid var(--line)"></canvas></div>
  ${hasTr?`<label style="display:flex;gap:8px;align-items:center;justify-content:center;margin:10px 0"><input type="checkbox" id="shtr" checked> ${T("withTr")}</label>`:""}
  <div class="btns" style="justify-content:center"><button class="btn" id="shgo">${T("shareImg")}</button></div>`);
  const draw=async()=>{const cv=await verseImage(s,a,hasTr&&$("#shtr")&&$("#shtr").checked);const p=$("#shpv");if(!p)return;p.width=cv.width;p.height=cv.height;p.getContext("2d").drawImage(cv,0,0)};
  draw();const t=$("#shtr");if(t)t.onchange=draw;
  $("#shgo").onclick=()=>shareVerse(s,a,hasTr&&$("#shtr")&&$("#shtr").checked);
}

/* ---------------- Hijri calendar (Umm al-Qura, computed locally) ---------------- */
export const HM=[["محرم","Muharram"],["صفر","Safar"],["ربيع الأول","Rabi' I"],["ربيع الآخر","Rabi' II"],["جمادى الأولى","Jumada I"],["جمادى الآخرة","Jumada II"],["رجب","Rajab"],["شعبان","Sha'ban"],["رمضان","Ramadan"],["شوال","Shawwal"],["ذو القعدة","Dhu al-Qa'dah"],["ذو الحجة","Dhu al-Hijjah"]];
const HF=(()=>{try{return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn",{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"})}catch(e){return null}})();
export function hijri(d){
  if(!HF)return null;
  const p={};for(const x of HF.formatToParts(d))p[x.type]=x.value;
  const y=+(p.year||p.relatedYear),m=+p.month,dd=+p.day;
  return isFinite(y)&&isFinite(m)&&isFinite(dd)?{y,m,d:dd}:null;
}
const utc=d=>new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),12));
const addDays=(d,n)=>new Date(d.getTime()+n*864e5);
export function hijriStr(h){const en=LANG==="en";return `${ar(h.d)} ${HM[h.m-1][en?1:0]} ${ar(h.y).toString().replace(/[,٬]/g,"")}${en?" AH":" هـ"}`}
export function ramadanInfo(now){
  const t=utc(now||new Date()),h=hijri(t);if(!h)return null;
  if(h.m===9)return{inRamadan:true,day:h.d};
  for(let i=1;i<=400;i++){const x=hijri(addDays(t,i));if(x&&x.m===9&&x.d===1)return{inRamadan:false,days:i,date:addDays(t,i)}}
  return null;
}
const EVENTS={"1-1":["رأس السنة الهجرية","Islamic New Year"],"1-10":["يوم عاشوراء","Day of Ashura"],"9-1":["أول رمضان","1st of Ramadan"],"9-27":["ليلة السابع والعشرين (يُرجى فيها ليلة القدر)","Night of 27th (Laylat al-Qadr is sought in the last odd nights)"],"10-1":["عيد الفطر","Eid al-Fitr"],"12-9":["يوم عرفة","Day of Arafah"],"12-10":["عيد الأضحى","Eid al-Adha"],"12-11":["أيام التشريق","Days of Tashreeq"],"12-12":["أيام التشريق","Days of Tashreeq"],"12-13":["أيام التشريق","Days of Tashreeq"]};
function evOf(h){const e=EVENTS[h.m+"-"+h.d];if(e)return e[LANG==="en"?1:0];if(h.d>=13&&h.d<=15&&h.m!==9&&!(h.m===12&&h.d===13))return T("whiteDays");return""}
function monthStartOf(g){const h=hijri(utc(g));return h?addDays(utc(g),-(h.d-1)):utc(g)}
export function calendarCard(box){
  let base=monthStartOf(new Date());
  const draw=()=>{
    const en=LANG==="en",h0=hijri(base);if(!h0){box.innerHTML=`<div class="muted">${T("noHijri")}</div>`;return}
    const days=[];for(let i=0;i<31;i++){const g=addDays(base,i),h=hijri(g);if(!h||h.m!==h0.m)break;days.push({g,h})}
    const first=days[0].g.getUTCDay();const names=en?["S","M","T","W","T","F","S"]:["ح","ن","ث","ر","خ","ج","س"];
    const today=hijri(utc(new Date())),todayG=utc(new Date()).toISOString().slice(0,10);
    let cells=names.map(n=>`<div class="cn">${n}</div>`).join("")+"<div></div>".repeat(first);
    cells+=days.map(({g,h})=>{const ev=evOf(h);const isT=g.toISOString().slice(0,10)===todayG;return `<div class="cd${isT?" today":""}${ev?" ev":""}" data-e="${esc(ev)}"><b>${ar(h.d)}</b><small>${g.getUTCDate()}</small></div>`}).join("");
    const rm=ramadanInfo();
    const rtxt=rm?(rm.inRamadan?`${T("ramadanDay")} ${ar(rm.day)}`:`${T("ramadanIn")} ${ar(rm.days)} ${T("daysT")}`):"";
    box.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><button class="btn sm ghost" id="cprev">${en?"‹":"›"}</button><b>${HM[h0.m-1][en?1:0]} ${ar(h0.y).toString().replace(/[,٬]/g,"")}</b><button class="btn sm ghost" id="cnext">${en?"›":"‹"}</button></div>
    <div class="cgrid" dir="${en?"ltr":"rtl"}">${cells}</div><div id="cev" class="muted" style="min-height:22px;margin-top:6px;text-align:center"></div>
    ${rtxt?`<div style="text-align:center;margin-top:6px"><span class="chip">🌙 ${rtxt}</span></div>`:""}
    <div class="muted" style="font-size:12px;margin-top:8px;line-height:1.6">${T("hijriNote")}</div>`;
    box.querySelectorAll(".cd").forEach(c=>c.onclick=()=>{$("#cev").textContent=c.dataset.e||""});
    $("#cprev").onclick=()=>{base=monthStartOf(addDays(base,-1));draw()};
    $("#cnext").onclick=()=>{let x=addDays(base,27);for(let i=0;i<6;i++){const h=hijri(x);if(h&&h.d===1&&h.m!==h0.m)break;x=addDays(x,1)}base=x;draw()};
  };
  draw();
}
