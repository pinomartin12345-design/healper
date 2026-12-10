/* ================= VERSIÓN INDEPENDIENTE: descargas, instalación y uso sin internet ================= */
dl={save:async({filename,data})=>{const u=URL.createObjectURL(data);const a=document.createElement('a');a.href=u;a.download=filename;a.rel='noopener';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),8000)}};
let instEv=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;if(S.view==='backup')render()});
window.addEventListener('appinstalled',()=>{instEv=null;toast('Healper quedó instalada');if(S.view==='backup')render()});
function installCardHTML(){return instEv?`<section class="card"><h3>Instalar Healper</h3><p>Instalala como app: queda con su ícono, se abre en pantalla completa y funciona sin internet.</p><button class="btn pri" data-a="install">Instalar</button></section>`:''}
async function doInstall(){if(!instEv)return;instEv.prompt();try{await instEv.userChoice}catch(e){}instEv=null;if(S.view==='backup')render()}
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}
