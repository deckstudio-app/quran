// app.js - boot, router, navigation, home and settings views.
import{Q,META,GR,S,saveS,boot,JUZ,VERSION,THEMES,FONTS,RECS,AZVOICES,applyQFont,gnOf,TRS}from"./state.js";
import{T,LANG,setLang,applyI18nStatic}from"./i18n.js";
import{$,ar,esc,norm,toast,closeSheet}from"./ui.js";
import{store,migrate,idbAll,readStreak}from"./db.js";
import{applyAdhan,cfg as adnCfg}from"./notify.js";
import{notesList,hijri,hijriStr,ramadanInfo}from"./extras.js";
import{settingsBlock,bindSettings,bannerHtml,bindBanner}from"./backup.js";
import{isNative}from"./native.js";
import{checkForUpdate}from"./updater.js";
import{viewSurah,readerClick,R,setR}from"./reader.js";
import{viewSearch}from"./search.js";
import{viewAz,viewCat}from"./azkar.js";
import{viewTasbih}from"./tasbih.js";
import{viewPrayer}from"./prayer.js";
import{viewHifz}from"./hifz.js";
import{pagesSavedCount,downloadAllPages,deleteSavedPages}from"./print.js";
import{audioStop,playAyah,playAdhkar,azUrl,saveSurahOffline,surahSaved,TOTAL_AYAHS,recSavedCount,recDelete,estimateRecBytes,storageInfo,downloadWholeQuran}from"./audio.js";
const main=$("#main");
let curTab="home";
/* ---------- router ---------- */
async function route(){
  closeSheet();main.onclick=null;main.onscroll=null;if(R&&R.io)R.io.disconnect();document.body.classList.remove("printfocus");
  $("#hplay").style.display="none";
  const p=(location.hash||"#/").slice(2).split("/");
  const t=p[0]||"home";
  let tab=t;if(t==="s")tab="home";if(t==="c"||t==="tasbih")tab="az";
  curTab=tab;
  document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.t===tab));
  $("#back").style.display=(t==="s"||t==="c"||t==="tasbih")?"":"none";
  try{
    if(t==="s")await viewSurah(+p[1],+p[2]||1);
    else if(t==="search")viewSearch(decodeURIComponent(p[1]||""));
    else if(t==="az")viewAz(p[1]||"adhkar");
    else if(t==="c")await viewCat(+p[1]);
    else if(t==="tasbih")viewTasbih();
    else if(t==="prayer")viewPrayer();
    else if(t==="hifz")await viewHifz(p[1]||"hifz");
    else if(t==="set")viewSet();
    else await viewHome(p[1]||"surah");
  }catch(e){console.error(e);main.innerHTML=`<div class="empty">${T("loadErr")}<br><br><button class="btn" onclick="location.reload()">${T("retry")}</button></div>`}
}
window.addEventListener("hashchange",route);
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{audioStop();location.hash="#/"+(b.dataset.t==="home"?"":b.dataset.t)});
$("#back").onclick=()=>{if(history.length>1)history.back();else location.hash="#/"};
$("#hq").onclick=()=>location.hash="#/search";
main.addEventListener("click",e=>{if(curTab==="home"&&readerClick(e))return});
/* ---------- home ---------- */
async function viewHome(tab){
  $("#title").textContent=T("appName");main.scrollTop=0;
  const last=store.get("last",null);
  let h='<div class="pad">';
  if(last){const m=META[last[0]-1];h+=`<div class="row cont" data-go="${last[0]}/${last[1]}"><div style="flex:1"><small>${T("contRead")}</small><br><b>${S.lang==="en"?"Surah ":"سورة "}${m[1]}</b> <small>${T("ayah")} ${ar(last[1])}</small></div><span style="font-size:20px">‹</span></div>`}
  const doy=Math.floor((Date.now()-new Date(new Date().getFullYear(),0,0).getTime())/864e5);
  const vdgn=doy%6236+1;
  let vds=114,vda=6;{let acc=0;for(let i=0;i<META.length;i++){if(vdgn<=acc+META[i][3]){vds=i+1;vda=vdgn-acc;break}acc+=META[i][3]}}
  const vdw=Q[vds-1][vda-1];const vtxt=vdw.length>22?vdw.slice(0,22).join(" ")+" …":vdw.join(" ");
  const streak=readStreak();
  h+=await bannerHtml();
  const hj=hijri(new Date()),rmi=ramadanInfo();
  if(hj)h+=`<div class="card" id="hday" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px"><b>${hijriStr(hj)}</b><small class="muted">${rmi?(rmi.inRamadan?`${T("ramadanDay")} ${ar(rmi.day)}`:`🌙 ${T("ramadanIn")} ${ar(rmi.days)} ${T("daysT")}`):""}</small></div>`;
  h+=`<div class="card" id="vday" style="cursor:pointer"><div style="display:flex;justify-content:space-between;align-items:center"><small class="muted">${T("verseOfDay")}</small>${streak?`<small class="muted">🔥 ${ar(streak)} ${T("streakDays")}</small>`:""}</div><div class="q" style="font-size:20px;line-height:2.2;margin:4px 0">${esc(vtxt)}</div><div class="muted">﴿${META[vds-1][1]}: ${ar(vda)}﴾</div></div>`;
  h+=`<div class="seg"><button data-k="surah" class="${tab==="surah"?"on":""}">${T("surahs")}</button><button data-k="juz" class="${tab==="juz"?"on":""}">${T("juz")}</button><button data-k="bm" class="${tab==="bm"?"on":""}">${T("bookmarks")}</button><button data-k="notes" class="${tab==="notes"?"on":""}">${T("notes")}</button></div><div id="hl"></div></div>`;
  main.innerHTML=h;
  bindBanner(main);
  const cg=main.querySelector("[data-go]");if(cg)cg.onclick=()=>location.hash=`#/s/${cg.dataset.go}`;
  const hd=main.querySelector("#hday");if(hd)hd.onclick=()=>location.hash="#/prayer";
  const vd=main.querySelector("#vday");if(vd)vd.onclick=()=>location.hash=`#/s/${vds}/${vda}`;
  main.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>location.hash="#/home/"+b.dataset.k);
  const hl=$("#hl");
  if(tab==="surah"){
    hl.innerHTML=`<input type="search" id="sf" placeholder="${T("searchSurahPh")}" autocomplete="off"><div style="height:10px"></div><div id="sl"></div>`;
    const draw=q=>{const n=norm(q.trim());$("#sl").innerHTML=META.filter(m=>!n||norm(m[1]).includes(n)||m[2].toLowerCase().includes(n.toLowerCase())||String(m[0])===n).map(m=>`<div class="row" data-go="${m[0]}"><div class="num">${ar(m[0])}</div><div class="t"><b>${m[1]}</b><small>${m[4]==="makkah"?T("makkah"):T("madinah")} · ${ar(m[3])} ${T("ayahs")}</small></div></div>`).join("")||`<div class="empty">${T("noResult")}</div>`;
      $("#sl").querySelectorAll(".row").forEach(r=>r.onclick=()=>location.hash="#/s/"+r.dataset.go)};
    draw("");$("#sf").oninput=e=>draw(e.target.value);
  }else if(tab==="juz"){
    hl.innerHTML=JUZ.map((j,i)=>{const[s,a]=j.split(":").map(Number);return `<div class="row" data-go="${s}/${a}"><div class="num">${ar(i+1)}</div><div class="t"><b>${T("juz")} ${ar(i+1)}</b><small>${T("juzStart")} ${META[s-1][1]} ${ar(a)}</small></div></div>`}).join("");
    hl.querySelectorAll(".row").forEach(r=>r.onclick=()=>location.hash="#/s/"+r.dataset.go);
  }else if(tab==="notes"){
    await notesList(hl);
  }else{
    const bm=(await idbAll("bm")).map(x=>x.k).sort((a,b)=>{const[x1,y1]=a.split(":").map(Number),[x2,y2]=b.split(":").map(Number);return x1-x2||y1-y2});
    hl.innerHTML=bm.length?bm.map(k=>{const[s,a]=k.split(":").map(Number);return `<div class="row" data-go="${s}/${a}"><div class="num">${ar(a)}</div><div class="t"><b>${META[s-1][1]}</b><small class="qq">${esc(Q[s-1][a-1].join(" ").slice(0,60))}…</small></div></div>`}).join(""):`<div class="empty">${T("noBm")}</div>`;
    hl.querySelectorAll(".row").forEach(r=>r.onclick=()=>location.hash="#/s/"+r.dataset.go);
  }
}
/* ---------- settings ---------- */
function viewSet(){
  $("#title").textContent=T("navSet");
  let h=`<div class="pad set"><label>${T("theme")}</label><div class="sw">`+Object.entries(THEMES).map(([k,v])=>`<button data-th="${k}" title="${S.lang==="en"?v[2]:v[1]}" class="${S.theme===k?"on":""}" style="background:${v[0]}"></button>`).join("")+`</div><div class="muted" style="margin-top:6px">${Object.values(THEMES).map(v=>S.lang==="en"?v[2]:v[1]).join(" · ")}</div>`;
  h+=`<label>${T("fontSize")}</label><input type="range" id="fs" min="20" max="48" value="${S.size}" style="width:100%"><div class="prev q" id="pv" style="font-size:${S.size}px">${T("bismillah")}</div>`;
  const en=S.lang==="en",SAMPLE="بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِيمِ";
  h+=`<label>${en?"Quran font":"نوع خط المصحف"}</label><div id="fontl">`+Object.entries(FONTS).map(([k,v])=>`<div class="card fopt ${S.qfont===k?"sel":""}" data-f="${k}"><div style="font-family:'${v[0]}',serif;font-size:26px;text-align:center;line-height:2.2">${SAMPLE}</div><small class="muted">${en?v[2]:v[1]} · ${v[3]}</small></div>`).join("")+`</div>`;
  h+=`<label>${en?"Reciter (sheikh)":"القارئ (الشيخ)"}</label><div id="recl">`+Object.entries(RECS).map(([k,v])=>`<div class="card ropt ${S.rec===k?"sel":""}" data-r="${k}"><span style="flex:1">${en?v[2]:v[1]}</span><button class="btn sm ghost" data-pv="${k}">▶</button></div>`).join("")+`</div>
  <div class="muted" style="margin-top:6px">${en?"Tap a name to choose. ▶ plays a sample (Al-Fatiha 1:2).":"اضغط على الاسم للاختيار. زر ▶ يسمعك عينة (الفاتحة ٢)."}</div>
  <label>${en?"Save a surah for offline listening":"حفظ سورة للاستماع بدون إنترنت"}</label><div style="display:flex;gap:8px"><select id="offs" style="flex:1;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit">`+META.map((m,i)=>`<option value="${i+1}">${i+1}. ${m[1]}</option>`).join("")+`</select><button class="btn" id="offb">${en?"Save":"حفظ"}</button></div><div class="muted" id="offst" style="margin-top:6px"></div>`;
  h+=`<label>${T("fullDlT")}</label><div class="card" id="fullbox"><div class="muted" style="line-height:1.7">${T("fullDlHint")}</div><div id="fulls" style="margin:8px 0;font-size:14px"></div><div style="height:8px;border-radius:8px;background:var(--line);overflow:hidden"><div id="fullbar" style="height:100%;width:0;background:var(--accent)"></div></div><div class="btns"><button class="btn sm" id="fullgo">${T("fullDlBtn")}</button><button class="btn sm ghost" id="fullstop" style="display:none">${T("fullDlStop")}</button><button class="btn sm ghost" id="fulldel">${T("fullDlDel")}</button></div></div>`;
  h+=`<label>${T("printDlT")}</label><div class="card"><div class="muted" style="line-height:1.7">${T("printDlHint")}</div><div id="pgf" style="margin:8px 0;font-size:14px"></div><div style="height:8px;border-radius:8px;background:var(--line);overflow:hidden"><div id="pgbar" style="height:100%;width:0;background:var(--accent)"></div></div><div class="btns"><button class="btn sm" id="pggo">${T("printDlBtn")}</button><button class="btn sm ghost" id="pgstop" style="display:none">${T("fullDlStop")}</button><button class="btn sm ghost" id="pgdel">${T("printDlDel")}</button></div></div>`;
  h+=`<label>${T("azVoiceT")}</label><div id="azvl">`+Object.entries(AZVOICES).map(([k,v])=>`<div class="card ropt ${S.azvoice===k?"sel":""}" data-v="${k}"><span style="flex:1">${en?v.en:v.ar}<br><small class="muted">${en?v.noteEn:v.noteAr}</small></span><button class="btn sm ghost" data-azpv="${k}">▶</button></div>`).join("")+`</div>
  <div class="muted" style="margin-top:6px">${en?"Tap a name to choose. ▶ plays a sample. Full recordings cover the morning and evening sets; every other chapter plays dhikr by dhikr.":"اضغط على الاسم للاختيار. زر ▶ يسمعك عينة. التسجيلات الكاملة لأذكار الصباح والمساء فقط؛ بقية الفصول تُشغَّل ذكرًا ذكرًا."}</div>`;
  h+=`<label>${T("trT")}</label><div id="trl">`+Object.entries(TRS).map(([k,v])=>`<div class="card ropt ${S.tr===k?"sel":""}" data-tr="${k}"><span style="flex:1">${k==="off"?T("trOff"):`${v[0]}<br><small class="muted">${v[3]}</small>`}</span></div>`).join("")+`</div><div class="muted" style="margin-top:6px">${T("trHint")}</div>`;
  h+=settingsBlock();
  h+=`<label>${T("lang")}</label><div class="seg" style="max-width:260px"><button data-l="ar" class="${LANG==="ar"?"on":""}">العربية</button><button data-l="en" class="${LANG==="en"?"on":""}">English</button></div>`;
  h+=`<div class="sep"></div><b>${T("about")}</b><div class="card muted" style="line-height:2;margin-top:8px">${T("version")} <b style="color:var(--accent)">${VERSION}</b><br>
  <b>${T("sourcesT")}</b><br>
  • ${S.lang==="en"?"Printed mushaf pages (reading mode \u201cMushaf pages\u201d): Madinah Mushaf, King Fahd Complex for the Printing of the Holy Quran, 1441H Hafs edition, official artwork used under the Complex\u2019s published permission (qurancomplex.gov.sa/mushaf-printing); every page is integrity-checked (SHA-256) in the app before display":"صفحات المصحف (وضع «صفحات المصحف»): مصحف المدينة النبوية، مجمع الملك فهد لطباعة المصحف الشريف، إصدار ١٤٤١هـ، رواية حفص، الأصل الرسمي بإذن المجمع المنشور (qurancomplex.gov.sa/mushaf-printing)، مع التحقق من سلامة كل صفحة (SHA-256) داخل التطبيق قبل عرضها"}<br>
  • ${S.lang==="en"?"Quran text (Uthmani): Tanzil project, CC BY 3.0, unmodified":"نص القرآن (الرسم العثماني): مشروع تنزيل tanzil.net، CC BY 3.0، دون تعديل"}<br>
  • ${S.lang==="en"?"Al-Muyassar tafsir: King Fahd Complex (non-commercial use)":"التفسير الميسر: مجمع الملك فهد (للاستخدام غير التجاري)"}<br>
  • ${S.lang==="en"?"Al-Jalalayn tafsir: classical, public domain (via tafsir_api, MIT)":"تفسير الجلالين: تراث عام (عبر tafsir_api، MIT)"}<br>
  • ${S.lang==="en"?"As-Saadi tafsir: public domain, loaded online (tafsir_api)":"تفسير السعدي: تراث عام، يُحمَّل عبر الإنترنت (tafsir_api)"}<br>
  • ${S.lang==="en"?"Arabic word meanings: Al-Muyassar fi Gharib al-Quran, King Fahd Complex (non-commercial)":"معاني الكلمات بالعربية: الميسر في غريب القرآن، مجمع الملك فهد (غير تجاري)"}<br>
  • ${S.lang==="en"?"English word meanings: Quran.com word-by-word":"معاني الكلمات بالإنجليزية: Quran.com word-by-word"}<br>
  • ${S.lang==="en"?"Roots & morphology: Quranic Arabic Corpus (GPL)":"الجذور والصرف: Quranic Arabic Corpus (GPL)"}<br>
  • ${S.lang==="en"?"Recitation: free per-ayah audio from everyayah.com (reciters listed in Settings; rights remain with the reciters, streamed not redistributed)":"التلاوة: تسجيلات الآيات المجانية من everyayah.com (القرّاء في الإعدادات، والحقوق لأصحابها، تُبثّ ولا يعاد توزيعها)"}<br>
  • ${S.lang==="en"?"Athkar: Hisn al-Muslim (MIT data)":"الأذكار: حصن المسلم (بيانات MIT)"}<br>
  • ${S.lang==="en"?"Athkar audio, dhikr by dhikr: Hamad Al-Durayhim, hisnmuslim.com (streamed, rights with the reader)":"صوت الأذكار ذكرًا ذكرًا: حمد الدريهم، موقع hisnmuslim.com (يُبثّ والحقوق لصاحبها)"}<br>
  • ${S.lang==="en"?"Full morning/evening athkar recordings: Alafasy, Fares Abbad, Muhammad Jibreel, via a public archive.org upload (TvQuran); streamed, rights remain with the reciters":"تسجيلات أذكار الصباح والمساء الكاملة: العفاسي وفارس عباد ومحمد جبريل، عبر رفع عام على archive.org (TvQuran)؛ تُبثّ والحقوق للقراء"}<br>
  • ${S.lang==="en"?"Translations (optional): Saheeh International, Pickthall, Yusuf Ali, Hamidullah (French), Indonesian Ministry of Religious Affairs, Diyanet (Turkish), Jalandhry (Urdu), all from the Tanzil project tanzil.net, used unmodified for non-commercial use and attributed to their translators. Not a substitute for the Arabic text.":"الترجمات (اختيارية): صحيح إنترناشيونال وبكثال ويوسف علي وحميد الله (فرنسي) ووزارة الشؤون الدينية الإندونيسية وديانت (تركي) وجالندهري (أردو)، كلها من مشروع تنزيل tanzil.net، بلا تعديل ولغير الاستخدام التجاري ومنسوبة لمترجميها. ليست بديلاً عن النص العربي."}<br>
  • ${S.lang==="en"?"Adhan sound: Beautiful adhan.ogg by Adam-synagda (Wikimedia Commons, CC0), bundled":"صوت الأذان: Beautiful adhan.ogg لـ Adam-synagda (ويكيميديا كومنز، CC0)، مضمّن"}<br>
  • ${S.lang==="en"?"Hijri calendar: Umm al-Qura, computed on-device (browser Intl); the real month start may differ by a day with moon sighting":"التقويم الهجري: أم القرى، محسوب على الجهاز؛ قد يختلف بداية الشهر الفعلية يومًا بحسب الرؤية"}<br>
  • ${S.lang==="en"?"Hadith: Nawawi 40 (Unlicense)":"الأحاديث: الأربعون النووية (Unlicense)"}<br>
  • ${S.lang==="en"?"Prayer times: adhan library (MIT, Batoul Apps), computed offline":"مواقيت الصلاة: مكتبة adhan (MIT)، حساب محلي دون إنترنت"}<br>
  • ${S.lang==="en"?"Fonts: Amiri Quran, Scheherazade New, Noto Naskh Arabic (all SIL OFL 1.1, bundled)":"الخطوط: أميري القرآن وشهرزاد الجديد ونسخ نوتو (كلها SIL OFL 1.1، مضمّنة)"}<br>
  <b>${T("verifyT")}</b><br>
  ${S.lang==="en"?"The Quranic text was verified verse-by-verse (6236 verses) against the Quran.com Uthmani text.":"تمت مطابقة نص القرآن آية بآية (6236 آية) مع النص العثماني من Quran.com."}<br>
  <b>${T("limitsT")}</b><br>
  ${S.lang==="en"?"Audio and As-Saadi tafsir need internet the first time. This app is an aid, not a replacement for a printed mushaf or a scholar.":"الصوت وتفسير السعدي يحتاجان إنترنت أول مرة. هذا التطبيق وسيلة مساعدة وليس بديلا عن مصحف مطبوع أو عالم."}
  </div><div class="btns"><button class="btn ghost" id="upd">${T("updApp")}</button>${isNative()?`<button class="btn ghost" id="updc">${T("updCheck")}</button>`:""}</div></div>`;
  main.innerHTML=h;
  bindSettings();
  main.querySelectorAll("[data-th]").forEach(b=>b.onclick=()=>{S.theme=b.dataset.th;saveS();applyTheme();viewSet()});
  $("#fs").oninput=e=>{S.size=+e.target.value;saveS();$("#pv").style.fontSize=S.size+"px"};
  main.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>{S.lang=b.dataset.l;saveS();setLang(S.lang);applyLang();viewSet()});
  main.querySelectorAll("[data-tr]").forEach(b=>b.onclick=async()=>{const o=S.tr;S.tr=b.dataset.tr;try{if(S.tr!=="off"){toast("…");await import("./state.js").then(m=>m.loadTr())}saveS();main.querySelectorAll("[data-tr]").forEach(x=>x.classList.toggle("sel",x===b))}catch(e){S.tr=o;toast(T("trFail"))}});
  main.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{S.qfont=b.dataset.f;saveS();applyQFont();main.querySelectorAll("[data-f]").forEach(x=>x.classList.toggle("sel",x===b))});
  main.querySelectorAll("[data-r]").forEach(b=>b.onclick=e=>{if(e.target.closest("[data-pv]"))return;S.rec=b.dataset.r;saveS();audioStop();main.querySelectorAll("[data-r]").forEach(x=>x.classList.toggle("sel",x===b));updOff();if(window.__updFull)window.__updFull()});
  main.querySelectorAll("[data-pv]").forEach(b=>b.onclick=e=>{e.stopPropagation();const o=S.rec;S.rec=b.dataset.pv;playAyah(gnOf(1,2),RECS[b.dataset.pv][S.lang==="en"?2:1]);S.rec=o});
  main.querySelectorAll("[data-v]").forEach(b=>b.onclick=e=>{if(e.target.closest("[data-azpv]"))return;S.azvoice=b.dataset.v;saveS();audioStop();main.querySelectorAll("[data-v]").forEach(x=>x.classList.toggle("sel",x===b))});
  main.querySelectorAll("[data-azpv]").forEach(b=>b.onclick=e=>{e.stopPropagation();const v=AZVOICES[b.dataset.azpv],nm=S.lang==="en"?v.en:v.ar;
    if(v.kind==="full")playAdhkar([[v.m,nm+" · "+T("mAthkarFull"),1]]);
    else if(v.kind==="tts")playAdhkar([["tts:سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ",nm,1]]);
    else playAdhkar([[azUrl("75"),nm+" · "+T("listen"),1]])});
  const updOff=async()=>{const s=+$("#offs").value,[k,n]=await surahSaved(s,S.rec);$("#offst").textContent=en?`${k}/${n} verses saved for ${RECS[S.rec][2]}`:`المحفوظ ${k} من ${n} آية بصوت ${RECS[S.rec][1]}`};
  $("#offs").onchange=updOff;updOff();
  const mb=b=>b>=1e9?(b/1e9).toFixed(1)+" GB":Math.round(b/1e6)+" MB";
  let fctl=null;
  const updFull=async()=>{const n=await recSavedCount(S.rec);const st=$("#fulls");if(!st)return;st.textContent=en?`${n} / ${TOTAL_AYAHS} verses saved for ${RECS[S.rec][2]}`:`المحفوظ ${n} من ${TOTAL_AYAHS} آية بصوت ${RECS[S.rec][1]}`;const bar=$("#fullbar");if(bar)bar.style.width=(n/TOTAL_AYAHS*100)+"%";return n};
  window.__updFull=updFull;updFull();
  $("#fulldel").onclick=async()=>{await recDelete(S.rec);await updFull();toast("✓")};
  $("#fullstop").onclick=()=>{if(fctl)fctl.stop=true};
  $("#fullgo").onclick=async()=>{
    const go=$("#fullgo"),st=$("#fulls");go.disabled=true;st.textContent="…";
    const [est,si]=await Promise.all([estimateRecBytes(S.rec),storageInfo()]);
    const have=await recSavedCount(S.rec);
    const need=est?Math.max(0,est*(1-have/TOTAL_AYAHS)):0;
    const free=si.quota?si.quota-si.usage:0;
    let msg=est?`${T("fullDlEst")}: ${mb(est)}`:"";if(free)msg+=` · ${T("fullDlFree")}: ${mb(free)}`;
    if(free&&need&&need>free*0.9){st.textContent=msg;toast(T("fullDlTooBig"));st.textContent=T("fullDlTooBig")+" ("+msg+")";go.disabled=false;return}
    if(!confirm(T("fullDlConfirm").replace("%s",est?mb(need||est):(en?"hundreds of MB":"مئات الميغابايت")))){go.disabled=false;await updFull();return}
    fctl={stop:false};$("#fullstop").style.display="";
    const r=await downloadWholeQuran(S.rec,(d,t,b,f)=>{const s2=$("#fulls");if(!s2)return;s2.textContent=en?`${d} / ${t} verses · ${mb(b)} new${f?` · ${f} failed`:""}`:`${d} من ${t} آية · ${mb(b)} جديد${f?` · فشل ${f}`:""}`;const bar=$("#fullbar");if(bar)bar.style.width=(d/t*100)+"%"},fctl);
    fctl=null;const fs=$("#fullstop");if(fs)fs.style.display="none";const g2=$("#fullgo");if(g2)g2.disabled=false;
    toast(r.quota?T("fullDlQuota"):(r.done>=r.total?T("fullDlDone"):T("fullDlPartial")));await updFull();
  };
  const updPg=async()=>{const n=await pagesSavedCount();const st=$("#pgf");if(!st)return;st.textContent=en?`${n} / 604 pages saved`:`المحفوظ ${ar(n)} من ٦٠٤ صفحات`;const bar=$("#pgbar");if(bar)bar.style.width=(n/604*100)+"%"};
  updPg();let pgctl=null;
  $("#pgdel").onclick=async()=>{await deleteSavedPages();await updPg();toast("✓")};
  $("#pgstop").onclick=()=>{if(pgctl)pgctl.stop=true};
  $("#pggo").onclick=async()=>{
    const go=$("#pggo"),st=$("#pgf");go.disabled=true;st.textContent="…";
    if(!confirm(T("fullDlConfirm").replace("%s",en?"450 MB":"٤٥٠ ميغابايت"))){go.disabled=false;await updPg();return}
    pgctl={stop:false};$("#pgstop").style.display="";
    const r=await downloadAllPages((d,t,f)=>{const s2=$("#pgf");if(!s2)return;s2.textContent=en?`${d} / ${t} pages${f?` · ${f} failed`:""}`:`${ar(d)} من ${ar(t)} صفحة${f?` · فشل ${ar(f)}`:""}`;const bar=$("#pgbar");if(bar)bar.style.width=(d/t*100)+"%"},pgctl);
    pgctl=null;const fs=$("#pgstop");if(fs)fs.style.display="none";go.disabled=false;
    toast(r.done>=r.total?T("fullDlDone"):T("fullDlPartial"));await updPg();
  };
  $("#offb").onclick=async()=>{const s=+$("#offs").value,btn=$("#offb");btn.disabled=true;const r=await saveSurahOffline(s,S.rec,(k,n)=>{$("#offst").textContent=`${k}/${n}…`});btn.disabled=false;await updOff();if(r.fail)$("#offst").textContent+=en?" (stopped: check internet)":" (توقف: تأكد من الإنترنت)"};
  $("#upd").onclick=async()=>{if(!confirm(T("bkUpdWarn")))return;try{const rs=await navigator.serviceWorker.getRegistrations();for(const r of rs)await r.unregister();for(const k of await caches.keys())await caches.delete(k)}catch(e){}location.reload()};
  const uc=$("#updc");if(uc)uc.onclick=async()=>{uc.disabled=true;try{await checkForUpdate(true,T,toast)}catch(e){}uc.disabled=false};
}
/* ---------- theme & language ---------- */
export function applyTheme(){document.documentElement.dataset.theme=S.theme;const m=document.querySelector('meta[name=theme-color]');m.content=getComputedStyle(document.documentElement).getPropertyValue("--head").trim()||"#0f5c4a"}
function applyLang(){document.documentElement.lang=LANG;document.documentElement.dir=LANG==="en"?"ltr":"rtl";applyI18nStatic()}
/* ---------- boot ---------- */
(async function(){
  setLang(S.lang||"ar");applyLang();applyTheme();applyQFont();
  try{await boot()}catch(e){main.innerHTML=`<div class="empty">${T("loadErr")}<br><br><button class="btn" onclick="location.reload()">${T("retry")}</button></div>`;return}
  await migrate();
  route();
  try{if(adnCfg().on)applyAdhan(false)}catch(e){}
  if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
  // Q2.8: one careful update check per launch (native APK only; never downloads without consent).
  checkForUpdate(false,T,toast).catch(()=>{});
})();
