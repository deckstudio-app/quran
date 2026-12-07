// native.js - Capacitor bridge (APK only). Inert in the browser:
// window.Capacitor exists only inside the Android WebView, so every
// export no-ops on the web and the PWA keeps its calendar-file flow.
export function isNative(){
  return !!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
}
// Schedule (or cancel) the daily athkar reminders as real Android
// notifications via @capacitor/local-notifications. Returns true when
// handled natively so the caller can skip the .ics download fallback.
export async function nativeReminders(rm,titles){
  if(!isNative())return false;
  const LN=window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;
  if(!LN)return false;
  try{
    const perm=await LN.requestPermissions();
    if(perm.display!=="granted")return false;
    await LN.cancel({notifications:[{id:1},{id:2},{id:3}]});
    const notes=[];
    const keys=[["m",1],["e",2],["s",3]]; // morning/evening/sleep athkar
    for(const [k,id] of keys){
      if(!rm.on[k])continue;
      const [hh,mm]=rm[k].split(":").map(Number);
      notes.push({id,title:titles[k],body:titles[k],schedule:{on:{hour:hh,minute:mm},repeats:true,allowWhileIdle:true}});
    }
    if(notes.length)await LN.schedule({notifications:notes});
    return true;
  }catch(e){return false}
}
