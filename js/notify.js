// notify.js - Q2.6: adhan + prayer-time notifications (APK only; the browser cannot schedule them).
// Schedules the next DAYS days of the five prayers as local Android notifications and
// re-schedules every time the app opens or a prayer setting changes.
import{S,saveS}from"./state.js";
import{T,LANG}from"./i18n.js";
import{$,toast,ar}from"./ui.js";
import{store}from"./db.js";
import{isNative}from"./native.js";
const NAMES=["fajr","dhuhr","asr","maghrib","isha"];
const DAYS=10;
const RIYADH=[24.7136,46.6753];
const CH={adhan:"adhan1",tone:"prayer_tone1",silent:"prayer_silent1"};
export function cfg(){
  if(!S.adn)S.adn={on:false,mode:"adhan"};
  if(!S.adn.p)S.adn.p={};
  for(const n of NAMES)if(S.adn.p[n]===undefined)S.adn.p[n]=true;
  if(!S.adn.mode)S.adn.mode="adhan";
  return S.adn;
}
function loc(){return S.loc||store.get("loc",null)||RIYADH}
function timesOn(day){
  const co=new adhan.Coordinates(loc()[0],loc()[1]);
  const p=adhan.CalculationMethod[S.method&&adhan.CalculationMethod[S.method]?S.method:"UmmAlQura"]();
  p.madhab=S.madhab==="hanafi"?adhan.Madhab.Hanafi:adhan.Madhab.Shafi;
  return new adhan.PrayerTimes(co,day,p);
}
// pure: list of {id,name,at} for the next DAYS days (exported for tests)
export function plan(now){
  now=now||new Date();const c=cfg(),out=[];
  for(let d=0;d<DAYS;d++){
    const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+d,12);
    const t=timesOn(day);
    NAMES.forEach((n,i)=>{if(c.p[n]&&t[n]>now)out.push({id:1000+d*10+i,name:n,at:t[n]})});
  }
  return out;
}
const hhmm=d=>d.toLocaleTimeString(LANG==="en"?"en-GB":"ar-SA",{hour:"2-digit",minute:"2-digit"});
function LN(){return window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications}
let lastRes=null;
export function lastResult(){return lastRes}
export async function applyAdhan(askPermission){
  const res={native:isNative(),n:0};
  if(!res.native){lastRes=res;return res}
  const ln=LN();if(!ln){res.noPlugin=true;lastRes=res;return res}
  const c=cfg();
  try{
    try{const pend=(await ln.getPending()).notifications.filter(n=>n.id>=1000&&n.id<2000);if(pend.length)await ln.cancel({notifications:pend.map(n=>({id:n.id}))})}catch(e){}
    if(!c.on){lastRes=res;return res}
    let perm=await ln.checkPermissions();
    if(perm.display!=="granted"&&askPermission)perm=await ln.requestPermissions();
    if(perm.display!=="granted"){res.denied=true;lastRes=res;return res}
    try{
      await ln.createChannel({id:CH.adhan,name:LANG==="en"?"Adhan":"الأذان",description:LANG==="en"?"Prayer time with adhan":"تنبيه وقت الصلاة بصوت الأذان",sound:"adhan.ogg",importance:5,visibility:1,vibration:true});
      await ln.createChannel({id:CH.tone,name:LANG==="en"?"Prayer time (system tone)":"وقت الصلاة (نغمة النظام)",importance:4,visibility:1,vibration:true});
      await ln.createChannel({id:CH.silent,name:LANG==="en"?"Prayer time (silent)":"وقت الصلاة (صامت)",importance:2,visibility:1});
    }catch(e){}
    try{const ex=await ln.checkExactNotificationSetting();res.exact=ex&&ex.exact_alarm;}catch(e){}
    const list=plan();
    const notes=list.map(x=>({id:x.id,title:(LANG==="en"?"Time for ":"حان وقت صلاة ")+T(x.name)+(LANG==="en"?" prayer":""),body:hhmm(x.at),channelId:CH[c.mode]||CH.adhan,sound:c.mode==="adhan"?"adhan.ogg":undefined,schedule:{at:x.at,allowWhileIdle:true}}));
    if(notes.length)await ln.schedule({notifications:notes});
    res.n=notes.length;res.last=list.length?list[list.length-1].at:null;
  }catch(e){res.error=String(e&&e.message||e)}
  lastRes=res;return res;
}
let tmr=null;
export function rescheduleSoon(){if(!isNative())return;clearTimeout(tmr);tmr=setTimeout(()=>applyAdhan(false).then(()=>{const b=$("#adnst");if(b)drawStatus(b)}),1500)}
function drawStatus(el){
  const en=LANG==="en",r=lastRes,c=cfg();
  if(!isNative()){el.textContent=en?"Notifications and the adhan at prayer time work in the Android app (APK). The website cannot schedule them. You can still preview the adhan below.":"تنبيهات الأذان وقت الصلاة تعمل في تطبيق الأندرويد (APK). الموقع لا يستطيع جدولتها. يمكنك تجربة صوت الأذان بالأسفل.";return}
  if(!c.on){el.textContent=en?"Off.":"متوقف.";return}
  if(!r){el.textContent="…";return}
  if(r.noPlugin){el.textContent=en?"Notification plugin not found.":"إضافة التنبيهات غير موجودة.";return}
  if(r.denied){el.textContent=en?"Notification permission was denied. Allow it in Android Settings > Apps > Notifications.":"تم رفض إذن التنبيهات. فعّله من إعدادات أندرويد > التطبيقات > الإشعارات.";return}
  if(r.error){el.textContent=(en?"Could not schedule: ":"تعذرت الجدولة: ")+r.error;return}
  let t=en?`Scheduled ${r.n} alerts for the next ${DAYS} days`:`تمت جدولة ${ar(r.n)} تنبيهًا للأيام ${ar(DAYS)} القادمة`;
  if(r.exact&&r.exact!=="granted")t+=en?". Exact alarms are not allowed, so times may drift a few minutes; allow 'Alarms & reminders' for this app in Android settings.":". المنبهات الدقيقة غير مسموحة، فقد تتأخر التنبيهات دقائق؛ فعّل «المنبهات والتذكيرات» للتطبيق من إعدادات أندرويد.";
  t+=en?". Open the app at least once every "+DAYS+" days to keep them going.":". افتح التطبيق مرة كل "+ar(DAYS)+" أيام على الأقل ليستمر الجدولة.";
  el.textContent=t;
}
let prev=null;
export function adhanCard(box){
  const en=LANG==="en",c=cfg();
  const nat=isNative();
  box.innerHTML=`<b>${T("adnT")}</b>
  <div class="muted" id="adnst" style="margin:6px 0 10px;line-height:1.7;font-size:13px"></div>
  <label class="adrow"><span>${T("adnOn")}</span><input type="checkbox" id="adon" ${c.on?"checked":""} ${nat?"":"disabled"}></label>
  <div id="adopt" style="${c.on&&nat?"":"opacity:.5"}">
  ${NAMES.map(n=>`<label class="adrow"><span>${T(n)}</span><input type="checkbox" data-pn="${n}" ${c.p[n]?"checked":""} ${nat?"":"disabled"}></label>`).join("")}
  <div style="margin-top:8px">${T("adnSound")}</div>
  <select id="admode" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit" ${nat?"":"disabled"}>
   <option value="adhan" ${c.mode==="adhan"?"selected":""}>${T("adnAdhan")}</option><option value="tone" ${c.mode==="tone"?"selected":""}>${T("adnTone")}</option><option value="silent" ${c.mode==="silent"?"selected":""}>${T("adnSilent")}</option></select></div>
  <div class="btns"><button class="btn sm ghost" id="adprev">${T("adnPrev")}</button>${nat?`<button class="btn sm ghost" id="adtest">${T("adnTest")}</button>`:""}</div>
  <div class="muted" style="font-size:12px;line-height:1.6">${T("adnSrc")}</div>`;
  const st=$("#adnst");drawStatus(st);
  const redo=async(ask)=>{const r=await applyAdhan(ask);drawStatus(st)};
  const on=$("#adon");
  if(on)on.onchange=async()=>{c.on=on.checked;saveS();$("#adopt").style.opacity=c.on?"":".5";await redo(true);if(lastRes&&lastRes.denied){c.on=false;saveS();on.checked=false}};
  box.querySelectorAll("[data-pn]").forEach(x=>x.onchange=()=>{c.p[x.dataset.pn]=x.checked;saveS();redo(false)});
  const m=$("#admode");if(m)m.onchange=()=>{c.mode=m.value;saveS();redo(false)};
  $("#adprev").onclick=()=>{
    if(prev&&!prev.paused){prev.pause();prev=null;$("#adprev").textContent=T("adnPrev");return}
    prev=new Audio("adhan-cc0.ogg");prev.play().catch(()=>toast(T("offlineAudio")));
    $("#adprev").textContent=T("adnStop");prev.onended=()=>{prev=null;const b=$("#adprev");if(b)b.textContent=T("adnPrev")};
  };
  const tb=$("#adtest");if(tb)tb.onclick=async()=>{
    const ln=LN();if(!ln)return;
    try{let p=await ln.checkPermissions();if(p.display!=="granted")p=await ln.requestPermissions();if(p.display!=="granted"){toast(T("adnDenied"));return}
      await ln.createChannel({id:CH.adhan,name:en?"Adhan":"الأذان",sound:"adhan.ogg",importance:5,visibility:1,vibration:true});
      await ln.schedule({notifications:[{id:999,title:T("adnTestTitle"),body:T("adnTestBody"),channelId:c.mode==="silent"?CH.silent:c.mode==="tone"?CH.tone:CH.adhan,sound:c.mode==="adhan"?"adhan.ogg":undefined,schedule:{at:new Date(Date.now()+8000),allowWhileIdle:true}}]});
      toast(T("adnTestSet"))}catch(e){toast("✕ "+(e&&e.message||e))}
  };
}
