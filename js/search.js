// search.js - search by text (Q1 behavior) and by meaning (Muyassar + Jalalayn + gharib).
import{Q,META,GR,jget}from"./state.js";
import{T}from"./i18n.js";
import{$,ar,esc,norm,debounce}from"./ui.js";
const main=$("#main");
let IDX=null,MIDX=null;
export function viewSearch(q){
  $("#title").textContent=T("navSearch");
  main.innerHTML=`<div class="pad"><input type="search" id="q" placeholder="${T("searchPh")}" autocomplete="off">
  <div class="seg" style="margin-top:8px"><button data-k="t" class="on">${T("searchText")}</button><button data-k="m">${T("searchMeaning")}</button></div>
  <div class="muted" style="margin:6px 4px">${T("searchHint")}</div><div id="res"></div></div>`;
  const inp=$("#q");inp.value=q;let mode="t";
  main.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{mode=b.dataset.k;main.querySelectorAll(".seg button").forEach(x=>x.classList.toggle("on",x===b));doSearch(inp.value,mode)});
  inp.oninput=debounce(()=>{history.replaceState(null,"","#/search/"+encodeURIComponent(inp.value));doSearch(inp.value,mode)},250);
  if(q)doSearch(q,mode);else inp.focus();
}
function row(s,a,markFn,extra){
  const ws=Q[s-1][a-1];
  return `<div class="ref" data-s="${s}" data-a="${a}"><small class="muted">${META[s-1][1]} · ${ar(a)}</small><div class="q">${ws.map(markFn).join(" ")}</div>${extra||""}</div>`;
}
function wire(res){res.querySelectorAll(".ref,.row[data-s]").forEach(r=>r.onclick=()=>{location.hash=`#/s/${r.dataset.s}/${r.dataset.a}`})}
export async function doSearch(raw,mode){
  const res=$("#res");const v=(raw||"").trim();if(!v){res.innerHTML="";return}
  const mm=v.match(/^(\d{1,3})\s*[:\/\-]\s*(\d{1,3})$/);
  if(mm){const s=+mm[1],a=+mm[2];if(META[s-1]&&a>=1&&a<=META[s-1][3]){res.innerHTML=`<div class="row" data-s="${s}" data-a="${a}"><div class="num">${ar(a)}</div><div class="t"><b>${META[s-1][1]}</b><small>${T("goAyah")}</small></div></div>`;wire(res);return}}
  const n=norm(v);const terms=n.split(/\s+/).filter(Boolean);
  let html="";
  const sm=META.filter(m=>norm(m[1])===n||(n.length>2&&norm(m[1]).startsWith(n)));
  html+=sm.map(m=>`<div class="row" data-s="${m[0]}" data-a="1"><div class="num">${ar(m[0])}</div><div class="t"><b>${m[1]}</b><small>${ar(m[3])} ${T("ayahs")}</small></div></div>`).join("");
  if(mode==="t"){
    if(!IDX){IDX=[];Q.forEach((sv,si)=>sv.forEach((w,ai)=>IDX.push([si+1,ai+1,norm(w.join(" "))])))}
    const hits=IDX.filter(x=>terms.every(t=>x[2].includes(t)));
    const roots=await jget("roots.json");
    if(!doSearch.rn){doSearch.rn={};for(const k in roots)doSearch.rn[norm(k)]=k}
    const rk=doSearch.rn[n.replace(/\s+/g,"")];
    if(rk&&!n.includes(" "))html+=`<div class="card"><b>${T("root")} ${rk}</b> · ${ar(roots[rk].length)} ${T("occInQuran")} <button class="btn sm" id="rt">${T("showRootOcc")}</button></div>`;
    html+=`<div class="muted" style="margin:8px 4px">${hits.length?ar(hits.length)+" "+T("ayahs"):T("noResult")}</div>`;
    html+=hits.slice(0,80).map(([s,a])=>row(s,a,w=>terms.some(t=>norm(w).includes(t))?`<mark>${w}</mark>`:w)).join("");
    res.innerHTML=html;wire(res);
    const rt=$("#rt");if(rt)rt.onclick=async()=>{
      res.innerHTML=`<div class="muted" style="margin:8px 4px">${T("root")} ${rk}</div>`;
      const occ=roots[rk];const seen=new Set();const out=[];
      for(const [s,a,i] of occ){const k=s+":"+a;if(seen.has(k))continue;seen.add(k);out.push([s,a,i])}
      res.innerHTML+=out.slice(0,100).map(([s,a,i])=>row(s,a,(w,j)=>j===i-1?`<mark>${w}</mark>`:w)).join("");wire(res);
    };
  }else{
    // meaning search over Muyassar (g files) + Jalalayn (tj) + gharib pairs (gh)
    if(!MIDX){MIDX=[];for(let i=0;i<GR.length;i++){const[g,tj,gh]=await Promise.all([jget("g"+i+".json"),jget("tj"+i+".json"),jget("gh"+i+".json")]);
      for(const sk in g.t){const s=+sk;g.t[sk].forEach((t,ai)=>{const j=(tj[sk]&&tj[sk][ai])||"";const ghT=((gh[sk]&&gh[sk][ai])||[]).map(p=>p[0]+" "+p[1]).join(" ");MIDX.push([s,ai+1,norm(t+" "+j+" "+ghT)])})}}}
    const hits=MIDX.filter(x=>terms.every(t=>x[2].includes(t)));
    html+=`<div class="muted" style="margin:8px 4px">${hits.length?ar(hits.length)+" "+T("ayahs"):T("noResult")}</div>`;
    html+=hits.slice(0,80).map(([s,a])=>row(s,a,w=>w)).join("");
    res.innerHTML=html;wire(res);
  }
}
