/* ================= NUBE CIFRADA ================= */
/* Los datos se cifran en el dispositivo con AES-GCM. La clave sale de la contraseña (PBKDF2, 310 000 iteraciones)
   y nunca se guarda en la nube: allí solo queda texto cifrado. Cada paciente es un documento; los archivos van en partes. */
const V={on:false,key:null,salt:null,iter:310000,db:null,uid:null,vdoc:null,pcol:null,fcol:null,meta:null,unsub:null,ready:false,
  remoteU:{},pt:{},busy:{},again:{},upq:[],uploading:false,first:true,localEnc:null,last:0,mismatch:false,pending:false};

/* --- archivos: local + nube --- */
async function putFile(id,blob){await putLocal(id,blob);if(V.on)queueUpload(id)}
async function getFile(id){const b=await getLocal(id);if(b)return b;if(V.on&&V.key)return await downloadFile(id);return null}
async function delFile(id){if(!id)return;await delLocal(id);if(V.on){V.upq=V.upq.filter(x=>x!==id);saveUpq();cloudDelFile(id)}}
function queueUpload(id){if(!V.upq.includes(id)){V.upq.push(id);saveUpq()}flushUploads()}
const CH=190000;
async function flushUploads(){if(V.uploading||!V.ready||!V.key||V.mismatch)return;V.uploading=true;
  while(V.upq.length){const id=V.upq[0];try{const bl=await getLocal(id);if(bl)await uploadFile(id,bl);V.upq.shift();saveUpq()}
    catch(e){if(e&&e.code==='quota_exceeded')toast('La nube está llena: no se pudieron subir algunas imágenes');break}}
  V.uploading=false}
async function uploadFile(id,blob){const buf=new Uint8Array(await blob.arrayBuffer());const e=await encBytes(V.key,buf);const parts=Math.max(1,Math.ceil(e.ct.length/CH));
  for(let i=0;i<parts;i++){const body={i,of:parts,d:e.ct.slice(i*CH,(i+1)*CH)};if(i===0){body.iv=e.iv;body.t=blob.type||''}await V.fcol.doc(`${id}_${i}`).set(body)}}
async function downloadFile(id){if(!V.ready)return null;try{const f0=await V.fcol.doc(`${id}_0`).get();if(!f0.exists)return null;const x0=f0.data();let ct=x0.d;
  for(let i=1;i<x0.of;i++){const fi=await V.fcol.doc(`${id}_${i}`).get();if(!fi.exists)return null;ct+=fi.data().d}
  const bl=new Blob([await decBytes(V.key,{iv:x0.iv,ct})],{type:x0.t||'application/octet-stream'});await putLocal(id,bl);return bl}catch(e){return null}}
async function cloudDelFile(id){if(!V.ready)return;try{const f0=await V.fcol.doc(`${id}_0`).get();const n=f0.exists?(f0.data().of||1):1;for(let i=0;i<n;i++)await V.fcol.doc(`${id}_${i}`).delete()}catch(e){}}

/* --- conexión y sincronización --- */
async function cloudConnect(){try{if(!(window.claude&&claude.use)||!cryptoOk())return;
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;const uid=await user.id();if(!uid)return;
    V.db=db;V.uid=uid;V.vdoc=db.doc(`data/users/${uid}/vault`);V.pcol=V.vdoc.collection('p');V.fcol=V.vdoc.collection('f');
    const snap=await V.vdoc.get();V.meta=snap.exists?snap.data():null;V.ready=true;
    if(V.on&&V.key)await attachVault();
    if(['home','backup','lock'].includes(S.view))render()}catch(e){V.ready=false}}
async function attachVault(){if(!V.meta){await createRemoteMeta()}else{try{const ok=await decJSON(V.key,V.meta.check);V.mismatch=ok.ok!=='fichas-kine'}catch(e){V.mismatch=true}}
  if(V.mismatch){setStatus('La nube tiene otra contraseña',true);return}startSync()}
async function createRemoteMeta(){V.meta={app:'fichas-kine',salt:b64(V.salt),iter:V.iter,check:await encJSON(V.key,{ok:'fichas-kine'}),created:Date.now()};await V.vdoc.set(V.meta)}
function startSync(){if(!V.ready||!V.key||V.unsub||V.mismatch)return;V.first=true;setStatus('Sincronizando…');
  V.unsub=V.pcol.onSnapshot(snap=>{onRemote(snap).catch(()=>{})},err=>{V.unsub=null;setStatus('Sin conexión con la nube',true)});flushUploads()}
async function onRemote(snap){let changed=false;
  for(const d of snap.docs){const x=d.data();if(!x)continue;const id=d.id,ru=x.u||0;V.remoteU[id]=Math.max(V.remoteU[id]||0,ru);
    if(id==='_s'){if(ru>(DATA.su||0)){try{const st=await decJSON(V.key,x);DATA.qtext=obj(st.qtext);DATA.qfiles=obj(st.qfiles);DATA.su=ru;changed=true}catch(e){}}continue}
    const loc=DATA.patients.find(p=>p.id===id),lu=loc?loc.updated:(DATA.del[id]||0);if(ru<=lu)continue;
    if(x.del){if(loc){for(const fid of fileIds(loc))await delLocal(fid)}DATA.patients=DATA.patients.filter(p=>p.id!==id);DATA.del[id]=ru;changed=true;continue}
    try{const np=migrate(await decJSON(V.key,x));np.updated=ru;const i=DATA.patients.findIndex(p=>p.id===id);if(i<0)DATA.patients.push(np);else DATA.patients[i]=np;delete DATA.del[id];changed=true}catch(e){}}
  if(V.first){V.first=false;
    for(const p of DATA.patients)if((V.remoteU[p.id]||0)<p.updated)schedPush(p.id,1);
    for(const [id,u] of Object.entries(DATA.del))if((V.remoteU[id]||0)<u)schedPush(id,1);
    if((V.remoteU._s||0)<(DATA.su||0))pushSettings()}
  if(changed){await writeNow();refreshAfterRemote()}
  V.last=Date.now();if(!Object.values(V.busy).some(Boolean))setStatus('Sincronizado')}
function schedPush(id,now){if(!V.on||!V.key)return;clearTimeout(V.pt[id]);V.pt[id]=setTimeout(()=>pushOne(id),now?50:1500)}
async function pushOne(id){if(!V.ready||!V.key||V.mismatch)return;if(V.busy[id]){V.again[id]=1;return}V.busy[id]=1;
  try{const p=DATA.patients.find(x=>x.id===id);let body=null;
    if(p){const e=await encJSON(V.key,p);if(e.ct.length>250000){toast(`${pcode(p)} tiene demasiados datos para un solo envío a la nube`);throw {code:'size'}}body={iv:e.iv,ct:e.ct,u:p.updated}}
    else if(DATA.del[id])body={del:true,u:DATA.del[id]};
    if(body){setStatus('Sincronizando…');await V.pcol.doc(id).set(body);V.remoteU[id]=body.u;setStatus('Sincronizado')}}
  catch(e){if(e&&e.code==='quota_exceeded')toast('La nube está llena: borrá estudios o pacientes que ya no uses');else setStatus('Pendiente de subir',true)}
  V.busy[id]=0;if(V.again[id]){V.again[id]=0;pushOne(id)}}
async function pushSettings(){if(!V.on||!V.key||!V.ready||V.mismatch)return;try{const e=await encJSON(V.key,{qtext:DATA.qtext,qfiles:DATA.qfiles});await V.pcol.doc('_s').set({iv:e.iv,ct:e.ct,u:DATA.su||Date.now()});V.remoteU._s=DATA.su}catch(e){}}
async function pushAll(){for(const p of DATA.patients)await pushOne(p.id);for(const id of Object.keys(DATA.del))await pushOne(id);await pushSettings();allFileIds().forEach(id=>{if(!V.upq.includes(id))V.upq.push(id)});saveUpq();flushUploads()}

/* --- crear, conectar, desbloquear, bloquear --- */
async function vaultCreate(pass,rem){const salt=crypto.getRandomValues(new Uint8Array(16));const key=await deriveKey(pass,salt,V.iter);
  V.key=key;V.salt=salt;V.on=true;V.localEnc=null;await remember(key,rem);await writeNow();
  if(V.ready){await createRemoteMeta();await pushAll();startSync()}}
async function vaultJoin(pass,rem){const m=V.meta,salt=ub64(m.salt),iter=m.iter||V.iter;const key=await deriveKey(pass,salt,iter);
  try{const ok=await decJSON(key,m.check);if(ok.ok!=='fichas-kine')return false}catch(e){return false}
  V.key=key;V.salt=salt;V.iter=iter;V.on=true;V.localEnc=null;V.mismatch=false;
  const now=Date.now();DATA.patients.forEach(p=>{if(!p.updated)p.updated=now});await remember(key,rem);await writeNow();startSync();return true}
async function vaultUnlock(pass,rem){const L=V.localEnc;const key=await deriveKey(pass,ub64(L.salt),L.iter||V.iter);
  let d;try{d=await decJSON(key,L.enc)}catch(e){return false}
  loadData(d);V.key=key;V.salt=ub64(L.salt);V.iter=L.iter||V.iter;V.on=true;V.localEnc=null;await remember(key,rem);
  if(V.ready)await attachVault();return true}
async function vaultLock(){await writeNow();try{V.localEnc=await req('kv','readonly',s=>s.get('data'))}catch(e){}
  await remember(null,false);if(V.unsub){V.unsub();V.unsub=null}V.key=null;V.on=false;DATA={v:2,patients:[],qtext:{},qfiles:{},del:{},su:0};S.pid=null;S.view='lock';closeSheet();render()}
async function vaultReset(){if(V.unsub){V.unsub();V.unsub=null}
  if(V.ready){try{for(const c of [V.pcol,V.fcol]){const sn=await c.get();for(const d of sn.docs)await c.doc(d.id).delete()}await V.vdoc.delete()}catch(e){}}
  try{await req('kv','readwrite',s=>{s.delete('data');s.delete('vkey');return s.delete('upq')});await req('files','readwrite',s=>s.clear())}catch(e){}
  Object.assign(V,{on:false,key:null,salt:null,meta:null,localEnc:null,mismatch:false,upq:[],remoteU:{}});DATA={v:2,patients:[],qtext:{},qfiles:{},del:{},su:0};S.view='home';closeSheet();render();toast('Listo: empezás de cero')}

/* --- pantallas --- */
function lockHTML(){const join=!V.localEnc&&V.meta;
  return `<div class="wrap"><div class="lockc"><div class="emark">${LOCK_SVG}</div><h2>${join?'Conectá este dispositivo':'Tus fichas están protegidas'}</h2>
  <p class="muted">${join?'Ingresá la contraseña de tu nube cifrada para traer tus pacientes.':'Ingresá tu contraseña para abrirlas.'}</p>
  <form id="lockForm" data-mode="${join?'join':'unlock'}"><label class="f"><span>Contraseña</span><input type="password" id="lkPass" autocomplete="current-password" required></label>
  <label class="ck"><input type="checkbox" id="lkRem"> Recordar en este dispositivo</label>
  <p class="warn small" id="lkErr" hidden>La contraseña no es correcta.</p>
  <button class="btn pri big">${join?'Conectar':'Abrir'}</button></form>
  ${join?'<button class="btn ghost small" data-a="lockSkip">Ahora no</button>':''}
  <details class="forgot"><summary>Olvidé la contraseña</summary><p class="small">Nadie puede recuperarla: ni vos, ni Claude, ni Anthropic. Los datos cifrados no se pueden leer sin ella. Si tenés un respaldo descargado, podés empezar de cero y después importarlo.</p>
  <button class="btn danger small" data-a="vaultResetAsk">Empezar de cero</button></details></div></div>`}
function cloudCardHTML(){
  if(!cryptoOk())return `<section class="card"><h3>Nube cifrada</h3><p class="muted">Este navegador no permite cifrar datos. Abrí la app desde claude.ai.</p></section>`;
  if(V.on)return `<section class="card cloud on"><h3>Nube cifrada: activa</h3>
    <p>Tus fichas se guardan cifradas en la nube y en este dispositivo. En la nube solo hay texto ilegible: la app lo traduce con tu contraseña.</p>
    ${V.mismatch?'<p class="warn">La nube tiene otra contraseña que este dispositivo. No se sincroniza hasta que lo resuelvas.</p>':
      V.ready?`<p class="small muted">${V.last?`Última sincronización: ${new Date(V.last).toLocaleTimeString('es-UY',{hour:'2-digit',minute:'2-digit'})}`:'Sincronizando…'}${V.upq.length?` · ${V.upq.length} archivo(s) pendientes de subir`:''}</p>`:'<p class="small muted">Sin conexión con la nube en esta vista: se guarda en el dispositivo y se sincroniza cuando vuelva.</p>'}
    <button class="btn" data-a="vaultLock">Bloquear ahora</button><p class="small muted" style="margin:8px 0 0">Bloquear cierra la app en este dispositivo y olvida la contraseña recordada.</p></section>`;
  if(!V.ready)return `<section class="card cloud"><h3>Nube cifrada</h3><p class="muted">La nube no está disponible en esta vista (sin conexión o fuera de claude.ai). Tus datos siguen guardados en este dispositivo.</p></section>`;
  if(V.meta)return `<section class="card cloud"><h3>Nube cifrada</h3><p>Ya creaste una nube cifrada desde otro dispositivo. Conectá este con la misma contraseña: los pacientes de acá se suman a los de la nube.</p><button class="btn pri" data-a="goLock">Conectar este dispositivo</button></section>`;
  return `<section class="card cloud"><h3>Activar nube cifrada</h3>
    <p>Tus fichas se van a guardar en la nube, cifradas con una contraseña que solo sabés vos. Así las ves en el celular y en la compu, y no se pierden si se rompe un dispositivo.</p>
    <form id="setupForm"><label class="f"><span>Contraseña (mínimo 8 caracteres)</span><input type="password" id="suPass" autocomplete="new-password" minlength="8" required></label>
    <label class="f"><span>Repetila</span><input type="password" id="suPass2" autocomplete="new-password" minlength="8" required></label>
    <label class="ck"><input type="checkbox" id="suRem"> Recordar en este dispositivo</label>
    <p class="note"><b>Importante:</b> si olvidás la contraseña, nadie puede recuperar los datos de la nube. Guardala en un lugar seguro y seguí descargando respaldos de vez en cuando.</p>
    <p class="warn small" id="suErr" hidden></p><button class="btn pri">Activar</button></form></section>`}
/* reintento al volver la conexión o al volver a la app */
function resync(){if(!V.on||!V.key||!V.ready||V.mismatch)return;if(!V.unsub){startSync();return}
  for(const p of DATA.patients)if((V.remoteU[p.id]||0)<p.updated)schedPush(p.id,1);
  for(const [id,u] of Object.entries(DATA.del))if((V.remoteU[id]||0)<u)schedPush(id,1);
  if((V.remoteU._s||0)<(DATA.su||0))pushSettings();flushUploads()}
window.addEventListener('online',()=>setTimeout(resync,800));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resync()});

/* piezas que usa el resto de la app */
function cloudBannerHTML(){return cryptoOk()&&V.ready&&!V.on?`<div class="banner"><span>${V.meta?'Tenés fichas en tu nube cifrada. Conectá este dispositivo para verlas.':'Guardá tus fichas en la nube cifrada para verlas en el celular y en la compu.'}</span><button class="btn small pri" data-a="${V.meta?'goLock':'backup'}">${V.meta?'Conectar':'Activar'}</button></div>`:''}
function cloudLine(){return V.on?(V.ready?'Nube cifrada · sincronizado':'Nube cifrada · sin conexión ahora'):'Guardado solo en este dispositivo'}
