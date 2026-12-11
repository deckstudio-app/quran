// print.js - official print reading mode: the Madinah 1441 Hafs pages of the
// King Fahd Complex, rendered from the Complex's original artwork. Every page
// pack is verified byte-for-byte (SHA-256 against the bundled manifest) before
// display; a failed check shows an honest refusal, never substitute text.
import{Q,META,S,saveS}from"./state.js";
import{T}from"./i18n.js";
import{$,ar,toast}from"./ui.js";
import{store,idbGet,idbPut,s2b,b2s,bitsNew,bitsGet,bitsSet,markReadDay}from"./db.js";
import{openVerse,R}from"./reader.js";
import{isNative}from"./native.js";

// pdf.js loads lazily on first use so app boot stays fast.
let pdfP=null;
const pdf=()=>pdfP??=import("./vendor/pdf.mjs").then(m=>{m.GlobalWorkerOptions.workerSrc=new URL("./vendor/pdf.worker.mjs",import.meta.url).href;return m});

const CACHE="quran-hafs-pages-1441-1";
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");

let manifestP=null,idxP=null,marksP=null;
const manifest=()=>manifestP??=fetch("hafs/manifest.json").then(r=>{if(!r.ok)throw Error("manifest");return r.json()}).catch(e=>{manifestP=null;throw e});
const loadIdx=()=>idxP??=fetch("hafs/index.json").then(r=>{if(!r.ok)throw Error("index");return r.json()}).catch(e=>{idxP=null;throw e});
const loadMarks=()=>marksP??=fetch("hafs/marks.json").then(r=>{if(!r.ok)throw Error("marks");return r.json()}).catch(e=>{marksP=null;throw e});
let inkP=null;const loadInk=()=>inkP??=fetch("hafs/inkbox.json").then(r=>{if(!r.ok)throw Error("inkbox");return r.json()}).catch(e=>{inkP=null;throw e});
// Per-page horizontal window within the fixed-width crop: the window width never
// changes (text size is identical on every page), but its position centers on the
// page's measured ink so the alternating outer margin (which carries the juz/hizb
// medallions on ~250 pages) is never clipped and never sits all on one side.
function inkLeft(ink){if(!ink)return CROP.L;
  const L=ink[0],R=ink[1],W=CROP.W,INS=0.005;
  let cl=(L+R)/2-W/2;cl=Math.min(Math.max(cl,Math.max(0,R+INS-W)),Math.min(L-INS,1-W));
  return Math.min(Math.max(cl,0),1-W)}
// Scroll only the stage so a centered ayah never scrolls the cropped wrapper
// (scrollIntoView would shift the crop window sideways).
function centerAyah(el){const st=$("#pstage");if(!st||!el)return;
  const r=el.getBoundingClientRect(),sr=st.getBoundingClientRect();
  st.scrollTo({top:Math.max(0,st.scrollTop+(r.top-sr.top)-(sr.height-r.height)/2),
    left:Math.max(0,st.scrollLeft+(r.left-sr.left)-(sr.width-r.width)/2),behavior:"smooth"})}

export function pageOf(s,a,IDX){let page=0;for(const e of IDX.pageStarts){if(e[1]<s||(e[1]===s&&e[2]<=a))page=e[0];else break}return page}
function surahOfPage(IDX,n){let s=0;for(let i=0;i<114;i++)if(IDX.surahPages[i]<=n)s=i+1;return s}

async function checkedBytes(res,hash){
  if(!res.ok||!res.body||!globalThis.DecompressionStream)throw Error("page download or unsupported browser");
  const bytes=await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  if(hex(await crypto.subtle.digest("SHA-256",bytes))!==hash)throw Error("page integrity");
  return bytes;
}
async function officialPage(n,signal){
  const name=String(n).padStart(3,"0");
  const hash=(await manifest())[name];if(!hash)throw Error("missing page");
  // In the APK the page packs are not bundled (they would add ~450 MB); they are
  // fetched from the app's own site and cached on-device the same way.
  const address=(isNative()?"https://deckstudio-app.github.io/quran/":"")+"hafs/packs/"+name+".pgz";
  const cache=globalThis.caches?await caches.open(CACHE).catch(()=>null):null;
  const hit=await cache?.match(address);
  const{getDocument}=await pdf();
  if(hit)try{return getDocument({data:await checkedBytes(hit,hash),isEvalSupported:false,stopAtErrors:true})}
  catch{await cache.delete(address).catch(()=>{})}
  const res=await fetch(address,{signal,cache:"no-store"}),copy=cache&&res.ok?res.clone():null;
  const data=await checkedBytes(res,hash);
  if(copy)await cache.put(address,copy).catch(()=>{});
  return getDocument({data,isEvalSupported:false,stopAtErrors:true});
}
async function drawOfficial(n,scale,{signal}={}){
  const task=await officialPage(n,signal);
  try{
    const doc=await task.promise;
    if(doc.numPages!==1)throw Error("page count");
    const pdfPage=await doc.getPage(1),canvas=document.createElement("canvas"),viewport=pdfPage.getViewport({scale});
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label",T("pageAria").replace("%n",n));
    await pdfPage.render({canvasContext:canvas.getContext("2d"),canvas,viewport}).promise;
    return canvas;
  }finally{await task.destroy()}
}

/* ---------- print view state ---------- */
let P=null;   // {page, s, a, seq, ctl, IDX, MARKS}
export function printActive(){return P}

async function markPageRead(list){
  const byS={};for(const [s,a] of list)(byS[s]??=[]).push(a);
  for(const s of Object.keys(byS)){
    const total=META[+s-1][3];
    const row=(await idbGet("khatma",+s))||{s:+s,bits:""};
    const b=s2b(row.bits,total);let ch=false;
    for(const a of byS[s]){if(!bitsGet(b,a-1)){bitsSet(b,a-1);ch=true}}
    if(ch){row.bits=b2s(b);await idbPut("khatma",row);markReadDay()}
  }
}

function rings(P$){ // re-apply bookmark/current rings
  document.querySelectorAll("#pstage .ayhit").forEach(b=>{
    b.classList.toggle("bm",!!(R&&R.bm&&R.bm.has(b.dataset.k)));
    b.classList.toggle("cur",P$&&b.dataset.k===P$.s+":"+P$.a);
  });
}

async function showPage(n,target){
  if(!P||!Number.isInteger(n)||n<1||n>604)return;
  const ticket=++P.seq;P.ctl?.abort();P.ctl=new AbortController();
  P.page=n;
  const stage=$("#pstage"),st=$("#pstatus");
  $("#pprev").disabled=n===1;$("#pnext").disabled=n===604;
  $("#pnum").textContent=ar(n);
  stage.replaceChildren();st.textContent=T("pageLoading");
  try{
    const canvas=await drawOfficial(n,3,{signal:P.ctl.signal});
    if(ticket!==P.seq||!document.body.contains(stage))return;
    const wrap=document.createElement("div");wrap.className="pwrap";wrap.append(canvas);
    const CL=inkLeft(P.INK&&P.INK[String(n)]);
    canvas.style.marginLeft=(-(CL/CROP.W*100))+"%";
    // ayah marker overlay from the verified medallion geometry
    const list=(P.MARKS&&P.MARKS[String(n)])||[];
    for(const [s,a,x,y,w,h] of list){
      const b=document.createElement("button");b.type="button";b.className="ayhit";b.dataset.k=s+":"+a;
      b.style.left=((x-CL)/CROP.W*100)+"%";b.style.top=((y-CROP.T)/CROP.H*100)+"%";
      const zw=Math.max(w/CROP.W*100,0),zh=Math.max(h/CROP.H*100,0);
      b.style.width="calc("+zw+"% )";b.style.height="calc("+zh+"% )";
      b.setAttribute("aria-label",META[s-1][1]+" "+ar(a));
      b.title=META[s-1][1]+" · "+T("ayah")+" "+ar(a);
      b.onclick=()=>{P.s=s;P.a=a;store.set("last",[s,a]);rings(P);openVerse(s,a)};
      wrap.append(b);
    }
    stage.replaceChildren(wrap);
    if(target){P.s=target.s;P.a=target.a}
    rings(P);
    const cur=stage.querySelector(".ayhit.cur");
    if(cur)centerAyah(cur);
    statusLine(st,n);
    if(P.s)store.set("last",[P.s,P.a]);
    // Same conservative rule as the text view: only the ayah the reader actually
    // reached is marked read. Opening or searching a page marks nothing by itself.
    if(P.s&&P.a)markPageRead([[P.s,P.a]]).catch(()=>{});
  }catch(err){
    if(ticket!==P.seq)return;
    console.error(err);
    st.textContent=""; // the overlay card carries the message
    const eb=document.createElement("div");eb.className="stage-error";
    const ep=document.createElement("p");ep.textContent=T("pageFail");
    const rb=document.createElement("button");rb.type="button";rb.className="btn sm";rb.textContent=T("retry");rb.onclick=()=>showPage(P.page);
    eb.append(ep,rb);stage.replaceChildren(eb);
  }
}

function statusLine(st,n){
  const sn=P.IDX?surahOfPage(P.IDX,n):0;
  st.textContent=T("pageOf").replace("%n",ar(n)).replace("%t",ar(604))+(sn?" · "+META[sn-1][1]:"")+(P.s?` · ${T("ayah")} ${ar(P.a)} ${META[P.s-1][1]}`:"");
}

function ayahStep(dir){ // dir +1 next (down), -1 previous (up)
  if(!P||!P.s)return;
  let{s,a}=P;
  if(dir>0){if(a<META[s-1][3])a++;else if(s<114){s++;a=1}else return}
  else{if(a>1)a--;else if(s>1){s--;a=META[s-1][3]}else return}
  const page=pageOf(s,a,P.IDX);
  if(page===P.page){P.s=s;P.a=a;store.set("last",[s,a]);rings(P);
    const st=$("#pstatus");if(st)statusLine(st,P.page);
    const cur=document.querySelector("#pstage .ayhit.cur");if(cur)centerAyah(cur);
  }else showPage(page,{s,a});
}

// Blank-margin crop inside the official artwork: union ink bounding box over
// all 604 pages plus a safety inset. The artwork file is never modified; the
// page is scaled up and the wrapper clips only measured blank margin.
const CROP={L:0.05,T:0.047,W:0.895,H:0.893};

/* ---------- public: print reading view inside the reader ---------- */
export async function viewPrint(s,a){
  P={page:0,s,a,seq:0,ctl:null,IDX:null,MARKS:null,INK:null};
  document.body.classList.add("printfocus");
  const fb=$("#pfocusbtn");if(fb)fb.onclick=()=>{document.body.classList.toggle("printfocus")};
  if(R)R.onbm=()=>rings(P);
  const stage=$("#pstage");
  // ayah up/down + page turn buttons
  $("#ayup").onclick=()=>ayahStep(-1);
  $("#aydn").onclick=()=>ayahStep(1);
  $("#pprev").onclick=()=>showPage(P.page-1);
  $("#pnext").onclick=()=>showPage(P.page+1);
  $("#pzoom").onclick=()=>{const on=stage.classList.toggle("zoomed");$("#pzoom").textContent=on?T("fitPage"):T("zoom2");$("#pzoom").setAttribute("aria-pressed",String(on));
    if(on)requestAnimationFrame(()=>{stage.scrollLeft=Math.round((stage.scrollWidth-stage.clientWidth)/2)})};
  // swipes: horizontal turns the page (RTL: rightward = forward);
  // vertical moves one ayah, but only when the stage itself is not scrolling.
  let x0=0,y0=0,st0=0,sl0=0,sw=false;
  stage.addEventListener("touchstart",e=>{if(e.touches.length!==1){sw=false;return}
    sw=true;x0=e.touches[0].clientX;y0=e.touches[0].clientY;st0=stage.scrollTop;sl0=stage.scrollLeft},{passive:true});
  stage.addEventListener("touchmove",e=>{if(sw&&e.touches.length!==1)sw=false},{passive:true});
  stage.addEventListener("touchend",e=>{if(!sw)return;sw=false;
    if(Math.abs(stage.scrollTop-st0)>4||Math.abs(stage.scrollLeft-sl0)>4)return; // it was a scroll/pan
    const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;
    if(Math.abs(dx)<12&&Math.abs(dy)<12){if(!(e.target.closest&&e.target.closest(".ayhit")))document.body.classList.toggle("printfocus");return}
    if(stage.classList.contains("zoomed"))return;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*2){if(dx>0){if(P.page<604)showPage(P.page+1)}else if(P.page>1)showPage(P.page-1);return}
    if(Math.abs(dy)>70&&Math.abs(dy)>Math.abs(dx)*2){ayahStep(dy<0?1:-1)}
  },{passive:true});
  let mdx=0,mdy=0,mdown=false;
  stage.addEventListener("mousedown",e=>{mdown=true;mdx=e.clientX;mdy=e.clientY});
  stage.addEventListener("mouseup",e=>{if(!mdown)return;mdown=false;
    if(e.sourceCapabilities&&e.sourceCapabilities.firesTouchEvents)return; // synthetic mouse from the touch tap: already handled at touchend
    if(Math.abs(e.clientX-mdx)<12&&Math.abs(e.clientY-mdy)<12&&!(e.target.closest&&e.target.closest(".ayhit")))document.body.classList.toggle("printfocus")});
  try{[P.IDX,P.MARKS,P.INK]=await Promise.all([loadIdx(),loadMarks(),loadInk()])}catch(e){P.IDX=null;P.MARKS=null;P.INK=null}
  if(!P.IDX){$("#pstatus").textContent=T("loadErr");return}
  showPage(pageOf(s,a,P.IDX),{s,a});
}

/* ---------- settings: offline page pack download ---------- */
export async function pagesSavedCount(){
  if(!globalThis.caches)return 0;
  const c=await caches.open(CACHE).catch(()=>null);if(!c)return 0;
  return (await c.keys()).filter(r=>/hafs\/packs\/\d+\.pgz/.test(r.url)).length;
}
export async function deleteSavedPages(){if(globalThis.caches)await caches.delete(CACHE).catch(()=>{})}
export async function downloadAllPages(progress,ctl){
  await manifest();
  let done=await pagesSavedCount(),fail=0;
  for(let n=1;n<=604;n++){
    if(ctl&&ctl.stop)break;
    const name=String(n).padStart(3,"0");
    const c=await caches.open(CACHE).catch(()=>null);
    if(c&&await c.match("hafs/packs/"+name+".pgz")){progress&&progress(done,604,fail);continue}
    try{const t=await officialPage(n);await t.destroy();done++}
    catch(e){fail++}
    progress&&progress(done,604,fail);
  }
  return{done,fail,total:604};
}
