// audio.js - streaming player: per-ayah Quran recitation, per-word audio,
// and adhkar playback (per-dhikr MP3, full-set recordings, or device TTS).
// Queue items: [url, label, repeats] - url "tts:<text>" speaks via the device voice.
import{T}from"./i18n.js";
import{toast}from"./ui.js";
import{S,META,RECS}from"./state.js";
const p3=n=>String(n).padStart(3,"0");
function sa(gn){let acc=0;for(let i=0;i<META.length;i++){if(gn<=acc+META[i][3])return[i+1,gn-acc];acc+=META[i][3]}return[114,6]}
export const ayahUrl=(s,a,rec)=>`https://everyayah.com/data/${(RECS[rec||S.rec]||RECS.alafasy)[0]}/${p3(s)}${p3(a)}.mp3`;
const AYAH=gn=>{const[s,a]=sa(gn);return ayahUrl(s,a)};
// adhkar per-dhikr audio: Hisn al-Muslim read by Hamad Al-Durayhim.
// Q2.9: bundled inside the app/site (adhkar-audio/*.ogg) - plays offline, no download ever needed.
export const azUrl=fn=>`adhkar-audio/${fn}.ogg`;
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
export async function saveCatOffline(fns,onp){
  const c=await caches.open(AUDIO_CACHE);let ok=0;
  for(const fn of fns){const u=azUrl(fn);
    if(!(await c.match(u))){try{const r=await fetch(u,{mode:"cors"});if(!r.ok)throw 0;await c.put(u,r)}catch(e){return{ok,n:fns.length,fail:true}}}
    ok++;onp&&onp(ok,fns.length)}
  return{ok,n:fns.length}
}
export async function catSaved(fns){const c=await caches.open(AUDIO_CACHE);let k=0;for(const fn of fns)if(await c.match(azUrl(fn)))k++;return[k,fns.length]}
/* ---------- full Quran offline, per reciter (Q2.6) ---------- */
export const TOTAL_AYAHS=6236;
export function recFolder(rec){return (RECS[rec]||RECS.alafasy)[0]}
export async function recSavedCount(rec){
  const c=await caches.open(AUDIO_CACHE),f="/data/"+recFolder(rec)+"/";let n=0;
  for(const r of await c.keys()){if(r.url.includes(f))n++}
  return n;
}
export async function recDelete(rec){
  const c=await caches.open(AUDIO_CACHE),f="/data/"+recFolder(rec)+"/";let n=0;
  for(const r of await c.keys()){if(r.url.includes(f)){await c.delete(r);n++}}
  return n;
}
// estimate: average size of 14 sampled ayahs across the Quran x 6236 (HEAD requests; Content-Length is CORS-safelisted)
export async function estimateRecBytes(rec){
  const N=48,picks=[];for(let i=0;i<N;i++)picks.push(1+Math.floor((i+0.5)*TOTAL_AYAHS/N));
  const sizes=await Promise.all(picks.map(async gn=>{try{const[s,a]=sa(gn);const r=await fetch(ayahUrl(s,a,rec),{method:"HEAD"});return +r.headers.get("content-length")||0}catch(e){return 0}}));
  const ok=sizes.filter(x=>x>0);
  return ok.length>=10?Math.round(ok.reduce((a,b)=>a+b,0)/ok.length*TOTAL_AYAHS):0;
}
export async function storageInfo(){
  try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();return{usage:e.usage||0,quota:e.quota||0}}}catch(e){}
  return{usage:0,quota:0};
}
// ctl={stop:false}; resumes by skipping what is already cached; 3 parallel downloads, 3 tries each.
export async function downloadWholeQuran(rec,onp,ctl){
  const c=await caches.open(AUDIO_CACHE);
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  let wl=null;try{if(navigator.wakeLock)wl=await navigator.wakeLock.request("screen")}catch(e){}
  const todo=[];let done=0,bytes=0,fail=0;
  for(let gn=1;gn<=TOTAL_AYAHS;gn++){const[s,a]=sa(gn);const u=ayahUrl(s,a,rec);if(await c.match(u))done++;else todo.push(u)}
  onp&&onp(done,TOTAL_AYAHS,bytes,fail);
  let i=0;
  async function worker(){
    while(!ctl.stop){
      const u=todo[i++];if(!u)return;
      let ok=false;
      for(let t=0;t<3&&!ctl.stop&&!ok;t++){
        try{const r=await fetch(u,{mode:"cors"});if(!r.ok)throw new Error("http "+r.status);const b=await r.clone().blob();bytes+=b.size;await c.put(u,r);ok=true}
        catch(e){if(e&&/quota/i.test(String(e.name+e.message))){ctl.quota=true;ctl.stop=true;return}await new Promise(r=>setTimeout(r,600*(t+1)))}
      }
      if(ok)done++;else if(!ctl.stop)fail++;
      onp&&onp(done,TOTAL_AYAHS,bytes,fail);
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  try{wl&&wl.release()}catch(e){}
  return{done,fail,total:TOTAL_AYAHS,stopped:!!ctl.stop,quota:!!ctl.quota};
}
const WORD=(s,a,w)=>`https://audio.qurancdn.com/wbw/${String(s).padStart(3,"0")}_${String(a).padStart(3,"0")}_${String(w).padStart(3,"0")}.mp3`;
/* ---------- queue engine ---------- */
let A=null,queue=[],idx=0,repLeft=1,label="",onprog=null,ttsU=null;
let rate=1,sleepEnd=0;
const RATES=[1,1.25,1.5,0.75];
function bar(){return document.getElementById("pbar")}
function ui(){
  const b=bar();if(!b)return;
  b.classList.add("on");
  document.getElementById("pinf").textContent=label;
  const playing=(A&&!A.paused)||(ttsU&&window.speechSynthesis&&speechSynthesis.speaking&&!speechSynthesis.paused);
  document.getElementById("pbtn").textContent=playing?"⏸":"▶";
  const multi=queue.length>1;
  const pv=document.getElementById("pprev"),nx=document.getElementById("pnext");
  if(pv)pv.style.display=multi?"":"none";
  if(nx)nx.style.display=multi?"":"none";
}
function stopBar(){const b=bar();if(b)b.classList.remove("on")}
function stopTts(){if(window.speechSynthesis){speechSynthesis.cancel()}ttsU=null}
export function audioStop(){if(A){A.pause();A=null}stopTts();queue=[];idx=0;repLeft=1;sleepEnd=0;if(onprog)onprog(-1);onprog=null;stopBar();updSleepBtn()}
function updSleepBtn(){const b=document.getElementById("psleep");if(!b)return;b.textContent=sleepEnd?("⏲"+Math.max(1,Math.ceil((sleepEnd-Date.now())/60000))):"⏲"}
setInterval(()=>{if(sleepEnd&&Date.now()>=sleepEnd){sleepEnd=0;audioStop();toast(T("timerDone"))}updSleepBtn()},5000);
function cur(){return queue[idx]}
function setLabel(){
  const it=cur();if(!it)return;
  label=it[1]+(it[2]>1?` · ×${it[2]-repLeft+1}/${it[2]}`:"");
}
function playCurrent(){
  const it=cur();if(!it){audioStop();return}
  setLabel();
  if(onprog)onprog(idx);
  if(it[0].startsWith("tts:")){
    if(A){A.pause();A=null}
    stopTts();
    const u=new SpeechSynthesisUtterance(it[0].slice(4));u.lang="ar-SA";u.rate=.95*rate;ttsU=u;
    u.onend=()=>{if(ttsU===u)advance()};
    u.onerror=()=>{if(ttsU===u)advance()};
    speechSynthesis.speak(u);ui();return;
  }
  stopTts();
  if(!A)A=new Audio();
  A.playbackRate=rate;
  srcFor(it[0]).then(src=>{if(!A||it!==cur())return;if(A._obj){URL.revokeObjectURL(A._obj);A._obj=null}if(src.startsWith("blob:"))A._obj=src;A.src=src;return A.play().then(ui)}).catch(()=>{toast(T("offlineAudio"));audioStop()});
  ui();
}
function advance(){
  if(repLeft>1){repLeft--;playCurrent();return}
  idx++;
  if(idx>=queue.length){audioStop();return}
  repLeft=cur()[2]||1;playCurrent();
}
function back(){
  if(repLeft!==(cur()[2]||1)){repLeft=cur()[2]||1;playCurrent();return}
  if(idx>0)idx--;
  repLeft=cur()[2]||1;playCurrent();
}
function skip(){
  idx++;
  if(idx>=queue.length){audioStop();return}
  repLeft=cur()[2]||1;playCurrent();
}
function startQueue(list,cb){audioStop();queue=list;idx=0;repLeft=list[0]?list[0][2]||1:1;onprog=cb||null;playCurrent()}
export function playAyah(gn,text,r=0){startQueue([[AYAH(gn),text,(r||0)+1]])}
export function playRange(list){startQueue(list.map(x=>[x[0],x[1],1]))}
export function playAdhkar(items,cb){startQueue(items,cb)}
export function playWord(s,a,w){
  const x=new Audio(WORD(s,a,w));x.play().catch(()=>toast(T("offlineAudio")));
}
export function queueInfo(){return{len:queue.length,idx}}
document.addEventListener("DOMContentLoaded",()=>{
  const pb=document.getElementById("pbtn"),ps=document.getElementById("pstop"),pv=document.getElementById("pprev"),nx=document.getElementById("pnext");
  if(pb)pb.onclick=()=>{
    if(ttsU&&window.speechSynthesis){if(speechSynthesis.paused)speechSynthesis.resume();else speechSynthesis.pause();ui();return}
    if(!A)return;if(A.paused)A.play();else A.pause();ui()};
  if(ps)ps.onclick=audioStop;
  if(pv)pv.onclick=()=>{if(queue.length)back()};
  if(nx)nx.onclick=()=>{if(queue.length)skip()};
  const sp=document.getElementById("pspeed");
  if(sp)sp.onclick=()=>{const i=(RATES.indexOf(rate)+1)%RATES.length;rate=RATES[i];sp.textContent=rate+"×";if(A)A.playbackRate=rate;toast(T("speedT")+": "+rate+"×")};
  const sl=document.getElementById("psleep");
  if(sl)sl.onclick=()=>{const opts=[0,10,20,30,60];const curMin=sleepEnd?Math.ceil((sleepEnd-Date.now())/60000):0;let nxt=opts.find(o=>o>curMin);if(nxt===undefined)nxt=0;sleepEnd=nxt?Date.now()+nxt*60000:0;toast(nxt?T("sleepSet")+": "+nxt+" "+T("minutes"):T("sleepOff"));updSleepBtn()};
});
setInterval(()=>{if(A&&!A._w){A._w=1;A.addEventListener("ended",()=>advance())}},500);
export function isPlaying(){return !!((A&&!A.paused)||ttsU)}
