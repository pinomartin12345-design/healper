/* ================= CALIDAD DE VIDA (0.2) =================
   Versiones y novedades · aviso de versión nueva · botón/gesto «atrás» · menú contextual (clic derecho / mantener apretado)
   · deshacer · gestos del celular · atajos de teclado y buscador rápido (Ctrl+K) · recordatorio de respaldo */
const APP_VERSION='1.0';
const CHANGELOG=[
  {v:'1.0',d:'2026-12-15',t:'Healper ya es una app',items:[
    'App para Android: se instala con un archivo (APK), se conecta con la cuenta de Google del teléfono, guarda respaldos y Word con «Compartir» y avisa con una notificación cuando termina el descanso.',
    'Programa para Windows: abre en su propia ventana, se conecta con Google desde tu navegador, guarda con «Guardar como», abre los PDF con el programa de la PC y manda los links al navegador.',
    'Las dos se actualizan solas cuando hay una versión nueva y usan los mismos datos por Drive.',
    'Para descargarlas: en «Datos y seguridad» aparece el botón de Android cuando abrís Healper desde el celular y el de Windows cuando la abrís desde una PC.']},
  {v:'0.9.1',d:'2026-12-14',t:'Preparando la app de Windows',items:[
    'Healper ya sabe funcionar dentro de su propio programa de Windows: se conecta con Google desde tu navegador, guarda respaldos y Word con «Guardar como», abre los PDF con el programa de la PC y manda los links al navegador.',
    'La conexión con Google Drive ya no vence cada semana: después de aceptar una vez más, queda conectada.',
    'Nueva página con la política de privacidad de Healper.']},
  {v:'0.9',d:'2026-12-14',t:'Preparando la app de Android',items:[
    'Healper ya sabe funcionar dentro de su propia app de Android: inicio de sesión con la cuenta del teléfono, guardar respaldos y Word con «Compartir» y aviso de fin del descanso con la pantalla apagada.',
    'Cuando la app de Android esté lista, va a aparecer en Datos y seguridad para descargarla.']},
  {v:'0.4.7',d:'2026-12-14',t:'Revisión de errores',items:[
    'Mientras corre el descanso, o cuando aparece el aviso de versión nueva, el botón «Deshacer» ya no queda tapado.',
    'Si empezás un entrenamiento en el celular y otro en la compu, al sincronizar queda abierto el más nuevo y el otro se guarda con lo que tenía hecho.',
    'Al editar un entrenamiento viejo, «Descartar los cambios» lo deja como estaba (antes lo borraba). Eliminarlo sigue estando en el menú.',
    '«La vez pasada» toma el entrenamiento anterior a la fecha del que estás cargando, también si lo cargás con fecha atrasada.',
    'Quitar una serie ya hecha se puede deshacer.',
    'Nombres muy largos ya no rompen la cabecera, el entrenamiento ni las tarjetas en pantallas chicas.',
    'En Fitness también podés tirar hacia abajo para sincronizar.']},
  {v:'0.4.6',d:'2026-12-14',t:'Calendario de constancia más claro',items:['El calendario de Constancia ocupa el ancho de la tarjeta, muestra los siete días, marca con claridad hoy y los días que todavía no pasaron, y explica cómo se lee.']},
  {v:'0.4.5',d:'2026-12-14',t:'Atleta de ejemplo',items:['En Fitness, «Ver un atleta de ejemplo» crea un perfil con unas 10 semanas de entrenamientos, récords, peso y medidas, para ver cómo quedan todos los gráficos. Se borra desde su Perfil.']},
  {v:'0.4.4',d:'2026-12-14',t:'Subir y bajar en un toque',items:['En la rutina, debajo de series, repeticiones, carga y descanso hay botones − y + para bajar o subir un escalón en un toque. Los cambios de dosis quedan en el historial y se pueden deshacer.','El descanso sube y baja de a 15 segundos. Si lo escribís sin unidad (por ejemplo «60»), se toma como segundos.','Mientras entrenás, el número de abajo ahora dice qué es: los kilos levantados en total (kilos × repeticiones de cada serie, sumados).']},
  {v:'0.4.3',d:'2026-12-14',t:'El logo te lleva a donde estás',items:['Si estás en Fitness, tocar el logo te lleva al inicio de Fitness; si estás en la parte clínica, a tus pacientes. En el celular también funciona el logo de arriba.']},
  {v:'0.4.2',d:'2026-12-14',t:'Atletas',items:['En Fitness, los perfiles que entrenás ahora se llaman «atletas» en vez de «alumnos».']},
  {v:'0.4.1',d:'2026-12-14',t:'Fitness en rojo',items:[
    'El espacio Fitness cambia del verde musgo al rojo deportivo, con amarillo para los récords.',
    'En el celular, el porcentaje de progreso de cada ejercicio ya no se estira a lo ancho.']},
  {v:'0.4',d:'2026-12-14',t:'Fitness',items:[
    'Nuevo espacio Fitness en la barra, con sus propios colores: tu entrenamiento y el de tus alumnos, sin ficha clínica.',
    'Rutina por días (Full body, Torso / Pierna, Empuje / Tirón / Piernas o los que armes), con series, repeticiones, carga y descanso.',
    '«Entrenar hoy»: te dice qué día toca y anotás serie por serie. Cada serie viene sugerida con lo de la vez pasada: casi todo es tocar ✓.',
    'Temporizador de descanso al marcar cada serie, con vibración y un aviso sonoro que podés apagar.',
    'Récords personales al momento (🏆) y sugerencia para subir la carga cuando llegaste al tope del rango.',
    'Progreso por ejercicio (peso máximo, 1RM estimado, kilos en total o repeticiones), peso corporal y medidas, y un calendario de constancia.',
    'Al terminar, un resumen del entrenamiento y la opción de actualizar las cargas de la rutina.',
    'Para alumnos: «Copiar rutina para enviar» y «Mostrar progreso» en grande.']},
  {v:'0.3',d:'2026-12-14',t:'Rutina renovada',items:[
    'La rutina se edita ahí mismo: nombre, series, repeticiones o tiempo, carga, descanso e indicaciones, sin abrir ventanas ni borrar y volver a cargar.',
    'Progresar en un toque: + serie, + reps y + carga. El valor anterior queda en el historial con la fecha.',
    'Reordená los ejercicios arrastrando el asa ⋮⋮, y el menú ⋯ de cada ejercicio tiene duplicar, historial y quitar.',
    'Al agregar un ejercicio que ya usaste, trae las series, repeticiones y carga de la última vez.',
    'En la sesión, «Cambiar» arranca con lo indicado. Si cambiás algo, podés usar esos valores en la rutina con un toque.',
    'Desde la sesión podés sacar un ejercicio de la rutina, y «Otro ejercicio» se puede agregar a la rutina.',
    'Evolución: progreso por ejercicio (carga, repeticiones o tiempo), plegado para no recargar la pestaña, con «Mostrar al paciente» en grande.',
    'Los ejercicios que quitás de la rutina conservan su nombre en las sesiones pasadas.']},
  {v:'0.2.1',d:'2026-12-10',t:'Correcciones',items:[
    'El botón y el gesto «atrás» podían desordenarse al cerrar una ventana y abrir otra pantalla con el mismo toque, y en casos raros salir de la app.',
    'Sincronización: los cambios de dos dispositivos se combinan también cuando el que sincroniza tiene la versión más nueva.',
    'Los PDF de más de 4 MB se suben a Drive por partes. Antes fallaban y la sincronización quedaba trabada.',
    'Límite de 25 MB por archivo adjunto, con aviso.',
    'Un archivo dañado en Drive ya no frena toda la sincronización.',
    'Aviso cuando no se puede abrir la ventana de Google al sincronizar.',
    'Si tenés Healper abierta en dos ventanas a la vez (la app instalada y una pestaña), cada una ve lo que guarda la otra.',
    'Textos largos: la cabecera del paciente muestra el diagnóstico en dos líneas y el resumen del tratamiento ya no se superpone en el celular.',
    'El gráfico de EVA muestra las últimas 40 sesiones cuando hay muchas.',
    'Iniciales más claras en los pacientes recientes.']},
  {v:'0.2',d:'2026-12-10',t:'Parche de comodidad',items:[
    'Menú de opciones con clic derecho (compu) o manteniendo apretado (celular) en pacientes, sesiones, ejercicios, objetivos y bibliografía.',
    'El gesto o botón «atrás» del celular cierra ventanas y vuelve a la pantalla anterior, en vez de cerrar la app.',
    'Deslizá de costado para pasar entre Ficha, Sesiones, Evolución, Rutina, Objetivos y Bibliografía.',
    'Deslizá hacia abajo para cerrar las ventanas, y tirá hacia abajo la lista de pacientes para sincronizar.',
    'Deshacer: al borrar una sesión, un ejercicio, un objetivo, una referencia o un paciente, tenés unos segundos para recuperarlo.',
    'Aviso al cerrar una sesión con cambios sin guardar.',
    '«Repetir ejercicios de la última sesión» al registrar una sesión nueva.',
    'Dar de alta pacientes: salen de la lista principal sin perder su historia.',
    'Sincronización más segura: si editás el mismo paciente en dos dispositivos, se combinan las sesiones, ejercicios y objetivos de ambos.',
    'Atajos de teclado en la compu y buscador rápido con Ctrl + K.',
    'Aviso de versión nueva con botón para actualizar, y este apartado de novedades.',
    'Barra lateral con nombres, recordatorio de respaldo mensual y textos corregidos.']},
  {v:'0.1',d:'2026-12-10',t:'Primera versión',items:[
    'Fichas por población: dolor crónico, deportista, traumatológico, neurológico e internado, con campos condicionales.',
    'Historia clínica, entrevista, evaluación por sistemas y cierre con diagnóstico, objetivos, facilitadores y barreras.',
    'Tests y cuestionarios a mano (TSK-11, PCS, HADS, PSEQ, STarT, TUG, Barthel, Lawton, SARA y más).',
    'Sesiones con EVA en diales, ejercicios con detalle, etiquetas y línea del tratamiento.',
    'Rutina con historial de progresión, objetivos con estado y bibliografía con PDF.',
    'Reevaluaciones con comparación estadística y gráfica.',
    'Exportar a Word y ficha en blanco para imprimir.',
    'Sincronización cifrada con tu Google Drive, app instalable y uso sin internet.']}];
const LS={get(k){try{return localStorage.getItem('healper.'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('healper.'+k,v)}catch(e){}}};
const normTxt=s=>(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const isMobile=()=>window.matchMedia('(max-width:760px)').matches||('ontouchstart' in window&&window.matchMedia('(pointer:coarse)').matches);

/* ---------- novedades ---------- */
function changelogHTML(n){return CHANGELOG.slice(0,n||CHANGELOG.length).map(c=>`<section class="clog"><h3><span class="vtag">${esc(c.v)}</span>${esc(c.t)} <small class="muted">· ${fmtD(c.d)}</small></h3><ul>${c.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}
function novedadesCardHTML(){return `<section class="card"><h3>Healper ${APP_VERSION}</h3><p class="muted small" style="margin-top:0">Qué cambió en cada versión.</p>
  ${changelogHTML(1)}<div class="row" style="padding:0;gap:8px;flex-wrap:wrap"><button class="btn" data-a="novedades">Ver todas las versiones</button><button class="btn ghost" data-a="atajos">Atajos y gestos</button></div></section>`}
function novedadesSheet(first){openSheet(`<h2>${first?`Novedades de la versión ${APP_VERSION}`:'Novedades'}</h2>${first?'<p class="muted">Esto es lo que cambió desde la última vez que abriste Healper.</p>':''}
  ${changelogHTML(first?1:0)}<div class="actions"><button class="btn ghost" data-a="atajos">Atajos y gestos</button><span class="sp"></span><button class="btn pri" data-a="close">Listo</button></div>`)}
function atajosSheet(){const k=(a,b)=>`<div class="kb"><span>${a}</span><span>${b}</span></div>`;
  openSheet(`<h2>Atajos y gestos</h2><h3 class="rvh">En la compu</h3><div class="kbs">
  ${k('<kbd>Ctrl</kbd> + <kbd>K</kbd>','Buscador rápido de pacientes y acciones')}${k('<kbd>N</kbd>','Nuevo paciente')}${k('<kbd>/</kbd>','Buscar paciente')}
  ${k('<kbd>S</kbd>','Nueva sesión (dentro de un paciente)')}${k('<kbd>1</kbd> a <kbd>6</kbd>','Ir a Ficha, Sesiones, Evolución, Rutina, Objetivos o Bibliografía')}
  ${k('<kbd>0</kbd>–<kbd>9</kbd>','EVA antes y después, en la ventana de sesión')}${k('<kbd>Ctrl</kbd> + <kbd>Enter</kbd>','Guardar la sesión')}${k('<kbd>Esc</kbd>','Cerrar la ventana abierta')}
  ${k('Clic derecho','Opciones de un paciente, sesión, ejercicio, objetivo o referencia')}${k('<kbd>?</kbd>','Esta ayuda')}</div>
  <h3 class="rvh">En el celular</h3><div class="kbs">${k('Mantener apretado','Opciones de un paciente, sesión, ejercicio, objetivo o referencia')}
  ${k('Deslizar de costado','Pasar entre las pestañas del paciente')}${k('Deslizar hacia abajo','Cerrar la ventana abierta')}${k('Tirar hacia abajo la lista','Sincronizar con tu Drive')}${k('Gesto «atrás»','Cerrar o volver a la pantalla anterior')}</div>
  <div class="actions"><span class="sp"></span><button class="btn pri" data-a="close">Listo</button></div>`)}
function maybeShowNovedades(){const seen=LS.get('seen');if(seen===APP_VERSION)return;LS.set('seen',APP_VERSION);
  const upgraded=seen?seen!==APP_VERSION:(DATA.patients.length>0||V.on||!!V.localEnc);if(upgraded&&S.view!=='lock'&&$('#sheet').hidden)setTimeout(()=>{if($('#sheet').hidden)novedadesSheet(true)},700)}

/* ---------- aviso de versión nueva (solo la app publicada) ---------- */
let updShown=false;
async function checkUpdate(){if(!window.HEALPER_BUILD||updShown||!navigator.onLine)return;
  try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const j=await r.json();
    if(j.build&&j.build!==window.HEALPER_BUILD){updShown=true;showUpdBar(j.v)}}catch(e){}}
function showUpdBar(v){if($('#updBar'))return;const d=document.createElement('div');d.id='updBar';d.className='updbar';d.setAttribute('role','status');
  d.innerHTML=`<span>Hay una versión nueva de Healper${v?` (${esc(v)})`:''}</span><button class="btn pri small" data-a="doUpdate">Actualizar</button><button class="btn ghost small" data-a="updLater" aria-label="Más tarde">Más tarde</button>`;document.body.appendChild(d)}
async function doUpdate(b){if(b){b.disabled=true;b.textContent='Actualizando…'}clearTimeout(saveT);await writeNow();
  try{const res=await fetch('./index.html',{cache:'reload'});if(res.ok&&window.caches){const c=await caches.open('healper-v1');await c.put(new URL('./index.html',location.href).href,res.clone())}}catch(e){}
  location.reload()}

/* ---------- «atrás» del celular y del navegador ---------- */
/* La historia del navegador se mantiene en una cola: cada «atrás» programático espera su popstate antes de seguir,
   así nunca se desincroniza (antes, cerrar una ventana y abrir una pantalla en el mismo toque podía dejar la historia corrida). */
const NAV={ready:false,stack:[],q:[],busy:false,done:null,to:0};
function navInit(){if(NAV.ready)return;try{history.replaceState({h:'base',i:0},'');NAV.ready=true;NAV.stack=[]}catch(e){}}
function navOp(op){if(!NAV.ready)return;NAV.q.push(op);navRun()}
function navRun(){if(NAV.busy||!NAV.q.length)return;const op=NAV.q.shift();
  if(op.t==='push'){try{history.pushState({h:op.k,i:op.i},'')}catch(e){}navRun();return}
  NAV.busy=true;const done=()=>{if(!NAV.busy)return;NAV.busy=false;NAV.done=null;clearTimeout(NAV.to);navRun()};
  NAV.done=done;NAV.to=setTimeout(done,800);try{history.go(op.n)}catch(e){done()}}
const navTop=()=>NAV.stack[NAV.stack.length-1];
function navPush(kind){if(!NAV.ready)return;NAV.stack.push(kind);navOp({t:'push',k:kind,i:NAV.stack.length})}
function navPop(n){n=Math.min(n||1,NAV.stack.length);if(!n||!NAV.ready)return;NAV.stack.splice(-n);navOp({t:'go',n:-n})}
function navSheetOpened(){if(navTop()!=='sheet')navPush('sheet')}
function navSheetClosed(){if(navTop()==='sheet')navPop(1)}
function navView(from,to){if(!NAV.ready||from===to||to==='lock'||from==='lock')return;
  if(to==='home')navPop(NAV.stack.length);else{if(navTop()==='sheet')navPop(1);navPush('view')}}
function viewBack(){const g=v=>go(v,undefined,undefined,true);if(S.view==='backup'&&(S.prev==='patient'||S.prev==='fitp')&&P())g(S.prev);else if(S.view==='fitp'||(S.view==='backup'&&S.prev==='fit'))g('fit');else g('home')}
function navBack(){if(NAV.ready&&navTop()==='view'&&$('#sheet').hidden){navPop(1);viewBack();return true}return false}
window.addEventListener('popstate',e=>{if(NAV.done){NAV.done();return}if(!NAV.ready)return;
  const i=e.state&&typeof e.state.i==='number'?e.state.i:0;
  if(i>NAV.stack.length){navOp({t:'go',n:-(i-NAV.stack.length)});return}
  closeCtx();closePal();
  while(NAV.stack.length>i){const top=navTop();
    if(top==='sheet'){if(!$('#sheet').hidden){if(sesDirtyGuard()){for(let k=i+1;k<=NAV.stack.length;k++)navOp({t:'push',k:NAV.stack[k-1],i:k});return}closeSheetNow(true)}NAV.stack.pop()}
    else{NAV.stack.pop();if(!$('#sheet').hidden)closeSheetNow(true);viewBack()}}});

/* ---------- cambios sin guardar en la ventana de sesión ---------- */
const sesSnap=()=>{if(!draft||draft._kind!=='ses')return null;const v=id=>{const e=$(id);return e?e.value:''};
  return JSON.stringify([draft.evaPre,draft.evaPost,draft.tags,draft.hechos,draft.det||{},draft.extra||[],!!draft.reeval,v('#sDate'),v('#sNota').trim(),v('#sPlan').trim()])};
function sesMarkClean(){if(draft&&draft._kind==='ses')draft._orig=sesSnap()}
function sesDirty(){return !!(draft&&draft._kind==='ses'&&draft._orig&&sesSnap()!==draft._orig)}
function sesDirtyGuard(){if(!sesDirty())return false;const bd=$('#sheetBody');if(!bd)return false;let bar=$('#discardBar');
  if(!bar){bd.insertAdjacentHTML('afterbegin',`<div id="discardBar" class="discard" role="alert"><span>Tenés cambios sin guardar en esta sesión.</span><button class="btn small" data-a="keepEdit">Seguir editando</button><button class="btn danger small" data-a="discardSes">Descartar</button></div>`);bar=$('#discardBar')}
  $('.sheet-card').scrollTop=0;bar.classList.remove('flash');void bar.offsetWidth;bar.classList.add('flash');return true}

/* ---------- avisos con «Deshacer» ---------- */
function toastUndo(msg,undo,ms){const el=$('#toast');el.innerHTML=`<span>${esc(msg)}</span><button type="button" class="tbtn">Deshacer</button>`;el.classList.add('on','act');clearTimeout(el._t);
  let used=false;el.querySelector('.tbtn').onclick=()=>{if(used)return;used=true;el.classList.remove('on','act');try{undo()}catch(e){}};
  el._t=setTimeout(()=>{el.classList.remove('on','act')},ms||7000);return ()=>used}
function delLater(fids,wasUndone,ms){setTimeout(()=>{if(!wasUndone())fids.forEach(f=>delFile(f))},(ms||7000)+500)}
const findP=id=>DATA.patients.find(x=>x.id===id);

/* ---------- menú contextual ---------- */
let CTX=null;
function ctxItems(el){const p=P(),id=el.dataset.id,par=el.dataset.par;const it=[];
  const kind=el.dataset.ctx||(el.classList.contains('pcard')||el.classList.contains('av')?'pac':el.classList.contains('scard')?'ses':el.classList.contains('rmain')?'rut':el.classList.contains('o-txt')?'obj':'');
  {const fr=fitCtx(kind,el);if(fr!==undefined)return fr}if(kind==='pac'&&isFit(findP(id)))return fitCtx('fit',el);if(kind==='rut'&&isFit(p))return fitRutCtx(p,id);
  if(kind==='pac'){const q=findP(id);if(!q)return null;
    it.push({l:'Abrir',f:()=>openPatient(q.id)},{l:'Nueva sesión',f:()=>{openPatient(q.id,'sesiones');sesSheet(q)}},{l:'Exportar ficha',f:()=>{S.pid=q.id;exportSheet(q)}},
      {l:'Cambiar población',f:()=>{S.pid=q.id;draft={pops:q.pops.slice()};popSheet('Población del paciente',q.pops,'data-a="savePops"')}},
      {l:q.alta?'Reactivar paciente':'Dar de alta',f:()=>toggleAlta(q)},{l:'Eliminar paciente',d:1,f:()=>{if(S.pid!==q.id||S.view!=='patient')openPatient(q.id);askDelP(q)}});return {t:pcode(q),it}}
  if(!p)return null;
  if(kind==='ses'){const s=p.ses.find(x=>x.id===id);if(!s)return null;
    it.push({l:'Editar',f:()=>sesSheet(p,s)},{l:'Repetir en una sesión nueva',f:()=>{sesSheet(p);repeatInto(p,s)}},{l:'Copiar como texto',f:()=>copyTxt(sesTxt(p,s),'Sesión copiada')},{l:'Eliminar sesión',d:1,f:()=>delSes(p,s.id)});
    return {t:`Sesión del ${fmtD(s.date)}`,it}}
  if(kind==='rut'){const i=p.rut.findIndex(x=>x.id===id);if(i<0)return null;const r=p.rut[i];
    it.push({l:'Editar e historial',f:()=>rSheet(r)});if(i>0)it.push({l:'Subir',f:()=>moveR(p,i,-1)});if(i<p.rut.length-1)it.push({l:'Bajar',f:()=>moveR(p,i,1)});
    it.push({l:'Duplicar',f:()=>{const c=JSON.parse(JSON.stringify(r));c.id=uid();c.hist=[];p.rut.splice(i+1,0,c);touch(p);rerender();toast('Ejercicio duplicado')}},{l:'Quitar de la rutina',d:1,f:()=>delRut(p,r.id)});
    return {t:r.name,it}}
  if(kind==='obj'){const o=findO(p,id,par);if(!o)return null;
    it.push({l:'Editar',f:()=>oSheet(o,par)});for(const [k,l] of Object.entries(STL))if(o.status!==k)it.push({l:'Marcar: '+l,f:()=>{o.status=k;touch(p);rerender()}});
    it.push({l:'Eliminar objetivo',d:1,f:()=>delObj(p,id,par)});return {t:par?'Objetivo específico':'Objetivo general',it}}
  if(kind==='bib'){const b=p.bib.find(x=>x.id===id);if(!b)return null;
    if(httpsOk(b.url))it.push({l:'Abrir link',f:()=>window.open(b.url,'_blank','noopener')});
    it.push({l:'Copiar cita',f:()=>copyTxt(b.cita,'Cita copiada')},{l:'Editar',f:()=>bSheet(b)},{l:'Eliminar referencia',d:1,f:()=>delBib(p,b.id)});return {t:'Referencia',it}}
  return null}
function openCtx(el,x,y,touch){const m=ctxItems(el);if(!m)return false;closeCtx();CTX=m;
  if(touch||isMobile()){openSheet(`<h2 class="ctxh">${esc(m.t)}</h2><div class="mlist">${m.it.map((o,i)=>`<button class="mitem${o.d?' danger':''}" data-cxi="${i}"><b>${esc(o.l)}</b></button>`).join('')}</div><div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cerrar</button></div>`);return true}
  const d=document.createElement('div');d.id='ctxMenu';d.className='ctxm';d.setAttribute('role','menu');
  d.innerHTML=`<div class="ctxt">${esc(m.t)}</div>`+m.it.map((o,i)=>`<button role="menuitem" class="${o.d?'danger':''}" data-cxi="${i}">${esc(o.l)}</button>`).join('');
  d._t=Date.now();document.body.appendChild(d);const W=d.offsetWidth,H=d.offsetHeight;d.style.left=Math.max(8,Math.min(x,innerWidth-W-8))+'px';d.style.top=Math.max(8,Math.min(y,innerHeight-H-8))+'px';
  const f=d.querySelector('button');if(f)f.focus({preventScroll:true});return true}
function closeCtx(){const d=$('#ctxMenu');if(d)d.remove()}
const CTX_SEL='.pcard[data-id],.av[data-id],.scard[data-id],.rmain[data-id],.o-txt[data-id],[data-ctx][data-id]';
document.addEventListener('click',e=>{const c=e.target.closest('[data-cxi]');if(c&&CTX){e.stopImmediatePropagation();e.preventDefault();const o=CTX.it[+c.dataset.cxi];const inSheet=!$('#ctxMenu');closeCtx();if(inSheet&&!$('#sheet').hidden)closeSheetNow(true);CTX=null;if(o)o.f();if(inSheet)setTimeout(()=>{if($('#sheet').hidden)navSheetClosed()},0);return}
  if($('#ctxMenu')&&!e.target.closest('#ctxMenu'))closeCtx()},true);
let lpT=null,lpFired=0,lastTouch=0;
document.addEventListener('contextmenu',e=>{const el=e.target.closest(CTX_SEL);if(!el||e.target.closest('input,textarea'))return;
  if(Date.now()-lpFired<800){e.preventDefault();return}
  const touch=Date.now()-lastTouch<1200;if(openCtx(el,e.clientX,e.clientY,touch)){e.preventDefault();if(touch)lpFired=Date.now()}});
document.addEventListener('touchstart',e=>{lastTouch=Date.now();const el=e.target.closest(CTX_SEL);clearTimeout(lpT);if(!el||e.touches.length>1)return;
  const t=e.touches[0],x0=t.clientX,y0=t.clientY;el._lp={x0,y0};
  lpT=setTimeout(()=>{if(!el._lp)return;if(openCtx(el,x0,y0,true)){lpFired=Date.now();try{navigator.vibrate&&navigator.vibrate(12)}catch(err){}}},520)},{passive:true});
document.addEventListener('touchmove',e=>{const t=e.touches[0];const el=e.target.closest(CTX_SEL);if(el&&el._lp&&(Math.abs(t.clientX-el._lp.x0)>10||Math.abs(t.clientY-el._lp.y0)>10)){clearTimeout(lpT);el._lp=null}},{passive:true});
document.addEventListener('touchend',e=>{clearTimeout(lpT);const el=e.target.closest(CTX_SEL);if(el)el._lp=null;if(Date.now()-lpFired<700&&e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener('click',e=>{if(Date.now()-lpFired<700&&e.target.closest(CTX_SEL)){e.stopImmediatePropagation();e.preventDefault()}},true);
window.addEventListener('scroll',()=>{const d=$('#ctxMenu');if(d&&Date.now()-d._t>350)closeCtx()},{passive:true});window.addEventListener('resize',closeCtx);

/* ---------- acciones con deshacer ---------- */
function delSes(p,sid){const pid=p.id,i=p.ses.findIndex(x=>x.id===sid);if(i<0)return;const snap=JSON.parse(JSON.stringify(p.ses[i]));
  p.ses.splice(i,1);touch(p);rerender();toastUndo('Sesión borrada',()=>{const q=findP(pid);if(!q||q.ses.some(x=>x.id===sid))return;q.ses.push(snap);touch(q);rerender();toast('Sesión recuperada')})}
function delRut(p,rid){const pid=p.id,i=p.rut.findIndex(x=>x.id===rid);if(i<0)return;keepNames(p,rid);const snap=JSON.parse(JSON.stringify(p.rut[i]));
  p.rut.splice(i,1);touch(p);rerender();toastUndo(`«${snap.name}» quitado de la rutina`,()=>{const q=findP(pid);if(!q||q.rut.some(x=>x.id===rid))return;q.rut.splice(Math.min(i,q.rut.length),0,snap);touch(q);rerender()})}
function delObj(p,oid,par){const pid=p.id;let snap,idx;
  if(par){const o=p.objs.find(x=>x.id===par);if(!o)return;idx=o.spec.findIndex(s=>s.id===oid);if(idx<0)return;snap=o.spec.splice(idx,1)[0]}
  else{idx=p.objs.findIndex(x=>x.id===oid);if(idx<0)return;snap=p.objs.splice(idx,1)[0]}
  touch(p);rerender();toastUndo('Objetivo borrado',()=>{const q=findP(pid);if(!q)return;if(par){const o=q.objs.find(x=>x.id===par);if(!o)return;o.spec.splice(Math.min(idx,o.spec.length),0,snap)}else q.objs.splice(Math.min(idx,q.objs.length),0,snap);touch(q);rerender()})}
function delBib(p,bid){const pid=p.id,i=p.bib.findIndex(x=>x.id===bid);if(i<0)return;const snap=JSON.parse(JSON.stringify(p.bib[i]));
  p.bib.splice(i,1);touch(p);rerender();const used=toastUndo('Referencia borrada',()=>{const q=findP(pid);if(!q||q.bib.some(x=>x.id===bid))return;q.bib.splice(Math.min(i,q.bib.length),0,snap);touch(q);rerender()});
  if(snap.fileId)delLater([snap.fileId],used)}
function delPatient(p){const snap=JSON.parse(JSON.stringify(p)),pid=p.id,code=pcode(p),fids=fileIds(p);
  DATA.patients=DATA.patients.filter(x=>x.id!==pid);DATA.del[pid]=Date.now();schedPush(pid,1);save();if(!$('#sheet').hidden)closeSheetNow(true);go(isFit(snap)?'fit':'home');
  const used=toastUndo(`${code} eliminado`,()=>{if(findP(pid))return;delete DATA.del[pid];snap.updated=Date.now();DATA.patients.push(snap);schedPush(pid,1);save();render();toast(`${code} recuperado`)},9000);
  delLater(fids,used,9000)}
function askDelP(p){S.pid=p.id;const b=document.createElement('button');b.dataset.a='delP';b.hidden=true;document.body.appendChild(b);b.click();b.remove()}
function moveR(p,i,d){const j=i+d;if(j<0||j>=p.rut.length)return;[p.rut[i],p.rut[j]]=[p.rut[j],p.rut[i]];touch(p);rerender()}
function toggleAlta(p){if(p.alta){delete p.alta;toast(`${pcode(p)} vuelve a tus pacientes activos`)}else{p.alta=today();toast(`${pcode(p)} dado de alta`)}touch(p);render()}
function openPatient(id,tab){if(isFit(findP(id))){openFit(id,tab);return}S.blk='hc';S.sys=null;if(!$('#sheet').hidden)closeSheetNow(true);go('patient',id,tab||LAST[id]||(findP(id)&&findP(id).ses.length?'sesiones':'ficha'))}
async function copyTxt(t,ok){try{await navigator.clipboard.writeText(t);toast(ok||'Copiado')}catch(e){openSheet(`<h2>Copiar</h2><textarea rows="8" readonly>${esc(t)}</textarea><div class="actions"><span class="sp"></span><button class="btn pri" data-a="close">Cerrar</button></div>`)}}
function sesTxt(p,s){return [`${pcode(p)} · sesión del ${fmtD(s.date)}${s.reeval?' (reevaluación)':''}`,s.evaPre!=null||s.evaPost!=null?`EVA: ${s.evaPre??'–'} → ${s.evaPost??'–'}`:'',sesExTxt(p,s),(s.tags||[]).length?'Etiquetas: '+s.tags.join(', '):'',s.nota?'Nota: '+s.nota:'',s.plan?'Para la próxima: '+s.plan:''].filter(Boolean).join('\n')}
/* repetir ejercicios de una sesión anterior en la sesión nueva abierta */
function repeatInto(p,src){if(!draft||draft._kind!=='ses'||!src)return;const ids=new Set(p.rut.map(r=>r.id));
  draft.hechos=(src.hechos||[]).filter(id=>ids.has(id));draft.det=JSON.parse(JSON.stringify(src.det||{}));for(const k of Object.keys(draft.det))if(!ids.has(k))delete draft.det[k];
  draft.extra=JSON.parse(JSON.stringify(src.extra||[]));draft._op=Object.keys(draft.det);const sx=$('#sEx');if(sx)sx.innerHTML=sesExHTML(p);toast(`Ejercicios de la sesión del ${fmtD(src.date)} copiados`)}

/* ---------- gestos del celular ---------- */
const NOSWIPE='input,textarea,select,.grip,.sets,.fcal,.tabs,.syschips,.dials,.dial,.chips,.lrt,.tablewrap,table,.rg,.bodymap,[data-noswipe],.seg,.sxd,.hscroll';
let sw=null;
document.addEventListener('touchstart',e=>{if(e.touches.length!==1){sw=null;return}const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now(),tg:e.target,sc:window.scrollY}},{passive:true});
document.addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,dt=Date.now()-sw.t,tg=sw.tg;sw=null;
  if(dt>650||Math.abs(dx)<75||Math.abs(dy)>50||Math.abs(dx)<Math.abs(dy)*1.8)return;
  if((S.view!=='patient'&&S.view!=='fitp')||!$('#sheet').hidden||Date.now()-lpFired<800||!tg.closest||!tg.closest('#view,#bandHost')||tg.closest(NOSWIPE))return;
  const TT=S.view==='fitp'?FTABS:TABS,i=TT.findIndex(([k])=>k===S.tab),j=i+(dx<0?1:-1);if(j<0||j>=TT.length)return;
  S.tab=TT[j][0];if(S.pid)LAST[S.pid]=S.tab;render();window.scrollTo(0,0);const v=$('#view');v.classList.remove('sl','sr');void v.offsetWidth;v.classList.add(dx<0?'sl':'sr');
  const tb=document.querySelector('.tabs [aria-selected=true]');if(tb)tb.scrollIntoView({block:'nearest',inline:'center'})},{passive:true});
/* deslizar hacia abajo para cerrar ventanas */
(()=>{let st=null;const card=()=>$('.sheet-card');
  document.addEventListener('touchstart',e=>{const c=card();if(!c||$('#sheet').hidden||!c.contains(e.target)||e.touches.length!==1)return;
    if(c.scrollTop>2||e.target.closest('input,textarea,select,.dial,.dials,.chips,.seg'))return;st={y:e.touches[0].clientY,dy:0,c}},{passive:true});
  document.addEventListener('touchmove',e=>{if(!st)return;st.dy=e.touches[0].clientY-st.y;if(st.dy>0&&st.c.scrollTop<=0){st.c.style.transition='none';st.c.style.transform=`translateY(${Math.min(st.dy,400)}px)`}else if(st.dy<0){st.c.style.transform='';st=null}},{passive:true});
  document.addEventListener('touchend',()=>{if(!st)return;const c=st.c,dy=st.dy;st=null;c.style.transition='transform .18s ease';
    if(dy>110){c.style.transform='';if(sesDirtyGuard()){return}closeSheet()}else c.style.transform='';setTimeout(()=>{c.style.transition=''},200)},{passive:true})})();
/* tirar hacia abajo la lista de pacientes para sincronizar */
(()=>{let st=null;const ind=()=>{let d=$('#ptr');if(!d){d=document.createElement('div');d.id='ptr';d.className='ptr';document.body.appendChild(d)}return d};
  document.addEventListener('touchstart',e=>{if((S.view!=='home'&&S.view!=='fit')||!$('#sheet').hidden||window.scrollY>0||e.touches.length!==1||typeof syncNow!=='function'||!V.on)return;
    if(e.target.closest('input,textarea'))return;st={y:e.touches[0].clientY,dy:0}},{passive:true});
  document.addEventListener('touchmove',e=>{if(!st)return;st.dy=e.touches[0].clientY-st.y;const d=ind();
    if(st.dy>12&&window.scrollY<=0){d.classList.add('on');d.style.transform=`translate(-50%,${Math.min(st.dy*.5,70)}px)`;d.textContent=st.dy>90?'Soltá para sincronizar':'Tirá para sincronizar';d.classList.toggle('ready',st.dy>90)}else{d.classList.remove('on')}},{passive:true});
  document.addEventListener('touchend',()=>{if(!st)return;const dy=st.dy;st=null;const d=ind();d.classList.remove('on','ready');d.style.transform='';if(dy>90)syncNow(true)},{passive:true})})();

/* ---------- atajos de teclado y buscador rápido ---------- */
let PAL=null;
function palItems(){const p=S.view==='patient'?P():null,it=[];
  const act=(l,h,f)=>it.push({l,h,f,k:'a'});
  if(p){act('Nueva sesión',pcode(p),()=>{S.tab='sesiones';LAST[p.id]='sesiones';render();sesSheet(p)});act('Exportar ficha',pcode(p),()=>exportSheet(p));
    TABS.forEach(([k,l])=>{if(k!==S.tab)act('Ir a '+l,pcode(p),()=>{S.tab=k;LAST[p.id]=k;render();window.scrollTo(0,0)})})}
  const fp=S.view==='fitp'?P():null;if(fp){const p=fp;act('Entrenar',pcode(p),()=>{S.tab='entrenar';LAST[p.id]='entrenar';render()});FTABS.forEach(([k,l])=>{if(k!==S.tab)act('Ir a '+l,pcode(p),()=>{S.tab=k;LAST[p.id]=k;render();window.scrollTo(0,0)})})}
  act('Fitness','Tu entrenamiento y tus atletas',()=>clickA('fit'));act('Nuevo atleta','Fitness',()=>{go('fit');clickA('fNew')});act('Atleta de ejemplo','Fitness: ver los gráficos',()=>clickA('fDemo'));
  act('Nuevo paciente','',()=>clickA('newP'));act('Ficha en blanco para imprimir','',()=>clickA('blank'));act('Mis pacientes','',()=>{S.q='';go('home')});
  act('Datos y seguridad','Respaldo, sincronización, novedades',()=>clickA('backup'));if(typeof syncNow==='function'&&V.on)act('Sincronizar ahora','Google Drive',()=>syncNow(true));
  act('Novedades','Versión '+APP_VERSION,()=>novedadesSheet());act('Atajos y gestos','',()=>atajosSheet());
  const pats=[...DATA.patients].sort((a,b)=>b.updated-a.updated).map(q=>isFit(q)?{l:pcode(q),h:['Fitness',q.f.obj||''].filter(Boolean).join(' · '),f:()=>openFit(q.id),k:'f'}:{l:pcode(q),h:[q.f.dx||q.f.motivo||'',q.alta?'de alta':''].filter(Boolean).join(' · '),f:()=>openPatient(q.id),k:'p',pops:q.pops.map(k=>POPL[k]).join(' ')});
  return pats.concat(it)}
function clickA(a){const b=document.createElement('button');b.dataset.a=a;b.hidden=true;document.body.appendChild(b);b.click();b.remove()}
function openPal(){if(PAL)return;closeCtx();const d=document.createElement('div');d.id='pal';d.className='pal';
  d.innerHTML=`<div class="palc" role="dialog" aria-label="Buscador rápido"><input id="palQ" placeholder="Buscar paciente o acción…" autocomplete="off" aria-label="Buscar"><ul id="palL" role="listbox"></ul><div class="palf"><span><kbd>↑</kbd><kbd>↓</kbd> elegir</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span></div></div>`;
  document.body.appendChild(d);PAL={all:palItems(),sel:0,list:[]};const q=$('#palQ');q.addEventListener('input',palRender);palRender();q.focus();
  d.addEventListener('mousedown',e=>{if(e.target===d){e.preventDefault();closePal()}});
  d.addEventListener('click',e=>{const li=e.target.closest('[data-pi]');if(li){palRun(+li.dataset.pi)}})}
function palRender(){if(!PAL)return;const q=normTxt($('#palQ').value.trim());const words=q.split(/\s+/).filter(Boolean);
  PAL.list=PAL.all.filter(x=>{const hay=normTxt(x.l+' '+(x.h||'')+' '+(x.pops||''));return words.every(w=>hay.includes(w))}).slice(0,12);PAL.sel=Math.min(PAL.sel,Math.max(0,PAL.list.length-1));
  $('#palL').innerHTML=PAL.list.length?PAL.list.map((x,i)=>`<li role="option" data-pi="${i}" aria-selected="${i===PAL.sel}" class="${x.k==='p'||x.k==='f'?'pp':'pa'}"><b>${esc(x.l)}</b>${x.h?`<span>${esc(x.h)}</span>`:''}<em>${x.k==='p'?'Paciente':x.k==='f'?'Fitness':'Acción'}</em></li>`).join(''):'<li class="pe">Sin resultados</li>'}
function palRun(i){const x=PAL&&PAL.list[i];closePal();if(x)setTimeout(x.f,0)}
function closePal(){const d=$('#pal');if(d)d.remove();PAL=null}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key==='k'||e.key==='K')){if(S.view==='lock')return;e.preventDefault();PAL?closePal():openPal();return}
  if(PAL){if(e.key==='Escape'){e.preventDefault();closePal()}else if(e.key==='ArrowDown'){e.preventDefault();PAL.sel=Math.min(PAL.sel+1,PAL.list.length-1);palRender()}
    else if(e.key==='ArrowUp'){e.preventDefault();PAL.sel=Math.max(PAL.sel-1,0);palRender()}else if(e.key==='Enter'){e.preventDefault();palRun(PAL.sel)}return}
  if($('#ctxMenu')){if(e.key==='Escape'){e.preventDefault();closeCtx()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const bs=[...document.querySelectorAll('#ctxMenu button')],i=bs.indexOf(document.activeElement);const n=bs[(i+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length];if(n)n.focus()}return}
  const tg=e.target,typing=tg&&(/INPUT|TEXTAREA|SELECT/.test(tg.tagName)||tg.isContentEditable);
  if(typing||e.ctrlKey||e.metaKey||e.altKey||!$('#sheet').hidden||S.view==='lock')return;
  const k=e.key;
  if(k==='?'){e.preventDefault();atajosSheet()}
  else if(k==='n'||k==='N'){e.preventDefault();clickA(inFit()?'fNew':'newP')}
  else if(k==='/'){e.preventDefault();if(S.view!=='home'){S.q='';go('home')}setTimeout(()=>{const q=$('#q');if(q)q.focus()},30)}
  else if((k==='s'||k==='S')&&S.view==='patient'&&P()){e.preventDefault();const p=P();S.tab='sesiones';LAST[p.id]='sesiones';render();sesSheet(p)}
  else if(/^[1-4]$/.test(k)&&S.view==='fitp'&&P()){e.preventDefault();S.tab=FTABS[+k-1][0];LAST[S.pid]=S.tab;render();window.scrollTo(0,0)}
  else if(/^[1-6]$/.test(k)&&S.view==='patient'&&P()){e.preventDefault();S.tab=TABS[+k-1][0];LAST[S.pid]=S.tab;render();window.scrollTo(0,0)}});

/* ---------- recordatorio de respaldo ---------- */
function backupBannerHTML(){if(!DATA.patients.length||S.view!=='home')return '';const now=Date.now(),first=+(LS.get('first')||0);
  if(!first){LS.set('first',String(now));return ''}const last=+(LS.get('lastBackup')||0),snooze=+(LS.get('bkSnooze')||0);
  if(now<snooze||now-Math.max(last,first)<30*864e5)return '';
  return `<div class="banner bk"><span>${last?'Hace más de un mes que no descargás un respaldo.':'Todavía no descargaste ningún respaldo.'} Es tu salida si alguna vez olvidás la contraseña.</span><button class="btn small pri" data-a="bkNow">Descargar</button><button class="btn small ghost" data-a="bkLater">Más tarde</button></div>`}
function lastBackupTxt(){const l=+(LS.get('lastBackup')||0);return l?`Último respaldo descargado en este dispositivo: ${new Date(l).toLocaleDateString('es-UY',{day:'numeric',month:'short',year:'numeric'})}.`:'Todavía no descargaste un respaldo en este dispositivo.'}

/* ---------- varias ventanas abiertas a la vez (app instalada + pestaña): cada una se entera de lo que guarda la otra ---------- */
const BC=(()=>{try{return 'BroadcastChannel' in window?new BroadcastChannel('healper'):null}catch(e){return null}})(),TAB=Math.random().toString(36).slice(2);
let bcPending=false;
function bcSaved(){if(BC)try{BC.postMessage({t:'saved',id:TAB})}catch(e){}}
async function reloadFromDisk(){bcPending=false;if(!idb)return;try{const d=await req('kv','readonly',s=>s.get('data'));if(!d)return;
    if(d.enc){if(!V.key)return;loadData(await decJSON(V.key,d.enc))}else if(Array.isArray(d.patients))loadData(d);else return;
    if(S.view==='patient'&&!P())S.view='home';rerender();if(typeof updSync==='function')updSync()}catch(e){}}
if(BC)BC.onmessage=e=>{if(!e.data||e.data.t!=='saved'||e.data.id===TAB)return;if(saveT||!$('#sheet').hidden||(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))){bcPending=true;return}reloadFromDisk()};
setInterval(()=>{if(bcPending&&!saveT&&$('#sheet').hidden&&!(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))reloadFromDisk()},2000);

/* ---------- enganches ---------- */
let novChecked=false;
function afterRender(){document.body.dataset.view=S.view;fitAfterRender();if(!novChecked&&S.view!=='lock'){novChecked=true;navInit();maybeShowNovedades()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate()});
window.addEventListener('online',()=>setTimeout(checkUpdate,1500));
setTimeout(checkUpdate,3000);
