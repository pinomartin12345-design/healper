/* ================= NUBE: TU GOOGLE DRIVE (versión independiente) ================= */
/* Igual que antes, todo se cifra en el dispositivo (AES-GCM con clave derivada de tu contraseña).
   A Drive solo llegan archivos ilegibles, guardados en la carpeta oculta de la app (appDataFolder):
   vault.json (sal y comprobación), p_<id> (un paciente), s (planillas), f_<id> (imágenes y PDF). */
const GCLIENT=window.HEALPER_CLIENT_ID||'';
const DSCOPE='https://www.googleapis.com/auth/drive.appdata';
const DAPI='https://www.googleapis.com/drive/v3/files',UAPI='https://www.googleapis.com/upload/drive/v3/files';
const V={on:false,key:null,salt:null,iter:310000,meta:null,ready:false,tok:null,texp:0,linked:false,remoteU:{},fid:{},fprops:{},base:{},
  upq:[],localEnc:null,last:0,mismatch:false,syncing:false,again:false,pending:false,autoT:null,err:''};
let TC=null,tokWait=null,gisP=null;

/* --- estado guardado en el dispositivo --- */
async function kvGet(k){try{return await req('kv','readonly',s=>s.get(k))}catch(e){return null}}
async function kvPut(k,v){try{await req('kv','readwrite',s=>s.put(v,k))}catch(e){}}
const saveGState=()=>kvPut('gstate',{fid:V.fid,ru:V.remoteU,fp:V.fprops,last:V.last,meta:V.meta,base:V.base});
const saveTok=()=>kvPut('gtok',V.tok?{t:V.tok,exp:V.texp}:null);
const tokOk=()=>!!V.tok&&Date.now()<V.texp;

/* --- Google: inicio de sesión (token de 1 hora, se renueva con un toque) --- */
function loadGIS(){if(gisP)return gisP;gisP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
  s.onload=()=>res();s.onerror=()=>{gisP=null;rej(new Error('gis'))};document.head.appendChild(s)});return gisP}
async function initGIS(){if(NATIVE||TC||!GCLIENT||!navigator.onLine)return;try{await loadGIS();
  TC=google.accounts.oauth2.initTokenClient({client_id:GCLIENT,scope:DSCOPE,
    callback:r=>{const w=tokWait;tokWait=null;if(r&&r.access_token&&(!google.accounts.oauth2.hasGrantedAllScopes||google.accounts.oauth2.hasGrantedAllScopes(r,DSCOPE))){
        V.tok=r.access_token;V.texp=Date.now()+((+r.expires_in||3600)-90)*1000;saveTok();if(!V.linked){V.linked=true;kvPut('glinked',true)}w&&w.res(true)}
      else{w&&w.res(false)}},
    error_callback:()=>{const w=tokWait;tokWait=null;w&&w.res(false)}})}catch(e){}}
/* se llama desde un toque: Google abre su ventanita (la primera vez pide permiso; después se cierra sola) */
function askToken(){if(NATIVE)return nativeToken(true);if(!GCLIENT){toast('Falta configurar la conexión con Google');return Promise.resolve(false)}
  if(!TC){toast(navigator.onLine?'Conectando con Google… probá de nuevo en un segundo':'Sin internet: tus cambios quedan guardados acá');initGIS();return Promise.resolve(false)}
  return new Promise(res=>{tokWait={res};try{TC.requestAccessToken({prompt:V.linked?'':'consent'})}catch(e){tokWait=null;res(false)}})}

/* --- Drive --- */
async function gfetch(url,opt={}){let r;try{r=await fetch(url,{...opt,headers:{...(opt.headers||{}),Authorization:'Bearer '+V.tok}})}catch(e){throw {code:'net'}}
  if(r.status===401){if(NATIVE)nativeClearToken(V.tok);V.tok=null;V.texp=0;saveTok();throw {code:'auth'}}
  if(r.status===403||r.status===429){let reason='';try{const j=await r.json();reason=((((j.error||{}).errors)||[])[0]||{}).reason||''}catch(e){}throw {code:/storageQuota/i.test(reason)?'quota':'rate',reason}}
  if(!r.ok)throw {code:'http',status:r.status};return r}
async function dList(){const out=[];let pt='';
  do{const j=await (await gfetch(`${DAPI}?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,appProperties)${pt?'&pageToken='+encodeURIComponent(pt):''}`)).json();
    out.push(...(j.files||[]));pt=j.nextPageToken||''}while(pt);
  V.fid={};V.remoteU={};V.fprops={};for(const f of out){const a=f.appProperties||{};V.fid[f.name]=f.id;V.remoteU[f.name]=+(a.u||0);if(f.name.startsWith('f_'))V.fprops[f.name]=a}
  return out}
const dText=async id=>(await gfetch(`${DAPI}/${id}?alt=media`)).text();
const dBytes=async id=>new Uint8Array(await (await gfetch(`${DAPI}/${id}?alt=media`)).arrayBuffer());
async function dPutBig(name,body,props,mime){const id=V.fid[name];const meta=id?{appProperties:props}:{name,parents:['appDataFolder'],appProperties:props};
  const size=body.byteLength!=null?body.byteLength:new Blob([body]).size;
  const r=await gfetch(`${UAPI}${id?'/'+id:''}?uploadType=resumable&fields=id`,{method:id?'PATCH':'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(size)},body:JSON.stringify(meta)});
  const loc=r.headers.get('Location')||r.headers.get('location');if(!loc)throw {code:'http',status:0};
  let r2;try{r2=await fetch(loc,{method:'PUT',headers:{'Content-Type':mime},body})}catch(e){throw {code:'net'}}
  if(!r2.ok)throw {code:r2.status===403?'quota':'http',status:r2.status};const j=await r2.json();V.fid[name]=j.id;return j.id}
async function dPut(name,body,props,mime){if(body&&body.byteLength>4*1024*1024)return dPutBig(name,body,props,mime);const id=V.fid[name];const meta=id?{appProperties:props}:{name,parents:['appDataFolder'],appProperties:props};
  const bd='healper'+Math.random().toString(36).slice(2);
  const blob=new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: ${mime}\r\n\r\n`,body,`\r\n--${bd}--`]);
  const j=await (await gfetch(`${UAPI}${id?'/'+id:''}?uploadType=multipart&fields=id`,{method:id?'PATCH':'POST',headers:{'Content-Type':`multipart/related; boundary=${bd}`},body:blob})).json();
  V.fid[name]=j.id;return j.id}
async function dDel(name){const id=V.fid[name];if(!id)return;try{await gfetch(`${DAPI}/${id}`,{method:'DELETE'})}catch(e){if(!(e&&e.code==='http'&&e.status===404))throw e}
  delete V.fid[name];delete V.remoteU[name];delete V.fprops[name]}
async function refreshMeta(){await dList();V.meta=V.fid['vault.json']?JSON.parse(await dText(V.fid['vault.json'])):null;saveGState()}
async function createRemoteMeta(){V.meta={app:'healper',salt:b64(V.salt),iter:V.iter,check:await encJSON(V.key,{ok:'fichas-kine'}),created:Date.now()};
  await dPut('vault.json',JSON.stringify(V.meta),{u:'1'},'application/json');saveGState()}

/* --- archivos: primero el dispositivo; si falta, se baja de Drive --- */
async function putFile(id,blob){await putLocal(id,blob);if(V.on){if(!V.upq.includes(id)){V.upq.push(id);saveUpq()}autoSync()}}
async function getFile(id){const b=await getLocal(id);if(b)return b;if(!V.on||!V.key||!(await ensureTok()))return null;
  try{const n='f_'+id;if(!V.fid[n])await dList();if(!V.fid[n])return null;const pr=V.fprops[n]||{};
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(pr.iv)},V.key,await dBytes(V.fid[n]));
    const bl=new Blob([plain],{type:pr.t||'application/octet-stream'});await putLocal(id,bl);return bl}catch(e){return null}}
async function delFile(id){if(!id)return;await delLocal(id);V.upq=V.upq.filter(x=>x!==id);saveUpq();autoSync()}

/* --- cambios pendientes --- */
function pendingCount(){if(!V.on)return 0;let n=0;for(const p of DATA.patients)if((V.remoteU['p_'+p.id]||0)<p.updated)n++;
  for(const [id,u] of Object.entries(DATA.del))if((V.remoteU['p_'+id]||0)<u)n++;if((DATA.su||0)>(V.remoteU.s||0))n++;return n+V.upq.length}
function schedPush(){updSync();autoSync()}
function pushSettings(){updSync();autoSync()}
function pushAll(){updSync();autoSync()}
function autoSync(){clearTimeout(V.autoT);if(V.on&&V.key&&canAutoTok()&&navigator.onLine)V.autoT=setTimeout(()=>syncNow(false),2500);updSync()}

/* --- fusión: si un paciente cambió acá y en otro dispositivo desde la última sincronización,
   se combinan sus listas (sesiones, ejercicios, objetivos, bibliografía, mediciones) en vez de pisar una con la otra --- */
const isEmptyV=v=>v==null||v===''||(Array.isArray(v)&&!v.length)||(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length);
function unionBy(a,b,key){const out=(a||[]).slice(),seen=new Set(out.map(key));for(const x of b||[]){const k=key(x);if(!seen.has(k)){out.push(x);seen.add(k)}}return out}
function mergePatient(r,l){const m=JSON.parse(JSON.stringify(r)),idk=x=>x&&x.id?x.id:JSON.stringify(x);
  for(const k of ['ses','rut','bib','days','wk','body'])if(m[k]||l[k])m[k]=unionBy(m[k],l[k],idk);
  m.tests=unionBy(m.tests,l.tests,x=>x.id||[x.k,x.ses,x.date,x.ts].join('|'));
  m.objs=unionBy(m.objs,l.objs,idk).map(o=>{const lo=(l.objs||[]).find(x=>x.id===o.id);return lo?Object.assign(o,{spec:unionBy(o.spec,lo.spec,idk)}):o});
  m.pops=[...new Set([...(m.pops||[]),...(l.pops||[])])];m.f=m.f||{};for(const [k,v] of Object.entries(l.f||{}))if(isEmptyV(m.f[k])&&!isEmptyV(v))m.f[k]=v;
  if(!m.rutInd&&l.rutInd)m.rutInd=l.rutInd;return m}
const localChanged=(name,lu)=>V.base[name]!=null&&lu>V.base[name];

/* --- sincronizar: baja lo nuevo de Drive, sube lo nuevo de acá --- */
async function syncNow(fromUser){
  if(!V.on||!V.key){if(fromUser){S.prev=S.view;go('backup')}return}
  if(V.syncing){V.again=true;return}
  if(!tokOk()){if(!fromUser){if(!(await ensureTok())){updSync();return}}else{const ok=await askToken();if(!ok){if(TC&&GCLIENT)toast('No se pudo conectar con Google. Probá de nuevo');updSync();return}}}
  V.syncing=true;V.err='';updSync();setStatus('Sincronizando…');
  try{await dList();
    if(!V.fid['vault.json'])await createRemoteMeta();else if(!V.meta||!V.meta.check)V.meta=JSON.parse(await dText(V.fid['vault.json']));
    try{const ok=await decJSON(V.key,V.meta.check);V.mismatch=ok.ok!=='fichas-kine'}catch(e){V.mismatch=true}
    if(V.mismatch){V.err='Tu Drive tiene fichas con otra contraseña';setStatus(V.err,true);return}
    let changed=false;
    for(const p of DATA.patients){const n='p_'+p.id;if(V.base[n]==null&&V.remoteU[n]!=null&&V.remoteU[n]===p.updated)V.base[n]=p.updated}
    for(const name of Object.keys(V.fid)){
      if(name.startsWith('p_')){const id=name.slice(2),ru=V.remoteU[name],loc=DATA.patients.find(p=>p.id===id),lu=loc?loc.updated:(DATA.del[id]||0),bs=V.base[name];
        const both=!!loc&&bs!=null&&ru>bs&&lu>bs;if(ru<=lu&&!both)continue;
        let x;try{x=JSON.parse(await dText(V.fid[name]))}catch(e){if(e&&e.code)throw e;continue}
        if(x.del){if(both){V.base[name]=ru;loc.updated=Date.now();changed=true;continue}
          if(loc){for(const fid of fileIds(loc))await delLocal(fid)}DATA.patients=DATA.patients.filter(p=>p.id!==id);DATA.del[id]=ru;V.base[name]=ru;changed=true;continue}
        try{let np=migrate(await decJSON(V.key,x));np.updated=ru;if(both){np=fitNorm(mergePatient(np,loc));np.updated=Date.now()}
          const i=DATA.patients.findIndex(p=>p.id===id);if(i<0)DATA.patients.push(np);else DATA.patients[i]=np;delete DATA.del[id];V.base[name]=ru;changed=true}catch(e){}}
      else if(name==='s'&&V.remoteU.s>(DATA.su||0)){let sx;try{sx=JSON.parse(await dText(V.fid.s))}catch(e){if(e&&e.code)throw e;continue}try{const st=await decJSON(V.key,sx);DATA.qtext=obj(st.qtext);DATA.qfiles=obj(st.qfiles);DATA.su=V.remoteU.s;changed=true}catch(e){}}}
    if(changed){await writeNow();refreshAfterRemote()}
    for(const p of DATA.patients){const n='p_'+p.id,u=p.updated||0;if((V.remoteU[n]||0)<u){const e=await encJSON(V.key,p);await dPut(n,JSON.stringify(e),{u:String(u)},'application/json');V.remoteU[n]=u;V.base[n]=u}}
    for(const [id,u] of Object.entries(DATA.del)){const n='p_'+id;if((V.remoteU[n]||0)<u){await dPut(n,'{"del":true}',{u:String(u)},'application/json');V.remoteU[n]=u;V.base[n]=u}}
    if((DATA.su||0)>(V.remoteU.s||0)){const e=await encJSON(V.key,{qtext:DATA.qtext,qfiles:DATA.qfiles});await dPut('s',JSON.stringify(e),{u:String(DATA.su)},'application/json');V.remoteU.s=DATA.su}
    const need=new Set(allFileIds());
    for(const id of need)if(!V.fid['f_'+id]&&!V.upq.includes(id)&&await getLocal(id))V.upq.push(id);
    while(V.upq.length){const id=V.upq[0],n='f_'+id,bl=await getLocal(id);
      if(bl&&!V.fid[n]&&need.has(id)){const e=await encBytes(V.key,new Uint8Array(await bl.arrayBuffer()));const pr={iv:e.iv,t:bl.type||''};
        await dPut(n,ub64(e.ct),pr,'application/octet-stream');V.fprops[n]=pr}
      V.upq.shift();saveUpq();updSync()}
    for(const name of Object.keys(V.fid))if(name.startsWith('f_')&&!need.has(name.slice(2)))await dDel(name);
    V.last=Date.now();saveGState();setStatus('Sincronizado')}
  catch(e){const c=e&&e.code;saveGState();
    if(c==='auth')V.err='Tocá Sincronizar para volver a conectar con Google';
    else if(c==='quota'){V.err='Tu Google Drive está lleno';toast(V.err)}
    else V.err=navigator.onLine?'No se pudo sincronizar. Probá de nuevo en un rato':'Sin internet: se sincroniza cuando vuelva';
    setStatus(c==='net'||!navigator.onLine?'Sin conexión':'Sin sincronizar',true)}
  finally{V.syncing=false;updSync();if(S.view==='backup')render();if(V.again){V.again=false;setTimeout(()=>syncNow(false),400)}}}

/* --- botón de la barra --- */
const SYNC_IC='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9"/><path d="M18.5 3.5v3.8h-3.8M5.5 20.5v-3.8h3.8"/></svg>';
function updSync(){const b=$('#syncBtn');if(!b)return;const n=pendingCount();
  b.hidden=S.view==='lock';b.classList.toggle('spin',V.syncing);b.classList.toggle('warn',!!V.err&&!V.syncing);
  const lbl=!V.on?'Sincronizar con Google Drive':V.syncing?'Sincronizando…':n?`${n} ${n===1?'cambio':'cambios'} sin sincronizar · tocá para sincronizar`:'Sincronizado con tu Drive';
  b.title=lbl;b.setAttribute('aria-label',lbl);b.querySelector('.bdg').textContent=n?String(n>99?'99+':n):'';b.querySelector('.bdg').hidden=!n||V.syncing;
  const t=b.querySelector('.stx');if(t)t.textContent=!V.on?'Sincronizar':V.syncing?'Sincronizando…':n?'Sincronizar':'Al día'}

/* --- conectar, crear, unir, desbloquear, bloquear --- */
async function driveConnect(btn){const ok=await askToken();if(!ok){if(!NATIVE)toast('No se pudo conectar con Google');return}
  if(btn){btn.disabled=true;btn.textContent='Buscando tus fichas en Drive…'}
  try{await refreshMeta();V.ready=true}catch(e){toast('No se pudo leer tu Drive');if(btn){btn.disabled=false;btn.textContent='Conectar con Google Drive'}return}
  if(V.on&&V.key){syncNow(false);render();return}
  if(V.meta){S.view='lock';render();window.scrollTo(0,0)}else render()}
async function driveDisconnect(){try{if(NATIVE)nativeSignOut();else if(V.tok&&window.google&&google.accounts.oauth2.revoke)google.accounts.oauth2.revoke(V.tok,()=>{})}catch(e){}
  V.tok=null;V.texp=0;V.linked=false;saveTok();kvPut('glinked',false);updSync();render();toast('Google desconectado en este dispositivo')}
async function vaultCreate(pass,rem){const salt=crypto.getRandomValues(new Uint8Array(16));const key=await deriveKey(pass,salt,V.iter);
  V.key=key;V.salt=salt;V.on=true;V.localEnc=null;await remember(key,rem);await writeNow();
  if(tokOk()){try{await createRemoteMeta()}catch(e){}syncNow(false)}updSync()}
async function vaultJoin(pass,rem){const m=V.meta,salt=ub64(m.salt),iter=m.iter||V.iter;const key=await deriveKey(pass,salt,iter);
  try{const ok=await decJSON(key,m.check);if(ok.ok!=='fichas-kine')return false}catch(e){return false}
  V.key=key;V.salt=salt;V.iter=iter;V.on=true;V.localEnc=null;V.mismatch=false;
  const now=Date.now();DATA.patients.forEach(p=>{if(!p.updated)p.updated=now});await remember(key,rem);await writeNow();syncNow(false);return true}
async function vaultUnlock(pass,rem){const L=V.localEnc;const key=await deriveKey(pass,ub64(L.salt),L.iter||V.iter);
  let d;try{d=await decJSON(key,L.enc)}catch(e){return false}
  loadData(d);V.key=key;V.salt=ub64(L.salt);V.iter=L.iter||V.iter;V.on=true;V.localEnc=null;await remember(key,rem);updSync();
  if(tokOk())syncNow(false);return true}
async function vaultLock(){await writeNow();try{V.localEnc=await req('kv','readonly',s=>s.get('data'))}catch(e){}
  await remember(null,false);V.key=null;V.on=false;DATA={v:2,patients:[],qtext:{},qfiles:{},del:{},su:0};S.pid=null;S.view='lock';closeSheet();render()}
async function vaultReset(){
  if(tokOk()){try{await dList();for(const n of Object.keys(V.fid))await dDel(n)}catch(e){}}
  try{await req('kv','readwrite',s=>{s.delete('data');s.delete('vkey');s.delete('gstate');return s.delete('upq')});await req('files','readwrite',s=>s.clear())}catch(e){}
  Object.assign(V,{on:false,key:null,salt:null,meta:null,localEnc:null,mismatch:false,upq:[],remoteU:{},fid:{},fprops:{},base:{},last:0,err:''});
  DATA={v:2,patients:[],qtext:{},qfiles:{},del:{},su:0};S.view='home';closeSheet();render();toast('Listo: empezás de cero')}

/* --- pantallas --- */
function lockHTML(){const join=!V.localEnc&&V.meta;
  return `<div class="wrap"><div class="lockc"><div class="emark">${LOCK_SVG}</div><h2>${join?'Tus fichas están en tu Drive':'Tus fichas están protegidas'}</h2>
  <p class="muted">${join?'Ingresá la contraseña con la que las cifraste para traerlas a este dispositivo.':'Ingresá tu contraseña para abrirlas.'}</p>
  <form id="lockForm" data-mode="${join?'join':'unlock'}"><label class="f"><span>Contraseña</span><input type="password" id="lkPass" autocomplete="current-password" required></label>
  <label class="ck"><input type="checkbox" id="lkRem"> Recordar en este dispositivo</label>
  <p class="warn small" id="lkErr" hidden>La contraseña no es correcta.</p>
  <button class="btn pri big">${join?'Traer mis fichas':'Abrir'}</button></form>
  ${join?'<button class="btn ghost small" data-a="lockSkip">Ahora no</button>':''}
  <details class="forgot"><summary>Olvidé la contraseña</summary><p class="small">Nadie puede recuperarla: ni vos, ni Google. Los datos cifrados no se pueden leer sin ella. Si tenés un respaldo descargado, podés empezar de cero y después importarlo.</p>
  <button class="btn danger small" data-a="vaultResetAsk">Empezar de cero</button></details></div></div>`}
const SETUP_FORM=`<form id="setupForm"><label class="f"><span>Elegí una contraseña (mínimo 8 caracteres)</span><input type="password" id="suPass" autocomplete="new-password" minlength="8" required></label>
    <label class="f"><span>Repetila</span><input type="password" id="suPass2" autocomplete="new-password" minlength="8" required></label>
    <label class="ck"><input type="checkbox" id="suRem"> Recordar en este dispositivo</label>
    <p class="note"><b>Importante:</b> si olvidás la contraseña, nadie puede recuperar los datos. Guardala en un lugar seguro y descargá un respaldo de vez en cuando.</p>
    <p class="warn small" id="suErr" hidden></p><button class="btn pri">Cifrar y sincronizar</button></form>`;
function cloudCardHTML(){
  if(!cryptoOk())return `<section class="card"><h3>Sincronización</h3><p class="muted">Este navegador no permite cifrar datos. Probá con Chrome actualizado.</p></section>`;
  if(!GCLIENT)return `<section class="card cloud"><h3>Sincronización con Google Drive</h3><p class="muted">Falta configurar la conexión con Google en esta copia de la app.</p></section>`;
  if(V.on){const n=pendingCount();
    return `<section class="card cloud on"><h3>Sincronización con tu Google Drive</h3>
    <p>Tus fichas se guardan cifradas en este dispositivo y en una carpeta oculta de tu Drive. Ahí solo hay archivos ilegibles: la app los traduce con tu contraseña.</p>
    ${V.err?`<p class="warn">${esc(V.err)}</p>`:''}
    <p class="small muted">${V.last?`Última sincronización: ${new Date(V.last).toLocaleString('es-UY',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}`:'Todavía no se sincronizó desde este dispositivo'}${n?` · <b style="color:var(--prog)">${n} ${n===1?'cambio pendiente':'cambios pendientes'}</b>`:''}</p>
    <div class="row" style="padding:0;gap:8px;flex-wrap:wrap"><button class="btn pri" data-a="syncNow"${V.syncing?' disabled':''}>${V.syncing?'Sincronizando…':'Sincronizar ahora'}</button><button class="btn" data-a="vaultLock">Bloquear</button>${V.linked?'<button class="btn ghost small" data-a="driveOut">Desconectar Google</button>':''}</div>
    <p class="small muted" style="margin:10px 0 0">Antes de pasar a otro dispositivo, sincronizá. Bloquear cierra la app acá y olvida la contraseña recordada.</p></section>`}
  if(!tokOk())return `<section class="card cloud"><h3>Sincronizar con Google Drive</h3>
    <p>Conectá tu cuenta de Google para tener tus fichas en la compu y en el celular. Se guardan cifradas en una carpeta oculta de tu Drive que solo usa esta app: no ve ni toca el resto de tus archivos.</p>
    <button class="btn pri" data-a="driveConnect">Conectar con Google Drive</button></section>`;
  if(V.meta)return `<section class="card cloud"><h3>Ya tenés fichas en tu Drive</h3><p>Ingresá la contraseña con la que las cifraste. Los pacientes de este dispositivo se suman a los de Drive.</p><button class="btn pri" data-a="goLock">Ingresar contraseña</button></section>`;
  return `<section class="card cloud"><h3>Activar la sincronización</h3>
    <p>Elegí la contraseña con la que se van a cifrar tus fichas antes de salir de este dispositivo. Vas a usar la misma en la compu y en el celular.</p>${SETUP_FORM}</section>`}
function cloudBannerHTML(){if(!cryptoOk()||!GCLIENT||V.on)return '';
  if(V.meta&&tokOk())return `<div class="banner"><span>Tenés fichas en tu Google Drive. Ingresá tu contraseña para traerlas.</span><button class="btn small pri" data-a="goLock">Traer</button></div>`;
  return `<div class="banner"><span>Conectá tu Google Drive para tener tus fichas en la compu y en el celular, cifradas.</span><button class="btn small pri" data-a="backup">Conectar</button></div>`}
function cloudLine(){if(!V.on)return 'Guardado solo en este dispositivo';const n=pendingCount();return V.syncing?'Sincronizando con tu Drive…':n?`${n} ${n===1?'cambio':'cambios'} sin sincronizar`:'Sincronizado con tu Drive'}

/* --- arranque --- */
async function cloudConnect(){
  const st=await kvGet('gstate');if(st){V.fid=st.fid||{};V.remoteU=st.ru||{};V.fprops=st.fp||{};V.last=st.last||0;V.base=st.base||{};if(st.meta)V.meta=st.meta}
  const tk=await kvGet('gtok');if(tk&&tk.t&&tk.exp>Date.now()){V.tok=tk.t;V.texp=tk.exp}
  V.linked=!!(await kvGet('glinked'));
  if(!$('#syncBtn')){$('#status').insertAdjacentHTML('afterend',`<button id="syncBtn" class="hb syncb" data-a="syncNow">${SYNC_IC}<span class="stx">Sincronizar</span><span class="bdg" hidden></span></button>`)}
  updSync();initGIS();
  if(V.on&&V.key&&canAutoTok())syncNow(false);
  if(['home','backup','lock'].includes(S.view))render()}
window.addEventListener('online',()=>{initGIS();if(canAutoTok())setTimeout(()=>syncNow(false),800);updSync()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){updSync();if(V.on&&canAutoTok()&&pendingCount())syncNow(false)}});
