// db.js - storage layer.
// IndexedDB holds user progress data (bookmarks, khatma read-set, hifz records).
// localStorage keeps small sync settings (theme, language, last position).
const LSP="quran.";
export const store={
  get(k,d){try{const v=localStorage.getItem(LSP+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(LSP+k,JSON.stringify(v))}catch(e){}}
};
let dbp=null;
function db(){
  if(dbp)return dbp;
  dbp=new Promise((res,rej)=>{
    const r=indexedDB.open("mushaf-almuin",2);
    r.onupgradeneeded=()=>{
      const d=r.result;
      const mk=(n,o)=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,o)};
      mk("bm",{keyPath:"k"});        // k="s:a"
      mk("khatma",{keyPath:"s"});    // {s, bits:string base64 bitmap of read ayahs}
      mk("hifz",{keyPath:"k"});      // k="s:a" {k,ivl,due,reps,added}
      mk("meta",{keyPath:"k"});      // misc: khatma start, etc
      mk("notes",{keyPath:"k"});     // Q2.5: k="s:a" {k,text,ts} personal verse notes (local only)
    };
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
  });
  return dbp;
}
function tx(st,mode){return db().then(d=>d.transaction(st,mode).objectStore(st))}
export async function idbGet(st,k){const s=await tx(st,"readonly");return new Promise((res,rej)=>{const r=s.get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
export async function idbPut(st,v){const s=await tx(st,"readwrite");return new Promise((res,rej)=>{const r=s.put(v);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
export async function idbDel(st,k){const s=await tx(st,"readwrite");return new Promise((res,rej)=>{const r=s.delete(k);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
export async function idbAll(st){const s=await tx(st,"readonly");return new Promise((res,rej)=>{const r=s.getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error)})}
// reading-day streak (local only)
const dkey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
export function markReadDay(){
  const k=dkey(new Date()),arr=store.get("readdays",[]);
  if(arr[arr.length-1]!==k){arr.push(k);if(arr.length>400)arr.splice(0,arr.length-400);store.set("readdays",arr)}
}
export function readStreak(){
  const arr=store.get("readdays",[]);if(!arr.length)return 0;
  const set=new Set(arr);let n=0;const d=new Date();
  if(!set.has(dkey(d)))d.setDate(d.getDate()-1);
  while(set.has(dkey(d))){n++;d.setDate(d.getDate()-1)}
  return n;
}
// bitmap helpers: bits stored as base64 of a Uint8Array, bit a-1 = ayah a
export function bitsNew(n){return new Uint8Array(Math.ceil(n/8))}
export function bitsGet(b,i){return (b[i>>3]>>(i&7))&1}
export function bitsSet(b,i){b[i>>3]|=(1<<(i&7))}
export function bitsCount(b){let c=0;for(const x of b){let v=x;while(v){c+=v&1;v>>=1}}return c}
export function b2s(b){let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}
export function s2b(s,n){const str=atob(s||"");const b=bitsNew(n);for(let i=0;i<str.length&&i<b.length;i++)b[i]=str.charCodeAt(i);return b}
// one-time migration of Q1 localStorage bookmarks into IndexedDB
export async function migrate(){
  if(store.get("migrated",false))return;
  const old=store.get("bm",[]);
  for(const k of old)await idbPut("bm",{k});
  store.set("migrated",true);
}
