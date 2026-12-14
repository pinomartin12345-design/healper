/* ================= APP DE ANDROID (Capacitor) =================
   Cuando Healper corre dentro de la app de Android, Google no deja iniciar sesión en la vista web:
   el permiso para Drive lo pide la parte nativa. También guarda los archivos con «Compartir»
   y avisa con una notificación cuando termina el descanso con la pantalla apagada. */
const NATIVE=!!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());
const capP=n=>{const C=window.Capacitor;if(!C)return null;try{return (C.Plugins&&C.Plugins[n])||(C.registerPlugin?C.registerPlugin(n):null)}catch(e){return null}};
const APK_READY=false;
const APK_URL='https://github.com/pinomartin12345-design/healper/releases/latest/download/healper.apk';
async function nativeToken(interactive){const A=capP('HealperAuth');if(!A)return false;
  try{const r=await A.authorize({scopes:[DSCOPE],interactive:!!interactive});
    if(r&&r.accessToken){V.tok=r.accessToken;V.texp=Date.now()+((+r.expiresIn||3300)-60)*1000;saveTok();if(!V.linked){V.linked=true;kvPut('glinked',true)}return true}}
  catch(e){const c=String((e&&(e.code||e.message))||'');if(interactive&&!/CANCEL/i.test(c))toast('No se pudo conectar con Google. Probá de nuevo')}
  return false}
function nativeClearToken(t){const A=capP('HealperAuth');if(A&&t)A.clearToken({token:t}).catch(()=>{})}
/* token sin tocar nada: en la app de Android se renueva solo; en el navegador hace falta un toque */
async function ensureTok(){if(tokOk())return true;if(NATIVE&&V.linked&&navigator.onLine)return nativeToken(false);return false}
const canAutoTok=()=>tokOk()||(NATIVE&&V.linked);
const blobB64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(b)});
if(NATIVE){
  document.documentElement.classList.add('native');
  dl.save=async({filename,data})=>{const FS=capP('Filesystem'),SH=capP('Share');if(!FS||!SH){toast('No se pudo guardar el archivo');return}
    try{const w=await FS.writeFile({path:filename,data:await blobB64(data),directory:'CACHE'});
      await SH.share({title:filename,files:[w.uri],dialogTitle:'Guardar o enviar '+filename})}
    catch(e){if(!/cancel/i.test(String(e&&(e.message||e))))toast('No se pudo guardar el archivo')}};
  const LN=capP('LocalNotifications');
  if(LN)LN.createChannel({id:'descanso',name:'Fin del descanso',description:'Aviso cuando termina el descanso entre series',importance:5,visibility:1,vibration:true}).catch(()=>{});
}
/* el aviso de fin de descanso: se programa solo si la app queda en segundo plano o con la pantalla apagada */
const RESTN=4242;let notifAsked=false;
async function restNotifPerm(){if(!NATIVE||notifAsked)return;notifAsked=true;const LN=capP('LocalNotifications');if(!LN)return;
  try{const p=await LN.checkPermissions();if(p.display!=='granted')await LN.requestPermissions()}catch(e){}}
async function restNotifSync(){if(!NATIVE)return;const LN=capP('LocalNotifications');if(!LN)return;
  try{await LN.cancel({notifications:[{id:RESTN}]})}catch(e){}
  if(typeof REST==='undefined'||!REST||REST.at||REST.end<=Date.now()+1500||document.visibilityState==='visible')return;
  try{await LN.schedule({notifications:[{id:RESTN,title:'Fin del descanso',body:'¡Dale, siguiente serie!',channelId:'descanso',smallIcon:'ic_stat_healper',schedule:{at:new Date(REST.end),allowWhileIdle:true}}]})}catch(e){}}
document.addEventListener('visibilitychange',restNotifSync);
/* en el navegador de un Android: ofrecer la app */
function apkCardHTML(){if(NATIVE)return `<section class="card"><h3>App de Android</h3><p class="muted small">Estás usando la app de Healper para Android. Se actualiza sola cuando hay una versión nueva.</p></section>`;
  if(!APK_READY||!/Android/i.test(navigator.userAgent))return '';
  return `<section class="card"><h3>App de Android</h3><p>Descargá Healper como app: con su ícono, inicio de sesión con la cuenta del teléfono y aviso de fin del descanso aunque tengas la pantalla apagada.</p><a class="btn pri" href="${APK_URL}" rel="noopener">Descargar la app (APK)</a><p class="muted small">Al abrir el archivo, Android te pide permitir la instalación desde el navegador.</p></section>`}
