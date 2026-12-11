// reader.js - mushaf reading view: verses, word sheet (meaning + inline tafsir),
// verse sheet (audio, bookmark, tafsir), hifz mode, khatma auto-tracking.
import{Q,META,S,saveS,group,tjal,tgh,tsaadi,POS,gnOf,gnStart,loadTr,trText,TRS}from"./state.js";
import{noteEditor,shareSheet,noteGet}from"./extras.js";
import{T}from"./i18n.js";
import{$,ar,esc,norm,toast,openSheet,closeSheet,debounce,copy}from"./ui.js";
import{idbGet,idbPut,idbDel,idbAll,bitsGet,bitsSet,s2b,b2s,bitsNew,markReadDay}from"./db.js";
import{playAyah,playRange,playWord,audioStop,ayahUrl}from"./audio.js";
import{viewPrint}from"./print.js";
const main=$("#main");
export let R=null;                 // current reader state {s,g,bm:Set,hifz:bool,hidden:bool}
let ktTimer=null,ktDirty=new Set();// khatma write coalescing
export function setR(v){R=v}
function wireModeToggle(s){
  document.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{
    const mode=b.dataset.rm;if((S.rmode||"print")===mode)return;
    // carry the current position across the switch
    let a=1;
    if(mode==="text"){import("./print.js").then(pp=>{const p=pp.printActive();S.rmode=mode;saveS();viewSurah(p&&p.s?p.s:s,p&&p.a?p.a:1)})}
    else{S.rmode=mode;saveS();
      const top=main.getBoundingClientRect().top+10;let cur=1;
      for(const v of main.querySelectorAll(".vs")){const r=v.getBoundingClientRect();if(r.bottom>top){cur=+v.dataset.a;break}}
      viewSurah(s,cur)}
  });
}
/* ---------- surah view ---------- */
export async function viewSurah(s,a){
  if(!(s>=1&&s<=114)){location.hash="#/";return}
  document.body.classList.remove("printfocus");
  const m=META[s-1];$("#title").textContent=(S.lang==="en"?"Surah ":"سورة ")+m[1];
  $("#hplay").style.display="";$("#hplay").onclick=()=>playSurahFrom(s,1);
  const g=await group(s);
  R={s,g,next:0,total:m[3],hifz:false};
  const bm=new Set((await idbAll("bm")).map(x=>x.k));R.bm=bm;R.nt=new Set((await idbAll("notes")).map(x=>x.k));
  try{await loadTr()}catch(e){toast(T("trFail"))}
  const print=(S.rmode||"print")!=="text";
  let h=`<div class="pad"><div class="surahhead"><div class="ban">سورة ${m[1]}</div><small>${m[4]==="makkah"?T("makkah"):T("madinah")} · ${ar(m[3])} ${T("ayahs")} · ${T("revelOrder")} ${ar(m[5])}</small></div>`;
  h+=`<div class="seg" style="max-width:360px;margin:0 auto 10px"><button data-rm="print" class="${print?"on":""}">${T("modePrint")}</button><button data-rm="text" class="${print?"":"on"}">${T("modeText")}</button></div>`;
  if(print){
    h+=`<div class="btns" style="justify-content:center;margin:2px 0 8px;gap:6px"><button class="btn sm ghost" id="ayup" title="${T("prevAyah")}" aria-label="${T("prevAyah")}">▲</button><button class="btn sm ghost" id="aydn" title="${T("nextAyah")}" aria-label="${T("nextAyah")}">▼</button><button class="btn sm ghost" id="pprev" aria-label="${T("prevPage")}">‹</button><span class="chip">${T("page")} <b id="pnum"></b></span><button class="btn sm ghost" id="pnext" aria-label="${T("nextPage")}">›</button><button class="btn sm ghost" id="pzoom">${T("zoom2")}</button></div>`;
    h+=`<div id="pstage" dir="ltr"></div><div class="muted" id="pstatus" style="text-align:center;margin:8px 0 2px;font-size:13px"></div>`;
    h+=`<div class="muted" id="phint" style="text-align:center;font-size:12px;margin-bottom:10px">${T("printHint")}</div></div>`;
    h+=`<button type="button" id="pfocusbtn" class="pfocusbtn" aria-label="${T("focusReader")}" title="${T("focusReader")}">\u26F6</button>`;
    main.innerHTML=h;main.scrollTop=0;
    wireModeToggle(s);
    await viewPrint(s,a);
    return;
  }
  if(s!==1&&s!==9)h+=`<div class="bism">${T("bismillah")}</div>`;
  h+=`<div class="btns" style="justify-content:center;margin:4px 0 10px"><button class="btn sm ghost" id="ayup">▲ ${T("prevAyah")}</button><button class="btn sm ghost" id="aydn">▼ ${T("nextAyah")}</button><button class="btn sm ghost" id="hifzT">${T("hifzMode")}</button><button class="btn sm ghost" id="hideT" style="display:none">${T("hideWords")}</button></div>`;
  h+=`<div class="q" id="qt" style="font-size:${S.size}px"></div><div id="more" style="height:40px"></div>`;
  const pn=[];if(s>1)pn.push(`<button class="btn ghost" onclick="location.hash='#/s/${s-1}'">◀ ${META[s-2][1]}</button>`);if(s<114)pn.push(`<button class="btn ghost" onclick="location.hash='#/s/${s+1}'">${META[s][1]} ▶</button>`);
  h+=`<div class="btns" style="justify-content:space-between">${pn.join("")}</div></div>`;
  main.innerHTML=h;main.scrollTop=0;
  wireModeToggle(s);
  $("#hifzT").onclick=toggleHifz;$("#hideT").onclick=toggleHide;
  const stepV=d=>{const top=main.getBoundingClientRect().top+10;let cur=1;for(const v of main.querySelectorAll(".vs")){const r=v.getBoundingClientRect();if(r.bottom>top){cur=+v.dataset.a;break}}
    const na=cur+d;
    if(na>META[s-1][3]){if(s<114)location.hash=`#/s/${s+1}/1`;return}
    if(na<1){if(s>1)location.hash=`#/s/${s-1}/${META[s-2][3]}`;return}
    if(R.next<na)renderChunk(na+10-R.next);
    const el=document.getElementById("v"+na);if(el){el.scrollIntoView({block:"start"});el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),1800)}
    import("./db.js").then(dd=>dd.store.set("last",[s,na]))};
  $("#ayup").onclick=()=>stepV(-1);$("#aydn").onclick=()=>stepV(1);
  renderChunk(Math.max(40,a+10));
  if(a>1){const el=document.getElementById("v"+a);if(el){el.scrollIntoView({block:"start"});el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),1800)}}
  const io=new IntersectionObserver(es=>{if(es[0].isIntersecting&&R&&R.next<R.total)renderChunk(40)},{root:main,rootMargin:"600px"});
  io.observe($("#more"));R.io=io;
  main.onscroll=debounce(()=>{saveLast();markRead()},500);
  saveLast();
}
function trBlock(s,a){
  if(!S.tr||S.tr==="off")return"";const t=trText(s,a);if(!t)return"";
  const rtl=TRS[S.tr]&&TRS[S.tr][2]==="rtl";
  return `<span class="tl" dir="${rtl?"rtl":"ltr"}" lang="${TRS[S.tr][1]}">${esc(t)}</span>`;
}
export function renderChunk(n){
  const {s}=R,t=Q[s-1];let h="";const end=Math.min(R.total,R.next+n);
  for(let a=R.next+1;a<=end;a++){
    h+=`<span class="vs${R.bm.has(s+":"+a)?" bm":""}${R.nt&&R.nt.has(s+":"+a)?" nt":""}" id="v${a}" data-a="${a}">`+t[a-1].map((w,i)=>`<span class="w" data-a="${a}" data-i="${i}">${w}</span>`).join(" ")+` <span class="vn" data-a="${a}">${ar(a)}</span> </span>${trBlock(s,a)}`;
  }
  R.next=end;$("#qt").insertAdjacentHTML("beforeend",h);
  if(R.hifz&&R.hidden)applyHide();
}
function saveLast(){if(!R)return;const top=main.getBoundingClientRect().top+10;const vs=main.querySelectorAll(".vs");for(const v of vs){const r=v.getBoundingClientRect();if(r.bottom>top){import("./db.js").then(d=>d.store.set("last",[R.s,+v.dataset.a]));return}}}
/* ---------- khatma auto-track ---------- */
function markRead(){
  if(!R)return;const top=main.getBoundingClientRect().top+window.innerHeight*0.6;
  for(const v of main.querySelectorAll(".vs")){const r=v.getBoundingClientRect();if(r.top<top)ktDirty.add(+v.dataset.a);else break}
  if(ktTimer)return;ktTimer=setTimeout(flushKhatma,1500);
}
async function flushKhatma(){
  ktTimer=null;if(!R||!ktDirty.size)return;
  const s=R.s,list=[...ktDirty];ktDirty.clear();
  const row=(await idbGet("khatma",s))||{s,bits:""};
  const b=s2b(row.bits,R.total);let ch=false;
  for(const a of list){if(!bitsGet(b,a-1)){bitsSet(b,a-1);ch=true}}
  if(ch){row.bits=b2s(b);await idbPut("khatma",row);markReadDay()}
}
/* ---------- hifz mode ---------- */
function toggleHifz(){R.hifz=!R.hifz;$("#hifzT").classList.toggle("on",R.hifz);$("#hideT").style.display=R.hifz?"":"none";
  if(R.hifz){R.hidden=true;applyHide();toast(T("hifzHint"))}else{R.hidden=false;applyHide()}}
function toggleHide(){R.hidden=!R.hidden;applyHide()}
function applyHide(){
  document.querySelectorAll("#qt .w").forEach(w=>{w.classList.toggle("hid",R.hifz&&R.hidden&&!w.classList.contains("rv"))});
  $("#hideT").textContent=R.hidden?T("showAll"):T("hideWords");
  if(R.hidden)document.querySelectorAll("#qt .w.rv").forEach(w=>w.classList.remove("rv"));
}
/* ---------- click handling ---------- */
export function readerClick(e){
  if(!R||!e.target.closest("#qt"))return false;
  const w=e.target.closest(".w"),n=e.target.closest(".vn");
  if(w){
    if(R.hifz&&w.classList.contains("hid")){w.classList.remove("hid");w.classList.add("rv");return true}
    openWord(R.s,+w.dataset.a,+w.dataset.i,w);return true;
  }
  if(n){openVerse(R.s,+n.dataset.a);return true}
  return false;
}
/* wrap any Arabic run that carries KFGQPC marks (sukun variants, small alef,
   annotation marks) in the bundled Amiri Quran font: device fonts drop the base
   letter for these sequences on some phones (Q2.2 fix). */
const QSPAN=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u200A\u2060 ]*[\u06D6-\u06ED\u0670\u0671\u0640\u08D3-\u08FF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u200A\u2060 ]*/g;
function qwrap(t){return t.replace(QSPAN,m=>`<span class="qq">${m}</span>`)}

/* ---------- tafsir block (shared by word & verse sheets) ---------- */
export async function tafsirHtml(s,a,g,which){
  which=which||S.taf||"muy";
  let body="",name="";
  if(which==="muy"){name=T("tafMuyassar");body=(g.t[s]&&g.t[s][a-1])||""}
  else if(which==="jal"){name=T("tafJalalayn");const j=await tjal(s);body=(j[s]&&j[s][a-1])||""}
  else{name=T("tafSaadi");try{body=await tsaadi(s,a)}catch(e){body=""}}
  if(!body)body=T("noTafsir");
  return `<div class="taf"><span class="tn">${name}</span> · ${META[s-1][1]} ${ar(a)}<br>${qwrap(esc(body))}</div>`;
}
function tafTabs(cur){
  const T3=[["muy","tafMuyassar"],["jal","tafJalalayn"],["saadi","tafSaadi"]];
  return `<div class="chips" style="margin-top:10px">${T3.map(([k,n])=>`<button class="btn sm ${k===cur?"":"ghost"}" data-taf="${k}">${T(n)}</button>`).join("")}</div>`;
}
function wireTafTabs(s,a,g,box){
  box.querySelectorAll("[data-taf]").forEach(b=>b.onclick=async()=>{
    S.taf=b.dataset.taf;const{saveS}=await import("./state.js");saveS();
    box.innerHTML=tafTabs(S.taf)+`<div class="muted" style="text-align:center">…</div>`;
    box.innerHTML=tafTabs(S.taf)+await tafsirHtml(s,a,g,S.taf);wireTafTabs(s,a,g,box);
  });
}
/* ---------- word sheet ---------- */
export async function openWord(s,a,i,el){
  document.querySelectorAll(".w.on").forEach(x=>x.classList.remove("on"));el.classList.add("on");
  const g=await group(s);const d=(g.w[s]&&g.w[s][a-1]&&g.w[s][a-1][i])||["","","","",""];
  const word=Q[s-1][a-1][i];
  const [en,tr,root,lem,pos]=d;
  // arabic meaning from gharib pairs (best phrase containing this word)
  let arMean="",pairs=[];
  try{const gh=await tgh(s);pairs=(gh[s]&&gh[s][a-1])||[];
    const nw=norm(word);let best=null;
    for(const [ph,mn] of pairs){const np=norm(ph);if(np.includes(nw)||nw.includes(np)){if(!best||np.length<best[0])best=[np.length,mn]}}
    if(best)arMean=best[1];
  }catch(e){}
  let h=`<p class="big">${word}</p>`;
  if(arMean)h+=`<div class="mean">${esc(arMean)}</div>`;
  h+=`<div class="mean" dir="ltr">${esc(en)||"—"}</div><div class="tr">${esc(tr)}</div><div class="chips">`;
  if(root)h+=`<span class="chip">${T("root")}: <b>${root}</b></span>`;
  if(lem)h+=`<span class="chip">${T("lemma")}: <b class="qq">${esc(lem)}</b></span>`;
  if(pos&&POS[pos])h+=`<span class="chip">${POS[pos]}</span>`;
  h+=`<span class="chip">${META[s-1][1]} · ${ar(a)}</span></div><div class="btns" style="justify-content:center">`;
  h+=`<button class="btn sm ghost" id="bWav">${T("playWord")}</button>`;
  if(root)h+=`<button class="btn sm ghost" id="bRoot">${T("rootWords")}</button>`;
  h+=`</div>`;
  if(pairs.length>1)h+=`<div class="taf"><span class="tn">${T("gharibSrc")}</span><br>${pairs.map(p=>`﴿<span class="qq">${esc(p[0])}</span>﴾ ${esc(p[1])}`).join("<br>")}</div>`;
  h+=`<div id="tafbox">${tafTabs(S.taf||"muy")}${await tafsirHtml(s,a,g)}</div><div id="sx"></div>`;
  openSheet(h);
  $("#bWav").onclick=()=>playWord(s,a,i+1);
  if(root)$("#bRoot").onclick=()=>showRoot(root);
  wireTafTabs(s,a,g,$("#tafbox"));
}
/* ---------- root occurrences ---------- */
export async function showRoot(root){
  const{jget}=await import("./state.js");
  const R2=await jget("roots.json");const occ=R2[root]||[];
  let h=`<div class="taf"><b>${T("root")} ${root}</b>: ${ar(occ.length)} ${T("occInQuran")}<div style="margin-top:6px">`;
  const seen=new Set(),lim=[];for(const [s,a,i] of occ){const k=s+":"+a;if(seen.has(k))continue;seen.add(k);lim.push([s,a,i]);if(lim.length>=40)break}
  h+=lim.map(([s,a,i])=>{const ws=Q[s-1][a-1];return `<div class="ref" data-s="${s}" data-a="${a}"><small class="muted">${META[s-1][1]} ${ar(a)}</small><div class="q">${ws.map((w,j)=>j===i-1?`<mark>${w}</mark>`:w).join(" ")}</div></div>`}).join("");
  h+="</div></div>";
  const sx=$("#sx")||$("#sheet");sx.innerHTML=h;
  sx.querySelectorAll(".ref").forEach(r=>r.onclick=()=>{location.hash=`#/s/${r.dataset.s}/${r.dataset.a}`});
  $("#sheet").scrollTo({top:200,behavior:"smooth"});
}
/* ---------- verse sheet ---------- */
export async function openVerse(s,a){
  const key=s+":"+a,g=await group(s);
  const has=R.bm.has(key);
  openSheet(`<div class="chips"><span class="chip">${META[s-1][1]} · ${T("ayah")} ${ar(a)}</span></div>
  <div class="q" style="font-size:${Math.max(22,S.size-2)}px;text-align:center">${Q[s-1][a-1].join(" ")}</div>
  <div class="btns" style="justify-content:center">
  <button class="btn sm" id="vp">${T("playAyah")}</button>
  <button class="btn sm ghost" id="vr">${T("repeat")} ×3</button>
  <button class="btn sm ghost" id="vb">${has?T("delBm"):T("saveBm")}</button>
  <button class="btn sm ghost" id="vm">${T("markMemorized")}</button>
  <button class="btn sm ghost" id="vc">${T("copy")}</button>
  <button class="btn sm ghost" id="vn">${T("note")}</button>
  <button class="btn sm ghost" id="vsh">${T("shareVerse")}</button></div>
  ${(S.tr&&S.tr!=="off"&&TRS[S.tr])?`<div class="taf" dir="${TRS[S.tr][2]}" lang="${TRS[S.tr][1]}"><span class="tn">${TRS[S.tr][0]}</span><br>${esc(trText(s,a))}</div>`:""}
  <div id="nbox"></div>
  <div id="tafbox">${tafTabs(S.taf||"muy")}${await tafsirHtml(s,a,g)}</div><div id="sx"></div>`);
  const gn=gnOf(s,a);
  $("#vp").onclick=()=>playAyah(gn,`${META[s-1][1]} ${ar(a)}`);
  $("#vr").onclick=()=>playAyah(gn,`${META[s-1][1]} ${ar(a)} ×3`,2);
  $("#vb").onclick=async()=>{
    if(R.bm.has(key)){R.bm.delete(key);await idbDel("bm",key);toast(T("bmRemoved"))}
    else{R.bm.add(key);await idbPut("bm",{k:key});toast(T("bmSaved"))}
    const el=document.getElementById("v"+a);if(el)el.classList.toggle("bm",R.bm.has(key));if(R.onbm)R.onbm();closeSheet();
  };
  $("#vm").onclick=async()=>{
    const k=key,ex=await idbGet("hifz",k);
    const today=new Date().toISOString().slice(0,10);
    await idbPut("hifz",ex?ex:{k,ivl:0,due:today,reps:0,added:today});
    const el=document.getElementById("v"+a);if(el)el.classList.add("done");
    toast(T("memorizedOk"));
  };
  $("#vc").onclick=()=>copy(Q[s-1][a-1].join(" ")+" ﴿"+META[s-1][1]+": "+a+"﴾");
  $("#vsh").onclick=()=>shareSheet(s,a);
  const nb=async()=>{const n=await noteGet(key);if(n)$("#nbox").innerHTML=`<div class="taf"><span class="tn">${T("noteT")}</span><br><span style="white-space:pre-wrap">${esc(n.text)}</span></div>`};nb();
  $("#vn").onclick=()=>{$("#nbox").innerHTML="";noteEditor(s,a,$("#nbox"),has2=>{if(has2)R.nt.add(key);else R.nt.delete(key);const el=document.getElementById("v"+a);if(el)el.classList.toggle("nt",!!has2)});$("#nbox").scrollIntoView({block:"center"})};
  wireTafTabs(s,a,g,$("#tafbox"));
}
/* ---------- play whole surah ---------- */
export function playSurahFrom(s,a){
  const list=[];
  for(let x=a;x<=META[s-1][3];x++)list.push([ayahUrl(s,x),`${META[s-1][1]} ${ar(x)}`]);
  playRange(list);
}
