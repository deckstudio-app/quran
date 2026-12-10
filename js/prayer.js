// prayer.js - offline prayer times (adhan, MIT) and qibla direction.
// Q2.9: location offers GPS auto-detect, a broad worldwide city picker, or manual
// coordinates; any change refreshes prayer times and the qibla compass immediately.
import{S,saveS}from"./state.js";
import{T}from"./i18n.js";
import{$,ar,esc,norm,toast}from"./ui.js";
import{store}from"./db.js";
import{calendarCard}from"./extras.js";
import{adhanCard,rescheduleSoon}from"./notify.js";
const main=$("#main");
const RIYADH=[24.7136,46.6753];
const NAMES=["fajr","sunrise","dhuhr","asr","maghrib","isha"];
const METHODS={UmmAlQura:"أم القرى Umm al-Qura",MuslimWorldLeague:"رابطة العالم الإسلامي MWL",Egyptian:"الهيئة المصرية Egyptian",Karachi:"كراتشي Karachi",NorthAmerica:"ISNA"};
// broad worldwide city list: [Arabic name, English name, lat, lng] - offline, no API.
// GPS and manual coordinates stay available for anywhere not listed.
const CITIES=[
["الرياض","Riyadh",24.7136,46.6753],["جدة","Jeddah",21.4858,39.1925],["مكة المكرمة","Makkah",21.4225,39.8262],["المدينة المنورة","Madinah",24.5247,39.5692],["الدمام","Dammam",26.4207,50.0888],["الطائف","Taif",21.2703,40.4158],["أبها","Abha",18.2465,42.5117],["تبوك","Tabuk",28.3838,36.555],["بريدة","Buraidah",26.326,43.975],["حائل","Hail",27.5114,41.7208],
["القاهرة","Cairo",30.0444,31.2357],["الإسكندرية","Alexandria",31.2001,29.9187],["سوهاج","Sohag",26.556,31.6948],["أسيوط","Asyut",27.1809,31.1837],["الأقصر","Luxor",25.6872,32.6396],["أسوان","Aswan",24.0889,32.8998],["المنصورة","Mansoura",31.0409,31.3785],["طنطا","Tanta",30.7865,31.0004],["بورسعيد","Port Said",31.2653,32.3019],["شرم الشيخ","Sharm El Sheikh",27.9158,34.3299],
["دبي","Dubai",25.2048,55.2708],["أبوظبي","Abu Dhabi",24.4539,54.3773],["الدوحة","Doha",25.2854,51.531],["مدينة الكويت","Kuwait City",29.3759,47.9774],["المنامة","Manama",26.2285,50.586],["مسقط","Muscat",23.588,58.3829],["عمّان","Amman",31.9454,35.9284],["بيروت","Beirut",33.8938,35.5018],["دمشق","Damascus",33.5138,36.2765],["بغداد","Baghdad",33.3152,44.3661],
["صنعاء","Sanaa",15.3694,44.191],["عدن","Aden",12.7797,45.0367],["الخرطوم","Khartoum",15.5007,32.5599],["القدس","Jerusalem",31.7683,35.2137],["طرابلس","Tripoli",32.8872,13.1913],["تونس","Tunis",36.8065,10.1815],["الجزائر","Algiers",36.7538,3.0588],["الرباط","Rabat",34.0209,-6.8416],["الدار البيضاء","Casablanca",33.5731,-7.5898],["نواكشوط","Nouakchott",18.0735,-15.9582],
["إسطنبول","Istanbul",41.0082,28.9784],["أنقرة","Ankara",39.9334,32.8597],["لندن","London",51.5074,-0.1278],["باريس","Paris",48.8566,2.3522],["برلين","Berlin",52.52,13.405],["مدريد","Madrid",40.4168,-3.7038],["روما","Rome",41.9028,12.4964],["أمستردام","Amsterdam",52.3676,4.9041],["فيينا","Vienna",48.2082,16.3738],["أثينا","Athens",37.9838,23.7275],
["موسكو","Moscow",55.7558,37.6173],["ستوكهولم","Stockholm",59.3293,18.0686],["جنيف","Geneva",46.2044,6.1432],["برشلونة","Barcelona",41.3874,2.1686],["سراييفو","Sarajevo",43.8563,18.4131],["جاكرتا","Jakarta",-6.2088,106.8456],["كوالالمبور","Kuala Lumpur",3.139,101.6869],["سنغافورة","Singapore",1.3521,103.8198],["كراتشي","Karachi",24.8607,67.0011],["لاهور","Lahore",31.5204,74.3587],
["إسلام آباد","Islamabad",33.6844,73.0479],["دلهي","New Delhi",28.6139,77.209],["مومباي","Mumbai",19.076,72.8777],["دكا","Dhaka",23.8103,90.4125],["كولومبو","Colombo",6.9271,79.8612],["كابول","Kabul",34.5553,69.2075],["طهران","Tehran",35.6892,51.389],["طشقند","Tashkent",41.2995,69.2401],["بكين","Beijing",39.9042,116.4074],["طوكيو","Tokyo",35.6762,139.6503],
["سيول","Seoul",37.5665,126.978],["بانكوك","Bangkok",13.7563,100.5018],["مانيلا","Manila",14.5995,120.9842],["هونج كونج","Hong Kong",22.3193,114.1694],["باكو","Baku",40.4093,49.8671],["الماتي","Almaty",43.222,76.8512],["نيويورك","New York",40.7128,-74.006],["واشنطن","Washington",38.9072,-77.0369],["شيكاغو","Chicago",41.8781,-87.6298],["هيوستن","Houston",29.7604,-95.3698],
["لوس أنجلوس","Los Angeles",34.0522,-118.2437],["ميامي","Miami",25.7617,-80.1918],["تورنتو","Toronto",43.6532,-79.3832],["مونتريال","Montreal",45.5017,-73.5673],["فانكوفر","Vancouver",49.2827,-123.1207],["مكسيكو سيتي","Mexico City",19.4326,-99.1332],["ساو باولو","São Paulo",-23.5505,-46.6333],["بوينس آيرس","Buenos Aires",-34.6037,-58.3816],["لاغوس","Lagos",6.5244,3.3792],["نيروبي","Nairobi",-1.2921,36.8219],
["جوهانسبرغ","Johannesburg",-26.2041,28.0473],["داكار","Dakar",14.7167,-17.4677],["أديس أبابا","Addis Ababa",8.9806,38.7578],["سيدني","Sydney",-33.8688,151.2093],["ملبورن","Melbourne",-37.8136,144.9631],["بيرث","Perth",-31.9505,115.8605],["أوكلاند","Auckland",-36.8485,174.7633]
];
export function viewPrayer(){
  $("#title").textContent=T("navPrayer");
  main.innerHTML=`<div class="pad">
  <div class="card"><b>${T("location")}</b><div class="muted" id="locn">${locLabel()}</div>
  <div class="btns"><button class="btn sm" id="gps">${T("useGps")}</button></div>
  <input type="search" id="cityq" placeholder="${T("searchCityPh")}" autocomplete="off" style="width:100%;box-sizing:border-box;margin:6px 0"><div id="cityl"></div>
  <div class="muted" style="margin:6px 0 2px">${T("orCoords")}</div>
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
  const drawCities=q=>{
    const n=norm((q||"").trim()),en=S.lang==="en";
    const hits=CITIES.filter(c=>!n||norm(c[0]).includes(n)||norm(c[1].toLowerCase()).includes(n.toLowerCase())).slice(0,40);
    $("#cityl").innerHTML=q===undefined?"":hits.map(c=>`<div class="row" data-la="${c[2]}" data-lo="${c[3]}" data-nm="${esc(en?c[1]:c[0])}"><div class="t"><b style="font-family:inherit;font-size:16px">${en?c[1]:c[0]}</b><small>${en?c[0]:c[1]}</small></div></div>`).join("")||`<div class="empty">${T("noResult")}</div>`;
    $("#cityl").querySelectorAll(".row").forEach(r=>r.onclick=()=>setLoc(+r.dataset.la,+r.dataset.lo,r.dataset.nm));
  };
  $("#cityq").oninput=e=>drawCities(e.target.value);
  $("#cityq").onfocus=e=>drawCities(e.target.value);
  $("#mad").onchange=e=>{S.madhab=e.target.value;saveS();drawTimes();rescheduleSoon()};
  calendarCard($("#hcal"));adhanCard($("#adn"));
  $("#meth").onchange=e=>{S.method=e.target.value;saveS();drawTimes();rescheduleSoon()};
  drawTimes();drawQibla();
  if(viewPrayer._t)clearInterval(viewPrayer._t);
  viewPrayer._t=setInterval(()=>{if($("#ptc"))drawTimes();else clearInterval(viewPrayer._t)},30000);
  // Q2.9: remove before adding so re-renders never stack duplicate compass listeners.
  window.removeEventListener("deviceorientationabsolute",rot,true);
  window.removeEventListener("deviceorientation",rot,true);
  window.addEventListener("deviceorientationabsolute",rot,true);
  window.addEventListener("deviceorientation",rot,true);
}
function loc(){return S.loc||store.get("loc",null)||RIYADH}
function locLabel(){
  const nm=store.get("locName",null);
  if(nm)return nm;
  const l=loc();
  return l===RIYADH&&!S.loc&&!store.get("loc",null)?"Riyadh (default) · الرياض (افتراضي)":`${(+l[0]).toFixed(4)}, ${(+l[1]).toFixed(4)}`;
}
// single path for every location change: save, relabel, refresh times + compass now.
function setLoc(a,b,nm){
  S.loc=[a,b];saveS();store.set("loc",[a,b]);store.set("locName",nm||null);
  const ln=$("#locn");if(ln)ln.textContent=locLabel();
  const la=$("#lat"),lo=$("#lng");if(la)la.value=a;if(lo)lo.value=b;
  const cl=$("#cityl");if(cl)cl.innerHTML="";const cq=$("#cityq");if(cq)cq.value="";
  drawTimes();drawQibla();rescheduleSoon();
}
function manLoc(){const a=+$("#lat").value,b=+$("#lng").value;if(isFinite(a)&&isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180)setLoc(a,b,null)}
function useGps(){
  if(!navigator.geolocation){toast("GPS?");return}
  toast("…");
  navigator.geolocation.getCurrentPosition(p=>{setLoc(p.coords.latitude,p.coords.longitude,null);toast("✓")},()=>toast("GPS ✕"),{timeout:10000,enableHighAccuracy:true});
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
function drawQibla(){const d=$("#qdeg"),n=$("#ndl");if(!d||!n)return;const q=qiblaDeg();d.textContent=`${q.toFixed(1)}° ${T("qiblaDeg")}`;n.style.transform=`rotate(${q}deg)`}
function rot(e){if(e.alpha==null)return;const q=qiblaDeg();const heading=e.webkitCompassHeading!=null?e.webkitCompassHeading:360-e.alpha;const ndl=$("#ndl");if(ndl)ndl.style.transform=`rotate(${q-heading}deg)`}
