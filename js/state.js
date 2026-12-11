// state.js - app-wide data: quran text, metadata, lazy group chunks, settings.
import{store}from"./db.js";
export const VERSION="Q3.0";
export const THEMES={light:["#fbf8f1","فاتح","Light"],sepia:["#f2e6cc","ورقي","Sepia"],ocean:["#1c5f94","أزرق","Blue"],rose:["#8c2f4a","وردي","Rose"],dark:["#1f2624","داكن","Dark"],black:["#000","أسود","Black"]};
export let S=Object.assign({theme:"light",size:28,lang:"ar",taf:"muy",loc:null,method:"UmmAlQura",rec:"alafasy",qfont:"amiri",azvoice:"hamad",tr:"off",madhab:"shafi",rmode:"print"},store.get("settings",{}));
// translations: Tanzil.net text files converted to per-language JSON (tr/<id>.json = 114 arrays of verses)
export const TRS={
 off:["","",""],
 "en-sahih":["Saheeh International","en","ltr","English"],
 "en-pickthall":["Pickthall","en","ltr","English"],
 "en-yusufali":["Yusuf Ali","en","ltr","English"],
 "fr-hamidullah":["Hamidullah","fr","ltr","Français"],
 "id-kemenag":["Kemenag (Indonesian Ministry of Religious Affairs)","id","ltr","Bahasa Indonesia"],
 "tr-diyanet":["Diyanet İşleri","tr","ltr","Türkçe"],
 "ur-jalandhry":["Fateh Muhammad Jalandhry","ur","rtl","اردو"]
};
export async function loadTr(){if(!S.tr||S.tr==="off"||!TRS[S.tr])return null;return jget("tr/"+S.tr+".json")}
export function trText(s,a){const d=extra["tr/"+S.tr+".json"];return d?d[s-1][a-1]:""}
export function saveS(){store.set("settings",S)}
export let Q=null,META=[],GR=[];
const extra={},gcache={};
export async function jget(f){if(extra[f])return extra[f];const r=await fetch(f);if(!r.ok)throw new Error(f);return extra[f]=await r.json()}
export async function group(s){const i=GR.findIndex(g=>s>=g[0]&&s<=g[1]);if(gcache["g"+i])return gcache["g"+i];return gcache["g"+i]=await jget("g"+i+".json")}
export async function tjal(s){const i=GR.findIndex(g=>s>=g[0]&&s<=g[1]);if(gcache["tj"+i])return gcache["tj"+i];return gcache["tj"+i]=await jget("tj"+i+".json")}
export async function tgh(s){const i=GR.findIndex(g=>s>=g[0]&&s<=g[1]);if(gcache["gh"+i])return gcache["gh"+i];return gcache["gh"+i]=await jget("gh"+i+".json")}
// saadi: online per-ayah (too large to bundle). Runtime-cached by the service worker.
export async function tsaadi(s,a){
  const r=await fetch(`https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir/ar-tafsir-as-saadi/${s}/${a}.json`);
  if(!r.ok)return"";return (await r.json()).text||"";
}
export const FONTS={
 amiri:["AmiriQuran","أميري القرآن (الافتراضي)","Amiri Quran (default)","Amiri Quran, SIL OFL 1.1"],
 schehe:["ScheherazadeNew","شهرزاد الجديد","Scheherazade New","Scheherazade New, SIL OFL 1.1 (SIL International)"],
 noto:["NotoNaskhQ","نسخ نوتو","Noto Naskh Arabic","Noto Naskh Arabic, SIL OFL 1.1 (Google)"]
};
export function applyQFont(){document.documentElement.style.setProperty("--qf",`"${(FONTS[S.qfont]||FONTS.amiri)[0]}"`)}
// reciters: everyayah.com folder names (free per-ayah recitation archive, CORS-enabled so surahs can be saved offline)
export const RECS={
 alafasy:["Alafasy_128kbps","مشاري العفاسي","Mishary Alafasy"],
 husary:["Husary_128kbps","محمود خليل الحصري","Mahmoud Khalil Al-Husary"],
 minshawi:["Minshawy_Murattal_128kbps","محمد صديق المنشاوي","Muhammad Siddiq Al-Minshawi"],
 basit:["Abdul_Basit_Murattal_192kbps","عبد الباسط عبد الصمد","Abdul Basit Abdus-Samad"],
 sudais:["Abdurrahmaan_As-Sudais_192kbps","عبد الرحمن السديس","Abdurrahman As-Sudais"],
 shuraim:["Saood_ash-Shuraym_128kbps","سعود الشريم","Saud Ash-Shuraim"],
 maher:["MaherAlMuaiqly128kbps","ماهر المعيقلي","Maher Al-Muaiqly"],
 hudhaify:["Hudhaify_128kbps","علي الحذيفي","Ali Al-Hudhaify"],
 ayyoub:["Muhammad_Ayyoub_128kbps","محمد أيوب","Muhammad Ayyoub"],
 shatri:["Abu_Bakr_Ash-Shaatree_128kbps","أبو بكر الشاطري","Abu Bakr Ash-Shatri"],
 rifai:["Hani_Rifai_192kbps","هاني الرفاعي","Hani Ar-Rifai"],
 ghamdi:["Ghamadi_40kbps","سعد الغامدي","Saad Al-Ghamdi"],
 ajamy:["Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net","أحمد العجمي","Ahmed Al-Ajamy"]
};
// adhkar voices. kind "dhikr": per-dhikr MP3 for every Hisn al-Muslim chapter (Hamad Al-Durayhim, hisnmuslim.com).
// kind "full": one full recording of the morning/evening set (archive.org public upload, TvQuran). kind "tts": device voice.
const ARF="https://archive.org/download/way2sona_20160320_2316";
export const AZVOICES={
 hamad:{kind:"dhikr",ar:"حمد الدريهم",en:"Hamad Al-Durayhim",noteAr:"كل الفصول، ذكرًا ذكرًا مع التكرار · مضمّن في التطبيق، يعمل بلا إنترنت",noteEn:"every chapter, dhikr by dhikr with repeats · built in, works offline"},
 afasy:{kind:"full",ar:"مشاري راشد العفاسي",en:"Mishary Alafasy",noteAr:"تسجيل كامل: أذكار الصباح والمساء فقط · يحتاج إنترنت",noteEn:"full recording: morning & evening sets only · needs internet",m:ARF+"/athkar_03.mp3",e:ARF+"/athkar_04.mp3",mins:21},
 abbad:{kind:"full",ar:"فارس عبّاد",en:"Fares Abbad",noteAr:"تسجيل كامل: أذكار الصباح والمساء فقط · يحتاج إنترنت",noteEn:"full recording: morning & evening sets only · needs internet",m:ARF+"/athkar_05.mp3",e:ARF+"/athkar_06.mp3",mins:21},
 jibreel:{kind:"full",ar:"محمد جبريل",en:"Muhammad Jibreel",noteAr:"تسجيل كامل: أذكار الصباح والمساء فقط · يحتاج إنترنت",noteEn:"full recording: morning & evening sets only · needs internet",m:ARF+"/athkar_07.mp3",e:ARF+"/athkar_08.mp3",mins:22},
 tts:{kind:"tts",ar:"صوت الجهاز (قراءة آلية)",en:"Device voice (TTS)",noteAr:"كل الفصول، بصوت آلي",noteEn:"every chapter, synthetic voice"}
};
export const POS={N:"اسم",PN:"اسم علم",ADJ:"صفة",V:"فعل",P:"حرف",PRON:"ضمير",DEM:"اسم إشارة",REL:"اسم موصول",T:"ظرف زمان",LOC:"ظرف مكان",CONJ:"حرف عطف",NEG:"حرف نفي",COND:"أداة شرط",INTG:"أداة استفهام"};
let GN0=[];
export function gnStart(s){return GN0[s-1]}          // global number of (s,1)
export function gnOf(s,a){return GN0[s-1]+a-1}
export async function boot(){
  const d=await (await fetch("quran.json")).json();
  Q=d.text;META=d.meta;GR=await jget("groups.json");
  let acc=1;GN0=META.map(m=>{const v=acc;acc+=m[3];return v});
}
export const JUZ=["1:1","2:142","2:253","3:93","4:24","4:148","5:82","6:111","7:88","8:41","9:93","11:6","12:53","15:1","17:1","18:75","21:1","23:1","25:21","27:56","29:46","33:31","36:28","39:32","41:47","46:1","51:31","58:1","67:1","78:1"];
