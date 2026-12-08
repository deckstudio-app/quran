// ui.js - shared tiny UI helpers (sheet, toast, escaping, arabic numerals, normalize).
export const $=s=>document.querySelector(s);
export const nf=new Intl.NumberFormat("ar-EG");
export const nfEn=new Intl.NumberFormat("en");
import{LANG,T}from"./i18n.js";
export const ar=n=>(LANG==="en"?nfEn.format(n):nf.format(n));
export function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
export function norm(s){return s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u200c-\u200f\u06E9\u06DE]/g,"").replace(/[ٱأإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/ء/g,"")}
export function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),2000)}
let sheetPushed=false;
export function openSheet(h){
  const sh=$("#sheet"),bg=$("#bg");
  sh.innerHTML=`<div class="grab" id="sgrab"></div><button class="x" id="sclose" aria-label="${T("close")}" title="${T("close")}">✕</button>`+h;
  bg.style.display="block";bg.onclick=closeSheet;
  $("#sclose").onclick=closeSheet;
  wireGrab(sh);
  if(!sheetPushed){try{history.pushState({qsheet:1},document.title);sheetPushed=true}catch(e){}}
  requestAnimationFrame(()=>sh.classList.add("open"));
}
export function closeSheet(){
  const sh=$("#sheet");sh.classList.remove("open");sh.style.transform="";sh.style.transition="";
  $("#bg").style.display="none";
  document.querySelectorAll(".w.on").forEach(x=>x.classList.remove("on"));
  if(sheetPushed){sheetPushed=false;try{if(history.state&&history.state.qsheet)history.back()}catch(e){}}
}
/* swipe down on the grab handle to dismiss */
function wireGrab(sh){
  const g=$("#sgrab");if(!g)return;
  let y0=0,dy=0,drag=false;
  const start=y=>{drag=true;y0=y;dy=0;sh.style.transition="none"};
  const move=y=>{if(!drag)return;dy=Math.max(0,y-y0);sh.style.transform=dy?`translateY(${dy}px)`:""};
  const end=()=>{if(!drag)return;drag=false;sh.style.transition="";if(dy>70)closeSheet();else sh.style.transform="";dy=0};
  g.addEventListener("touchstart",e=>start(e.touches[0].clientY),{passive:true});
  g.addEventListener("touchmove",e=>move(e.touches[0].clientY),{passive:true});
  g.addEventListener("touchend",end);
  g.addEventListener("mousedown",e=>{start(e.clientY);const mm=ev=>move(ev.clientY),mu=()=>{end();removeEventListener("mousemove",mm);removeEventListener("mouseup",mu)};addEventListener("mousemove",mm);addEventListener("mouseup",mu)});
}
/* hardware/browser back closes an open sheet instead of leaving the page */
if(!window.__qsheetPop){window.__qsheetPop=1;window.addEventListener("popstate",()=>{const sh=$("#sheet");if(sh&&sh.classList.contains("open"))closeSheet()})}
export function debounce(f,ms){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}}
export function copy(t){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast("✓"),()=>{const x=document.createElement("textarea");x.value=t;document.body.appendChild(x);x.select();try{document.execCommand("copy");toast("✓")}catch(e){}x.remove()})}
