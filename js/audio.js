// audio.js - streaming player for per-ayah and per-word recitation (online).
// Ayah CDN: cdn.islamic.network (Alafasy 128kbps). Word CDN: audio.qurancdn.com wbw.
import{T}from"./i18n.js";
import{toast}from"./ui.js";
import{S,META,RECS}from"./state.js";
const p3=n=>String(n).padStart(3,"0");
function sa(gn){let acc=0;for(let i=0;i<META.length;i++){if(gn<=acc+META[i][3])return[i+1,gn-acc];acc+=META[i][3]}return[114,6]}
export const ayahUrl=(s,a,rec)=>`https://everyayah.com/data/${(RECS[rec||S.rec]||RECS.alafasy)[0]}/${p3(s)}${p3(a)}.mp3`;
const AYAH=gn=>{const[s,a]=sa(gn);return ayahUrl(s,a)};
export const AUDIO_CACHE="quran-audio";
async function srcFor(u){try{const c=await caches.open(AUDIO_CACHE);const h=await c.match(u);if(h&&h.ok&&h.type!=="opaque"){return URL.createObjectURL(await h.blob())}}catch(e){}return u}
export async function saveSurahOffline(s,rec,onp){
  const c=await caches.open(AUDIO_CACHE),n=META[s-1][3];let ok=0;
  for(let a=1;a<=n;a++){const u=ayahUrl(s,a,rec);
    if(!(await c.match(u))){try{const r=await fetch(u,{mode:"cors"});if(!r.ok)throw 0;await c.put(u,r)}catch(e){return{ok,n,fail:true}}}
    ok++;onp&&onp(ok,n)}
  return{ok,n}
}
export async function surahSaved(s,rec){const c=await caches.open(AUDIO_CACHE),n=META[s-1][3];let k=0;for(let a=1;a<=n;a++)if(await c.match(ayahUrl(s,a,rec)))k++;return[k,n]}
const WORD=(s,a,w)=>`https://audio.qurancdn.com/wbw/${String(s).padStart(3,"0")}_${String(a).padStart(3,"0")}_${String(w).padStart(3,"0")}.mp3`;
let A=null,queue=[],idx=0,repeat=0,label="";
function bar(){return document.getElementById("pbar")}
function ui(){
  const b=bar();if(!b)return;
  b.classList.add("on");
  document.getElementById("pinf").textContent=label;
  document.getElementById("pbtn").textContent=(A&&!A.paused)?"⏸":"▶";
}
function stopBar(){const b=bar();if(b)b.classList.remove("on")}
export function audioStop(){if(A){A.pause();A=null}queue=[];repeat=0;stopBar()}
function next(){
  if(idx>=queue.length){if(repeat>0&&queue.length===1){repeat--;idx=0}else{audioStop();return}}
  const u=queue[idx++];label=u[1];
  if(!A)A=new Audio();
  srcFor(u[0]).then(src=>{if(!A||u!==queue[idx-1])return;if(A._obj){URL.revokeObjectURL(A._obj);A._obj=null}if(src.startsWith("blob:"))A._obj=src;A.src=src;return A.play().then(ui)}).catch(()=>{toast(T("offlineAudio"));audioStop()});
  ui();
}
export function playAyah(gn,text,r=0){stopSheetOnly();queue=[[AYAH(gn),text]];idx=0;repeat=r;next()}
export function playRange(list,r=0){stopSheetOnly();queue=list;idx=0;repeat=r;next()}
export function playWord(s,a,w){
  const x=new Audio(WORD(s,a,w));x.play().catch(()=>toast(T("offlineAudio")));
}
function stopSheetOnly(){/* keep sheet open; just (re)start queue */}
document.addEventListener("DOMContentLoaded",()=>{
  const pb=document.getElementById("pbtn"),ps=document.getElementById("pstop");
  if(pb)pb.onclick=()=>{if(!A)return;if(A.paused)A.play();else A.pause();ui()};
  if(ps)ps.onclick=audioStop;
});
export function audioWireEnded(){if(A&&!A._w){A._w=1;A.addEventListener("ended",next)}}
setInterval(()=>{if(A&&!A._w){A._w=1;A.addEventListener("ended",()=>next())}},500);
export function isPlaying(){return !!(A&&!A.paused)}
