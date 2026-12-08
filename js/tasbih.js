// tasbih.js - tap-to-count dhikr counter. Counts and settings persist locally.
import{S}from"./state.js";
import{T}from"./i18n.js";
import{$,ar,esc,toast}from"./ui.js";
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
function tb(){return Object.assign({ph:0,c:{},target:33,vib:true,total:0},store.get("tasbih",{}))}
function save(t){store.set("tasbih",t)}
export function viewTasbih(){
  $("#title").textContent=T("tasbih");
  const main=$("#main");
  const t=tb();
  const en=S.lang==="en";
  const draw=()=>{
    const c=t.c[t.ph]||0;
    const tgt=t.target;
    main.innerHTML=`<div class="pad">
<div class="chips" id="phs">`+PHRASES.map((p,i)=>`<button data-i="${i}" class="${i===t.ph?"on":""}">${esc(p)}</button>`).join("")+`</div>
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
    main.querySelectorAll("#phs button").forEach(b=>b.onclick=()=>{t.ph=+b.dataset.i;save(t);draw()});
    main.querySelectorAll("#tgts button").forEach(b=>b.onclick=()=>{t.target=+b.dataset.t;save(t);draw()});
    $("#rst").onclick=()=>{t.total-=(t.c[t.ph]||0);t.c[t.ph]=0;save(t);draw()};
    $("#vib").onclick=()=>{t.vib=!t.vib;save(t);draw()};
    const big=$("#big");
    big.onclick=()=>{
      t.c[t.ph]=(t.c[t.ph]||0)+1;t.total++;
      const nc=t.c[t.ph];
      if(t.vib&&navigator.vibrate)navigator.vibrate(t.target&&nc===t.target?[0,90,70,90]:15);
      if(t.target&&nc===t.target)toast(T("targetDone")+" · "+ar(nc));
      save(t);
      big.querySelector(".n").textContent=ar(nc);
      const p=big.querySelector(".p");if(t.target)p.textContent=`${en?"of":"من"} ${ar(t.target)}`;
    };
  };
  draw();
  main.scrollTop=0;
}
