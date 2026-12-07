// ui.js - shared tiny UI helpers (sheet, toast, escaping, arabic numerals, normalize).
export const $=s=>document.querySelector(s);
export const nf=new Intl.NumberFormat("ar-EG");
export const nfEn=new Intl.NumberFormat("en");
import{LANG}from"./i18n.js";
export const ar=n=>(LANG==="en"?nfEn.format(n):nf.format(n));
export function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
export function norm(s){return s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u200c-\u200f\u06E9\u06DE]/g,"").replace(/[ٱأإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/ء/g,"")}
export function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),2000)}
export function openSheet(h){$("#sheet").innerHTML='<div class="grab"></div>'+h;$("#bg").style.display="block";requestAnimationFrame(()=>$("#sheet").classList.add("open"))}
export function closeSheet(){$("#sheet").classList.remove("open");$("#bg").style.display="none";document.querySelectorAll(".w.on").forEach(x=>x.classList.remove("on"))}
export function debounce(f,ms){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}}
export function copy(t){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast("✓"),()=>{const x=document.createElement("textarea");x.value=t;document.body.appendChild(x);x.select();try{document.execCommand("copy");toast("✓")}catch(e){}x.remove()})}
