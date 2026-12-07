// hifz.js - hifz dashboard (progress + spaced review) and khatma tracker view.
import{Q,META,JUZ}from"./state.js";
import{T}from"./i18n.js";
import{$,ar,esc,norm}from"./ui.js";
import{idbAll,idbGet,idbPut,s2b,bitsCount,bitsGet}from"./db.js";
import{playAyah}from"./audio.js";
import{gnOf}from"./state.js";
const main=$("#main");
const IVLS=[1,3,7,14,30,60];               // days between reviews, by reps index
function today(){return new Date().toISOString().slice(0,10)}
function addDays(d,n){const x=new Date(d+"T00:00:00");x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)}
export async function viewHifz(tab){
  $("#title").textContent=T("navHifz");
  tab=tab||"hifz";
  main.innerHTML=`<div class="pad"><div class="seg">
  <button data-k="hifz" class="${tab==="hifz"?"on":""}">${T("hifzProgress")}</button>
  <button data-k="rev" class="${tab==="rev"?"on":""}">${T("review")}</button>
  <button data-k="khatma" class="${tab==="khatma"?"on":""}">${T("khatma")}</button></div><div id="hz"></div></div>`;
  main.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>viewHifz(b.dataset.k));
  const box=$("#hz");
  if(tab==="hifz")return hifzHome(box);
  if(tab==="rev")return hifzReview(box);
  return khatmaView(box);
}
async function hifzHome(box){
  const all=await idbAll("hifz");
  if(!all.length){box.innerHTML=`<div class="empty">${T("noHifz")}<br><br><span class="muted">${T("hifzHint")}</span></div>`;return}
  const byS={};all.forEach(x=>{const[s,a]=x.k.split(":").map(Number);byS[s]=(byS[s]||0)+1});
  box.innerHTML=`<div class="card"><b>${T("memorizedOk").replace(/!.*/,"")}</b><div class="muted">${ar(all.length)} ${T("ayahs")}</div><div class="prog" style="margin-top:8px"><i style="width:${(all.length/6236*100).toFixed(1)}%"></i></div></div>`+
  Object.keys(byS).sort((a,b)=>a-b).map(s=>{const m=META[s-1];const c=byS[s];return `<div class="row" data-s="${s}" data-a="1"><div class="num">${ar(+s)}</div><div class="t"><b>${m[1]}</b><small>${ar(c)} / ${ar(m[3])} ${T("ayahs")}</small><div class="prog" style="margin-top:6px"><i style="width:${(c/m[3]*100).toFixed(1)}%"></i></div></div></div>`}).join("");
  box.querySelectorAll(".row").forEach(r=>r.onclick=()=>location.hash=`#/s/${r.dataset.s}/${r.dataset.a}`);
}
async function hifzReview(box){
  const all=await idbAll("hifz");const t=today();
  const due=all.filter(x=>x.due<=t).sort((a,b)=>a.due<b.due?-1:1);
  if(!due.length){box.innerHTML=`<div class="empty">${T("noDue")}</div>`;return}
  box.innerHTML=`<div class="muted" style="margin-bottom:8px">${T("dueToday")}: ${ar(due.length)}</div>`+
  due.slice(0,60).map((x,i)=>{const[s,a]=x.k.split(":").map(Number);
    return `<div class="card" data-k="${x.k}"><div class="q hidq" style="font-size:22px;text-align:center;filter:blur(7px);cursor:pointer">${Q[s-1][a-1].join(" ")}</div>
    <div class="muted" style="text-align:center;margin:4px 0">${META[s-1][1]} ${ar(a)} · ${T("repeat")} ${ar(x.reps)}</div>
    <div class="btns" style="justify-content:center"><button class="btn sm ghost" data-p="${i}">${T("playAyah")}</button><button class="btn sm" data-ok="${i}">${T("remembered")}</button><button class="btn sm warn" data-no="${i}">${T("forgot")}</button></div></div>`}).join("");
  box.querySelectorAll(".hidq").forEach(q=>q.onclick=()=>q.style.filter=q.style.filter?"":"blur(7px)");
  box.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{const x=due[+b.dataset.p];const[s,a]=x.k.split(":").map(Number);playAyah(gnOf(s,a),META[s-1][1]+" "+a)});
  box.querySelectorAll("[data-ok]").forEach(b=>b.onclick=async()=>{const x=due[+b.dataset.ok];x.reps++;x.ivl=IVLS[Math.min(x.reps,IVLS.length-1)];x.due=addDays(today(),x.ivl);await idbPut("hifz",x);b.closest(".card").style.opacity=.35;b.disabled=true});
  box.querySelectorAll("[data-no]").forEach(b=>b.onclick=async()=>{const x=due[+b.dataset.no];x.reps=0;x.ivl=IVLS[0];x.due=addDays(today(),IVLS[0]);await idbPut("hifz",x);b.closest(".card").style.opacity=.35;b.disabled=true});
}
async function khatmaView(box){
  const rows=await idbAll("khatma");
  let total=0;const per={};
  for(const r of rows){const b=s2b(r.bits,META[r.s-1][3]);const c=bitsCount(b);per[r.s]=c;total+=c}
  const pct=(total/6236*100);
  // juz grid: compute % per juz by ayah coverage approximation (read ayahs within juz range)
  const jz=JUZ.map((j,i)=>{const[s,a]=j.split(":").map(Number);const end=i<29?JUZ[i+1].split(":").map(Number):[115,1];
    let cnt=0,tot=0;for(let x=s;x<end[0];x++){tot+=META[x-1][3];cnt+=per[x]||0}tot+=end[1]-a-(end[0]===s?0:0);cnt+=0; // rough: ayahs from a to end of surah s counted fully above; trim edges approximately
    return Math.min(100,tot?Math.round(cnt/tot*100):0)});
  box.innerHTML=`<div class="card"><b>${T("khatma")}</b><div class="muted">${ar(total)} / ${ar(6236)} ${T("ofAyahs")} · ${pct.toFixed(1)}%</div>
  <div class="prog" style="margin-top:8px"><i style="width:${pct.toFixed(1)}%"></i></div>
  ${total>=6236?`<div style="margin-top:8px;color:var(--accent);font-weight:700">${T("khatmaDone")}</div>`:""}
  <div class="btns" style="margin-top:10px"><button class="btn sm ghost warn" id="kr">${T("startKhatma")}</button></div>
  <div class="muted">${T("resetKhatma")}</div></div>
  <b>${T("juz")}</b><div class="jzgrid" style="margin-top:8px">${jz.map((p,i)=>`<div data-j="${i}"><b>${ar(i+1)}</b>${p}%</div>`).join("")}</div>
  <div class="sep"></div><b>${T("surahs")}</b><div style="height:8px"></div>`+
  META.map(m=>{const c=per[m[0]]||0;if(!c)return"";return `<div class="row" data-s="${m[0]}" data-a="1"><div class="num">${ar(m[0])}</div><div class="t"><b>${m[1]}</b><small>${ar(c)} / ${ar(m[3])}</small><div class="prog" style="margin-top:6px"><i style="width:${(c/m[3]*100).toFixed(0)}%"></i></div></div></div>`}).join("");
  $("#kr").onclick=async()=>{for(const r of rows)await idbPut("khatma",{s:r.s,bits:""});khatmaView(box)};
  box.querySelectorAll(".jzgrid div").forEach(d=>d.onclick=()=>{const j=JUZ[+d.dataset.j].split(":").map(Number);location.hash=`#/s/${j[0]}/${j[1]}`});
  box.querySelectorAll(".row").forEach(r=>r.onclick=()=>location.hash=`#/s/${r.dataset.s}/${r.dataset.a}`);
}
