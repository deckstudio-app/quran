// prayer.js - offline prayer times (adhan, MIT) and qibla direction.
import{S,saveS}from"./state.js";
import{T}from"./i18n.js";
import{$,ar,toast}from"./ui.js";
import{store}from"./db.js";
import{calendarCard}from"./extras.js";
import{adhanCard,rescheduleSoon}from"./notify.js";
const main=$("#main");
const RIYADH=[24.7136,46.6753];
const NAMES=["fajr","sunrise","dhuhr","asr","maghrib","isha"];
const METHODS={UmmAlQura:"أم القرى Umm al-Qura",MuslimWorldLeague:"رابطة العالم الإسلامي MWL",Egyptian:"الهيئة المصرية Egyptian",Karachi:"كراتشي Karachi",NorthAmerica:"ISNA"};
export function viewPrayer(){
  $("#title").textContent=T("navPrayer");
  main.innerHTML=`<div class="pad">
  <div class="card"><b>${T("location")}</b><div class="muted" id="locn">${locLabel()}</div>
  <div class="btns"><button class="btn sm" id="gps">${T("useGps")}</button></div>
  <div style="display:flex;gap:8px"><input type="number" id="lat" step="0.0001" placeholder="${T("lat")}" value="${(loc()[0])}"><input type="number" id="lng" step="0.0001" placeholder="${T("lng")}" value="${(loc()[1])}"></div>
  <label style="display:block;margin-top:10px">${T("calcMethod")}</label><select id="meth" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${S.method===k?"selected":""}>${v}</option>`).join("")}</select>
  <label style="display:block;margin-top:10px">${T("madhabT")}</label><select id="mad" style="width:100%;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit"><option value="shafi" ${S.madhab!=="hanafi"?"selected":""}>${T("madShafi")}</option><option value="hanafi" ${S.madhab==="hanafi"?"selected":""}>${T("madHanafi")}</option></select>
  </div>
  <div class="card" id="ptc"></div>
  <div class="card" id="adn"></div>
  <div class="card"><b>${T("hijriCal")}</b><div id="hcal" style="margin-top:8px"></div></div>
  <div class="card"><b>${T("qibla")}</b><div class="muted" id="qdeg"></div><div class="compass"><div class="ndl" id="ndl"><svg width="110" height="110" viewBox="0 0 100 100"><polygon points="50,6 57,50 43,50" fill="var(--accent)"/><polygon points="50,94 57,50 43,50" fill="var(--line)"/></svg></div></div><div class="muted" style="text-align:center">${T("compassNote")}</div></div>
  </div>`;
  $("#gps").onclick=useGps;
  $("#lat").onchange=manLoc;$("#lng").onchange=manLoc;
  $("#mad").onchange=e=>{S.madhab=e.target.value;saveS();drawTimes();rescheduleSoon()};
  calendarCard($("#hcal"));adhanCard($("#adn"));
  $("#meth").onchange=e=>{S.method=e.target.value;saveS();drawTimes();rescheduleSoon()};
  drawTimes();drawQibla();
  if(viewPrayer._t)clearInterval(viewPrayer._t);
  viewPrayer._t=setInterval(()=>{if($("#ptc"))drawTimes();else clearInterval(viewPrayer._t)},30000);
  window.addEventListener("deviceorientationabsolute",rot,true);
  window.addEventListener("deviceorientation",rot,true);
}
function loc(){return S.loc||store.get("loc",null)||RIYADH}
function locLabel(){const l=loc();return l===RIYADH&&!S.loc&&!store.get("loc",null)?"Riyadh (default) · الرياض (افتراضي)":`${l[0].toFixed(4)}, ${l[1].toFixed(4)}`}
function manLoc(){const a=+$("#lat").value,b=+$("#lng").value;if(isFinite(a)&&isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180){S.loc=[a,b];saveS();store.set("loc",[a,b]);$("#locn").textContent=locLabel();drawTimes();drawQibla();rescheduleSoon()}}
function useGps(){
  if(!navigator.geolocation){toast("GPS?");return}
  navigator.geolocation.getCurrentPosition(p=>{S.loc=[p.coords.latitude,p.coords.longitude];saveS();store.set("loc",S.loc);rescheduleSoon();viewPrayer()},()=>toast("GPS ✕"),{timeout:8000});
}
function times(){
  const co=new adhan.Coordinates(loc()[0],loc()[1]);
  const p=adhan.CalculationMethod[METHODS[S.method]?S.method:"UmmAlQura"]();
  p.madhab=S.madhab==="hanafi"?adhan.Madhab.Hanafi:adhan.Madhab.Shafi;
  return new adhan.PrayerTimes(co,new Date(),p);
}
function fmt(d){return d.toLocaleTimeString(S.lang==="en"?"en-GB":"ar-SA",{hour:"2-digit",minute:"2-digit"})}
function drawTimes(){
  const box=$("#ptc");if(!box)return;
  const t=times();const now=new Date();
  const list=NAMES.map(n=>({n,d:t[n]}));
  const next=list.find(x=>x.d>now)||list[0];
  box.innerHTML=`<b>${T("nextPrayer")}: ${T(next.n)} · ${fmt(next.d)}</b><div class="sep"></div>`+
  list.map(x=>`<div class="pt ${x===next?"next":""}"><span class="pn">${T(x.n)}</span><span class="tm">${fmt(x.d)}</span></div>`).join("");
}
function qiblaDeg(){const co=new adhan.Coordinates(loc()[0],loc()[1]);return adhan.Qibla(co)}
function drawQibla(){const q=qiblaDeg();$("#qdeg").textContent=`${q.toFixed(1)}° ${T("qiblaDeg")}`;$("#ndl").style.transform=`rotate(${q}deg)`}
function rot(e){if(e.alpha==null)return;const q=qiblaDeg();const heading=e.webkitCompassHeading!=null?e.webkitCompassHeading:360-e.alpha;const ndl=$("#ndl");if(ndl)ndl.style.transform=`rotate(${q-heading}deg)`}
