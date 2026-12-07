// audio.js - streaming player for per-ayah and per-word recitation (online).
// Ayah CDN: cdn.islamic.network (Alafasy 128kbps). Word CDN: audio.qurancdn.com wbw.
import{T}from"./i18n.js";
import{toast}from"./ui.js";
const AYAH=i=>`https://cdn.islamic.network/quran/audio/128/ar.alafasy/${i}.mp3`;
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
  A.src=u[0];A.play().then(ui).catch(()=>{toast(T("offlineAudio"));audioStop()});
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
