// azkar.js - athkar (Hisn al-Muslim), Quranic duas, Nawawi 40 hadith,
// daily calendar reminders (.ics), and optional device-voice playback (TTS).
import{Q,META,jget,S,saveS}from"./state.js";
import{T}from"./i18n.js";
import{nativeReminders}from"./native.js";
import{$,ar,esc,norm,toast,copy}from"./ui.js";
import{store}from"./db.js";
const main=$("#main");
const DAILY=[27,28,1,25];
const DUAS=[["دعاء إبراهيم وإسماعيل عند بناء البيت",2,127,129,"ربنا",0],["دعاء خير الدنيا والآخرة",2,201,201,"ربنا",0],["دعاء الصبر والثبات والنصر",2,250,250,"ربنا",0],["خواتيم البقرة: لا تؤاخذنا",2,286,286,"ربنا",0],["دعاء الثبات على الهداية",3,8,9,"ربنا",0],["دعاء الاستغفار والثبات",3,147,147,"ربنا",0],["دعاء أولي الألباب",3,191,194,"ربنا",0],["دعاء آدم وحواء",7,23,23,"",0],["دعاء الصبر والثبات على الإيمان",7,126,126,"ربنا",0],["دعاء أهل التوكل",10,85,86,"ربنا",0],["دعاء إبراهيم: إقامة الصلاة",14,40,41,"رب",0],["دعاء للوالدين",17,24,24,"رب",0],["دعاء الدخول والخروج بصدق",17,80,80,"رب",0],["دعاء الفتية: رحمة وهداية",18,10,10,"ربنا",0],["دعاء موسى: شرح الصدر وتيسير الأمر",20,25,28,"رب",0],["رب زدني علما",20,114,114,"رب",0],["دعاء يونس",21,87,87,"الظلمات",1],["الاستعاذة من الشياطين",23,97,98,"رب",0],["دعاء المغفرة والرحمة",23,118,118,"رب",0],["دعاء صلاح الأزواج والذرية",25,74,74,"ربنا",0],["دعاء سليمان: شكر النعمة",27,19,19,"رب",0],["دعاء موسى: إني لما أنزلت إلي من خير فقير",28,24,24,"رب",0],["دعاء الشكر وصلاح الذرية",46,15,15,"رب",0],["دعاء الإخوة والمغفرة",59,10,10,"ربنا",0],["دعاء إتمام النور",66,8,8,"ربنا",0],["دعاء نوح: المغفرة للوالدين والمؤمنين",71,28,28,"",0]];
const SRC='<div class="muted" style="margin-top:14px;line-height:1.7">المصدر: كتاب «حصن المسلم» للشيخ سعيد القحطاني · بيانات MIT (Islamic-Pro-azkar-API)</div>';
let tts=null;
function speak(txt,btn){
  if(!("speechSynthesis" in window)){toast("TTS?");return}
  if(tts){speechSynthesis.cancel();tts=null;if(btn)btn.textContent=T("listen");return}
  const u=new SpeechSynthesisUtterance(txt);u.lang="ar-SA";u.rate=.9;tts=u;
  if(btn)btn.textContent="⏹";
  u.onend=()=>{tts=null;if(btn)btn.textContent=T("listen")};
  speechSynthesis.speak(u);
}
const ttsBtn=(txt)=>`<button class="btn sm ghost" data-say="${encodeURIComponent(txt)}" title="${T("ttsNote")}">${T("listen")}</button>`;
function wireTts(root){root.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>speak(decodeURIComponent(b.dataset.say),b))}
export function viewAz(tab){
  $("#title").textContent=T("navAz");
  main.innerHTML=`<div class="pad"><div class="seg"><button data-k="adhkar" class="${tab==="adhkar"?"on":""}">${T("adhkarT")}</button><button data-k="duas" class="${tab==="duas"?"on":""}">${T("duasT")}</button><button data-k="hadith" class="${tab==="hadith"?"on":""}">${T("hadithT")}</button></div><div id="az"></div></div>`;
  main.scrollTop=0;
  main.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>location.hash="#/az/"+b.dataset.k);
  const box=$("#az");
  if(tab==="adhkar")azAdhkar(box);else if(tab==="duas")azDuas(box);else azHadith(box);
}
async function azAdhkar(box){
  const cats=await jget("adhkar.json");
  const by=Object.fromEntries(cats.map(c=>[c[0],c]));
  let h=DAILY.map(id=>`<div class="row" data-c="${id}"><div class="num">★</div><div class="t"><b style="font-family:inherit;font-size:18px">${by[id][1]}</b><small>${ar(by[id][2].length)}</small></div></div>`).join("");
  h+=`<div class="card" id="remc"><b>${T("dailyRem")}</b><div class="muted" style="margin:4px 0 8px;line-height:1.7">${T("dailyRemHint")}</div>`;
  const rm=store.get("rem",{m:"06:00",e:"17:30",s:"22:00",on:{m:true,e:true,s:true}});
  h+=[["m","mAthkar"],["e","eAthkar"],["s","sAthkar"]].map(([k,t])=>`<div class="rem"><input type="checkbox" data-on="${k}" ${rm.on[k]?"checked":""}><label>${T(t)}</label><input type="time" data-k="${k}" value="${rm[k]}"></div>`).join("");
  h+=`<div class="btns"><button class="btn" id="ics">${T("dlIcs")}</button><a class="btn ghost" id="gcal" target="_blank" rel="noopener">${T("openGcal")}</a></div><div class="muted" style="line-height:1.7">${T("remNote")}</div></div>`;
  h+=`<div class="sep"></div><input type="search" id="af" placeholder="${T("searchAzPh")}" autocomplete="off"><div style="height:10px"></div><div id="al"></div>`+SRC;
  box.innerHTML=h;
  box.querySelectorAll(".row[data-c]").forEach(r=>r.onclick=()=>location.hash="#/c/"+r.dataset.c);
  const upd=()=>{box.querySelectorAll("[data-k]").forEach(i=>rm[i.dataset.k]=i.value||rm[i.dataset.k]);box.querySelectorAll("[data-on]").forEach(i=>rm.on[i.dataset.on]=i.checked);store.set("rem",rm);$("#gcal").href=gcalLink(rm)};
  box.querySelectorAll("#remc input").forEach(i=>i.onchange=upd);upd();
  $("#ics").onclick=async()=>{upd();if(await nativeReminders(rm,{m:T("mAthkar"),e:T("eAthkar"),s:T("sAthkar")})){toast(T("remSetNat"))}else downloadICS(rm)};
  const draw=q=>{const n=norm(q.trim());$("#al").innerHTML=cats.filter(c=>!n||norm(c[1]).includes(n)||c[2].some(it=>norm(it[0]).includes(n))).map(c=>`<div class="row" data-c="${c[0]}"><div class="num">${ar(c[0])}</div><div class="t"><b style="font-family:inherit;font-size:17px">${c[1]}</b></div></div>`).join("")||`<div class="empty">${T("noResult")}</div>`;
    $("#al").querySelectorAll(".row").forEach(r=>r.onclick=()=>location.hash="#/c/"+r.dataset.c)};
  draw("");$("#af").oninput=e=>draw(e.target.value);
}
async function azDuas(box){
  const cats=await jget("adhkar.json");
  let h=`<div class="muted" style="margin-bottom:8px;line-height:1.7">${T("quranDuasNote")}</div><div id="qd"></div><div class="sep"></div><b>${T("duasT")}</b><div style="height:8px"></div>`;
  h+=cats.filter(c=>!DAILY.includes(c[0])).map(c=>`<div class="row" data-c="${c[0]}"><div class="num">${ar(c[0])}</div><div class="t"><b style="font-family:inherit;font-size:17px">${c[1]}</b></div></div>`).join("")+SRC;
  box.innerHTML=h;
  box.querySelectorAll(".row[data-c]").forEach(r=>r.onclick=()=>location.hash="#/c/"+r.dataset.c);
  $("#qd").innerHTML=DUAS.map(d=>{const [t,s,a,b,st,off]=d;const words=[];for(let x=a;x<=b;x++){let w=Q[s-1][x-1];if(x===a&&st){const i=w.findIndex(z=>norm(z)===st);if(i>=0)w=w.slice(i+off)}words.push(...w,"﴿"+ar(x)+"﴾")}
    const txt=words.join(" ");
    return `<div class="card"><b>${t}</b><div class="zk" style="white-space:normal;text-align:center;font-size:${Math.max(20,S.size-4)}px">${txt}</div><div class="muted">﴿${META[s-1][1]}: ${ar(a)}${b>a?"-"+ar(b):""}﴾</div><div class="btns"><button class="btn sm ghost" data-go="${s}/${a}">${T("openInMushaf")}</button>${ttsBtn(txt)}</div></div>`}).join("");
  $("#qd").querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>location.hash="#/s/"+b.dataset.go);
  wireTts($("#qd"));
}
async function azHadith(box){
  const H=await jget("hadith.json");
  box.innerHTML=`<div class="muted" style="margin-bottom:8px;line-height:1.7">${T("hadithNote")} (${ar(H.length)})</div><input type="search" id="hf" placeholder="${T("searchHadithPh")}" autocomplete="off"><div style="height:10px"></div><div id="hl2"></div>`;
  const draw=q=>{const n=norm(q.trim());$("#hl2").innerHTML=H.filter(h=>!n||norm(h[1]).includes(n)).map(h=>`<div class="card"><span class="tag">${ar(h[0])}</span><div class="hd" style="margin-top:6px">${esc(h[1])}</div><div class="btns"><button class="btn sm ghost" data-c="${h[0]}">${T("copy")}</button>${ttsBtn(h[1])}</div></div>`).join("")||`<div class="empty">${T("noResult")}</div>`;
    wireTts($("#hl2"));
    $("#hl2").querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{const h=H.find(x=>x[0]==b.dataset.c);copy(h[1])})};
  draw("");$("#hf").oninput=e=>draw(e.target.value);
}
export async function viewCat(id){
  const cats=await jget("adhkar.json");const c=cats.find(x=>x[0]===id);if(!c){location.hash="#/az";return}
  $("#title").textContent=c[1];
  main.innerHTML='<div class="pad">'+c[2].map((it,i)=>`<div class="card"><div class="zk">${esc(it[0])}</div>${it[1]>1?`<button class="cnt" data-i="${i}" data-n="${it[1]}">${T("repCount")}: ${ar(it[1])} · ${T("tapCount")}</button>`:""}<div class="btns"><button class="btn sm ghost" data-c="${i}">${T("copy")}</button>${ttsBtn(it[0])}</div></div>`).join("")+SRC+'</div>';
  main.scrollTop=0;wireTts(main);
  main.onclick=e=>{const t=e.target;
    if(t.dataset.c!==undefined)copy(c[2][t.dataset.c][0]);
    else if(t.classList.contains("cnt")){let n=+t.dataset.n;if(n>0){n--;t.dataset.n=n;if(navigator.vibrate)navigator.vibrate(15)}t.textContent=n?`${T("left")}: ${ar(n)}`:T("done");t.classList.toggle("done",n===0)}};
}
/* calendar export */
const EV={m:["mAthkar",27],e:["eAthkar",27],s:["sAthkar",28]};
function appUrl(id){return location.origin+location.pathname.replace(/[^\/]*$/,"")+"#/c/"+id}
function fold(l){let o="";while(l.length>70){o+=l.slice(0,70)+"\r\n ";l=l.slice(70)}return o+l}
const pad2=n=>String(n).padStart(2,"0");
function todayStr(){const d=new Date();return d.getFullYear()+pad2(d.getMonth()+1)+pad2(d.getDate())}
function downloadICS(rm){
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Mushaf Almuin//AR","CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:Athkar"];
  const now=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  for(const k of ["m","e","s"]){if(!rm.on[k])continue;const [tk,id]=EV[k];const t=T(tk);const [hh,mm]=rm[k].split(":").map(Number);const st=todayStr()+"T"+pad2(hh)+pad2(mm)+"00";const endH=mm+15>=60?(hh+1)%24:hh;const en=todayStr()+"T"+pad2(endH)+pad2((mm+15)%60)+"00";
    L.push("BEGIN:VEVENT","UID:azkar-"+k+"@mushaf-almuin","DTSTAMP:"+now,"DTSTART:"+st,"DTEND:"+en,"RRULE:FREQ=DAILY","SUMMARY:"+t,"DESCRIPTION:"+t+" - "+appUrl(id),"URL:"+appUrl(id),"TRANSP:TRANSPARENT","BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+t,"TRIGGER:PT0S","END:VALARM","END:VEVENT")}
  L.push("END:VCALENDAR");
  const body=L.map(fold).join("\r\n")+"\r\n";
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([body],{type:"text/calendar;charset=utf-8"}));a.download="athkar.ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
function gcalLink(rm){
  const k=["m","e","s"].find(x=>rm.on[x])||"m";const [tk,id]=EV[k];const t=T(tk);const [hh,mm]=rm[k].split(":").map(Number);const endH=mm+15>=60?(hh+1)%24:hh;
  const p=new URLSearchParams({action:"TEMPLATE",text:t,details:appUrl(id),dates:todayStr()+"T"+pad2(hh)+pad2(mm)+"00/"+todayStr()+"T"+pad2(endH)+pad2((mm+15)%60)+"00",recur:"RRULE:FREQ=DAILY"});
  return "https://calendar.google.com/calendar/render?"+p;
}
