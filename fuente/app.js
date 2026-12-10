/* ================= UTILIDADES ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const isoDay=d=>{d=new Date(d);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const today=()=>isoDay(new Date());
const daysAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return isoDay(d)};
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const fmtD=s=>{if(!s)return'';const [y,m,d]=s.split('-');return `${+d} ${MES[m-1]} ${y}`};
const hasVal=v=>!(v===undefined||v===null||v===''||(Array.isArray(v)&&!v.length)||(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length));
const lab=(f,p)=>typeof f.l==='function'?f.l(p):f.l;

let DATA={v:2,patients:[],qtext:{},qfiles:{},del:{},su:0};
let idb=null,dl=null,draft=null,qDraft=null,tDraft=null,tState={run:false,t0:0,iv:null};
const memFiles=new Map(),urlCache=new Map(),OPEN=new Set(),INIT=new Set();
const LAST={},MAXF=25*1024*1024;
const S={view:'home',prev:'home',pid:null,tab:'ficha',blk:'hc',sys:null,q:''};

/* ================= ALMACENAMIENTO LOCAL ================= */
function openDB(){return new Promise(res=>{try{const r=indexedDB.open('fichas-kine',1);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('files'))d.createObjectStore('files')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}})}
function req(store,mode,fn){return new Promise((res,rej)=>{try{const t=idb.transaction(store,mode);const r=fn(t.objectStore(store));
  t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}catch(e){rej(e)}})}
let saveT,statT;
function setStatus(t,bad){const s=$('#status');s.textContent=t;s.classList.toggle('bad',!!bad);clearTimeout(statT);if(t==='Guardado')statT=setTimeout(()=>{s.textContent=''},1500)}
function save(){clearTimeout(saveT);setStatus('Guardando…');saveT=setTimeout(writeNow,300)}
async function writeNow(){saveT=null;if(V.localEnc&&!V.key)return;if(!idb){setStatus('Sin guardar',true);return}
  try{if(V.key){const enc=await encJSON(V.key,DATA);await req('kv','readwrite',s=>s.put({v:2,enc,salt:b64(V.salt),iter:V.iter},'data'))}
    else await req('kv','readwrite',s=>s.put(JSON.parse(JSON.stringify(DATA)),'data'));setStatus('Guardado');if(typeof bcSaved==='function')bcSaved()}catch(e){setStatus('Error al guardar',true)}}
async function putLocal(id,blob){if(idb){try{await req('files','readwrite',s=>s.put(blob,id));return}catch(e){}}memFiles.set(id,blob)}
async function getLocal(id){if(memFiles.has(id))return memFiles.get(id);if(!idb)return null;try{return await req('files','readonly',s=>s.get(id))}catch(e){return null}}
async function delLocal(id){if(!id)return;memFiles.delete(id);if(urlCache.has(id)){URL.revokeObjectURL(urlCache.get(id));urlCache.delete(id)}if(idb){try{await req('files','readwrite',s=>s.delete(id))}catch(e){}}}
async function fileURL(id){if(urlCache.has(id))return urlCache.get(id);const b=await getFile(id);if(!b)return null;const u=URL.createObjectURL(b);urlCache.set(id,u);return u}

/* ================= MODELO ================= */
function newPatient(o){return Object.assign({id:uid(),pops:[],f:{},tests:[],na:{},objs:[],rut:[],rutInd:'',ses:[],bib:[],created:Date.now(),updated:Date.now()},o)}
function migrate(p){
  if(p&&p.f&&typeof p.f==='object'){const n=newPatient({});Object.assign(n,p);['pops','tests','objs','rut','ses','bib'].forEach(k=>{if(!Array.isArray(n[k]))n[k]=[]});if(!n.na||typeof n.na!=='object')n.na={};return n}
  /* versión 1 → versión 2 */
  const c=p.cif||{},f={};
  if(p.code)f.code=p.code;if(p.age)f.edad=p.age;if(p.occ)f.ocup=p.occ;if(p.motivo)f.motivo=p.motivo;if(p.dxMed)f.dx=p.dxMed;if(p.antec)f.antecOtros=p.antec;if(p.medic)f.meds=p.medic;
  if(p.sex)f.sexo=({F:'Femenino',M:'Masculino'})[String(p.sex).trim().toUpperCase()]||p.sex;
  const dk=[c.fun&&'Deficiencias: '+c.fun,c.act&&'Actividad: '+c.act,c.par&&'Participación: '+c.par].filter(Boolean).join('\n');if(dk)f.dxk=dk;
  const lg=[p.name&&'Nombre: '+p.name,p.evalIni&&'Evaluación inicial: '+p.evalIni,c.ctx&&'Factores contextuales: '+c.ctx,p.notas&&'Notas: '+p.notas].filter(Boolean).join('\n');if(lg)f.legacy=lg;
  return newPatient({id:p.id||uid(),f,objs:p.objs||[],rut:p.rut||[],rutInd:p.rutInd||'',ses:p.ses||[],bib:p.bib||[],created:p.created||Date.now(),updated:p.updated||Date.now()})}
const P=()=>DATA.patients.find(p=>p.id===S.pid);
const pcode=p=>p.f.code||'Sin código';
function touch(p){if(p){p.updated=Date.now();schedPush(p.id)}save()}
const bySesDate=(a,b)=>a.date.localeCompare(b.date);
function fileIds(p){const ids=p.bib.map(b=>b.fileId).filter(Boolean);(p.f.est||[]).forEach(s=>(s.imgs||[]).forEach(i=>ids.push(i.id)));return ids}

/* ================= INTERFAZ GENERAL ================= */
function toast(t){const el=$('#toast');el.textContent=t;el.classList.remove('act');el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),2600)}
function openSheet(html,wide){const was=$('#sheet').hidden;$('#sheetBody').innerHTML=html;$('.sheet-card').classList.toggle('wide',!!wide);$('#sheet').hidden=false;document.body.classList.add('lock');$('.sheet-card').scrollTop=0;if(was&&typeof navSheetOpened==='function')navSheetOpened()}
function closeSheet(force){if(!force&&typeof sesDirtyGuard==='function'&&sesDirtyGuard())return;closeSheetNow()}
function closeSheetNow(keepNav){const wasTest=!!(qDraft||tDraft);$('#sheet').hidden=true;$('.sheet-card').style.transform='';document.body.classList.remove('lock');draft=null;stopTimer(true);qDraft=null;tDraft=null;
  if(!keepNav&&typeof navSheetClosed==='function')navSheetClosed();
  if(S.reeval){if(wasTest){reevalSheet();return}S.reeval=null;if(S.view==='patient')rerender()}}
function armed(b,label){if(b.dataset.armed)return true;b.dataset.armed='1';b.textContent=label||'¿Seguro? Tocá de nuevo';return false}
function grow(t){t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,640)+'px'}
function go(view,pid,tab,noHist){const from=S.view;S.view=view;if(pid!==undefined)S.pid=pid;if(tab)S.tab=tab;render();window.scrollTo(0,0);if(!noHist&&typeof navView==='function')navView(from,view)}
function rerender(){const y=window.scrollY;render();window.scrollTo(0,y)}

const TABS=[['ficha','Ficha'],['sesiones','Sesiones'],['evolucion','Evolución'],['rutina','Rutina'],['objetivos','Objetivos'],['biblio','Bibliografía']];
function render(){const v=$('#view'),p=P(),th=$('#tabsHost'),bh=$('#bandHost'),sd=$('#side');
  $('#back').hidden=S.view==='home'||S.view==='lock';$('#menuBtn').hidden=S.view==='lock';th.innerHTML='';bh.innerHTML='';sd.hidden=true;
  $('.rail').hidden=S.view==='lock';$('#recents').innerHTML=S.view==='lock'?'':recentsHTML();$('#navHome').setAttribute('aria-current',S.view==='home');
  if(S.view==='lock'){$('#ttl').textContent='Bloqueado';v.innerHTML=lockHTML();return}
  if(S.view==='home'){$('#ttl').textContent='Mis pacientes';v.innerHTML=homeHTML()}
  else if(S.view==='backup'){$('#ttl').textContent='Datos y seguridad';v.innerHTML=backupHTML()}
  else if(p){$('#ttl').textContent=pcode(p);bh.innerHTML=pBandHTML(p);sd.hidden=false;sd.innerHTML=sideHTML(p);
    th.innerHTML=`<nav class="tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" aria-selected="${S.tab===k}" data-a="tab" data-t="${k}">${l}${k==='sesiones'&&p.ses.length?` <span class="cnt">${p.ses.length}</span>`:''}</button>`).join('')}</nav>`;
    const fn={ficha:fichaHTML,sesiones:sesHTML,evolucion:evoHTML,rutina:rutHTML,objetivos:objHTML,biblio:bibHTML}[S.tab]||fichaHTML;
    v.innerHTML=`<div class="wrap">${fn(p)}</div>`;
    if(S.tab==='sesiones')drawEva(p);
    if(S.tab==='evolucion')drawEvo(p);
    if(S.tab==='ficha'){hydrateThumbs();const nav=document.querySelector('.syschips'),c=nav&&nav.querySelector('[aria-pressed=true]');if(c)nav.scrollLeft=c.offsetLeft-nav.clientWidth/2+c.clientWidth/2}
    v.querySelectorAll('textarea').forEach(grow)}
  else{S.view='home';render()}
  if(typeof afterRender==='function')afterRender()}

/* ================= INICIO ================= */
function lastSes(p){return [...p.ses].sort(bySesDate).pop()}
function homeHTML(){const q=S.q.trim().toLowerCase(),nAlta=DATA.patients.filter(p=>p.alta).length,hf=nAlta?(S.homeF||'act'):'act';
  const list=DATA.patients.filter(p=>q?true:hf==='alta'?!!p.alta:!p.alta).filter(p=>!q||[p.f.code,p.f.dx,p.f.motivo,...p.pops.map(k=>POPL[k])].join(' ').toLowerCase().includes(q)).sort((a,b)=>b.updated-a.updated);
  const ban=cloudBannerHTML()+(typeof backupBannerHTML==='function'?backupBannerHTML():'');
  if(!DATA.patients.length)return `<div class="wrap">${ban}<div class="empty"><div class="emark" aria-hidden="true">＋</div><h2>Todavía no cargaste pacientes</h2>
    <p>Creá una ficha con un código o iniciales y elegí la población. La ficha se arma sola con lo que corresponde a cada una.</p>
    <p class="muted small">${V.on?'Tus fichas se guardan cifradas en este dispositivo y se sincronizan con tu nube.':'Por ahora los datos quedan solo en este dispositivo. Para tenerlos también en el celular, conectá la sincronización desde Datos y seguridad.'}</p>
    <button class="btn pri" data-a="newP">Crear primera ficha</button><button class="btn" data-a="demo">Ver un paciente de ejemplo</button><button class="btn" data-a="blank">Ficha en blanco</button></div></div>`;
  return `<div class="wrap">${ban}<div class="hhead"><h2>Mis pacientes</h2><span class="muted" style="margin-bottom:4px">${DATA.patients.length-nAlta} ${DATA.patients.length-nAlta===1?'activo':'activos'}${nAlta?` · ${nAlta} de alta`:''}</span>${nAlta?`<div class="seg hf"><button data-a="homeF" data-f="act" aria-pressed="${hf==='act'}">Activos</button><button data-a="homeF" data-f="alta" aria-pressed="${hf==='alta'}">De alta</button></div>`:''}</div>
  <div class="homebar"><input id="q" type="search" placeholder="Buscar por código, diagnóstico, población…" value="${esc(S.q)}" aria-label="Buscar paciente"><button class="btn pri" data-a="newP">+ Nuevo paciente</button><button class="btn" data-a="blank">Ficha en blanco</button></div>
  ${list.length?`<div class="pgrid">${list.map(p=>{const l=lastSes(p);return `<button class="pcard" data-a="openP" data-id="${esc(p.id)}">
    <span class="mini">${silhouette(p,46)}</span><span class="pi">
    <span class="pc-top"><b>${esc(pcode(p))}</b>${p.alta?'<span class="ptag altag">De alta</span>':''}${p.f.fnac||p.f.edad?`<span class="muted small">${esc(p.f.fnac?ageFrom(p.f.fnac):p.f.edad+' años')}</span>`:''}</span>
    ${p.pops.length?`<span class="ptags">${p.pops.map(k=>`<span class="ptag p-${k}">${esc(POPL[k])}</span>`).join('')}</span>`:''}
    <span class="small" style="color:var(--ink2)">${esc(p.f.dx||p.f.motivo||'Sin diagnóstico cargado')}</span>
    <span class="muted small">${p.ses.length} ${p.ses.length===1?'sesión':'sesiones'}${l?` · última ${fmtD(l.date)}${l.evaPre!=null?` · EVA ${l.evaPre}${l.evaPost!=null?' → '+l.evaPost:''}`:''}`:''}</span></span></button>`}).join('')}</div>`
  :`<p class="muted pad">${q?`Sin resultados para “${esc(S.q)}”.`:hf==='alta'?'No hay pacientes dados de alta.':'No hay pacientes activos. Los dados de alta están en «De alta».'}</p>`}</div>`}

/* ================= FICHA ================= */
const secVis=(p,sec)=>!sec.pops||has(p,...sec.pops);
const visFields=(p,sec)=>secVis(p,sec)?sec.f.filter(f=>(!f.pops||has(p,...f.pops))&&(!f.when||f.when(p))):[];
function isFilled(p,f){switch(f.type){case 'calc':case 'link':return null;case 'test':return (p.tests||[]).some(t=>t.k===f.k);
  case 'studies':return (p.f.est||[]).length>0;case 'objs':return p.objs.length>0;case 'age':return !!(p.f.fnac||p.f.edad);
  case 'lr':return (p.f[f.id]||[]).some(r=>r.d||r.i);case 'rom':return (p.f[f.id]||[]).some(r=>r.dA||r.dT||r.iA||r.iT);case 'battery':return null;default:return hasVal(p.f[f.id])}}
function secCount(p,sec){let t=0,n=0;for(const f of visFields(p,sec)){const x=isFilled(p,f);if(x===null)continue;t++;if(x)n++}return {n,t}}
function blockCount(p,b){let n=0,t=0;for(const s of b.secs){if(p.na[s.id])continue;const c=secCount(p,s);n+=c.n;t+=c.t}return {n,t}}
function fichaHTML(p){
  const bi=Math.max(0,BLOCKS.findIndex(b=>b.id===S.blk)),blk=BLOCKS[bi],next=BLOCKS[bi+1];
  const secs=blk.secs.filter(s=>visFields(p,s).length);
  const ik=p.id+':'+blk.id;if(!blk.nav&&!INIT.has(ik)){INIT.add(ik);if(secs[0])OPEN.add(p.id+':'+secs[0].id)}
  let body;
  if(blk.nav==='tiles'){const cur=secs.find(s=>s.id===S.sys);
    if(!cur)body=`<div class="tiles">${secs.map(s=>{const c=secCount(p,s),na=!!p.na[s.id],pc=c.t?Math.round(100*c.n/c.t):0;
      return `<button class="tile${na?' isna':c.t&&c.n===c.t?' full':c.n?' has':''}" data-a="sys" data-s="${s.id}"><b>${esc(s.t)}</b><span class="small" data-tcnt="${s.id}">${s.bat?`${batCount(p)} ${batCount(p)===1?'test aplicado':'tests aplicados'}`:na?'No aplica':`${c.n} de ${c.t}`}</span>${s.bat?'':`<span class="bar"><i data-tbar="${s.id}" style="width:${na?0:pc}%"></i></span>`}</button>`}).join('')}</div>`;
    else{const i=secs.indexOf(cur),pv=secs[i-1],nx=secs[i+1];
      body=`<nav class="syschips" aria-label="Sistemas"><button class="chip" data-a="sys" data-s="">Todos</button>${secs.map(s=>`<button class="chip" data-a="sys" data-s="${s.id}" aria-pressed="${s===cur}">${esc(s.t)}</button>`).join('')}</nav>
      ${secHTML(p,cur,1)}
      <div class="sysnext">${pv?`<button class="btn small" data-a="sys" data-s="${pv.id}">← ${esc(pv.t)}</button>`:'<span></span>'}${nx?`<button class="btn small soft" data-a="sys" data-s="${nx.id}">${esc(nx.t)} →</button>`:`<button class="btn small" data-a="sys" data-s="">Ver todos los sistemas</button>`}</div>`}}
  else body=secs.map(s=>secHTML(p,s)).join('');
  return `<nav class="seg" aria-label="Partes de la ficha">${BLOCKS.map((b,i)=>{const c=blockCount(p,b);return `<button data-a="blk" data-b="${b.id}" aria-pressed="${b.id===blk.id}"><span class="sn">${i+1}</span><span class="stx"><b>${b.t}</b><small data-bcnt="${b.id}">${c.n} de ${c.t}</small></span></button>`}).join('')}</nav>
  ${blk.nav&&S.sys?'':`<p class="bsub">${esc(blk.sub)}</p>`}
  ${body}
  ${blk.id==='cx'?'<button class="btn danger small delp" data-a="delP">Eliminar este paciente</button>':''}
  ${next&&!(blk.nav&&S.sys)?`<button class="btn big soft" data-a="blk" data-b="${next.id}">Seguir con ${esc(next.t)} →</button>`:''}`}
function secHTML(p,s,solo){const na=!!p.na[s.id],c=secCount(p,s),open=OPEN.has(p.id+':'+s.id);
  const cnt=na?'<span class="na">No aplica</span>':c.t?`<span class="sc${c.n?' has':''}${c.n===c.t?' full':''}" data-scnt="${s.id}">${c.n}/${c.t}</span>`:'';
  return `${solo?`<section class="sec solo${na?' isna':''}" data-sec="${s.id}"><div class="shead"><h2 class="st">${esc(s.t)}</h2>${cnt}</div>`
    :`<details class="sec${na?' isna':''}" data-sec="${s.id}"${open?' open':''}><summary><span class="st">${esc(s.t)}</span>${cnt}<span class="chev" aria-hidden="true"></span></summary>`}
  <div class="sbody">${na?`<p class="muted">Marcaste esta sección como no aplica para este paciente.</p><button type="button" class="btn small" data-a="naOff" data-sec="${s.id}">Volver a incluirla</button>`
  :`<div class="fgrid">${visFields(p,s).map(f=>fieldHTML(p,f)).join('')}</div>${['ident','cierre'].includes(s.id)?'':`<button type="button" class="btn ghost small naon" data-a="naOn" data-sec="${s.id}">No aplica a este paciente</button>`}`}</div>${solo?'</section>':'</details>'}`}
function optList(p,f){return (f.o||[]).filter(o=>typeof o==='string'||!o.pops||has(p,...o.pops)).map(o=>typeof o==='string'?o:o.v)}
function fieldHTML(p,f){const v=p.f[f.id],L=lab(f,p),id=f.id;
  const wrap=(inner,forId)=>`<div class="fld${f.half?' half':''}${f.type==='test'?' tfld':''}" data-wrap="${id}">${L?(forId?`<label class="fl" for="i-${id}">${esc(L)}</label>`:`<div class="fl">${esc(L)}</div>`):''}${inner}${f.hint?`<p class="hint">${esc(f.hint)}</p>`:''}</div>`;
  switch(f.type){
  case 'text':return wrap(`<input id="i-${id}" data-f="${id}" value="${esc(v)}" placeholder="${esc(f.ph||'')}" autocomplete="off">`,1);
  case 'area':return wrap(`<textarea id="i-${id}" data-f="${id}" rows="2" placeholder="${esc(f.ph||'')}">${esc(v)}</textarea>`,1);
  case 'num':return wrap(`<div class="unit"><input id="i-${id}" type="text" inputmode="decimal" autocomplete="off" data-f="${id}" value="${esc(v)}">${f.unit?`<span>${esc(f.unit)}</span>`:''}</div>`,1);
  case 'date':return wrap(`<input id="i-${id}" type="date" data-f="${id}" value="${esc(v)}">`,1);
  case 'age':return p.f.fnac?wrap(`<div class="calc">${esc(ageFrom(p.f.fnac))||'—'}</div>`):wrap(`<div class="unit"><input id="i-${id}" type="number" inputmode="numeric" data-f="${id}" value="${esc(v)}"><span>años</span></div>`,1);
  case 'calc':{const c=f.calc(p);return wrap(`<div class="calc">${c?esc(c):'<span class="muted">Se calcula con la fecha</span>'}</div>`)}
  case 'choice':{const os=optList(p,f);if(v&&!os.includes(v))os.push(v);return wrap(`<div class="chips">${os.map(o=>`<button type="button" class="chip" data-ch="${id}" data-v="${esc(o)}" aria-pressed="${v===o}">${esc(o)}</button>`).join('')}</div>`)}
  case 'multi':{const a=Array.isArray(v)?v:[],os=optList(p,f);a.forEach(x=>{if(!os.includes(x))os.push(x)});
    return wrap(`<div class="chips">${os.map(o=>`<button type="button" class="chip" data-mu="${id}" data-v="${esc(o)}" aria-pressed="${a.includes(o)}">${esc(o)}</button>`).join('')}</div>${f.other?`<input class="mt" data-f="${id}Otro" value="${esc(p.f[id+'Otro'])}" placeholder="Otro…" aria-label="Otro">`:''}`)}
  case 'checks':{const o=v&&typeof v==='object'?v:{},os=optList(p,f);Object.keys(o).forEach(k=>{if(!os.includes(k))os.push(k)});const on=os.filter(k=>k in o);
    return wrap(`<div class="chips">${os.map(k=>`<button type="button" class="chip" data-ck="${id}" data-v="${esc(k)}" aria-pressed="${k in o}">${esc(k)}</button>`).join('')}</div>
      ${f.detail&&on.length?`<div class="ckd">${on.map(k=>`<label class="mini"><span>${esc(k)}</span><input data-ckd="${id}" data-k="${esc(k)}" value="${esc(o[k])}" placeholder="${esc(f.detail)}"></label>`).join('')}</div>`:''}`)}
  case 'eva':return wrap(`<div class="eva-row">${Array.from({length:11},(_,i)=>`<button type="button" class="ev" data-ev="${id}" data-v="${i}" aria-pressed="${v===i}" aria-label="${esc(L)} ${i}">${i}</button>`).join('')}</div>`);
  case 'body':return wrap(bodyHTML(p,f));
  case 'lr':return wrap(lrHTML(p,f));
  case 'injuries':return wrap(injHTML(p,f));
  case 'studies':return wrap(estHTML(p,f));
  case 'objs':return wrap(`<div class="objbox">${objHTML(p,1)}</div>`);
  case 'link':{const src=p.f[f.src];return wrap(`<div class="linked">${src?`<p>${esc(src)}</p>`:'<p class="muted">Todavía no lo completaste en la entrevista.</p>'}<button type="button" class="btn ghost small" data-a="goField" data-src="${f.src}" data-b="${f.blk}">Editar en Entrevista</button></div>`)}
  case 'test':return wrap(testCardHTML(p,f));
  case 'glasgow':return wrap(gcsHTML(p,f));
  case 'rom':return wrap(romHTML(p,f));
  case 'battery':return wrap(batteryHTML(p));
  }return ''}

/* --- mapa corporal --- */
function bodyRegions(view){const out=[];for(const b of BODY){const [code,lf,lb,s,x,y,a,bb,central]=b;const label=view==='f'?lf:lb;
  const shp=m=>{if(s==='r'){const X=m?200-x-a:x;return `<rect x="${X}" y="${y}" width="${a}" height="${bb}" rx="${Math.min(10,a/2)}"/>`}
    const X=m?200-x:x;return s==='c'?`<circle cx="${X}" cy="${y}" r="${a}"/>`:`<ellipse cx="${X}" cy="${y}" rx="${a}" ry="${bb}"/>`};
  if(central){out.push({id:`${view}-${code}`,label,svg:shp(false)});continue}
  const leftSide=view==='f'?'D':'I',rightSide=view==='f'?'I':'D';
  out.push({id:`${view}-${code}-${leftSide}`,label:`${label} ${leftSide}`,svg:shp(false)});
  out.push({id:`${view}-${code}-${rightSide}`,label:`${label} ${rightSide}`,svg:shp(true)})}return out}
const REG=Object.fromEntries(['f','b'].flatMap(v=>bodyRegions(v)).map(r=>[r.id,r.label]));
function bodyHTML(p,f){const sel=new Set(Array.isArray(p.f[f.id])?p.f[f.id]:[]);
  const fig=(v,title)=>`<figure class="bfig"><svg viewBox="0 0 200 392" class="bsvg" role="group" aria-label="${title}">
    <text x="14" y="22" class="bl">${v==='f'?'D':'I'}</text><text x="186" y="22" class="bl" text-anchor="end">${v==='f'?'I':'D'}</text>
    ${bodyRegions(v).map(r=>`<g class="rg${sel.has(r.id)?' on':''}" data-rg="${f.id}" data-r="${r.id}" role="button" tabindex="0" aria-pressed="${sel.has(r.id)}" aria-label="${esc(r.label)}"><title>${esc(r.label)}</title>${r.svg}</g>`).join('')}</svg><figcaption>${title}</figcaption></figure>`;
  const list=[...sel].map(id=>REG[id]).filter(Boolean);
  return `<div class="body">${fig('f','Frente')}${fig('b','Espalda')}</div><p class="bsel">${list.length?`<b>Marcado:</b> ${esc(list.join(', '))} <button type="button" class="btn ghost small" data-a="bodyClr" data-id="${f.id}">Borrar</button>`:'<span class="muted">Tocá las zonas donde le duele.</span>'}</p>`}

/* --- tablas derecho / izquierdo --- */
function lrRows(p,f){let r=p.f[f.id];if(!Array.isArray(r)||!r.length)r=f.fixed?f.fixed.map(n=>({n,d:'',i:''})):[];return r}
function lrHTML(p,f){const rows=lrRows(p,f),fx=!!f.fixed;
  const sel=(r,c,val)=>`<select data-lr="${f.id}" data-r="${r}" data-c="${c}" aria-label="${c==='d'?'Derecho':'Izquierdo'}"><option value="">–</option>${f.scale.map(s=>`<option${s===val?' selected':''}>${esc(s)}</option>`).join('')}</select>`;
  return `${rows.length?`<table class="lr"><thead><tr><th>${fx?'Reflejo':'Músculo / movimiento'}</th><th>D</th><th>I</th>${fx?'':'<th><span class="sr">Quitar</span></th>'}</tr></thead><tbody>
  ${rows.map((r,i)=>`<tr><td>${fx?esc(r.n):`<input data-lr="${f.id}" data-r="${i}" data-c="n" value="${esc(r.n)}" list="dl-${f.id}" placeholder="${esc(f.ph||'')}" aria-label="${esc(f.ph||'Nombre')}">`}</td><td>${sel(i,'d',r.d)}</td><td>${sel(i,'i',r.i)}</td>${fx?'':`<td><button type="button" class="x" data-a="lrDel" data-id="${f.id}" data-r="${i}" aria-label="Quitar fila">×</button></td>`}</tr>`).join('')}</tbody></table>`:''}
  ${fx?'':`<button type="button" class="btn small" data-a="lrAdd" data-id="${f.id}">+ Agregar fila</button><datalist id="dl-${f.id}">${(f.sugg||[]).map(s=>`<option value="${esc(s)}">`).join('')}</datalist>`}`}

/* --- lesiones previas --- */
const INJ=['Desgarro','Esguince','Luxación','Fractura','Tendinopatía','Cirugía','Otra'];
function injHTML(p,f){const rows=Array.isArray(p.f[f.id])?p.f[f.id]:[];
  return `${rows.map((r,i)=>`<div class="inj"><div class="ig"><select data-inj="${f.id}" data-r="${i}" data-c="t" aria-label="Tipo">${INJ.map(t=>`<option${t===r.t?' selected':''}>${t}</option>`).join('')}</select>
    <input data-inj="${f.id}" data-r="${i}" data-c="z" value="${esc(r.z)}" placeholder="Zona y lado" aria-label="Zona y lado">
    <input data-inj="${f.id}" data-r="${i}" data-c="a" value="${esc(r.a)}" placeholder="Cuándo (año)" aria-label="Cuándo">
    <input data-inj="${f.id}" data-r="${i}" data-c="b" value="${esc(r.b)}" placeholder="Tiempo de baja" aria-label="Tiempo de baja"></div>
    <input data-inj="${f.id}" data-r="${i}" data-c="n" value="${esc(r.n)}" placeholder="Tratamiento y evolución" aria-label="Tratamiento y evolución">
    <button type="button" class="btn ghost small" data-a="injDel" data-id="${f.id}" data-r="${i}">Quitar</button></div>`).join('')}
  <button type="button" class="btn small" data-a="injAdd" data-id="${f.id}">+ Agregar lesión o cirugía</button>`}

/* --- estudios complementarios --- */
const EST=['Rx','Ecografía','RMN','TAC','EMG / ENG','Laboratorio','Informe','Otro'];
function estHTML(p){const rows=p.f.est||[];
  return `${rows.length?'':'<p class="muted small">Agregá cada estudio con su etiqueta, la fecha y fotos o PDF del informe.</p>'}
  ${rows.map(s=>`<div class="est"><div class="eh"><select data-es="${s.id}" data-c="t" aria-label="Tipo de estudio">${EST.map(t=>`<option${t===s.t?' selected':''}>${t}</option>`).join('')}</select><input type="date" data-es="${s.id}" data-c="d" value="${esc(s.d)}" aria-label="Fecha del estudio"></div>
    <textarea data-es="${s.id}" data-c="h" rows="2" placeholder="Hallazgo relevante">${esc(s.h)}</textarea>
    <div class="thumbs">${(s.imgs||[]).map(im=>`<button type="button" class="thumb${im.type==='application/pdf'?' pdf':''}" data-a="estView" data-s="${s.id}" data-i="${im.id}" aria-label="Ver ${esc(im.name)}">${im.type==='application/pdf'?'PDF':`<img data-thumb="${im.id}" alt="">`}</button>`).join('')}
      <label class="thumb add">+ Foto o PDF<input type="file" accept="image/*,application/pdf" multiple data-estimg="${s.id}" hidden></label></div>
    <button type="button" class="btn ghost small" data-a="estDel" data-s="${s.id}">Quitar estudio</button></div>`).join('')}
  <button type="button" class="btn small" data-a="estAdd">+ Agregar estudio</button>`}
async function hydrateThumbs(){for(const img of document.querySelectorAll('img[data-thumb]')){const u=await fileURL(img.dataset.thumb);if(u)img.src=u;else img.replaceWith(Object.assign(document.createElement('span'),{textContent:'?'}))}}
async function shrink(file,max=1600,qual=0.82){if(!file.type.startsWith('image/'))return file;try{const bmp=await createImageBitmap(file);const k=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',qual));return b||file}catch(e){return file}}

/* --- Glasgow --- */
function gcsHTML(p,f){const v=p.f[f.id]||{};const rows=[['o','Ocular',['1','2','3','4']],['v','Verbal',['1','2','3','4','5','T']],['m','Motora',['1','2','3','4','5','6']]];
  const tot=['o','v','m'].every(k=>v[k])?(+v.o+(v.v==='T'?1:+v.v)+ +v.m)+(v.v==='T'?'T':''):'';
  return `${rows.map(([k,l,os])=>`<div class="gr"><span>${l}</span><div class="chips">${os.map(o=>`<button type="button" class="chip sq" data-gcs="${f.id}" data-k="${k}" data-v="${o}" aria-pressed="${v[k]===o}" aria-label="${l} ${o}">${o}</button>`).join('')}</div></div>`).join('')}
  <div class="calc">${tot?`Total: <b>${tot}</b> / 15`:'<span class="muted">Total cuando completes los tres</span>'}</div><p class="hint">T = intubado (verbal no evaluable, cuenta 1).</p>`}

/* ================= TESTS Y CUESTIONARIOS ================= */
const recs=(p,k)=>(p.tests||[]).filter(t=>t.k===k).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
function testCardHTML(p,f){const T=TESTS[f.k],rs=recs(p,f.k),last=rs[0];
  return `<div class="tcard"><div class="tc-h"><b>${esc(T.name)}</b><span class="muted small">${esc(T.full)}</span></div>
  ${last?`<div class="tc-r"><span class="tc-v">${esc(last.disp)}</span><span class="small">${esc(last.txt)}</span><span class="muted small">${fmtD(last.date)}${rs.length>1?` · ${rs.length} registros`:''}</span></div>`:''}
  <div class="tc-a"><button type="button" class="btn small${last?'':' pri'}" data-a="openTest" data-k="${f.k}">${last?'Repetir':T.kind==='timer'?'Medir':'Aplicar'}</button>${rs.length?`<button type="button" class="btn ghost small" data-a="histTest" data-k="${f.k}">Historial</button>`:''}</div></div>`}
const qOpts=(T,i)=>T.opts?T.opts(i):T.vals.map(v=>[String(v),v]);
function qItems(k){const T=TESTS[k];if(T.defs)return T.defs.map(d=>({t:d.t,bi:!!d.bi,o:d.o.map(x=>Array.isArray(x)?x:[String(x),x])}));
  const txt=T.items||DATA.qtext[k]||[];return Array.from({length:T.n},(_,i)=>({t:txt[i]||'',o:qOpts(T,i+1)}))}
const qAns=(it,a)=>it.bi?!!(a&&a.D!=null&&a.I!=null):a!=null;
const qVal=(it,a)=>it.bi?(it.o[a.D][1]+it.o[a.I][1])/2:it.o[a][1];
function qScore(k,ans){const T=TESTS[k],its=qItems(k);let total=0;its.forEach((it,i)=>{if(qAns(it,ans[i]))total+=qVal(it,ans[i])});
  const sub={};for(const [name,nums] of Object.entries(T.subs||{}))sub[name]=nums.reduce((s,n)=>s+(qAns(its[n-1],ans[n-1])?qVal(its[n-1],ans[n-1]):0),0);
  return {total:Math.round(total*10)/10,sub}}
const fmtN=v=>String(v).replace('.',',');
function qSheet(){const k=qDraft.k,T=TESTS[k],its=qItems(k),done=its.filter((it,i)=>qAns(it,qDraft.ans[i])).length,r=qScore(k,qDraft.ans),qf=DATA.qfiles&&DATA.qfiles[k];
  const btns=(it,i,side)=>it.o.map(([l],j)=>{const cur=side?(qDraft.ans[i]||{})[side]:qDraft.ans[i];return `<button type="button" class="qb" data-qi="${i}" data-qj="${j}"${side?` data-qs="${side}"`:''} aria-pressed="${cur===j}" aria-label="Ítem ${i+1}${side?' lado '+side:''}: ${esc(l)}">${esc(l)}</button>`}).join('');
  openSheet(`<h2>${esc(T.name)}</h2><p class="muted" style="margin:-8px 0 8px">${esc(T.full)}</p><p class="legend-q">${esc(T.legend)}</p>
  <div class="qtools">${qf?`<button type="button" class="btn small" data-a="qFileView">Ver planilla</button>`:`<label class="btn small file">Adjuntar planilla (foto o PDF)<input type="file" accept="image/*,application/pdf" data-qfile="${k}" hidden></label>`}
  ${T.items||T.defs?'':`<button type="button" class="btn ghost small" data-a="qText">${(DATA.qtext[k]||[]).length?'Editar el texto de las preguntas':'Agregar el texto de las preguntas'}</button>`}</div>
  <ol class="qlist">${its.map((it,i)=>`<li class="qi"><div class="qn"><span class="qnum">${i+1}</span>${it.t?`<span class="qt">${esc(it.t)}</span>`:''}</div>
    ${it.bi?`<div class="qv qside"><span class="qsl">D</span>${btns(it,i,'D')}</div><div class="qv qside"><span class="qsl">I</span>${btns(it,i,'I')}</div>`:`<div class="qv${it.o.some(o=>o[0].length>6)?' qlong':''}">${btns(it,i)}</div>`}</li>`).join('')}</ol>
  <div class="actions"><span class="qtot" id="qTot">${qTotTxt(T,r,done,its.length)}</span><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="qSave" id="qSaveBtn"${done<its.length?' disabled':''}>Guardar</button></div>`,1)}
function qTotTxt(T,r,done,n){return `${done}/${n} · ${T.noTotal?Object.entries(r.sub).map(([k,v])=>`${k} ${fmtN(v)}`).join(' · '):'Total '+fmtN(r.total)}`}
function timerVals(T,d,p){if(T.sides){const best={};for(const s of ['D','I'])if(d.trials[s].length)best[s]=Math.max(...d.trials[s]);if(!Object.keys(best).length)return null;
    const v=T.result({best}),f=x=>x==null?'–':T.fmt(x);return {v,disp:`D ${f(best.D)} · I ${f(best.I)}`,txt:T.interp(v,p)}}
  const a=d.trials;if(!a.length)return null;const mean=a.reduce((s,x)=>s+x,0)/a.length,dist=parseFloat(String(d.dist).replace(',','.'))||T.dist;const v=T.result({mean,dist});
  return {v,disp:T.fmt(v),txt:T.interp(v,p)+(T.dist?` Promedio ${mean.toFixed(1).replace('.',',')} s en ${dist} m.`:a.length>1?` Promedio de ${a.length} intentos.`:'')}}
const fmtS=x=>x.toFixed(1).replace('.',',')+' s';
function tSheet(){const T=TESTS[tDraft.k];
  openSheet(`<h2>${esc(T.name)}</h2><details class="proto"><summary>Cómo se hace</summary><p>${esc(T.proto)}</p></details>
  ${T.sides?`<div class="chips side">${['D','I'].map(s=>`<button type="button" class="chip" data-a="tSide" data-s="${s}" aria-pressed="${tDraft.side===s}">${s==='D'?'Pierna derecha':'Pierna izquierda'}</button>`).join('')}</div>`:''}
  ${T.dist?`<label class="f inl"><span>Distancia</span><span class="unit"><input type="text" id="tDist" inputmode="decimal" value="${esc(tDraft.dist)}"><span>m</span></span></label>`:''}
  <div class="clock" id="clock" aria-live="off">0,0 s</div>
  <button type="button" class="btn pri go" data-a="tGo" id="tGoBtn">Iniciar</button>
  <div class="inline"><input id="tMan" type="text" inputmode="decimal" autocomplete="off" placeholder="O escribí el tiempo (s)" aria-label="Tiempo manual en segundos"><button type="button" class="btn" data-a="tMan">Agregar</button></div>
  <div id="tTrials"></div>
  <div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="tSave" id="tSaveBtn" disabled>Guardar</button></div>`);tTrials()}
function tTrials(){const T=TESTS[tDraft.k],p=P();const list=T.sides?tDraft.trials[tDraft.side]:tDraft.trials;
  const r=timerVals(T,tDraft,p);
  $('#tTrials').innerHTML=`${list.length?`<p class="small muted" style="margin:12px 0 6px">Intentos${T.sides?(tDraft.side==='D'?' · derecha':' · izquierda'):''}</p><div class="chips">${list.map((x,i)=>`<span class="tr">${i+1}: ${fmtS(x)} <button type="button" class="x" data-a="tDel" data-i="${i}" aria-label="Quitar intento ${i+1}">×</button></span>`).join('')}</div>`:''}
  ${r?`<div class="tres"><b>${esc(r.disp)}</b><span>${esc(r.txt)}</span></div>`:''}`;
  $('#tSaveBtn').disabled=!r}
function stopTimer(silent){if(!tState.run)return null;clearInterval(tState.iv);tState.run=false;const s=(performance.now()-tState.t0)/1000;if(silent)return null;return s}
function tick(){const T=TESTS[tDraft&&tDraft.k];if(!T){stopTimer(true);return}let s=(performance.now()-tState.t0)/1000;
  if(T.cap&&s>=T.cap){s=T.cap;addTrial(stopTimer()&&T.cap);return}const c=$('#clock');if(c)c.textContent=fmtS(s)}
function addTrial(s){if(!(s>0))return;const T=TESTS[tDraft.k];s=Math.round(s*10)/10;if(T.cap)s=Math.min(s,T.cap);
  (T.sides?tDraft.trials[tDraft.side]:tDraft.trials).push(s);const b=$('#tGoBtn');if(b){b.textContent='Iniciar';b.classList.remove('stop')}const c=$('#clock');if(c)c.textContent=fmtS(s);tTrials()}

/* ================= SESIONES ================= */
const TAGS=['Buena tolerancia','Dolor disminuyó','Dolor aumentó','Progresé carga','Bajé carga','Hizo tareas en casa','No hizo tareas','Educación en dolor','Exposición gradual','Inasistencia'];
const evaChip=s=>(s.evaPre==null&&s.evaPost==null)?'':`<span class="eva">EVA ${s.evaPre??'–'}${s.evaPost!=null?' → '+s.evaPost:''}</span>`;
function sesHTML(p){const ss=[...p.ses].sort(bySesDate).reverse(),n=ss.length,withEva=ss.filter(s=>s.evaPre!=null||s.evaPost!=null).length;
  return `<button class="btn pri big" data-a="newS">+ Registrar sesión</button>
  ${timelineHTML(p)}
  ${withEva>=2?`<section class="card"><h3>Dolor (EVA) por sesión${n>EVA_MAX?` <small class="muted" style="font-weight:500">· últimas ${EVA_MAX} de ${n}</small>`:''}</h3><div class="fig"><svg id="evaSvg" role="img" aria-label="Evolución de la EVA por sesión"></svg></div><p class="legend"><span class="k pre"></span>antes <span class="k post"></span>después · eje: número de sesión</p></section>`:''}
  ${n?`<ol class="slist">${ss.map((s,i)=>`<li><button class="scard" data-a="editS" data-id="${esc(s.id)}">
    <span class="s-top"><b>Sesión ${n-i}</b><span class="muted">${fmtD(s.date)}</span>${s.reeval?'<span class="rvtag">Reevaluación</span>':''}${evaChip(s)}</span>
    ${s.tags&&s.tags.length?`<span class="tags">${s.tags.map(t=>`<span class="tag${tagCls(t)}">${esc(t)}</span>`).join('')}</span>`:''}
    ${s.nota?`<span class="s-nota">${esc(s.nota)}</span>`:''}${s.plan?`<span><b>Próxima:</b> ${esc(s.plan)}</span>`:''}
    ${(()=>{const l=sesExList(p,s);return l.length?`<span class="small sxl"><b>Ejercicios:</b> ${l.map(x=>x.d?`${esc(x.n)} <span class="muted">(${esc(x.d)})</span>`:esc(x.n)).join(' · ')}</span>`:''})()}</button></li>`).join('')}</ol>`
  :`<p class="muted pad">Sin sesiones todavía. Cada registro lleva fecha, EVA antes y después, ejercicios hechos, etiquetas rápidas y una nota.</p>`}`}
const evaBtns=v=>Array.from({length:11},(_,i)=>`<button type="button" class="ev" aria-pressed="${v===i}" data-v="${i}" aria-label="EVA ${i}">${i}</button>`).join('');
function sesSheet(p,s){draft=s?JSON.parse(JSON.stringify(s)):{id:uid(),date:today(),evaPre:null,evaPost:null,tags:[],nota:'',plan:'',hechos:p.rut.map(r=>r.id)};
  draft._new=!s;draft._kind='ses';if(!Array.isArray(draft.hechos))draft.hechos=[];if(!Array.isArray(draft.tags))draft.tags=[];
  const used=[...new Set(DATA.patients.flatMap(q=>q.ses.flatMap(x=>x.tags||[])).concat(draft.tags))].filter(t=>!TAGS.includes(t));
  openSheet(`<h2>${s?'Editar sesión':'Nueva sesión'}</h2>
  <label class="f"><span>Fecha</span><input type="date" id="sDate" value="${esc(draft.date)}"></label>
  <div class="f"><button type="button" class="chip rvchip" data-a="sesRe" aria-pressed="${!!draft.reeval}">Es una reevaluación</button>${s&&s.reeval?' <button type="button" class="btn ghost small" data-a="openRe">Abrir mediciones</button>':''}</div>
  <div class="dials">${dialHTML('evaPre','EVA antes',draft.evaPre)}${deltaHTML(draft.evaPre,draft.evaPost)}${dialHTML('evaPost','EVA después',draft.evaPost)}</div>
  ${(()=>{const prev=[...p.ses].filter(x=>x.id!==draft.id&&x.date<=draft.date).sort(bySesDate).pop();return prev&&prev.plan?`<div class="today">${icon('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>','#f5c76b',16)}Para hoy (de la sesión del ${fmtD(prev.date)}): ${esc(prev.plan)}</div>`:''})()}
  ${(()=>{if(s)return '';const prev=[...p.ses].sort(bySesDate).pop();return prev&&((prev.hechos||[]).length||(prev.extra||[]).length)?`<button type="button" class="btn ghost small rep" data-a="sesRepeat">↻ Repetir los ejercicios de la sesión del ${fmtD(prev.date)}</button>`:''})()}
  <div class="f"><span>Ejercicios realizados${p.rut.length?' <small class="muted">(tocá para desmarcar; el detalle es opcional)</small>':''}</span><div id="sEx">${sesExHTML(p)}</div></div>
  <div class="f"><span>Etiquetas rápidas</span><div class="chips" id="sTags">${TAGS.concat(used).map(t=>`<button type="button" class="chip${tagCls(t)}" aria-pressed="${draft.tags.includes(t)}" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="inline"><input id="sNewTag" placeholder="Otra etiqueta…" aria-label="Nueva etiqueta"><button type="button" class="btn" data-a="addTag">Añadir</button></div></div>
  <label class="f"><span>Nota de la sesión</span><textarea id="sNota" rows="4" placeholder="Qué hicieron, cómo respondió, qué te contó…">${esc(draft.nota)}</textarea><small class="muted">En el celular podés dictar con el micrófono del teclado.</small></label>
  <label class="f"><span>Para la próxima</span><input id="sPlan" value="${esc(draft.plan)}" placeholder="Ej.: subir sentadilla a 3×12"></label>
  <div class="actions"><span class="hints"><span><kbd>0</kbd>–<kbd>9</kbd> EVA antes y después</span><span><kbd>Ctrl</kbd> + <kbd>Enter</kbd> guardar</span></span>${s?`<button class="btn danger" data-a="delS">Borrar</button>`:''}<button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="saveS">Guardar</button></div>`,1);if(typeof sesMarkClean==='function')sesMarkClean()}
const EVA_MAX=40;
function drawEva(p){const s=$('#evaSvg');if(!s)return;const all=[...p.ses].sort(bySesDate),pts=all.slice(-EVA_MAX),off=all.length-pts.length;
  const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W||!H)return;const L=30,R=14,T=12,B=26,n=pts.length;
    const x=i=>L+(n===1?(W-L-R)/2:i*(W-L-R)/(n-1)),y=v=>T+(10-v)*(H-T-B)/10;
    let g='';for(const v of [0,5,10])g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L-8}" y="${y(v)+4}" class="ax" text-anchor="end">${v}</text>`;
    const step=Math.max(1,Math.ceil(n/(W<520?5:10)));
    pts.forEach((_,i)=>{if((i%step===0&&(n-1-i>=step*.6))||i===n-1)g+=`<text x="${x(i)}" y="${H-6}" class="ax" text-anchor="middle">${i+1+off}</text>`});
    const line=(k,c)=>{const ps=pts.map((q,i)=>q[k]!=null?[x(i),y(q[k])]:null).filter(Boolean);if(!ps.length)return'';
      return `<polyline points="${ps.map(q=>q.join(',')).join(' ')}" class="ln ${c}"/>`+ps.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="4" class="dt ${c}"/>`).join('')};
    s.innerHTML=g+line('evaPre','pre')+line('evaPost','post')};
  if(window._evaRO)window._evaRO.disconnect();window._evaRO=new ResizeObserver(draw);window._evaRO.observe(s);draw()}

/* ================= RUTINA ================= */
const DOSES=['3×10','3×12','3×15','2×15','3×30 s','3×45 s','10 min','20 min'];
const PRESET=['Sentadilla','Sentadilla a silla','Puente glúteo','Peso muerto rumano','Estocada','Elevación de talones','Step-up','Remo con banda','Press de pecho con banda','Rotación externa con banda','Elevación lateral','Plancha','Plancha lateral','Bird-dog','Dead bug','Gato-camello','Caminata','Bicicleta fija','Estiramiento de isquiotibiales','Respiración diafragmática'];
const rutTxt=r=>[r.dose,r.load,r.freq].filter(Boolean).join(' · ');
function rutHTML(p){const all=[...new Set(PRESET.concat(DATA.patients.flatMap(q=>q.rut.map(r=>r.name))))];
  return `<section class="card"><h3>Agregar ejercicio</h3>
  <form id="rForm" class="rform"><input id="rName" list="exList" placeholder="Ejercicio" required autocomplete="off" aria-label="Ejercicio"><input id="rDose" list="doseList" placeholder="3×10" aria-label="Dosis"><input id="rLoad" placeholder="Carga (4 kg, banda roja)" aria-label="Carga"><button class="btn pri">Agregar</button></form>
  <div class="chips small">${DOSES.map(d=>`<button type="button" class="chip" data-dose="${esc(d)}">${esc(d)}</button>`).join('')}</div>
  <datalist id="exList">${all.map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="doseList">${DOSES.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></section>
  ${p.rut.length?`<div class="rhead"><h3>Rutina actual · ${p.rut.length}</h3><button class="btn" data-a="copyR">Copiar para enviar</button></div>
  <ol class="rlist">${p.rut.map((r,i)=>{const h=r.hist&&r.hist.length?r.hist[r.hist.length-1]:null;return `<li class="rrow"><button class="rmain" data-a="editR" data-id="${esc(r.id)}"><b>${esc(r.name)}</b>
    <span>${esc(rutTxt(r))||'<i class="muted">sin dosis — tocá para editar</i>'}</span>${r.nota?`<span class="muted small">${esc(r.nota)}</span>`:''}
    ${h?`<span class="hist small">Antes: ${esc(h.txt)} (${fmtD(h.date)})</span>`:''}</button>
    <span class="rord"><button aria-label="Subir ${esc(r.name)}" data-a="upR" data-id="${esc(r.id)}" ${i===0?'disabled':''}>↑</button></span></li>`}).join('')}</ol>
  <label class="f"><span>Indicaciones generales</span><input id="rInd" value="${esc(p.rutInd)}" placeholder="Ej.: 3 veces por semana, días alternos"></label>`
  :`<p class="muted pad">La rutina está vacía. Escribí el ejercicio, la dosis y la carga; con Enter se agrega y podés seguir con el próximo.</p>`}`}
function rSheet(r){openSheet(`<h2>Editar ejercicio</h2>
  <label class="f"><span>Ejercicio</span><input id="eName" value="${esc(r.name)}"></label>
  <div class="grid2"><label class="f"><span>Dosis</span><input id="eDose" value="${esc(r.dose)}" placeholder="3×10"></label><label class="f"><span>Carga</span><input id="eLoad" value="${esc(r.load)}"></label></div>
  <label class="f"><span>Frecuencia</span><input id="eFreq" value="${esc(r.freq)}" placeholder="Ej.: 3 por semana"></label>
  <label class="f"><span>Indicaciones</span><textarea id="eNota" rows="2" placeholder="Técnica, rango, qué evitar…">${esc(r.nota)}</textarea></label>
  ${exLogHTML(r)}
  ${r.hist&&r.hist.length?`<div class="f"><span>Cambios anteriores</span><ul class="hl">${r.hist.slice().reverse().map(h=>`<li>${fmtD(h.date)}: ${esc(h.txt)}</li>`).join('')}</ul></div>`:''}
  <p class="muted small">Si cambiás la dosis o la carga, la anterior queda guardada como historial de progresión.</p>
  <div class="actions"><button class="btn danger" data-a="delR" data-id="${esc(r.id)}">Quitar</button><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="saveR" data-id="${esc(r.id)}">Guardar</button></div>`)}

/* ================= OBJETIVOS ================= */
const STL={pend:'Pendiente',prog:'En progreso',ok:'Logrado'},NEXT={pend:'prog',prog:'ok',ok:'pend'};
const stBtn=(st,id,par)=>`<button type="button" class="stb st-${st}" data-a="cycO" data-id="${esc(id)}"${par?` data-par="${esc(par)}"`:''} aria-label="Estado: ${STL[st]}. Tocá para cambiar">${STL[st]}</button>`;
function findO(p,id,par){if(par){const o=p.objs.find(x=>x.id===par);return o&&o.spec.find(s=>s.id===id)}return p.objs.find(x=>x.id===id)}
function objHTML(p,inFicha){return `<form id="oForm" class="${inFicha?'':'card '}inline" style="margin-top:0"><input id="oNew" placeholder="Nuevo objetivo general…" required aria-label="Nuevo objetivo general"><button class="btn pri">Agregar</button></form>
  ${p.objs.length?p.objs.map(o=>`<section class="card obj"><div class="o-head"><button type="button" class="o-txt" data-a="editO" data-id="${esc(o.id)}"><small class="muted">Objetivo general</small><b>${esc(o.text)}</b></button>${stBtn(o.status,o.id)}</div>
    <ul class="spec">${o.spec.map(s=>`<li><button type="button" class="o-txt" data-a="editO" data-id="${esc(s.id)}" data-par="${esc(o.id)}">${esc(s.text)}</button>${stBtn(s.status,s.id,o.id)}</li>`).join('')}</ul>
    <form class="inline specForm" data-par="${esc(o.id)}"><input placeholder="+ Objetivo específico" required aria-label="Nuevo objetivo específico"><button class="btn">Añadir</button></form></section>`).join('')
  :`<p class="muted pad">Agregá un objetivo general y después sus específicos (medibles y con plazo, ej.: “caminar 20 min con dolor ≤ 4/10 en 4 semanas”). Tocá el estado para cambiarlo.</p>`}`}
function oSheet(o,par){openSheet(`<h2>${par?'Objetivo específico':'Objetivo general'}</h2>
  <label class="f"><span>Texto</span><textarea id="oTxt" rows="3">${esc(o.text)}</textarea></label>
  ${!par&&o.spec.length?`<p class="muted small">Si lo borrás, también se borran sus ${o.spec.length} objetivos específicos.</p>`:''}
  <div class="actions"><button class="btn danger" data-a="delO" data-id="${esc(o.id)}"${par?` data-par="${esc(par)}"`:''}>Borrar</button><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="saveO" data-id="${esc(o.id)}"${par?` data-par="${esc(par)}"`:''}>Guardar</button></div>`)}

/* ================= BIBLIOGRAFÍA ================= */
const httpsOk=u=>/^https:\/\//i.test(u||'');
function normUrl(u){u=(u||'').trim().replace(/^doi:\s*/i,'');if(/^10\.\d{4,}\//.test(u))return 'https://doi.org/'+u;if(/^www\./i.test(u))return 'https://'+u;return u}
function bibHTML(p){return `<button class="btn pri big" data-a="newB">+ Agregar referencia</button>
  ${p.bib.length?`<ul class="blist">${p.bib.map(b=>`<li class="card" data-ctx="bib" data-id="${esc(b.id)}"><p class="cita">${esc(b.cita)}</p>${b.nota?`<p class="muted small" style="margin:0">${esc(b.nota)}</p>`:''}
    <div class="b-act">${httpsOk(b.url)?`<a class="btn small" href="${esc(b.url)}" target="_blank" rel="noopener">Abrir link</a>`:b.url?`<span class="muted small">${esc(b.url)}</span>`:''}
    ${b.fileId?`<button class="btn small" data-a="pdfB" data-id="${esc(b.id)}">PDF: ${esc(b.fileName)}</button>`:''}<button class="btn ghost small" data-a="editB" data-id="${esc(b.id)}">Editar</button></div></li>`).join('')}</ul>`
  :`<p class="muted pad">Guardá las referencias del caso: la cita, el link o DOI y, si querés, el PDF.</p>`}`}
function bSheet(b){const isNew=!b;b=b||{id:uid(),cita:'',url:'',nota:'',fileId:null,fileName:''};draft=Object.assign({},b,{_new:isNew,_rm:false,_kind:'bib'});
  openSheet(`<h2>${isNew?'Nueva referencia':'Editar referencia'}</h2>
  <label class="f"><span>Cita</span><textarea id="bCita" rows="3" placeholder="Autor A, Autor B. Título. Revista. Año;Vol(N):páginas.">${esc(b.cita)}</textarea></label>
  <label class="f"><span>Link o DOI</span><input id="bUrl" value="${esc(b.url)}" placeholder="https://… o 10.xxxx/…" inputmode="url"></label>
  <label class="f"><span>Por qué sirve para el caso</span><input id="bNota" value="${esc(b.nota)}"></label>
  <div class="f"><span>PDF</span>${b.fileId?`<p class="small" id="bCur" style="margin:0 0 6px">${esc(b.fileName)} <button type="button" class="btn ghost small" data-a="rmFile">Quitar PDF</button></p>`:''}<input type="file" id="bFile" accept="application/pdf,.pdf" aria-label="Adjuntar PDF"></div>
  <div class="actions">${isNew?'':`<button class="btn danger" data-a="delB">Borrar</button>`}<span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="saveB">Guardar</button></div>`)}

/* ================= RESPALDO ================= */
function backupHTML(){const nS=DATA.patients.reduce((a,p)=>a+p.ses.length,0),nP=DATA.patients.length;
  return `<div class="wrap">${cloudCardHTML()}${typeof installCardHTML==='function'?installCardHTML():''}${typeof novedadesCardHTML==='function'?novedadesCardHTML():''}<section class="card"><h3>${V.on?'En este dispositivo':'Dónde están tus datos'}</h3>
  <p>${nP} ${nP===1?'paciente':'pacientes'}, ${nS} ${nS===1?'sesión':'sesiones'}. ${V.on?'Hay una copia cifrada en este dispositivo para usar la app sin internet.':'Por ahora todo se guarda solo en el navegador de <b>este dispositivo</b>.'}</p>
  ${V.on?'':'<p>Para pasar los datos entre el celular y la compu sin la nube, descargá un respaldo en uno e importalo en el otro.</p>'}
  ${idb?'':'<p class="warn">Este navegador no deja guardar datos acá: lo que cargues se pierde al cerrar. Descargá un respaldo antes de salir.</p>'}</section>
  <section class="card"><h3>Descargar respaldo</h3><p class="muted">Un archivo .json con todas las fichas, las imágenes de estudios y los PDF. El archivo no va cifrado: guardalo en un lugar seguro. Es tu salida si alguna vez olvidás la contraseña.</p>${typeof lastBackupTxt==='function'?`<p class="small muted">${lastBackupTxt()}</p>`:''}
  <button class="btn pri" data-a="exp"${dl?'':' disabled'}>Descargar respaldo</button>${dl?'':'<p class="muted small">La descarga no está disponible en esta vista. Abrí la app desde claude.ai en el navegador.</p>'}</section>
  <section class="card"><h3>Importar respaldo</h3><p class="muted">Reemplaza los datos de este dispositivo por los del archivo.</p>
  <label class="btn file">Elegir archivo .json<input type="file" id="impFile" accept=".json,application/json" hidden></label></section></div>`}
const blobToURL=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b)});
function urlToBlob(u){const [h,b]=u.split(',');const mime=(h.match(/data:([^;]+)/)||[])[1]||'application/octet-stream';const bin=atob(b);const a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:mime})}

/* ================= EJEMPLO ================= */
function demo(){const r=[['Puente glúteo','3×12',''],['Sentadilla a silla','3×10','sin carga'],['Bird-dog','3×8 por lado',''],['Caminata','15 min','ritmo cómodo']].map(([name,dose,load])=>({id:uid(),name,dose,load,freq:'',nota:'',hist:[]}));
  r[1].hist=[{date:daysAgo(14),txt:'2×8 · sin carga'}];
  const p=newPatient({pops:['dc'],rut:r,rutInd:'3 veces por semana, días alternos',
   f:{code:'EJEMPLO-01',feval:daysAgo(21),fnac:'1979-05-10',sexo:'Femenino',dx:'Lumbalgia crónica inespecífica',antec:{'HTA':'controlada'},domin:'Diestro',educ:'Secundaria',ocup:'Administrativa',lab:'Activo',conv:'Familia',
    motivo:'“Hace dos años que me duele la espalda y ya no aguanto sentada en el trabajo.”',limit:'Estar sentada más de 30 minutos y cargar las bolsas de las compras.',expect:'Volver a caminar con mis amigas los sábados.',
    fini:daysAgo(730),forma:'Insidioso',evol:'Fluctuante',tratPrev:'Paracetamol y masajes: alivio pasajero.',causa:'“Tengo la columna gastada.”',
    evaAct:6,evaRep:4,evaActiv:7,mapa:['b-abd','b-cad-D'],tipoD:['Sordo'],noct:'No',parest:'No',aumenta:'Estar sentada, agacharse',alivia:'Caminar un rato, calor',
    meds:'Paracetamol a demanda',rescate:'Ocasional',af:'Ninguna',sueno:'6',hidrat:'Adecuada',descansado:'A veces',
    mecDolor:'Nociplástico',amarillas:{'Catastrofización':'PCS 31','Miedo al movimiento / evitación':'Evita agacharse'},
    dxk:'Dolor lumbar persistente con menor tolerancia a la sedestación prolongada y a la carga, que limita el trabajo de oficina y restringe su participación en caminatas recreativas.',
    facil:'Buen apoyo familiar; motivada para retomar actividad.',barreras:'Creencias de daño estructural; trabajo sedentario.',plan:'2 sesiones por semana durante 8 semanas, con ejercicio progresivo y educación en dolor.'},
   tests:[{id:uid(),k:'pcs',date:daysAgo(21),ts:Date.now(),total:31,sub:{'Rumiación':12,'Magnificación':6,'Desesperanza':13},disp:'31',txt:'≥ 30: catastrofización clínicamente relevante.'}],
   objs:[{id:uid(),text:'Retomar las caminatas con su grupo de amigas',status:'prog',spec:[{id:uid(),text:'Caminar 20 min continuos con dolor ≤ 4/10 en 4 semanas',status:'prog'},{id:uid(),text:'Explicar con sus palabras por qué el dolor no siempre indica daño',status:'ok'}]}],
   ses:[{id:uid(),date:daysAgo(21),evaPre:7,evaPost:6,tags:['Educación en dolor'],nota:'Primera sesión. Tolera bien puente y sentadilla a silla.',plan:'Agregar caminata de 10 min',hechos:[r[0].id,r[1].id]},
     {id:uid(),date:daysAgo(14),evaPre:6,evaPost:5,tags:['Buena tolerancia','Hizo tareas en casa'],nota:'Refiere menos miedo a agacharse.',plan:'Progresar sentadilla a 3×10',hechos:r.map(x=>x.id)},
     {id:uid(),date:daysAgo(7),evaPre:5,evaPost:3,tags:['Progresé carga','Buena tolerancia'],nota:'Caminó 15 min el fin de semana sin aumento de dolor.',plan:'Subir caminata a 20 min',hechos:r.map(x=>x.id)}],
   bib:[{id:uid(),cita:'Moseley GL, Butler DS. Fifteen years of explaining pain: the past, present, and future. J Pain. 2015;16(9):807-813.',url:'https://doi.org/10.1016/j.jpain.2015.05.005',nota:'Base para la educación en neurociencia del dolor.',fileId:null,fileName:''}]});
  DATA.patients.push(p);touch(p);return p}

/* ================= EVENTOS ================= */
function popSheet(title,sel,action,extra){openSheet(`<h2>${title}</h2>${extra||''}<div class="f"><span>Población</span><div class="chips">${POPS.map(([k,l])=>`<button type="button" class="chip" data-np="${k}" aria-pressed="${sel.includes(k)}">${esc(l)}</button>`).join('')}</div><small class="muted">Podés elegir más de una: los campos se suman sin repetirse.</small></div>
  <div class="actions"><span class="sp"></span><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn pri" ${action}>${extra?'Crear ficha':'Guardar'}</button></div>`)}
document.addEventListener('click',async e=>{const t=e.target;
  if(t.id==='sheet'){closeSheet();return}
  const p=P();
  /* hojas */
  const rv=t.closest('[data-rv]');if(rv&&S.reeval){const p2=P(),id=rv.dataset.rv,v=+rv.dataset.v;rvSet(p2,'eva:'+id,{val:v});rv.parentElement.querySelectorAll('.ev').forEach(x=>x.setAttribute('aria-pressed',x===rv));return}
  const ev=t.closest('.eva-row:not([data-f]) .ev:not([data-ev]):not([data-rv])');if(ev&&draft){const row=ev.parentElement,k=row.dataset.k,v=+ev.dataset.v;draft[k]=draft[k]===v?null:v;row.querySelectorAll('.ev').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===draft[k]));if(row.classList.contains('dial'))refreshDial(row);return}
  const h=t.closest('[data-h]');if(h&&draft){const i=draft.hechos.indexOf(h.dataset.h);if(i<0)draft.hechos.push(h.dataset.h);else draft.hechos.splice(i,1);const sx=$('#sEx');if(sx)sx.innerHTML=sesExHTML(P());else h.setAttribute('aria-pressed',i<0);return}
  const tg=t.closest('[data-tag]');if(tg&&draft){const i=draft.tags.indexOf(tg.dataset.tag);if(i<0)draft.tags.push(tg.dataset.tag);else draft.tags.splice(i,1);tg.setAttribute('aria-pressed',i<0);return}
  const np=t.closest('[data-np]');if(np&&draft){const k=np.dataset.np,i=draft.pops.indexOf(k);if(i<0)draft.pops.push(k);else draft.pops.splice(i,1);np.setAttribute('aria-pressed',i<0);return}
  const qb=t.closest('[data-qi]');if(qb&&qDraft){const i=+qb.dataset.qi,j=+qb.dataset.qj,sd=qb.dataset.qs,its=qItems(qDraft.k);
    if(sd){qDraft.ans[i]=Object.assign({},qDraft.ans[i]||{},{[sd]:j})}else qDraft.ans[i]=j;
    qb.parentElement.querySelectorAll('.qb').forEach(b=>b.setAttribute('aria-pressed',b===qb));
    const T=TESTS[qDraft.k],done=its.filter((it,x)=>qAns(it,qDraft.ans[x])).length;$('#qTot').textContent=qTotTxt(T,qScore(qDraft.k,qDraft.ans),done,its.length);$('#qSaveBtn').disabled=done<its.length;
    if(qAns(its[i],qDraft.ans[i])){const nx=qb.closest('.qi').nextElementSibling;if(nx&&!qAns(its[i+1],qDraft.ans[i+1])&&window.innerWidth<700)nx.scrollIntoView({block:'nearest',behavior:'smooth'})}return}
  const ds=t.closest('[data-dose]');if(ds){$('#rDose').value=ds.dataset.dose;($('#rName').value?$('#rLoad'):$('#rName')).focus();return}
  /* ficha */
  if(p){
    const ch=t.closest('[data-ch]');if(ch){const id=ch.dataset.ch,v=ch.dataset.v;p.f[id]=p.f[id]===v?'':v;touch(p);rerender();return}
    const mu=t.closest('[data-mu]');if(mu){const id=mu.dataset.mu,v=mu.dataset.v,a=Array.isArray(p.f[id])?p.f[id]:[];const i=a.indexOf(v);if(i<0)a.push(v);else a.splice(i,1);p.f[id]=a;touch(p);mu.setAttribute('aria-pressed',i<0);rerender();return}
    const ck=t.closest('[data-ck]');if(ck){const id=ck.dataset.ck,v=ck.dataset.v,o=p.f[id]&&typeof p.f[id]==='object'?p.f[id]:{};if(v in o)delete o[v];else o[v]='';p.f[id]=o;touch(p);rerender();return}
    const fe=t.closest('[data-ev]');if(fe){const id=fe.dataset.ev,v=+fe.dataset.v;p.f[id]=p.f[id]===v?null:v;touch(p);fe.parentElement.querySelectorAll('.ev').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===p.f[id]));return}
    const gc=t.closest('[data-gcs]');if(gc){const id=gc.dataset.gcs,o=p.f[id]||{};o[gc.dataset.k]=o[gc.dataset.k]===gc.dataset.v?'':gc.dataset.v;p.f[id]=o;touch(p);rerender();return}
    const rg=t.closest('[data-r][data-rg]');if(rg){const id=rg.dataset.rg,r=rg.dataset.r,a=Array.isArray(p.f[id])?p.f[id]:[];const i=a.indexOf(r);if(i<0)a.push(r);else a.splice(i,1);p.f[id]=a;touch(p);rerender();return}
  }
  const b=t.closest('[data-a]');if(!b)return;const a=b.dataset.a,id=b.dataset.id,par=b.dataset.par;
  switch(a){
  case 'back':if(typeof navBack==='function'&&navBack())break;if(S.view==='backup'&&S.prev==='patient'&&P())go('patient');else go('home');break;
  case 'backup':if(S.view!=='backup')S.prev=S.view;go('backup');break;
  case 'close':closeSheet();break;
  case 'home':if(!$('#sheet').hidden)closeSheet();S.q='';go('home');break;
  case 'quickS':S.tab='sesiones';LAST[p.id]='sesiones';render();sesSheet(p);break;
  case 'blank':blankSheet();break;
  case 'blankGo':{if(!draft.pops.length){toast('Elegí al menos una población');return}b.disabled=true;b.textContent='Armando…';
    try{const bl=await blankWord(draft.pops.slice());await dl.save({filename:`Ficha-en-blanco-${draft.pops.map(k=>POPL[k].split(' ')[0]).join('-')}.docx`,data:bl});toast('Ficha en blanco descargada');closeSheet()}
    catch(err){if(!err||err.code!=='declined')toast(err&&err.message==='docx'?'No se pudo cargar el generador de Word. Revisá la conexión.':'No se pudo descargar');b.disabled=false;b.textContent='Descargar Word'}break}
  case 'vaultLock':await vaultLock();break;
  case 'syncNow':if(typeof syncNow==='function')syncNow(true);break;
  case 'novedades':novedadesSheet();break;
  case 'atajos':atajosSheet();break;
  case 'doUpdate':doUpdate(b);break;
  case 'updLater':{const u=$('#updBar');if(u)u.remove();break}
  case 'bkNow':clickA('exp');break;
  case 'bkLater':LS.set('bkSnooze',String(Date.now()+7*864e5));rerender();break;
  case 'keepEdit':{const d=$('#discardBar');if(d)d.remove();break}
  case 'discardSes':closeSheet(true);break;
  case 'homeF':S.homeF=b.dataset.f;render();break;
  case 'altaP':closeSheet(true);toggleAlta(p);break;
  case 'sesRepeat':repeatInto(p,[...p.ses].sort(bySesDate).pop());b.remove();break;
  case 'install':if(typeof doInstall==='function')doInstall();break;
  case 'driveConnect':if(typeof driveConnect==='function')driveConnect(b);break;
  case 'driveOut':if(typeof driveDisconnect==='function')driveDisconnect();break;
  case 'goLock':S.view='lock';render();window.scrollTo(0,0);break;
  case 'lockSkip':S.view='home';render();break;
  case 'vaultResetAsk':openSheet(`<h2>Empezar de cero</h2><p>Se borran los datos cifrados de la nube y de este dispositivo. No se puede deshacer.</p><p class="small muted">Si después tenés un respaldo descargado, lo podés importar.</p>
    <label class="f"><span>Escribí BORRAR para confirmar</span><input id="rsTxt" autocomplete="off"></label><div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn danger" data-a="vaultResetDo">Borrar todo</button></div>`);break;
  case 'vaultResetDo':if($('#rsTxt').value.trim().toUpperCase()!=='BORRAR'){toast('Escribí BORRAR para confirmar');return}b.disabled=true;await vaultReset();break;
  case 'tab':if(!$('#sheet').hidden){S.reeval=null;closeSheet()}S.tab=b.dataset.t;if(S.pid)LAST[S.pid]=S.tab;render();window.scrollTo(0,0);break;
  case 'blk':S.blk=b.dataset.b;S.sys=null;render();window.scrollTo(0,0);break;
  case 'sys':S.sys=b.dataset.s||null;render();window.scrollTo(0,0);break;
  case 'openP':{const q=DATA.patients.find(x=>x.id===id);S.blk='hc';S.sys=null;go('patient',id,LAST[id]||(q&&q.ses.length?'sesiones':'ficha'));break}
  case 'demo':{const d=demo();S.blk='ent';go('patient',d.id,'ficha');break}
  case 'newP':draft={pops:[]};popSheet('Nuevo paciente',[],'data-a="createP"',`<label class="f"><span>Código o iniciales *</span><input id="nCode" placeholder="Ej.: PAAD-04 o J.R." autocomplete="off"></label>`);setTimeout(()=>{const i=$('#nCode');if(i&&window.innerWidth>700)i.focus()},50);break;
  case 'createP':{const code=$('#nCode').value.trim();if(!code){toast('Poné un código o iniciales');$('#nCode').focus();return}
    const np=newPatient({pops:draft.pops.slice(),f:{code,feval:today()}});DATA.patients.push(np);touch(np);closeSheet();S.blk='hc';go('patient',np.id,'ficha');toast(np.pops.length?'Ficha creada':'Ficha creada: elegí la población cuando quieras');break}
  case 'editPops':draft={pops:p.pops.slice()};popSheet('Población del paciente',p.pops,'data-a="savePops"');break;
  case 'savePops':p.pops=draft.pops.slice();closeSheet();touch(p);rerender();break;
  case 'naOn':p.na[b.dataset.sec]=true;touch(p);rerender();break;
  case 'naOff':delete p.na[b.dataset.sec];OPEN.add(p.id+':'+b.dataset.sec);touch(p);rerender();break;
  case 'goField':{const src=b.dataset.src;S.blk=b.dataset.b;const blk=BLOCKS.find(x=>x.id===S.blk);const sec=blk.secs.find(s=>s.f.some(f=>f.id===src));if(sec)OPEN.add(p.id+':'+sec.id);render();
    const el=document.getElementById('i-'+src);if(el){el.scrollIntoView({block:'center'});el.focus({preventScroll:true})}break}
  case 'bodyClr':p.f[id]=[];touch(p);rerender();break;
  case 'lrAdd':{const f=findField(id);const rows=lrRows(p,f);rows.push({n:'',d:'',i:''});p.f[id]=rows;touch(p);rerender();const ins=document.querySelectorAll(`input[data-lr="${id}"]`);if(ins.length)ins[ins.length-1].focus();break}
  case 'lrDel':{const rows=lrRows(p,findField(id));rows.splice(+b.dataset.r,1);p.f[id]=rows;touch(p);rerender();break}
  case 'injAdd':{const rows=Array.isArray(p.f[id])?p.f[id]:[];rows.push({t:'Esguince',z:'',a:'',b:'',n:''});p.f[id]=rows;touch(p);rerender();break}
  case 'injDel':if(!armed(b,'¿Quitar?'))return;p.f[id].splice(+b.dataset.r,1);touch(p);rerender();break;
  case 'estAdd':{const rows=p.f.est||[];rows.push({id:uid(),t:'Rx',d:'',h:'',imgs:[]});p.f.est=rows;touch(p);rerender();break}
  case 'estDel':{if(!armed(b,'¿Quitar el estudio y sus imágenes?'))return;const s=p.f.est.find(x=>x.id===b.dataset.s);for(const im of s.imgs||[])await delFile(im.id);p.f.est=p.f.est.filter(x=>x!==s);touch(p);rerender();break}
  case 'estView':{const s=p.f.est.find(x=>x.id===b.dataset.s),im=s&&s.imgs.find(x=>x.id===b.dataset.i);if(!im)return;const u=await fileURL(im.id);
    draft={_kind:'img',s:s.id,i:im.id};
    openSheet(`<h2>${esc(s.t)}${s.d?' · '+fmtD(s.d):''}</h2>${im.type==='application/pdf'?`<p>${esc(im.name)}</p>`:u?`<img class="big" src="${u}" alt="${esc(s.t)}">`:'<p class="muted">No se encontró la imagen en este dispositivo.</p>'}
    <div class="actions"><button class="btn danger" data-a="imgDel">Quitar</button><span class="sp"></span>${dl?'<button class="btn" data-a="imgSave">Guardar en el dispositivo</button>':''}<button class="btn pri" data-a="close">Cerrar</button></div>`,1);break}
  case 'imgDel':{if(!armed(b))return;const s=p.f.est.find(x=>x.id===draft.s);await delFile(draft.i);s.imgs=s.imgs.filter(x=>x.id!==draft.i);closeSheet();touch(p);rerender();break}
  case 'imgSave':{const s=p.f.est.find(x=>x.id===draft.s),im=s.imgs.find(x=>x.id===draft.i),bl=await getFile(im.id);if(!bl||!dl)return;
    const ext=im.type==='application/pdf'?'pdf':'jpg';try{await dl.save({filename:`${pcode(p)}-${s.t}-${s.d||'sin-fecha'}.${ext}`.replace(/[\/\\:*?"<>|\s]+/g,'-'),data:bl})}catch(err){if(err&&err.code!=='declined')toast('No se pudo guardar')}break}
  /* tests */
  case 'openTest':{const k=b.dataset.k,T=TESTS[k];if(T.kind==='q'){qDraft={k,ans:Array(qItems(k).length).fill(null)};qSheet()}else{tDraft={k,side:'D',trials:T.sides?{D:[],I:[]}:[],dist:T.dist||''};tSheet()}break}
  case 'qText':{const k=qDraft.k,T=TESTS[k];draft={_kind:'qtext',back:qDraft};
    openSheet(`<h2>Texto de las preguntas · ${esc(T.name)}</h2><p class="muted small">Pegá las ${T.n} preguntas de tu versión, una por línea. Los números del principio se quitan solos. Queda guardado para todos los pacientes.</p>
    <textarea id="qTxtIn" rows="12">${esc((DATA.qtext[k]||[]).join('\n'))}</textarea>
    <div class="actions"><span class="sp"></span><button class="btn" data-a="qTextBack">Volver</button><button class="btn pri" data-a="qTextSave">Guardar texto</button></div>`,1);break}
  case 'qTextSave':{const back=draft.back,lines=$('#qTxtIn').value.split('\n').map(l=>l.replace(/^\s*\d+\s*[\.\)\-:–]?\s*/,'').trim()).filter(Boolean);
    DATA.qtext[back.k]=lines.slice(0,TESTS[back.k].n);saveSettings();draft=null;qDraft=back;qSheet();break}
  case 'qFileView':{const k=qDraft.k,f=DATA.qfiles[k],u=await fileURL(f.id);draft={_kind:'qfile',back:qDraft};
    openSheet(`<h2>Planilla · ${esc(TESTS[k].name)}</h2>${f.type==='application/pdf'?`<p>${esc(f.name)}</p>${dl?'<button class="btn pri" data-a="qFilePdf">Abrir PDF</button>':u?`<a class="btn pri" href="${u}" target="_blank" rel="noopener">Abrir PDF</a>`:''}`:u?`<img class="big" src="${u}" alt="Planilla de ${esc(TESTS[k].name)}">`:'<p class="muted">No se encontró la planilla en este dispositivo.</p>'}
    <div class="actions"><button class="btn danger" data-a="qFileDel">Quitar planilla</button><span class="sp"></span><button class="btn pri" data-a="qTextBack">Volver al cuestionario</button></div>`,1);break}
  case 'qFilePdf':{const f=DATA.qfiles[draft.back.k],bl=await getFile(f.id);if(bl&&dl){try{await dl.save({filename:f.name||'planilla.pdf',data:bl})}catch(err){}}break}
  case 'qFileDel':{if(!armed(b))return;const k=draft.back.k;await delFile(DATA.qfiles[k].id);delete DATA.qfiles[k];saveSettings();const back=draft.back;draft=null;qDraft=back;qSheet();break}
  case 'qTextBack':{const back=draft.back;draft=null;qDraft=back;qSheet();break}
  case 'qSave':{const k=qDraft.k,T=TESTS[k],its=qItems(k);if(its.some((it,i)=>!qAns(it,qDraft.ans[i])))return;const r=qScore(k,qDraft.ans);
    const subTxt=T.subs&&!T.noTotal?' '+Object.entries(r.sub).map(([n,v])=>`${n} ${fmtN(v)}`).join(' · ')+'.':'';
    const disp=T.noTotal?Object.entries(r.sub).map(([n,v])=>`${n[0]} ${fmtN(v)}`).join(' · '):fmtN(r.total);
    const rec={id:uid(),k,date:(S.reeval&&S.reeval.date)||today(),ts:Date.now(),total:r.total,val:r.total,sub:r.sub,ans:qDraft.ans.slice(),disp,txt:T.interp(r)+subTxt};if(S.reeval)rec.ses=S.reeval.sid;
    p.tests.push(rec);closeSheet();touch(p);afterTest(T)}break;
  case 'tGo':{if(tState.run){addTrial(stopTimer())}else{tState.run=true;tState.t0=performance.now();tState.iv=setInterval(tick,100);b.textContent='Detener';b.classList.add('stop')}break}
  case 'tMan':{const v=parseFloat(String($('#tMan').value).replace(',','.'));if(v>0){addTrial(v);$('#tMan').value=''}break}
  case 'tDel':{const T=TESTS[tDraft.k];(T.sides?tDraft.trials[tDraft.side]:tDraft.trials).splice(+b.dataset.i,1);tTrials();break}
  case 'tSide':{if(tState.run)return;tDraft.side=b.dataset.s;document.querySelectorAll('[data-a="tSide"]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#clock').textContent='0,0 s';tTrials();break}
  case 'tSave':{const T=TESTS[tDraft.k];const r=timerVals(T,tDraft,p);if(!r)return;stopTimer(true);
    const rec={id:uid(),k:tDraft.k,date:(S.reeval&&S.reeval.date)||today(),ts:Date.now(),val:r.v,disp:r.disp,txt:r.txt,trials:JSON.parse(JSON.stringify(tDraft.trials)),dist:tDraft.dist};
    if(T.sides){rec.best={};for(const sd of ['D','I'])if(tDraft.trials[sd].length)rec.best[sd]=Math.max(...tDraft.trials[sd])}if(S.reeval)rec.ses=S.reeval.sid;
    p.tests.push(rec);closeSheet();touch(p);afterTest(T)}break;
  case 'histTest':{const k=b.dataset.k,T=TESTS[k];
    openSheet(`<h2>Historial · ${esc(T.name)}</h2><ul class="hist-l">${recs(p,k).map(r=>`<li><div><b>${esc(r.disp)}</b> <span class="muted small">${fmtD(r.date)}</span></div><p class="small">${esc(r.txt)}</p><button class="btn ghost small" data-a="delTest" data-id="${r.id}">Borrar</button></li>`).join('')}</ul>
    <div class="actions"><span class="sp"></span><button class="btn pri" data-a="close">Cerrar</button></div>`);break}
  case 'delTest':if(!armed(b))return;p.tests=p.tests.filter(x=>x.id!==id);touch(p);b.closest('li').remove();rerender();break;
  case 'pMenu':openSheet(`<h2>${esc(pcode(p))}</h2><div class="mlist">
    <button class="mitem" data-a="editPops"><b>Cambiar población</b><span>Dolor crónico, deportista, traumatológico, neurológico o internado</span></button>
    <button class="mitem" data-a="expOpen"><b>Exportar ficha</b><span>Descargar en Word o copiar como texto</span></button>
    <button class="mitem" data-a="altaP"><b>${p.alta?'Reactivar paciente':'Dar de alta'}</b><span>${p.alta?'Vuelve a tu lista de pacientes activos':'Sale de la lista principal y conserva toda su historia'}</span></button>
    <button class="mitem danger" data-a="delP"><b>Eliminar paciente</b><span>Borra su ficha y todo su registro</span></button></div>
    <div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cerrar</button></div>`);break;
  case 'delP':{const nS=p.ses.length,nI=fileIds(p).length;openSheet(`<h2>¿Eliminar a ${esc(pcode(p))}?</h2>
    <p>Se borra su ficha completa${nS?`, ${nS} ${nS===1?'sesión':'sesiones'}`:''}, rutina, objetivos y bibliografía${nI?`, y ${nI} ${nI===1?'archivo adjunto':'archivos adjuntos'}`:''}.</p>
    <p class="warn">No se puede deshacer. ${V.on?'También se borra de tu Drive y, al sincronizar, de tus otros dispositivos.':''}</p>
    <p class="small muted">Si querés conservar una copia, exportá la ficha a Word antes.</p>
    <label class="f"><span>Escribí ELIMINAR para confirmar</span><input id="delTxt" autocomplete="off"></label>
    <div class="actions"><button class="btn" data-a="expOpen">Exportar antes</button><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn danger" data-a="delDo">Eliminar</button></div>`);setTimeout(()=>{const i=$('#delTxt');if(i)i.focus()},50);break}
  case 'delDo':if(($('#delTxt').value||'').trim().toUpperCase()!=='ELIMINAR'){toast('Escribí ELIMINAR para confirmar');$('#delTxt').focus();return}
    b.disabled=true;closeSheet(true);delPatient(p);break;
  /* sesiones */
  case 'newS':sesSheet(p);break;
  case 'editS':sesSheet(p,p.ses.find(x=>x.id===id));break;
  case 'addTag':{const inp=$('#sNewTag'),v=inp.value.trim();if(!v)return;if(!draft.tags.includes(v))draft.tags.push(v);
    const ex=[...document.querySelectorAll('#sTags [data-tag]')].find(c=>c.dataset.tag===v);
    if(ex)ex.setAttribute('aria-pressed','true');else $('#sTags').insertAdjacentHTML('beforeend',`<button type="button" class="chip" aria-pressed="true" data-tag="${esc(v)}">${esc(v)}</button>`);inp.value='';break}
  case 'exDet':{draft._op=(draft._op||[]).concat(id);$('#sEx').innerHTML=sesExHTML(p);const i=document.querySelector(`[data-sd="${id}"]`);if(i)i.focus();break}
  case 'exXAdd':{(draft.extra=draft.extra||[]).push({name:'',dose:'',load:'',nota:''});$('#sEx').innerHTML=sesExHTML(p);const ins=document.querySelectorAll('[data-sx][data-c=name]');if(ins.length)ins[ins.length-1].focus();break}
  case 'exXDel':draft.extra.splice(+b.dataset.i,1);$('#sEx').innerHTML=sesExHTML(p);break;
  case 'saveS':{draft.date=$('#sDate').value||today();draft.nota=$('#sNota').value.trim();draft.plan=$('#sPlan').value.trim();
    delete draft._op;if(draft.det){for(const k of Object.keys(draft.det))if(!draft.hechos.includes(k)||!detTxt(draft.det[k]))delete draft.det[k]}if(draft.extra)draft.extra=draft.extra.filter(x=>x.name&&x.name.trim());
    const isNew=draft._new;delete draft._new;delete draft._kind;const i=p.ses.findIndex(x=>x.id===draft.id);if(i<0)p.ses.push(draft);else p.ses[i]=draft;
    const goRe=draft.reeval&&(isNew||!p.tests.some(t=>t.ses===draft.id));const sid=draft.id,sd=draft.date;
    closeSheet();touch(p);render();if(goRe){S.reeval={sid,date:sd};reevalSheet()}else toast(isNew?'Sesión registrada':'Sesión actualizada');break}
  case 'sesRe':draft.reeval=!draft.reeval;b.setAttribute('aria-pressed',draft.reeval);break;
  case 'openRe':{const sid=draft.id,sd=$('#sDate').value||draft.date;draft=null;S.reeval={sid,date:sd};reevalSheet();break}
  case 'newRe':S.tab='sesiones';render();sesSheet(p);draft.reeval=true;$('.rvchip').setAttribute('aria-pressed','true');break;
  case 'rvDone':S.reeval=null;closeSheet();S.tab='evolucion';render();window.scrollTo(0,0);toast('Reevaluación guardada');break;
  case 'romAdd':{const rows=Array.isArray(p.f[id])?p.f[id]:[];rows.push({n:'',dA:'',dT:'',iA:'',iT:''});p.f[id]=rows;touch(p);rerender();const ins=document.querySelectorAll(`input[data-rom="${id}"]`);if(ins.length)ins[ins.length-1].focus();break}
  case 'romDel':{p.f[id].splice(+b.dataset.r,1);touch(p);rerender();break}
  case 'expOpen':exportSheet(p);break;
  case 'expWord':{const o={ses:$('#xSes').checked,rut:$('#xRut').checked,evo:$('#xEvo').checked};b.disabled=true;b.textContent='Armando el documento…';
    try{const bl=await exportWord(p,o);await dl.save({filename:`Ficha-${pcode(p)}-${today()}.docx`.replace(/[\/\\:*?"<>|\s]+/g,'-'),data:bl});toast('Ficha descargada')}
    catch(err){if(!err||err.code!=='declined')toast(err&&err.message==='docx'?'No se pudo cargar el generador de Word. Revisá la conexión.':'No se pudo descargar')}
    b.disabled=false;b.textContent='Descargar Word (.docx)';break}
  case 'expTxt':{const txt=exportText(p,{ses:$('#xSes').checked,rut:$('#xRut').checked,evo:$('#xEvo').checked});
    try{await navigator.clipboard.writeText(txt);toast('Ficha copiada como texto')}catch(err){openSheet(`<h2>Ficha como texto</h2><p class="muted small">Seleccioná el texto y copialo.</p><textarea rows="14" readonly>${esc(txt)}</textarea><div class="actions"><span class="sp"></span><button class="btn pri" data-a="close">Listo</button></div>`,1)}break}
  case 'delS':{const sid=draft.id;closeSheet(true);delSes(p,sid);break}
  /* rutina */
  case 'editR':rSheet(p.rut.find(x=>x.id===id));break;
  case 'saveR':{const r=p.rut.find(x=>x.id===id);const old=[r.dose,r.load].filter(Boolean).join(' · ');
    r.name=$('#eName').value.trim()||r.name;r.dose=$('#eDose').value.trim();r.load=$('#eLoad').value.trim();r.freq=$('#eFreq').value.trim();r.nota=$('#eNota').value.trim();
    const nw=[r.dose,r.load].filter(Boolean).join(' · ');if(old&&old!==nw){r.hist=r.hist||[];r.hist.push({date:today(),txt:old})}
    closeSheet();touch(p);render();break}
  case 'delR':closeSheet(true);delRut(p,id);break;
  case 'upR':{const i=p.rut.findIndex(x=>x.id===id);if(i>0){[p.rut[i-1],p.rut[i]]=[p.rut[i],p.rut[i-1]];touch(p);render()}break}
  case 'copyR':{const txt='Rutina de ejercicios\n\n'+p.rut.map((r,i)=>`${i+1}. ${r.name}${rutTxt(r)?': '+rutTxt(r):''}${r.nota?`\n   ${r.nota}`:''}`).join('\n')+(p.rutInd?`\n\n${p.rutInd}`:'');
    try{await navigator.clipboard.writeText(txt);toast('Rutina copiada: pegala en WhatsApp o donde quieras')}
    catch(err){openSheet(`<h2>Rutina para enviar</h2><p class="muted small">Seleccioná el texto y copialo.</p><textarea rows="10" readonly>${esc(txt)}</textarea><div class="actions"><span class="sp"></span><button class="btn pri" data-a="close">Listo</button></div>`)}break}
  /* objetivos */
  case 'cycO':{const o=findO(p,id,par);o.status=NEXT[o.status]||'prog';touch(p);rerender();break}
  case 'editO':oSheet(findO(p,id,par),par);break;
  case 'saveO':{const o=findO(p,id,par),v=$('#oTxt').value.trim();if(v)o.text=v;closeSheet();touch(p);rerender();break}
  case 'delO':closeSheet(true);delObj(p,id,par);break;
  /* bibliografía */
  case 'newB':bSheet();break;
  case 'editB':bSheet(p.bib.find(x=>x.id===id));break;
  case 'rmFile':draft._rm=true;$('#bCur').remove();break;
  case 'saveB':{const cita=$('#bCita').value.trim();if(!cita){toast('Escribí al menos la cita');return}
    const f=$('#bFile').files[0];b.disabled=true;draft.cita=cita;draft.url=normUrl($('#bUrl').value);draft.nota=$('#bNota').value.trim();
    if(f&&f.size>MAXF){toast(`El PDF pesa ${(f.size/1048576).toFixed(0)} MB: el máximo es ${MAXF/1048576} MB`);b.disabled=false;return}
    if(f){if(draft.fileId)await delFile(draft.fileId);draft.fileId=uid();draft.fileName=f.name;await putFile(draft.fileId,f)}
    else if(draft._rm){await delFile(draft.fileId);draft.fileId=null;draft.fileName=''}
    const isNew=draft._new;['_new','_rm','_kind'].forEach(k=>delete draft[k]);const i=p.bib.findIndex(x=>x.id===draft.id);if(i<0)p.bib.push(draft);else p.bib[i]=draft;
    closeSheet();touch(p);render();toast(isNew?'Referencia agregada':'Referencia actualizada');break}
  case 'delB':{const bid=draft.id;closeSheet(true);delBib(p,bid);break}
  case 'pdfB':{const bb=p.bib.find(x=>x.id===id),blob=await getFile(bb.fileId);if(!blob){toast('No se encontró el PDF en este dispositivo');return}
    if(dl){try{await dl.save({filename:bb.fileName||'articulo.pdf',data:blob})}catch(err){if(err&&err.code!=='declined')toast('No se pudo abrir el PDF')}}
    else{const u=URL.createObjectURL(blob);openSheet(`<h2>${esc(bb.fileName)}</h2><p><a class="btn pri" href="${u}" target="_blank" rel="noopener">Abrir PDF</a></p><div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cerrar</button></div>`)}break}
  /* respaldo */
  case 'exp':{if(!dl)return;b.disabled=true;b.textContent='Preparando…';
    try{const files=[];for(const q of DATA.patients)for(const fid of fileIds(q)){const bl=await getFile(fid);if(bl)files.push({id:fid,data:await blobToURL(bl)})}
      const out={app:'fichas-kine',v:2,exported:new Date().toISOString(),data:DATA,files};
      await dl.save({filename:`respaldo-healper-${today()}.json`,data:new Blob([JSON.stringify(out)])});if(typeof LS!=='undefined')LS.set('lastBackup',String(Date.now()));toast('Respaldo descargado');if(S.view==='home')rerender()}
    catch(err){if(!err||err.code!=='declined')toast('No se pudo descargar el respaldo')}
    b.disabled=false;b.textContent='Descargar respaldo';break}
  case 'doImp':{const imp=draft.imp;if(!imp)return;b.disabled=true;
    const before=DATA.patients.map(x=>x.id),now=Date.now();loadData(imp.data);DATA.su=now;DATA.patients.forEach(x=>x.updated=now);before.filter(id=>!DATA.patients.some(x=>x.id===id)).forEach(id=>DATA.del[id]=now);
    memFiles.clear();urlCache.clear();if(idb){try{await req('files','readwrite',s=>s.clear())}catch(err){}}
    for(const f of imp.files||[]){try{await putFile(f.id,urlToBlob(f.data))}catch(err){}}
    closeSheet();clearTimeout(saveT);await writeNow();if(V.on)pushAll();go('home');toast('Respaldo importado');break}
  }});
function findVis(p,id){for(const b of BLOCKS)for(const s of b.secs)for(const f of visFields(p,s))if(f.id===id)return f;return null}
function refreshCalcs(p){document.querySelectorAll('#view [data-wrap]').forEach(w=>{const f=findVis(p,w.dataset.wrap);if(!f||!['calc','age'].includes(f.type))return;
  if(w.contains(document.activeElement))return;const t=document.createElement('div');t.innerHTML=fieldHTML(p,f);w.replaceWith(t.firstElementChild)})}
let cntT;function countsSoon(p){clearTimeout(cntT);cntT=setTimeout(()=>updateCounts(p),350)}
function updateCounts(p){if(!p||S.view!=='patient'||S.tab!=='ficha')return;
  for(const b of BLOCKS){const c=blockCount(p,b);const el=document.querySelector(`[data-bcnt="${b.id}"]`);if(el)el.textContent=`${c.n} de ${c.t}`;
    for(const s of b.secs){if(p.na[s.id])continue;const k=secCount(p,s);
      const sc=document.querySelector(`[data-scnt="${s.id}"]`);if(sc){sc.textContent=`${k.n}/${k.t}`;sc.classList.toggle('has',k.n>0);sc.classList.toggle('full',k.n===k.t)}}}}
function findField(id){for(const b of BLOCKS)for(const s of b.secs)for(const f of s.f)if(f.id===id)return f;return null}
function onField(e){const t=e.target,p=P();if(!p)return;
  if(t.dataset.f!==undefined&&t.closest('#view')){const id=t.dataset.f;p.f[id]=t.value;touch(p);
    if(t.type==='date'){refreshCalcs(p)}else if(id==='code')$('#ttl').textContent=t.value||'Sin código';countsSoon(p);return}
  if(t.dataset.ckd){const o=p.f[t.dataset.ckd]||{};o[t.dataset.k]=t.value;p.f[t.dataset.ckd]=o;touch(p);return}
  if(t.dataset.lr){const f=findField(t.dataset.lr),rows=lrRows(p,f);rows[+t.dataset.r][t.dataset.c]=t.value;p.f[f.id]=rows;touch(p);countsSoon(p);return}
  if(t.dataset.rom){const rows=p.f[t.dataset.rom];if(rows&&rows[+t.dataset.r]){rows[+t.dataset.r][t.dataset.c]=t.value;touch(p);countsSoon(p)}return}
  if(t.dataset.rvlr&&S.reeval){const id=t.dataset.rvlr,f=findField(id),base=lrRows(p,f).filter(r=>r.d||r.i);let rec=p.tests.find(x=>x.k==='lr:'+id&&x.ses===S.reeval.sid);
    const rows=rec?rec.rows:base.map(r=>({n:r.n,d:'',i:''}));rows[+t.dataset.r][t.dataset.c]=t.value;rvSet(p,'lr:'+id,{rows});return}
  if(t.dataset.inj){const rows=p.f[t.dataset.inj];if(rows&&rows[+t.dataset.r]){rows[+t.dataset.r][t.dataset.c]=t.value;touch(p)}return}
  if(t.dataset.es){const s=(p.f.est||[]).find(x=>x.id===t.dataset.es);if(s){s[t.dataset.c]=t.value;touch(p)}return}
  if(t.id==='rInd'){p.rutInd=t.value;touch(p)}}
document.addEventListener('input',e=>{const t=e.target;if(t.tagName==='TEXTAREA')grow(t);
  if(t.dataset.sd&&draft){draft.det=draft.det||{};(draft.det[t.dataset.sd]=draft.det[t.dataset.sd]||{})[t.dataset.c]=t.value;return}
  if(t.dataset.sx&&draft&&draft.extra){draft.extra[+t.dataset.sx][t.dataset.c]=t.value;return}
  if(t.id==='q'){S.q=t.value;render();const q=$('#q');if(q){q.focus();try{q.setSelectionRange(q.value.length,q.value.length)}catch(err){}}return}
  if(t.id==='tDist'&&tDraft){tDraft.dist=t.value;tTrials();return}
  if(t.type!=='date'&&t.tagName!=='SELECT')onField(e)});
document.addEventListener('change',async e=>{const t=e.target;
  if(t.type==='date'||t.tagName==='SELECT'){onField(e);return}
  if(t.dataset.qfile&&qDraft){const f=t.files[0];if(!f)return;const k=t.dataset.qfile;const bl=await shrink(f,2200,0.9);if(bl.size>MAXF){toast(`El archivo pesa más de ${MAXF/1048576} MB`);t.value='';return}const fid=uid();await putFile(fid,bl);
    if(DATA.qfiles[k])await delFile(DATA.qfiles[k].id);DATA.qfiles[k]={id:fid,name:f.name,type:f.type==='application/pdf'?'application/pdf':'image/jpeg'};saveSettings();qSheet();toast('Planilla guardada para todos los pacientes');return}
  if(t.dataset.estimg){const p=P(),s=(p.f.est||[]).find(x=>x.id===t.dataset.estimg);if(!s)return;const files=[...t.files];if(!files.length)return;toast('Guardando imágenes…');
    for(const f of files){const bl=await shrink(f);if(bl.size>MAXF){toast(`«${f.name}» pesa más de ${MAXF/1048576} MB y no se agregó`);continue}const fid=uid();await putFile(fid,bl);(s.imgs=s.imgs||[]).push({id:fid,name:f.name,type:f.type==='application/pdf'?'application/pdf':'image/jpeg'})}
    touch(p);rerender();toast(files.length>1?'Imágenes agregadas':'Imagen agregada');return}
  if(t.id==='impFile'&&t.files[0]){try{const obj=JSON.parse(await t.files[0].text());if(!obj||!obj.data||!Array.isArray(obj.data.patients))throw 0;draft={imp:obj};
    const n=obj.data.patients.length;
    openSheet(`<h2>¿Importar este respaldo?</h2><p>El archivo tiene <b>${n}</b> ${n===1?'paciente':'pacientes'}${obj.exported?`, guardado el ${fmtD(isoDay(obj.exported))}`:''}.</p>
    <p class="warn">Reemplaza los ${DATA.patients.length} pacientes que hay ahora en este dispositivo.</p>
    <div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="doImp">Importar</button></div>`)}
    catch(err){toast('Ese archivo no es un respaldo válido')}t.value=''}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target;
  if(f.id==='lockForm'){const pass=$('#lkPass').value,rem=$('#lkRem').checked,btn=f.querySelector('button');if(!pass)return;btn.disabled=true;btn.textContent='Abriendo…';
    const ok=f.dataset.mode==='join'?await vaultJoin(pass,rem):await vaultUnlock(pass,rem);
    if(ok){S.view='home';render();toast(f.dataset.mode==='join'?'Dispositivo conectado':'Listo')}else{$('#lkErr').hidden=false;btn.disabled=false;btn.textContent=f.dataset.mode==='join'?'Conectar':'Abrir';$('#lkPass').select()}return}
  if(f.id==='setupForm'){const a=$('#suPass').value,b2=$('#suPass2').value,err=$('#suErr');
    if(a.length<8){err.textContent='Usá al menos 8 caracteres.';err.hidden=false;return}if(a!==b2){err.textContent='Las contraseñas no coinciden.';err.hidden=false;return}
    const btn=f.querySelector('button');btn.disabled=true;btn.textContent='Cifrando y subiendo…';await vaultCreate(a,$('#suRem').checked);render();toast('Nube cifrada activada');return}
  const p=P();if(!p)return;
  if(f.id==='rForm'){const n=$('#rName').value.trim();if(!n)return;p.rut.push({id:uid(),name:n,dose:$('#rDose').value.trim(),load:$('#rLoad').value.trim(),freq:'',nota:'',hist:[]});touch(p);render();$('#rName').focus()}
  else if(f.id==='oForm'){const v=$('#oNew').value.trim();if(!v)return;p.objs.push({id:uid(),text:v,status:'pend',spec:[]});touch(p);rerender()}
  else if(f.classList.contains('specForm')){const o=p.objs.find(x=>x.id===f.dataset.par),inp=f.querySelector('input'),v=inp.value.trim();if(o&&v){o.spec.push({id:uid(),text:v,status:'pend'});touch(p);rerender();
    const nf=[...document.querySelectorAll('.specForm')].find(x=>x.dataset.par===o.id);if(nf)nf.querySelector('input').focus({preventScroll:true})}}});
document.addEventListener('toggle',e=>{const d=e.target;const p=P();if(p&&d.matches&&d.matches('details.sec')){const k=p.id+':'+d.dataset.sec;d.open?OPEN.add(k):OPEN.delete(k)}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden){closeSheet();return}
  if(!$('#sheet').hidden&&draft&&draft._kind==='ses'){const tg=e.target,typing=tg&&/INPUT|TEXTAREA|SELECT/.test(tg.tagName);
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();const b=document.querySelector('[data-a=saveS]');if(b)b.click();return}
    if(!typing&&/^[0-9]$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const k=draft.evaPre==null?'evaPre':'evaPost';const btn=document.querySelector(`.dial[data-k="${k}"] .ev[data-v="${e.key}"]`);if(btn){e.preventDefault();if(draft[k]===+e.key)return;btn.click()}return}}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('g[data-rg]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
window.addEventListener('beforeunload',()=>{if(saveT)writeNow()});

