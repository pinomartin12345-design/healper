/* ================= APPS DE ANDROID (Capacitor) Y DE WINDOWS (Tauri) =================
   Dentro de una app, Google no deja iniciar sesión en la vista web: el permiso para Drive lo pide
   la parte nativa (en Android con la cuenta del teléfono; en Windows abriendo el navegador).
   En Android los archivos se guardan con «Compartir» y el fin del descanso avisa con una notificación;
   en Windows se guardan con «Guardar como», los PDF se abren con el programa de la PC
   y los links externos van al navegador. */
const CAP=!!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());
const TAURI=!CAP&&!!(window.__TAURI__&&window.__TAURI__.core&&typeof window.__TAURI__.core.invoke==='function');
const NATIVE=CAP||TAURI;
const tinv=(c,a)=>window.__TAURI__.core.invoke(c,a);
const capP=n=>{const C=window.Capacitor;if(!C)return null;try{return (C.Plugins&&C.Plugins[n])||(C.registerPlugin?C.registerPlugin(n):null)}catch(e){return null}};
const APK_READY=false;
const APK_URL='https://github.com/pinomartin12345-design/healper/releases/latest/download/healper.apk';
const WIN_READY=false;
const WIN_URL='https://github.com/pinomartin12345-design/healper/releases/download/windows/Healper-Windows.exe';
function nativeSetTok(r){V.tok=r.accessToken;V.texp=Date.now()+((+r.expiresIn||3300)-60)*1000;saveTok();if(!V.linked){V.linked=true;kvPut('glinked',true)}}
/* si el permiso guardado ya no sirve, la app muestra que hay que volver a conectar */
function nativeUnlink(){if(V.linked){V.linked=false;kvPut('glinked',false);if(typeof updSync==='function')updSync()}}
async function nativeToken(interactive){
  if(TAURI){if(interactive)toast('Se abrió tu navegador: elegí tu cuenta de Google y tocá «Permitir»');
    try{const r=await tinv('google_token',{interactive:!!interactive});if(r&&r.accessToken){nativeSetTok(r);return true}}
    catch(e){const c=String((e&&(e.message||e))||'');
      if(/NEEDS_CONSENT/.test(c)){if(!interactive)nativeUnlink()}
      else if(interactive)toast(/CANCELADO/.test(c)?'No se conectó: no diste el permiso en el navegador':/SIN_PERMISO/.test(c)?'Falta el permiso para la carpeta de Healper en Drive. Conectá de nuevo y marcalo':/TIEMPO/.test(c)?'Pasó mucho tiempo sin respuesta del navegador. Probá conectar de nuevo':/RED/.test(c)?'No hay conexión con Google. Probá de nuevo en un rato ('+c.slice(0,90)+')':'No se pudo conectar con Google. Detalle: '+c.slice(0,140))}
    return false}
  const A=capP('HealperAuth');if(!A)return false;
  try{const r=await A.authorize({scopes:[DSCOPE],interactive:!!interactive});if(r&&r.accessToken){nativeSetTok(r);return true}}
  catch(e){const c=String((e&&(e.code||e.message))||'');if(!interactive&&/NEEDS_CONSENT/.test(c))nativeUnlink();else if(interactive&&!/CANCEL/i.test(c))toast('No se pudo conectar con Google. Probá de nuevo')}
  return false}
/* con un permiso vencido: en Android se descarta el guardado; en Windows el próximo pedido trae uno nuevo */
function nativeClearToken(t){if(!CAP)return;const A=capP('HealperAuth');if(A&&t)A.clearToken({token:t}).catch(()=>{})}
/* desconectar Google en este dispositivo */
function nativeSignOut(){if(TAURI)tinv('google_salir').catch(()=>{})}
/* token sin tocar nada: en la app de Android se renueva solo; en el navegador hace falta un toque */
async function ensureTok(){if(tokOk())return true;if(NATIVE&&V.linked&&navigator.onLine)return nativeToken(false);return false}
const canAutoTok=()=>tokOk()||(NATIVE&&V.linked);
const blobB64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(b)});
if(CAP){
  document.documentElement.classList.add('native');
  dl.save=async({filename,data})=>{const FS=capP('Filesystem'),SH=capP('Share');if(!FS||!SH){toast('No se pudo guardar el archivo');return}
    try{const w=await FS.writeFile({path:filename,data:await blobB64(data),directory:'CACHE'});
      await SH.share({title:filename,files:[w.uri],dialogTitle:'Guardar o enviar '+filename})}
    catch(e){if(!/cancel/i.test(String(e&&(e.message||e))))toast('No se pudo guardar el archivo')}};
  const LN=capP('LocalNotifications');
  if(LN)LN.createChannel({id:'descanso',name:'Fin del descanso',description:'Aviso cuando termina el descanso entre series',importance:5,visibility:1,vibration:true}).catch(()=>{});
}
if(TAURI){
  document.documentElement.classList.add('desk');
  /* «Guardar como»: si se cancela, avisa «declined» para que no diga que se descargó */
  dl.save=async({filename,data})=>{let ok;try{ok=await tinv('guardar_archivo',{nombre:filename,datos:await blobB64(data)})}catch(e){throw new Error('guardar')}
    if(!ok)throw {code:'declined'}};
  dl.open=async({filename,data})=>{try{await tinv('abrir_archivo',{nombre:filename,datos:await blobB64(data)})}catch(e){throw new Error('abrir')}};
  /* los links a otros sitios se abren en el navegador de la PC */
  const ext=h=>{try{const u=new URL(h,location.href);return /^(https?|mailto):$/.test(u.protocol)&&(u.origin!==location.origin)?u.href:null}catch(e){return null}};
  document.addEventListener('click',e=>{const a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a||a.hasAttribute('download'))return;
    const u=ext(a.getAttribute('href'));if(u){e.preventDefault();tinv('abrir_externo',{url:u}).catch(()=>toast('No se pudo abrir el link'))}},true);
  const wopen=window.open.bind(window);
  window.open=(h,...r)=>{const u=ext(h);if(u){tinv('abrir_externo',{url:u}).catch(()=>toast('No se pudo abrir el link'));return null}return wopen(h,...r)};
}
/* el aviso de fin de descanso: se programa solo si la app queda en segundo plano o con la pantalla apagada */
const RESTN=4242;let notifAsked=false;
async function restNotifPerm(){if(!CAP||notifAsked)return;notifAsked=true;const LN=capP('LocalNotifications');if(!LN)return;
  try{const p=await LN.checkPermissions();if(p.display!=='granted')await LN.requestPermissions()}catch(e){}}
async function restNotifSync(){if(!CAP)return;const LN=capP('LocalNotifications');if(!LN)return;
  try{await LN.cancel({notifications:[{id:RESTN}]})}catch(e){}
  if(typeof REST==='undefined'||!REST||REST.at||REST.end<=Date.now()+1500||document.visibilityState==='visible')return;
  try{await LN.schedule({notifications:[{id:RESTN,title:'Fin del descanso',body:'¡Dale, siguiente serie!',channelId:'descanso',smallIcon:'ic_stat_healper',schedule:{at:new Date(REST.end),allowWhileIdle:true}}]})}catch(e){}}
document.addEventListener('visibilitychange',restNotifSync);
/* en el navegador de un Android o de una PC con Windows: ofrecer la app */
function apkCardHTML(){if(CAP)return `<section class="card"><h3>App de Android</h3><p class="muted small">Estás usando la app de Healper para Android. Se actualiza sola cuando hay una versión nueva.</p></section>`;
  if(TAURI)return `<section class="card"><h3>App de Windows</h3><p class="muted small">Estás usando la app de Healper para Windows. Se actualiza sola cuando hay una versión nueva.</p></section>`;
  if(WIN_READY&&/Windows NT/i.test(navigator.userAgent)&&!/Android/i.test(navigator.userAgent))return `<section class="card"><h3>App de Windows</h3><p>Descargá Healper como programa de Windows: con su ventana y su ícono, se conecta con Google desde tu navegador y guarda los archivos con «Guardar como».</p><a class="btn pri" href="${WIN_URL}" rel="noopener">Descargar para Windows</a><p class="muted small">Al abrir el instalador, Windows puede avisar que es de un editor desconocido: tocá «Más información» y después «Ejecutar de todas formas».</p></section>`;
  if(!APK_READY||!/Android/i.test(navigator.userAgent))return '';
  return `<section class="card"><h3>App de Android</h3><p>Descargá Healper como app: con su ícono, inicio de sesión con la cuenta del teléfono y aviso de fin del descanso aunque tengas la pantalla apagada.</p><a class="btn pri" href="${APK_URL}" rel="noopener">Descargar la app (APK)</a><p class="muted small">Al abrir el archivo, Android te pide permitir la instalación desde el navegador.</p></section>`}
