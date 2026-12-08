// backup.js - Q2.7: full export / restore of all user data as one JSON file.
// Covers IndexedDB stores (bookmarks, khatma, hifz, meta, notes) and every "quran." localStorage key
// (settings, last position, reading days, reminders, adhan settings...). Offline audio caches are not included.
import{store,idbAll,idbPut,idbDel}from"./db.js";
import{VERSION}from"./state.js";
import{T}from"./i18n.js";
import{$,toast,openSheet,closeSheet}from"./ui.js";
const STORES={bm:"k",khatma:"s",hifz:"k",meta:"k",notes:"k"};
const LSP="quran.",SKIP=new Set(["quran.lastBackup","quran.bkSnooze"]);
const APP="mushaf-almuin";
export async function collect(){
  const idb={};for(const s of Object.keys(STORES))idb[s]=await idbAll(s);
  const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(LSP)&&!SKIP.has(k))ls[k]=localStorage.getItem(k)}
  return{app:APP,format:1,version:VERSION,exported:new Date().toISOString(),idb,ls};
}
export function validate(o){
  if(!o||typeof o!=="object"||o.app!==APP||o.format!==1)throw new Error("not a Mushaf Almuin backup");
  if(!o.idb||typeof o.idb!=="object"||!o.ls||typeof o.ls!=="object")throw new Error("backup is incomplete");
  for(const s of Object.keys(STORES)){const a=o.idb[s];if(!Array.isArray(a))throw new Error("missing "+s);for(const r of a)if(!r||r[STORES[s]]==null)throw new Error("bad record in "+s)}
  for(const [k,v] of Object.entries(o.ls))if(!k.startsWith(LSP)||typeof v!=="string")throw new Error("bad setting "+k);
  return true;
}
export async function counts(){
  const d=await collect();
  return{bm:d.idb.bm.length,khatma:d.idb.khatma.length,hifz:d.idb.hifz.length,notes:d.idb.notes.length};
}
export async function hasData(){const c=await counts();return c.bm+c.khatma+c.hifz+c.notes>0}
export async function applyBackup(o){
  validate(o);
  for(const s of Object.keys(STORES)){
    for(const r of await idbAll(s))await idbDel(s,r[STORES[s]]);
    for(const r of o.idb[s])await idbPut(s,r);
  }
  const old=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(LSP)&&!SKIP.has(k))old.push(k)}
  old.forEach(k=>localStorage.removeItem(k));
  for(const [k,v] of Object.entries(o.ls))localStorage.setItem(k,v);
}
const isNat=()=>!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
export async function exportBackup(){
  const data=await collect();const txt=JSON.stringify(data);
  const name=`mushaf-almuin-backup-${data.exported.slice(0,10)}.json`;
  let done=false;
  if(isNat()&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Share&&window.Capacitor.Plugins.Filesystem){
    try{
      const w=await window.Capacitor.Plugins.Filesystem.writeFile({path:name,data:txt,directory:"CACHE",encoding:"utf8"});
      await window.Capacitor.Plugins.Share.share({title:name,url:w.uri,dialogTitle:T("bkExport")});
      done=true;
    }catch(e){if(e&&/cancel/i.test(String(e.message||e)))return false}
  }
  if(!done){
    const u=URL.createObjectURL(new Blob([txt],{type:"application/json"}));
    const l=document.createElement("a");l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
  }
  store.set("lastBackup",Date.now());
  toast(T("bkDone"));
  return true;
}
export function pickAndRestore(){
  const inp=document.createElement("input");inp.type="file";inp.accept=".json,application/json";
  inp.onchange=async()=>{
    const f=inp.files&&inp.files[0];if(!f)return;
    let o;try{o=JSON.parse(await f.text());validate(o)}catch(e){toast(T("bkBad"));return}
    const n=["bm","khatma","hifz","notes"].map(s=>o.idb[s].length);
    if(!confirm(T("bkConfirm")+"\n\n"+T("bkBm")+": "+n[0]+" | "+T("bkKh")+": "+n[1]+" | "+T("bkHf")+": "+n[2]+" | "+T("bkNt")+": "+n[3]))return;
    try{await applyBackup(o);store.set("lastBackup",Date.now());toast(T("bkRestored"));setTimeout(()=>location.reload(),900)}catch(e){toast(T("bkBad"))}
  };
  inp.click();
}
export function settingsBlock(){
  const lb=store.get("lastBackup",0);
  const when=lb?new Date(lb).toLocaleDateString():T("bkNever");
  return `<label>${T("bkT")}</label><div class="card"><div class="muted" style="line-height:1.8">${T("bkHint")}</div><div style="margin:8px 0;font-size:14px">${T("bkLast")}: <b>${when}</b></div><div class="btns"><button class="btn" id="bkx">${T("bkExport")}</button><button class="btn ghost" id="bkr">${T("bkRestore")}</button></div></div>`;
}
export function bindSettings(){const x=$("#bkx"),r=$("#bkr");if(x)x.onclick=exportBackup;if(r)r.onclick=pickAndRestore}
// home banner: shown when there is data and no backup in the last 7 days; "later" snoozes for 3 days
export async function bannerHtml(){
  try{
    const now=Date.now(),lb=store.get("lastBackup",0),sn=store.get("bkSnooze",0);
    if(now-lb<7*864e5||now<sn)return"";
    if(!(await hasData()))return"";
    return `<div class="card" id="bkban" style="border:1px solid var(--accent)"><b>${T("bkBanT")}</b><div class="muted" style="margin:6px 0;line-height:1.7">${T("bkBanB")}</div><div class="btns"><button class="btn sm" id="bkbx">${T("bkExport")}</button><button class="btn sm ghost" id="bkbl">${T("bkLater")}</button></div></div>`;
  }catch(e){return""}
}
export function bindBanner(root){
  const x=root.querySelector("#bkbx"),l=root.querySelector("#bkbl");
  if(x)x.onclick=async()=>{if(await exportBackup()){const b=root.querySelector("#bkban");if(b)b.remove()}};
  if(l)l.onclick=()=>{store.set("bkSnooze",Date.now()+3*864e5);const b=root.querySelector("#bkban");if(b)b.remove()};
}
