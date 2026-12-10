// tasbih.js - tap-to-count dhikr counter. Counts and settings persist locally.
// Q2.9: any dhikr from the full athkar collection can be picked and counted here,
// with its written repeat count as the target (1 of 3, 2 of 3, ...).
import{S,jget}from"./state.js";
import{T}from"./i18n.js";
import{$,ar,esc,norm,toast}from"./ui.js";
import{store}from"./db.js";
const PHRASES=[
 "سُبْحَانَ الله",
 "الْحَمْدُ لِلَّه",
 "اللهُ أَكْبَر",
 "لَا إِلَهَ إِلَّا الله",
 "سُبْحَانَ اللهِ وَبِحَمْدِه",
 "أَسْتَغْفِرُ الله",
 "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِالله",
 "اللَّهُمَّ صَلِّ عَلَى مُحَمَّد"
];
const TARGETS=[33,100,1000,0]; // 0 = open-ended
function tb(){return Object.assign({ph:0,c:{},target:33,vib:true,total:0,custom:null},store.get("tasbih",{}))}
function save(t){store.set("tasbih",t)}
let AZ=null; // flattened athkar: [{cat,text,n}] loaded on first use
async function loadAz(){
  if(AZ)return AZ;
  const cats=await jget("adhkar.json");AZ=[];
  for(const c of cats)for(const it of c[2])AZ.push({cat:c[1],text:it[0],n:Math.max(1,it[1]||1)});
  return AZ;
}
export function viewTasbih(){
  $("#title").textContent=T("tasbih");
  const main=$("#main");
  const t=tb();
  const en=S.lang==="en";
  const draw=()=>{
    const customActive=t.ph===-1&&t.custom;
    const key=customActive?"x":t.ph;
    const c=t.c[key]||0;
    const tgt=customActive?(t.custom.tg||0):t.target;
    main.innerHTML=`<div class="pad">
<div class="chips" id="phs">`+PHRASES.map((p,i)=>`<button data-i="${i}" class="${!customActive&&i===t.ph?"on":""}">${esc(p)}</button>`).join("")+
(t.custom?`<button data-i="-1" class="${customActive?"on":""}" style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.custom.p.slice(0,40))}</button>`:"")+
`<button id="pickaz" title="${T("pickAzkar")}">＋ ${T("pickAzkar")}</button></div>
<div id="azpick" style="display:none"><input type="search" id="azq" placeholder="${T("searchDhikrPh")}" autocomplete="off" style="width:100%;box-sizing:border-box;margin:6px 0"><div id="azl"></div></div>
<div class="card" style="text-align:center">
<div class="muted">${en?"Target":"الهدف"}</div>
<div class="chips" style="justify-content:center" id="tgts">`+TARGETS.map(x=>`<button data-t="${x}" class="${x===tgt?"on":""}">${x?ar(x):(en?"∞ open":"∞ مفتوح")}</button>`).join("")+`</div>
<button class="tasbig" id="big"><span class="n">${ar(c)}</span><span class="p">${tgt?`${en?"of":"من"} ${ar(tgt)}`:(en?"tap to count":"اضغط للعد")}</span></button>
<div class="muted" style="margin-bottom:8px">${en?"Total all dhikr":"المجموع الكلي"}: <b>${ar(t.total)}</b></div>
<div class="btns" style="justify-content:center">
<button class="btn sm ghost" id="rst">${en?"Reset":"تصفير"}</button>
<button class="btn sm ghost" id="vib">${en?"Vibration":"الاهتزاز"}: ${t.vib?(en?"on":"يعمل"):(en?"off":"متوقف")}</button>
</div></div>
<div class="muted" style="line-height:1.8">${en?"Counts are saved on this device only. The counter keeps going after the target.":"العدّاد محفوظ على هذا الجهاز فقط. العدّ يستمر بعد بلوغ الهدف."}</div>
</div>`;
    main.querySelectorAll("#phs button[data-i]").forEach(b=>b.onclick=()=>{t.ph=+b.dataset.i;save(t);draw()});
    main.querySelectorAll("#tgts button").forEach(b=>b.onclick=()=>{const x=+b.dataset.t;if(customActive)t.custom.tg=x;else t.target=x;save(t);draw()});
    $("#rst").onclick=()=>{t.total-=(t.c[key]||0);t.c[key]=0;save(t);draw()};
    $("#vib").onclick=()=>{t.vib=!t.vib;save(t);draw()};
    const big=$("#big");
    big.onclick=()=>{
      t.c[key]=(t.c[key]||0)+1;t.total++;
      const nc=t.c[key];
      if(t.vib&&navigator.vibrate)navigator.vibrate(tgt&&nc===tgt?[0,90,70,90]:15);
      if(tgt&&nc===tgt)toast(T("targetDone")+" · "+ar(nc));
      save(t);
      big.querySelector(".n").textContent=ar(nc);
      const p=big.querySelector(".p");if(tgt)p.textContent=`${en?"of":"من"} ${ar(tgt)}`;
    };
    // athkar picker
    const panel=$("#azpick");
    $("#pickaz").onclick=async()=>{
      panel.style.display=panel.style.display==="none"?"":"none";
      if(panel.style.display===""){await loadAz();drawList($("#azq").value);$("#azq").focus()}
    };
    const drawList=q=>{
      const n=norm((q||"").trim());
      const hits=AZ.filter(d=>!n||norm(d.text).includes(n)||norm(d.cat).includes(n)).slice(0,60);
      $("#azl").innerHTML=hits.map(d=>`<div class="row" data-p="${encodeURIComponent(d.text)}" data-n="${d.n}"><div class="t"><b style="font-family:inherit;font-size:15px;line-height:1.7">${esc(d.text.length>110?d.text.slice(0,110)+"…":d.text)}</b><small>${esc(d.cat)} · ${T("repCount")}: ${ar(d.n)}</small></div></div>`).join("")||`<div class="empty">${T("noResult")}</div>`;
      $("#azl").querySelectorAll(".row").forEach(r=>r.onclick=()=>{
        t.custom={p:decodeURIComponent(r.dataset.p),tg:+r.dataset.n>1?+r.dataset.n:0};
        t.ph=-1;t.c.x=0;save(t);draw();
        toast(T("dhikrPicked"));
      });
    };
    $("#azq").oninput=e=>drawList(e.target.value);
  };
  draw();
  main.scrollTop=0;
}
