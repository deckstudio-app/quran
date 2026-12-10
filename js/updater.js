// updater.js - Q2.8: careful APK update checks (native only).
// Hard rules:
//  - at most ONE automatic check per app launch, and per 20 hours
//  - a given version is offered at most once automatically
//  - a download starts ONLY after the user confirms, and the offered
//    version is remembered before anything downloads, so the same update
//    can never be offered or downloaded twice by itself.
import{store}from"./db.js";
import{isNative}from"./native.js";
import{VERSION}from"./state.js";

const MANIFEST="https://deckstudio-app.github.io/quran/version.json";
const MIN_AUTO_INTERVAL=20*3600*1000; // 20h between automatic checks
let checked=false; // per-process latch: one auto check per launch

/* pure helpers (exported for tests) */
export function vnum(v){return String(v||"").trim().replace(/^[Qq]/,"").split(".").map(x=>parseInt(x,10)||0)}
export function cmpVer(a,b){const x=vnum(a),y=vnum(b),n=Math.max(x.length,y.length);for(let i=0;i<n;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0?1:-1}return 0}
// is remote newer than cur? and was it already seen?
export function updateState(cur,remote,seen){
  if(!remote||!remote.version||!remote.apk)return"none";
  if(cmpVer(remote.version,cur)<=0)return"none";
  if(seen&&cmpVer(seen,remote.version)>=0)return"seen";
  return"new";
}

export async function checkForUpdate(manual,T,toast){
  if(!isNative())return{status:"web"};
  if(!manual){
    if(checked)return{status:"launch-limited"};
    checked=true;
    const last=+store.get("updAt",0);
    if(Date.now()-last<MIN_AUTO_INTERVAL)return{status:"interval-limited"};
    store.set("updAt",Date.now());
  }
  let remote;
  try{
    const r=await fetch(MANIFEST+"?t="+Date.now(),{cache:"no-store"});
    if(!r.ok)throw 0;
    remote=await r.json();
  }catch(e){
    if(manual&&toast)toast(T("updNetFail"));
    return{status:"net-fail"};
  }
  const seen=store.get("updSeen",null);
  const st=updateState(VERSION,remote,seen);
  if(st==="none"){
    if(manual&&toast)toast(T("updLatest"));
    return{status:"latest"};
  }
  if(st==="seen"&&!manual)return{status:"already-offered",version:remote.version};
  // Remember BEFORE the dialog: whatever happens next (decline, offline,
  // failed download), this version is never auto-offered or downloaded twice.
  store.set("updSeen",remote.version);
  const msg=T("updAvail").replace("%v",remote.version)+"\n\n"+T("bkUpdWarn");
  if(window.confirm(msg)){
    window.open(remote.apk,"_blank");
    return{status:"downloading",version:remote.version};
  }
  return{status:"declined",version:remote.version};
}
