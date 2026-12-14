/* ================= RUTINA 0.3 =================
   Dosis por partes (series, repeticiones o tiempo, carga, descanso), edición en el lugar, progresión en un toque,
   rutina y sesión conectadas, y progreso por ejercicio en Evolución. */
const numOf=s=>{const m=String(s??'').replace(',','.').match(/-?\d+(?:\.\d+)?/);return m?+m[0]:null};
const fmtR=n=>(Math.round(n*100)/100).toString().replace('.',',');
const kgOf=s=>{const t=String(s??'').toLowerCase().replace(',','.');const m=t.match(/(\d+(?:\.\d+)?)\s*(kg|k\b|kilo)/);if(m)return +m[1];return /^\s*\d+(?:\.\d+)?\s*$/.test(t)?+t:null};
const secOf=s=>{const t=String(s??'').toLowerCase().replace(',','.');let m=t.match(/^(\d+(?:\.\d+)?)\s*(s|seg|segundos?|")$/);if(m)return +m[1];m=t.match(/^(\d+(?:\.\d+)?)\s*(min|minutos?|')$/);if(m)return +m[1]*60;m=t.match(/^(\d+):(\d{2})\s*(min)?$/);return m?+m[1]*60+ +m[2]:null};
const restSec=t=>{t=String(t??'').trim().replace(',','.');if(!t)return null;const s=secOf(t);if(s!=null)return s;return /^\d+(\.\d+)?$/.test(t)?+t:null};
const repsNum=s=>{const t=String(s??'').trim();if(secOf(t)!=null)return null;const m=t.match(/^(\d+)(?:\s*[-–a]\s*(\d+))?(?:\s+\D.*)?$/);return m?(m[2]?(+m[1]+ +m[2])/2:+m[1]):null};
function parseDose(s){s=String(s||'').trim();const m=s.match(/^(\d+)\s*[x×*]\s*(.+)$/i);if(m)return {sets:m[1],reps:m[2].trim()};return {sets:'',reps:s}}
const doseStr=o=>{const s=String(o.sets??'').trim(),r=String(o.reps??'').trim();return s&&r?`${s}×${r}`:(r||(s?`${s} ${+s===1?'serie':'series'}`:''))};
function normR(r){if(!r||r._v3)return r;const d=parseDose(r.dose);if(r.sets==null)r.sets=d.sets;if(r.reps==null)r.reps=d.reps;r.load=r.load||'';r.rest=r.rest||'';r.freq=r.freq||'';r.nota=r.nota||'';r.hist=r.hist||[];r._v3=1;r.dose=doseStr(r);return r}
const presTxt=r=>[doseStr(r),r.load].filter(Boolean).join(' · ');
function rutTxt(r){normR(r);return [doseStr(r)||r.dose,r.load,r.rest?'descanso '+r.rest:'',r.freq].filter(Boolean).join(' · ')}
/* cambiar un ejercicio guardando la progresión (un registro por día: queda el valor con que arrancó ese día) */
function setR(p,r,ch){normR(r);const prev={sets:r.sets,reps:r.reps,load:r.load},prevTxt=presTxt(r);
  for(const [k,v] of Object.entries(ch))if(v!==undefined)r[k]=typeof v==='string'?v.trim():v;r.dose=doseStr(r);
  const changed=['sets','reps','load'].some(k=>String(prev[k]??'')!==String(r[k]??''));let added=false;
  if(changed&&prevTxt){const last=r.hist[r.hist.length-1];if(!last||last.date!==today()){r.hist.push({date:today(),txt:prevTxt,...prev});added=true}}
  touch(p);return {prev,added}}
/* ---- progresión en un toque ---- */
function stepKg(k){return k<5?0.5:k<20?1:k<50?2.5:5}
/* subir o bajar un escalón: dir 1 sube, dir -1 baja; null si no se puede */
function stepVal(r,k,dir,fit){normR(r);dir=dir<0?-1:1;
  if(k==='sets'){const n=numOf(r.sets)||(dir>0?1:0);const v=n+dir;return v>=1?String(v):null}
  if(k==='reps'){const t=String(r.reps||'').trim(),sec=secOf(t);
    if(sec!=null){if(/min|'/.test(t)){const v=sec/60+dir;return v>=1?`${fmtR(v)} min`:null}const v=sec+5*dir;return v>=5?`${v} s`:null}
    const m=t.match(/^(\d+)(?:\s*([-–])\s*(\d+))?(\s+\D.*)?$/);if(!m)return null;let a=+m[1]+2*dir,b=m[3]?+m[3]+2*dir:null;if(a<1){if(+m[1]>1&&b==null)a=1;else return null}return (b!=null?`${a}–${b}`:String(a))+(m[4]||'')}
  if(k==='rest'){const t=String(r.rest||'').trim(),s=t?restSec(t):null;if(t&&s==null)return null;const v=s==null?(dir>0?90:null):s+15*dir;if(v==null||v<15)return null;
    return v<120?`${v} s`:v%60===0?`${v/60} min`:`${Math.floor(v/60)}:${String(v%60).padStart(2,'0')} min`}
  if(k==='load'){const kg=kgOf(r.load);if(kg==null)return null;const st=fit?fitStep(dir>0?kg:kg-.001):stepKg(dir>0?kg:kg-.001),n=Math.round((kg+st*dir)*2)/2;return n>0?`${fmtR(n)} kg`:null}}
const incVal=(r,k,fit)=>stepVal(r,k,1,fit);
const INC_L={sets:'series',reps:'reps',load:'carga',rest:'descanso'},INC_N={sets:'Series',reps:'Repeticiones',load:'Carga',rest:'Descanso'};
function rxStep(p,id,k,dir){const r=p.rut.find(x=>x.id===id);if(!r)return;const nv=stepVal(r,k,dir,isFit(p));
  if(nv==null){toast(k==='load'?(kgOf(r.load)==null?'Para cambiar la carga en un toque, escribila en kg (por ejemplo «4 kg»)':'No se puede bajar más la carga'):k==='sets'?'Tiene que quedar al menos 1 serie':k==='rest'?(r.rest&&restSec(r.rest)==null?'Escribí el descanso en segundos o minutos (90 s, 2 min)':'No se puede bajar más el descanso'):(repRange(r.reps)?'No se puede bajar más':'Escribí las repeticiones como número o tiempo (10, 8–12, 30 s)'));return}
  const before=r[k]||'—',snap=JSON.parse(JSON.stringify(r));setR(p,r,{[k]:nv});rerender();
  toastUndo(`${INC_N[k]}: ${before} → ${nv}`,()=>{const q=findP(p.id);if(!q)return;const i=q.rut.findIndex(x=>x.id===id);if(i<0)return;q.rut[i]=snap;touch(q);rerender()})}
const rxInc=(p,id,k)=>rxStep(p,id,k,1);
/* quitar ejercicios sin perder el nombre en las sesiones pasadas */
function keepNames(p,id){const r=p.rut.find(x=>x.id===id);if(!r)return;for(const s of p.ses)if((s.hechos||[]).includes(id)){s.exn=s.exn||{};if(!s.exn[id])s.exn[id]=r.name}}
const exName=(p,s,id)=>{const r=p.rut.find(x=>x.id===id);return r?r.name:((s.exn||{})[id]||'')};
/* lo último que se usó para un ejercicio con ese nombre, en cualquier paciente */
function lastUse(name){const n=normTxt(name).trim();if(!n)return null;let best=null;const fk=isFit(P());
  for(const q of DATA.patients.filter(x=>isFit(x)===fk))for(const r of q.rut)if(normTxt(r.name).trim()===n&&(!best||q.updated>best.u))best={u:q.updated,r:normR(r)};return best&&best.r}

/* ---------- pestaña Rutina ---------- */
function rutHTML(p){p.rut.forEach(normR);const all=[...new Set(PRESET.concat(CLIN().flatMap(q=>q.rut.map(r=>r.name))))];
  return `<section class="card"><h3>Agregar ejercicio</h3>
  <form id="rForm" class="rform2"><input id="rName" list="exList" placeholder="Ejercicio" required autocomplete="off" aria-label="Ejercicio">
    <input id="rSets" inputmode="numeric" placeholder="Series" aria-label="Series"><input id="rReps" placeholder="Reps/tiempo" aria-label="Repeticiones o tiempo"><input id="rLoad" placeholder="Carga" title="Ej.: 4 kg, banda roja" aria-label="Carga"><button class="btn pri">Agregar</button></form>
  <div class="chips small">${DOSES.map(d=>`<button type="button" class="chip" data-dose="${esc(d)}">${esc(d)}</button>`).join('')}</div>
  <datalist id="exList">${all.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></section>
  ${p.rut.length?`<div class="rhead"><h3>Rutina actual · ${p.rut.length}</h3><button class="btn" data-a="copyR">Copiar para enviar</button></div>
  <ol class="rlist2" id="rList">${p.rut.map(r=>rxRow(p,r)).join('')}</ol>
  <label class="f"><span>Indicaciones generales</span><input id="rInd" value="${esc(p.rutInd)}" placeholder="Ej.: 3 veces por semana, días alternos"></label>`
  :`<p class="muted pad">La rutina está vacía. Escribí el ejercicio, las series, las repeticiones y la carga; con Enter se agrega y podés seguir con el próximo.</p>`}`}
function rxRow(p,r,extra){const h=r.hist.length?r.hist[r.hist.length-1]:null,id=esc(r.id),fit=isFit(p),can=(k,d)=>stepVal(r,k,d,fit)!=null,
    inp=(k,lbl,extra='')=>`<div class="rxc"><label class="rxl"><span>${lbl}</span><input data-rf="${k}" data-id="${id}" value="${esc(r[k])}" placeholder="—" ${extra} aria-label="${lbl} de ${esc(r.name)}"></label><div class="stp2" role="group" aria-label="${INC_N[k]}"><button type="button" data-a="rxStep" data-d="-1" data-k="${k}" data-id="${id}"${can(k,-1)?'':' aria-disabled="true"'} tabindex="-1" aria-label="Bajar ${INC_N[k].toLowerCase()} de ${esc(r.name)}" title="Bajar">−</button><button type="button" data-a="rxStep" data-d="1" data-k="${k}" data-id="${id}"${can(k,1)?'':' aria-disabled="true"'} tabindex="-1" aria-label="Subir ${INC_N[k].toLowerCase()} de ${esc(r.name)}" title="Subir">+</button></div></div>`;
  return `<li class="rx" data-ctx="rut" data-id="${id}"><div class="rxh"><span class="grip" data-noswipe title="Arrastrá para reordenar" aria-hidden="true">⋮⋮</span>
    <input class="rxname" data-rf="name" data-id="${id}" value="${esc(r.name)}" aria-label="Nombre del ejercicio">${extra||''}${h?`<span class="hist small" title="Cambio anterior">Antes: ${esc(h.txt)} · ${fmtD(h.date).replace(/ \d{4}$/,'')}</span>`:''}<button class="btn ghost small rxm" data-a="rxMenu" data-id="${id}" aria-label="Más opciones de ${esc(r.name)}">⋯</button></div>
    <div class="rxb"><div class="rxf">${inp('sets','Series','inputmode="numeric"')}${inp('reps','Reps / tiempo')}${inp('load','Carga')}${inp('rest','Descanso')}</div>
    </div>
    ${h?`<span class="rxhm small">Antes: ${esc(h.txt)} · ${fmtD(h.date).replace(/ \d{4}$/,'')}</span>`:''}
    <input class="rxnota" data-rf="nota" data-id="${id}" value="${esc(r.nota)}" placeholder="+ Indicaciones (técnica, rango, qué evitar…)" aria-label="Indicaciones de ${esc(r.name)}"></li>`}
/* editor completo (historial, frecuencia) */
function rSheet(r){normR(r);openSheet(`<h2>Editar ejercicio</h2>
  <label class="f"><span>Ejercicio</span><input id="eName" value="${esc(r.name)}"></label>
  <div class="grid2"><label class="f"><span>Series</span><input id="eSets" inputmode="numeric" value="${esc(r.sets)}" placeholder="3"></label><label class="f"><span>Repeticiones o tiempo</span><input id="eReps" value="${esc(r.reps)}" placeholder="10, 8–12, 30 s"></label></div>
  <div class="grid2"><label class="f"><span>Carga</span><input id="eLoad" value="${esc(r.load)}" placeholder="4 kg, banda roja"></label><label class="f"><span>Descanso</span><input id="eRest" value="${esc(r.rest)}" placeholder="60 s"></label></div>
  <label class="f"><span>Frecuencia</span><input id="eFreq" value="${esc(r.freq)}" placeholder="Ej.: 3 por semana"></label>
  <label class="f"><span>Indicaciones</span><textarea id="eNota" rows="2" placeholder="Técnica, rango, qué evitar…">${esc(r.nota)}</textarea></label>
  ${exLogHTML(r)}
  ${r.hist.length?`<div class="f"><span>Cambios anteriores</span><ul class="hl">${r.hist.slice().reverse().map(h=>`<li>${fmtD(h.date)}: ${esc(h.txt)}</li>`).join('')}</ul></div>`:''}
  <p class="muted small">Si cambiás series, repeticiones o carga, lo anterior queda guardado como historial de progresión.</p>
  <div class="actions"><button class="btn danger" data-a="delR" data-id="${esc(r.id)}">Quitar</button><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="saveR" data-id="${esc(r.id)}">Guardar</button></div>`)}
function saveRSheet(p,id){const r=p.rut.find(x=>x.id===id);if(!r)return;
  setR(p,r,{name:$('#eName').value.trim()||r.name,sets:$('#eSets').value,reps:$('#eReps').value,load:$('#eLoad').value,rest:$('#eRest').value,freq:$('#eFreq').value,nota:$('#eNota').value})}
/* edición en el lugar */
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.rf)return;const p=P();if(!p)return;const r=p.rut.find(x=>x.id===t.dataset.id);if(!r)return;
  let k=t.dataset.rf,v=t.value;
  if(k==='name'){v=v.trim();if(!v){t.value=r.name;return}r.name=v;touch(p);return}
  if(k==='nota'){r[k]=v.trim();touch(p);return}
  if(k==='rest'){r.rest=v.trim();touch(p);refreshRow(p,r.id);return}
  const d=k==='reps'?parseDose(v):null;if(d&&d.sets)setR(p,r,{sets:d.sets,reps:d.reps});else setR(p,r,{[k]:v});refreshRow(p,r.id)},true);
/* redibuja solo esa fila, después de que el foco pasó al campo siguiente (Tab) */
function refreshRow(p,id){setTimeout(()=>{const sel=`.rlist2 .rx[data-id="${CSS.escape(id)}"]`,li=document.querySelector(sel),r=p.rut.find(x=>x.id===id);if(!li||!r)return;
  const a=document.activeElement,inside=li.contains(a),k=inside&&a.dataset.rf,ss=inside&&a.selectionStart,se=inside&&a.selectionEnd;
  const t=document.createElement('template');t.innerHTML=rxRow(p,r).trim();li.replaceWith(t.content.firstChild);
  if(k){const n=document.querySelector(`${sel} [data-rf="${k}"]`);if(n){n.focus({preventScroll:true});try{n.setSelectionRange(ss,se)}catch(e){}}}},0)}
document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t.dataset&&(t.dataset.rf||t.dataset.sd||t.dataset.sx)){e.preventDefault();t.blur()}});
/* nombre conocido: trae lo último que usaste */
document.addEventListener('change',e=>{if(e.target.id!=='rName')return;const r=lastUse(e.target.value);if(!r)return;
  const f=(id,v)=>{const i=$(id);if(i&&!i.value&&v)i.value=v};f('#rSets',r.sets);f('#rReps',r.reps);f('#rLoad',r.load)});
function addRutFromForm(p){const n=$('#rName').value.trim();if(!n)return;let sets=$('#rSets').value.trim(),reps=$('#rReps').value.trim();
  const d=parseDose(reps);if(d.sets&&!sets){sets=d.sets;reps=d.reps}
  const r=normR({id:uid(),name:n,sets,reps,load:$('#rLoad').value.trim(),rest:'',freq:'',nota:'',hist:[]});p.rut.push(r);touch(p);render();const i=$('#rName');if(i)i.focus()}
function applyDoseChip(v){const d=parseDose(v);const s=$('#rSets'),r=$('#rReps');if(s)s.value=d.sets;if(r)r.value=d.reps;($('#rName').value?$('#rLoad'):$('#rName')).focus()}
/* arrastrar para reordenar (mouse y dedo) */
(()=>{let D=null;
  document.addEventListener('pointerdown',e=>{const g=e.target.closest('.grip');if(!g)return;const li=g.closest('.rx');if(!li)return;e.preventDefault();
    D={li,list:li.parentNode,id:li.dataset.id,y:e.clientY,sc:li.closest('main,.view,#view')||document.scrollingElement};li.classList.add('dragging');try{g.setPointerCapture(e.pointerId)}catch(err){}auto()});
  function place(){const sib=[...D.list.children].filter(x=>x!==D.li);let before=null;for(const s of sib){const b=s.getBoundingClientRect();if(D.y<b.top+b.height/2){before=s;break}}
    if(before){if(D.li.nextSibling!==before)D.list.insertBefore(D.li,before)}else if(D.list.lastChild!==D.li)D.list.appendChild(D.li)}
  /* cerca del borde, la pantalla se desplaza sola */
  function auto(){if(!D)return;const H=innerHeight,E=70;let dy=D.y<E?-(E-D.y)/4:D.y>H-E?(D.y-(H-E))/4:0;
    if(dy){const el=[D.sc,document.scrollingElement].find(x=>x&&x.scrollHeight>x.clientHeight+2)||document.scrollingElement;const b4=el.scrollTop;el.scrollTop+=dy;if(el.scrollTop!==b4)place()}requestAnimationFrame(auto)}
  document.addEventListener('pointermove',e=>{if(!D)return;D.y=e.clientY;place()});
  const end=()=>{if(!D)return;const p=P(),ids=[...D.list.children].map(x=>x.dataset.id);D.li.classList.remove('dragging');D=null;if(!p)return;
    const old=p.rut.map(r=>r.id).join();if(old===ids.join())return;p.rut.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));touch(p);rerender()};
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();

/* ---------- ejercicios dentro de la sesión ---------- */
function detNorm(d){if(d&&d.dose&&d.sets==null&&d.reps==null)Object.assign(d,parseDose(d.dose));return d}
const detTxt=d=>d?[d.sets||d.reps?doseStr(d):d.dose,d.load,d.nota].filter(Boolean).join(' · '):'';
const sameAsRut=(d,r)=>['sets','reps','load'].every(k=>String(d[k]??'').trim()===String(r[k]??'').trim());
function sesExHTML(p){p.rut.forEach(normR);const det=draft.det||{},op=draft._op||[];
  const rows=p.rut.map(r=>{const on=draft.hechos.includes(r.id),d=detNorm(det[r.id])||{},open=on&&(op.includes(r.id)||!!detTxt(d)),id=esc(r.id);
    const f=(k,ph,lbl,ex='')=>`<label class="rxl"><span>${lbl}</span><input data-sd="${id}" data-c="${k}" value="${esc(d[k]??'')}" placeholder="${esc(ph)}" ${ex} aria-label="${lbl} hecho en ${esc(r.name)}"></label>`;
    const diff=open&&!sameAsRut(d,r);
    return `<div class="sx${on?' on':''}${d._rm?' rm':''}"><div class="sxh"><button type="button" class="chip" aria-pressed="${on}" data-h="${id}">${esc(r.name)}</button>${presTxt(r)?`<span class="small muted">${esc(presTxt(r))}</span>`:''}<span class="sp"></span>${on&&!open?`<button type="button" class="btn ghost small" data-a="exDet" data-id="${id}">Cambiar</button>`:''}</div>
    ${open?`<div class="sxd2"><div class="rxf">${f('sets',r.sets||'3','Series','inputmode="numeric"')}${f('reps',r.reps||'10','Reps / tiempo')}${f('load',r.load||'Carga','Carga')}</div>
      <input class="full" data-sd="${id}" data-c="nota" value="${esc(d.nota||'')}" placeholder="Observación: tolerancia, técnica, dolor…" aria-label="Observación de ${esc(r.name)}">
      <div class="sxu">${diff?`<button type="button" class="chip" data-a="sxUpd" data-id="${id}" aria-pressed="${!!d._upd}">↑ Usar estos valores en la rutina</button>`:''}
      <button type="button" class="chip neg" data-a="sxRm" data-id="${id}" aria-pressed="${!!d._rm}">${d._rm?'Se va a sacar de la rutina':'Sacar de la rutina'}</button></div></div>`:''}</div>`}).join('');
  const extra=(draft.extra||[]).map((x,i)=>{const f=(k,ph,lbl,ex='')=>`<label class="rxl"><span>${lbl}</span><input data-sx="${i}" data-c="${k}" value="${esc(x[k]??'')}" placeholder="${ph}" ${ex} aria-label="${lbl}"></label>`;
    return `<div class="sx on"><div class="sxd2"><input class="full" data-sx="${i}" data-c="name" value="${esc(x.name)}" placeholder="Ejercicio fuera de la rutina" aria-label="Ejercicio">
    <div class="rxf">${f('sets','3','Series','inputmode="numeric"')}${f('reps','10','Reps / tiempo')}${f('load','Carga','Carga')}</div>
    <input class="full" data-sx="${i}" data-c="nota" value="${esc(x.nota||'')}" placeholder="Observación" aria-label="Observación">
    <div class="sxu"><button type="button" class="chip" data-a="sxAdd" data-i="${i}" aria-pressed="${!!x._add}">＋ Agregar a la rutina</button><span class="sp"></span><button type="button" class="btn ghost small" data-a="exXDel" data-i="${i}">Quitar</button></div></div></div>`}).join('');
  return rows+extra+`<button type="button" class="btn ghost small" data-a="exXAdd">+ Otro ejercicio</button>`}
/* al abrir «Cambiar», arranca con lo indicado para que solo cambies lo que hizo falta */
function sesOpenDet(p,id){const r=p.rut.find(x=>x.id===id);draft.det=draft.det||{};if(r&&!draft.det[id])draft.det[id]={sets:r.sets||'',reps:r.reps||'',load:r.load||'',nota:''};
  draft._op=(draft._op||[]).concat(id);$('#sEx').innerHTML=sesExHTML(p);const i=document.querySelector(`[data-sd="${CSS.escape(id)}"][data-c="load"]`)||document.querySelector(`[data-sd="${CSS.escape(id)}"]`);if(i)i.focus()}
function sesRefreshRow(p,id){const sx=$('#sEx');if(!sx)return;const a=document.activeElement,k=a&&a.dataset&&a.dataset.c,ss=a&&a.selectionStart;sx.innerHTML=sesExHTML(p);
  if(k){const n=document.querySelector(`[data-sd="${CSS.escape(id)}"][data-c="${k}"]`);if(n){n.focus();try{n.setSelectionRange(ss,ss)}catch(e){}}}}
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.sd||!draft||draft._kind!=='ses'||t.dataset.c==='nota')return;const p=P();if(!p)return;
  const r=p.rut.find(x=>x.id===t.dataset.sd),d=(draft.det||{})[t.dataset.sd];if(!r||!d)return;const has=!!t.closest('.sx').querySelector('[data-a=sxUpd]'),diff=!sameAsRut(d,r);
  if(has!==diff){if(!diff)delete d._upd;sesRefreshRow(p,t.dataset.sd)}});
/* al guardar la sesión: actualizar la rutina, sacar ejercicios y sumar los nuevos */
function sesApplyRut(p,s){const det=s.det||{},msgs=[];
  for(const [id,d] of Object.entries(det)){const r=p.rut.find(x=>x.id===id);
    if(d._upd&&r){setR(p,r,{sets:d.sets,reps:d.reps,load:d.load});msgs.push(`${r.name}: ${presTxt(r)}`)}
    if(d._rm&&r){keepNames(p,id);s.exn=s.exn||{};s.exn[id]=r.name;p.rut=p.rut.filter(x=>x.id!==id);msgs.push(`${r.name} salió de la rutina`)}
    delete d._upd;delete d._rm}
  for(const x of (s.extra||[]).filter(x=>x._add&&x.name&&x.name.trim())){const r=normR({id:uid(),name:x.name.trim(),sets:(x.sets||'').trim(),reps:(x.reps||'').trim(),load:(x.load||'').trim(),rest:'',freq:'',nota:'',hist:[]});
    p.rut.push(r);s.hechos=(s.hechos||[]).concat(r.id);(s.det=s.det||{})[r.id]={sets:r.sets,reps:r.reps,load:r.load,nota:x.nota||''};msgs.push(`${r.name} se sumó a la rutina`)}
  s.extra=(s.extra||[]).filter(x=>!x._add);s.exn=s.exn||{};for(const id of s.hechos||[]){const r=p.rut.find(x=>x.id===id);if(r)s.exn[id]=r.name}
  return msgs}

/* ---------- progreso por ejercicio (Evolución) ---------- */
function presAt(r,date){normR(r);const h=r.hist;for(let i=0;i<h.length;i++)if(date<h[i].date){const x=h[i];if(x.sets!=null||x.reps!=null||x.load!=null)return x;const [ds,ld]=String(x.txt||'').split(' · ');return {...parseDose(ds),load:ld||''}}return r}
function exSeries(p,r){normR(r);const ses=[...p.ses].sort(bySesDate).filter(s=>(s.hechos||[]).includes(r.id));
  let pts=ses.map(s=>{const d=detNorm({...((s.det||{})[r.id]||{})});const v=d&&(d.sets||d.reps||d.load)?{sets:d.sets||presAt(r,s.date).sets,reps:d.reps||presAt(r,s.date).reps,load:d.load||presAt(r,s.date).load}:presAt(r,s.date);return {...v,date:s.date}});
  if(pts.length<2&&r.hist.length){pts=r.hist.map(h=>({date:h.date,...(h.sets!=null||h.load!=null?h:{...parseDose(String(h.txt).split(' · ')[0]),load:String(h.txt).split(' · ')[1]||''})}));pts.push({date:today(),sets:r.sets,reps:r.reps,load:r.load})}
  const kg=pts.map(x=>kgOf(x.load));if(kg.filter(v=>v!=null).length>=2)return {unit:'kg',name:'Carga',fmt:v=>`${fmtR(v)} kg`,pts:pts.map((x,i)=>({date:x.date,v:kg[i]})).filter(x=>x.v!=null)};
  const vol=pts.map(x=>{const rp=repsNum(x.reps);return rp==null?null:(numOf(x.sets)||1)*rp});if(vol.filter(v=>v!=null).length>=2)return {unit:'rep',name:'Repeticiones totales',fmt:v=>`${fmtR(v)} reps`,pts:pts.map((x,i)=>({date:x.date,v:vol[i]})).filter(x=>x.v!=null)};
  const sec=pts.map(x=>secOf(x.reps));if(sec.filter(v=>v!=null).length>=2)return {unit:'s',name:'Tiempo por serie',fmt:v=>v>=120?`${fmtR(v/60)} min`:`${fmtR(v)} s`,pts:pts.map((x,i)=>({date:x.date,v:sec[i]})).filter(x=>x.v!=null)};
  return null}
function exProgress(p){const L=p.rut.map(r=>({r,s:exSeries(p,r)})).filter(x=>x.s&&x.s.pts.length>=2);
  L.forEach(x=>{const a=x.s.pts[0].v,b=x.s.pts[x.s.pts.length-1].v,v=x.s.pts.map(q=>q.v);x.flat=Math.min(...v)===Math.max(...v);x.ch=a?(b-a)/a:0});
  return L.sort((x,y)=>x.flat-y.flat||y.ch-x.ch)}
const sparkEx=(pts,w=86,h=24)=>{const v=pts.map(x=>x.v),lo=Math.min(...v),hi=Math.max(...v),rg=hi-lo||1;return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${v.map((y,i)=>`${(3+i*(w-6)/Math.max(1,v.length-1)).toFixed(1)},${(h-3-(h-6)*(y-lo)/rg).toFixed(1)}`).join(' ')}" fill="none" style="stroke:var(--pri)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
function exProgressHTML(p){const L=exProgress(p);
  if(!L.length)return p.rut.length?`<section class="card"><h3>Progreso por ejercicio</h3><p class="muted small">Cuando cambies cargas o repeticiones (en la rutina o en «Cambiar» dentro de la sesión), acá vas a ver cómo progresa cada ejercicio.</p></section>`:'';
  const M=L.filter(x=>!x.flat),F=L.filter(x=>x.flat);
  return `<section class="card exprog"><div class="eh2"><h3>Progreso por ejercicio</h3><span class="small muted">${M.length?'Tocá uno para ver el gráfico':'Todavía sin cambios de dosis'}</span></div>
  ${M.map(({r,s})=>{const a=s.pts[0].v,b=s.pts[s.pts.length-1].v,pc=a?Math.round((b-a)/a*100):null;
    return `<details class="exr" data-ex="${esc(r.id)}"><summary><span class="exn">${esc(r.name)}</span>${sparkEx(s.pts)}<b>${esc(s.fmt(a))} → ${esc(s.fmt(b))}</b>${pc!=null&&pc!==0?`<span class="vd ${pc>0?'up':'down'}">${pc>0?'+':''}${pc} %</span>`:''}</summary>
      <div class="fig sm"><svg data-exc="${esc(r.id)}" role="img" aria-label="${esc(s.name)} en ${esc(r.name)}"></svg></div>
      <button class="btn small" data-a="exShow" data-id="${esc(r.id)}">Mostrar al paciente</button></details>`}).join('')}
  ${F.length?`<p class="small muted exflat">Sin cambios: ${F.map(x=>`${esc(x.r.name)} (${esc(x.s.fmt(x.s.pts[0].v))})`).join(' · ')}</p>`:''}</section>`}
function drawExLine(svg,pts,fmt,big){const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;const L=big?56:44,R=big?24:16,T=big?28:18,B=big?34:26;
  const v=pts.map(x=>x.v);let lo=Math.min(...v),hi=Math.max(...v);if(lo===hi){lo=Math.max(0,lo-1);hi+=1}
  const raw=(hi-lo)/3,mag=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].find(m=>m*mag>=raw)*mag;lo=Math.max(0,Math.floor(lo/st)*st);hi=Math.ceil(hi/st)*st;if(hi===lo)hi=lo+st;
  const ticks=[];for(let t=lo;t<=hi+st/2;t+=st)ticks.push(Math.round(t*100)/100);
  const x=i=>L+(W-L-R)*(pts.length<2?.5:i/(pts.length-1)),y=val=>T+(H-T-B)*(1-(val-lo)/(hi-lo)),fs=big?15:11;
  let g=`<line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" style="stroke:var(--line)"/>`;
  (ticks.length>5?ticks.filter((t,i)=>i%2===0):ticks).forEach(t=>{g+=`<text x="${L-8}" y="${y(t)+4}" text-anchor="end" font-size="${fs}" style="fill:var(--mut)">${esc(fmt(t))}</text><line x1="${L}" x2="${W-R}" y1="${y(t)}" y2="${y(t)}" style="stroke:var(--soft2)"/>`});
  g+=`<path d="M${pts.map((p,i)=>`${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join('L')}L${x(pts.length-1).toFixed(1)} ${H-B}L${x(0).toFixed(1)} ${H-B}Z" style="fill:var(--tint)"/>`;
  g+=`<polyline points="${pts.map((p,i)=>`${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}" fill="none" style="stroke:var(--pri)" stroke-width="${big?4:2.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const every=Math.ceil(pts.length/(big?10:6));pts.forEach((p,i)=>{const last=i===pts.length-1;g+=`<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${big?(last?8:5):(last?5:3.5)}" style="fill:${last?'var(--acc)':'var(--pril)'}"/>`;
    if(i===0||last||i%every===0)g+=`<text x="${x(i).toFixed(1)}" y="${H-B+fs+6}" text-anchor="middle" font-size="${fs}" style="fill:var(--mut)">${esc(fmtD(p.date).replace(/ \d{4}$/,''))}</text>`;
    if((i===0||last)&&big)g+=`<text x="${(x(i)+(i===0?10:-10)).toFixed(1)}" y="${(y(p.v)-14).toFixed(1)}" text-anchor="${i===0?'start':'end'}" font-size="18" font-weight="700" style="fill:var(--ink)">${esc(fmt(p.v))}</text>`});
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=g}
function drawExCharts(p){document.querySelectorAll('details.exr').forEach(d=>{if(d._w)return;d._w=1;d.addEventListener('toggle',()=>{if(!d.open)return;const id=d.dataset.ex,r=p.rut.find(x=>x.id===id),s=r&&exSeries(p,r),svg=d.querySelector('svg[data-exc]');if(s&&svg)requestAnimationFrame(()=>drawExLine(svg,s.pts,s.fmt,false))})})}
function exShowSheet(p,id){const r=p.rut.find(x=>x.id===id),s=r&&exSeries(p,r);if(!s)return;const a=s.pts[0],b=s.pts[s.pts.length-1],d=b.v-a.v,pc=a.v?Math.round(d/a.v*100):null;
  const days=Math.max(1,Math.round((pd(b.date)-pd(a.date))/864e5)),span=days>=14?`${Math.round(days/7)} semanas`:`${days} ${days===1?'día':'días'}`;
  const head=d>0?(pc!=null&&pc>=100?`¡${pc>=200?'Triplicaste':'Duplicaste'} ${s.unit==='kg'?'la carga':s.unit==='s'?'el tiempo':'las repeticiones'}!`:`${pc!=null?'+'+pc+' %':'+'+s.fmt(d)} desde que empezaste`):d<0?'Ajustamos la dosis para cuidar la tolerancia':'Sostenido en el tiempo';
  openSheet(`<div class="exshow"><p class="muted">${esc(pcode(p))} · ${esc(r.name)}</p><h2>${esc(head)}</h2>
    <div class="exbig"><div><small>Al empezar</small><b>${esc(s.fmt(a.v))}</b><span>${fmtD(a.date)}</span></div><div class="arr">→</div><div class="now"><small>${b.date===today()?'Hoy':'Último registro'}</small><b>${esc(s.fmt(b.v))}</b><span>${fmtD(b.date)}</span></div></div>
    <p class="muted">${esc(s.name)} en ${span} · ${s.pts.length} registros</p>
    <div class="fig big"><svg id="exShowSvg" role="img" aria-label="${esc(s.name)} en ${esc(r.name)}"></svg></div></div>
    <div class="actions"><span class="sp"></span><button class="btn pri" data-a="close">Cerrar</button></div>`,true);requestAnimationFrame(()=>{const sv=$('#exShowSvg');if(sv)drawExLine(sv,s.pts,s.fmt,true)})}
