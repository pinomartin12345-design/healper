/* ================= FITNESS 0.4 =================
   Perfiles de entrenamiento (vos + atletas) con muy pocos datos. Viven en DATA.patients con kind:'fit',
   así heredan el cifrado, la sincronización con Drive, el respaldo y el deshacer. */
const isFit=p=>!!p&&p.kind==='fit';
const CLIN=()=>DATA.patients.filter(p=>!isFit(p));
const FITS=()=>DATA.patients.filter(isFit);
const inFit=()=>S.view==='fit'||S.view==='fitp';
const meP=()=>FITS().find(p=>p.me);
const FTABS=[['entrenar','Entrenar'],['rutina','Rutina'],['progreso','Progreso'],['perfil','Perfil']];
const FOBJ=['Fuerza','Hipertrofia','Bajar grasa','Resistencia','Salud general','Rendimiento deportivo'];
const FIT_PRESET=['Sentadilla','Sentadilla goblet','Prensa','Peso muerto','Peso muerto rumano','Hip thrust','Zancadas','Sentadilla búlgara','Extensión de cuádriceps','Curl femoral','Elevación de talones','Press banca','Press inclinado con mancuernas','Press militar','Fondos','Flexiones','Dominadas','Jalón al pecho','Remo con barra','Remo con mancuerna','Remo en polea','Face pull','Elevaciones laterales','Curl de bíceps','Extensión de tríceps en polea','Plancha','Rueda abdominal','Elevación de piernas colgado'];
const FTPL={full:['Full body A','Full body B'],tp:['Torso','Pierna'],ppl:['Empuje','Tirón','Piernas'],one:['Rutina']};
const BM=[['peso','Peso','kg'],['cin','Cintura','cm'],['cad','Cadera','cm'],['pec','Pecho','cm'],['bra','Brazo','cm'],['mus','Muslo','cm'],['gra','Grasa corporal','%']];
const FCH={},OPENF=new Set(),FMET={};
function newFit(o){const p=newPatient(Object.assign({kind:'fit',days:[],wk:[],body:[],restDef:90},o));p.f.inicio=p.f.inicio||today();return p}
function fitNorm(p){if(!isFit(p))return p;['days','wk','body'].forEach(k=>{if(!Array.isArray(p[k]))p[k]=[]});
  /* si dos dispositivos empezaron un entrenamiento a la vez, queda abierto el más nuevo y el otro se cierra con lo que tenía hecho */
  const op=p.wk.filter(w=>w&&w.open);if(op.length>1){op.sort((a,b)=>(b.t0||0)-(a.t0||0)).slice(1).forEach(w=>{w.open=false;delete w._ed;if(!w.t1)w.t1=w.t0||Date.now();wkClean(w)});p.wk=p.wk.filter(w=>w.open||w.ex.length)}
  return p}

/* ---------- números y fechas ---------- */
const numW=v=>{const n=numOf(v);return n!=null&&n>0?n:0};
const numRp=v=>{const n=numOf(v);return n!=null&&n>0?Math.round(n):0};
const e1rm=(w,r)=>w>0&&r>0&&r<=15?(r===1?w:w*(1+r/30)):0;
const r05=v=>Math.round(v*2)/2;
const fitStep=k=>k<10?1:k<100?2.5:5;
const kgTxt=v=>`${fmtR(Math.round(v*10)/10)} kg`;
const fmtVol=v=>{v=Math.round(v);return v<10000?String(v):v.toLocaleString('es-UY').replace(/[.,]/g,'\u2009')};
const fmtDs=s=>{if(!s)return'';const [,m,d]=s.split('-');return `${+d} ${MES[m-1]}`};
const addDays=(iso,n)=>{const d=pd(iso);d.setDate(d.getDate()+n);return isoDay(d)};
const monOf=iso=>{const d=pd(iso);d.setDate(d.getDate()-(d.getDay()+6)%7);return isoDay(d)};
const dayDiff=iso=>Math.round((pd(today())-pd(iso))/864e5);
const relD=iso=>{const n=dayDiff(iso);return n<=0?'hoy':n===1?'ayer':n<14?`hace ${n} días`:'el '+fmtDs(iso)};
const clk=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}`};
const durTxt=ms=>{const m=Math.max(1,Math.round(ms/60000));return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?' '+m%60+' min':''}`};
const trunc=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1).trimEnd()+'…':s};
const exKey=n=>normTxt(n||'').replace(/\s+/g,' ').trim();
function repRange(reps){const t=String(reps||'').trim(),sec=secOf(t);if(sec!=null)return {time:sec};const m=t.match(/^(\d+)(?:\s*[-–a]\s*(\d+))?/);return m?{lo:+m[1],hi:m[2]?+m[2]:+m[1]}:null}

/* ---------- entrenamientos ---------- */
const wkOpen=p=>(p.wk||[]).find(w=>w.open);
const wkOrd=(a,b)=>a.date.localeCompare(b.date)||(a.t0||0)-(b.t0||0);
const wkDone=p=>(p.wk||[]).filter(w=>!w.open).sort(wkOrd);
const okSets=e=>e.sets.filter(s=>s.ok&&numRp(s.r)>0);
const setsN=w=>w.ex.reduce((a,e)=>a+okSets(e).length,0);
const wkVol=w=>w.ex.reduce((a,e)=>a+(e.time?0:okSets(e).reduce((b,s)=>b+numW(s.w)*numRp(s.r),0)),0);
const prN=w=>w.ex.reduce((a,e)=>a+e.sets.filter(s=>s.ok&&s.pr).length,0);
const setTxt=(s,e)=>numW(s.w)?`${fmtR(numW(s.w))}×${numRp(s.r)}${e&&e.time?' s':''}`:`${numRp(s.r)}${e&&e.time?' s':''}`;
function gkOf(p,e){const r=e.rid&&p.rut.find(x=>x.id===e.rid);return exKey(r?r.name:e.name)}
function gName(p,k,L){const r=p.rut.find(x=>exKey(x.name)===k);if(r)return r.name;for(let i=L.length-1;i>=0;i--){const e=L[i].ex.find(x=>gkOf(p,x)===k);if(e)return e.name}return k}
function lastPerf(p,k,exc){const L=wkDone(p).filter(w=>exc&&typeof exc==='object'?w.id!==exc.id&&wkOrd(w,exc)<0:w.id!==exc);for(let i=L.length-1;i>=0;i--){const es=L[i].ex.filter(x=>gkOf(p,x)===k),ss=es.flatMap(okSets);if(ss.length)return {w:L[i],e:es[0],sets:ss}}return null}
/* doble progresión: si la última vez llegaste al tope del rango en todas las series, toca subir */
function suggest(p,r,exc){if(!r)return null;normR(r);const rg=repRange(r.reps);if(!rg||rg.time)return null;const lp=lastPerf(p,exKey(r.name),exc);if(!lp)return null;
  const target=numOf(r.sets)||lp.sets.length,top=Math.max(0,...lp.sets.map(s=>numW(s.w)));
  if(top>0){const work=lp.sets.filter(s=>numW(s.w)===top);if(work.length<target||!work.slice(0,target).every(s=>numRp(s.r)>=rg.hi))return null;const nw=r05(top+fitStep(top));
    return {w:nw,from:top,txt:`La vez pasada llegaste al tope (${work.slice(0,target).map(s=>numRp(s.r)).join(', ')} con ${fmtR(top)} kg). Probá ${fmtR(nw)} kg.`}}
  if(lp.sets.length>=target&&lp.sets.slice(0,target).every(s=>numRp(s.r)>=rg.hi))return {txt:`La vez pasada llegaste al tope (${lp.sets.slice(0,target).map(s=>numRp(s.r)).join(', ')}). Sumá peso o pasá a una variante más difícil.`};
  return null}
function nextDay(p){const ds=p.days.filter(d=>p.rut.some(r=>r.day===d.id));if(!ds.length)return null;const L=wkDone(p).filter(w=>w.day&&ds.some(d=>d.id===w.day));if(!L.length)return ds[0];
  const i=ds.findIndex(d=>d.id===L[L.length-1].day);return ds[(i+1)%ds.length]}
function newEx(p,r,name,lp){return {id:uid(),rid:r?r.id:null,name:r?r.name:name,sets:Array.from({length:Math.max(1,Math.min(12,(r&&numOf(r.sets))||(lp?lp.sets.length:3)))},()=>({w:'',r:'',ok:false})),nota:'',...(r&&(repRange(r.reps)||{}).time?{time:1}:{})}}
function startWk(p,dayId){const o=wkOpen(p);if(o){toast('Ya tenés un entrenamiento en curso');S.tab='entrenar';LAST[p.id]='entrenar';render();return}
  const d=dayId&&p.days.find(x=>x.id===dayId),ex=d?p.rut.filter(r=>r.day===d.id).map(r=>newEx(p,normR(r))):[];
  const w={id:uid(),date:today(),day:d?d.id:null,dayName:d?d.name:'Entrenamiento libre',t0:Date.now(),t1:null,open:true,ex,nota:''};p.wk.push(w);touch(p);
  if(S.view!=='fitp'||S.pid!==p.id)go('fitp',p.id,'entrenar');else{S.tab='entrenar';LAST[p.id]='entrenar';render();window.scrollTo(0,0)}
  if(!d)setTimeout(()=>{const i=$('#wxName');if(i)i.focus()},50)}
/* sugerencias para cada serie: lo de la última vez o, si no hay, lo indicado */
function phFor(e,i,lp,r){let w='',rp='';const src=lp&&lp.sets[Math.min(i,lp.sets.length-1)],rg=r&&repRange(r.reps);
  if(e.sug)w=fmtR(e.sug);else if(src&&numW(src.w))w=fmtR(numW(src.w));else if(r){const k=kgOf(r.load);if(k!=null)w=fmtR(k)}
  if(src&&!e.sug)rp=String(numRp(src.r));else if(rg)rp=String(rg.time||rg.lo);
  return {w,r:rp}}
/* récord: mejor que todo lo anterior en ese ejercicio (la primera vez no cuenta) */
function prCheck(p,w,e,s){const k=gkOf(p,e),prev=wkDone(p).filter(x=>x.id!==w.id&&wkOrd(x,w)<0).flatMap(x=>x.ex.filter(y=>gkOf(p,y)===k).flatMap(okSets));if(!prev.length)return null;
  const all=prev.concat(w.ex.filter(y=>gkOf(p,y)===k).flatMap(okSets).filter(z=>z!==s)),sw=numW(s.w),sr=numRp(s.r);
  if(sw>0){const bw=Math.max(0,...all.map(z=>numW(z.w))),be=Math.max(0,...all.map(z=>e1rm(numW(z.w),numRp(z.r)))),se=e1rm(sw,sr);
    if(sw>bw)return `${fmtR(sw)} kg × ${sr}, tu peso más alto`;if(se>be+.01)return `${fmtR(sw)} kg × ${sr} (1RM estimado ${fmtR(r05(se))} kg)`;return null}
  const bw0=all.filter(z=>!numW(z.w));if(!bw0.length)return null;const br=Math.max(...bw0.map(z=>numRp(z.r)));return sr>br?`${sr} ${e.time?'s':'reps'}`:null}
function markPRs(p,w){const out=[],prevW=wkDone(p).filter(x=>x.id!==w.id&&wkOrd(x,w)<0);w.ex.forEach(e=>e.sets.forEach(s=>delete s.pr));
  const G=new Map();w.ex.forEach(e=>{const k=gkOf(p,e);if(!G.has(k))G.set(k,[]);G.get(k).push(e)});
  for(const [k,es] of G){const prev=prevW.flatMap(x=>x.ex.filter(y=>gkOf(p,y)===k).flatMap(okSets));if(!prev.length)continue;
    const cur=es.flatMap(e=>okSets(e).map(s=>({s,e})));if(!cur.length)continue;let hit=null;
    if(cur.some(x=>numW(x.s.w)>0)){const bw=Math.max(0,...prev.map(z=>numW(z.w))),be=Math.max(0,...prev.map(z=>e1rm(numW(z.w),numRp(z.r))));
      const tw=cur.reduce((a,x)=>!a||numW(x.s.w)>numW(a.s.w)||(numW(x.s.w)===numW(a.s.w)&&numRp(x.s.r)>numRp(a.s.r))?x:a,null);
      const te=cur.reduce((a,x)=>!a||e1rm(numW(x.s.w),numRp(x.s.r))>e1rm(numW(a.s.w),numRp(a.s.r))?x:a,null);
      if(numW(tw.s.w)>bw)hit=tw;else if(e1rm(numW(te.s.w),numRp(te.s.r))>be+.01)hit=te}
    else{const bp=prev.filter(z=>!numW(z.w));if(bp.length){const br=Math.max(...bp.map(z=>numRp(z.r))),t=cur.reduce((a,x)=>!a||numRp(x.s.r)>numRp(a.s.r)?x:a,null);if(numRp(t.s.r)>br)hit=t}}
    if(hit){hit.s.pr=1;out.push({name:hit.e.name,txt:setTxt(hit.s,hit.e)})}}
  return out}
function wkClean(w){w.ex.forEach(e=>{e.sets.forEach(s=>{if(!s.ok&&numRp(s.r)>0)s.ok=true});e.sets=e.sets.filter(s=>s.ok&&numRp(s.r)>0)});w.ex=w.ex.filter(e=>e.sets.length)}
function rutUpdates(p,w){const out=[];w.ex.forEach(e=>{const r=e.rid&&p.rut.find(x=>x.id===e.rid);if(!r||e.time)return;const top=Math.max(0,...okSets(e).map(s=>numW(s.w)));
  if(!top||kgOf(r.load)===top||out.some(u=>u.r===r))return;out.push({r,from:r.load||'sin carga',to:`${fmtR(top)} kg`})});return out}

/* ---------- descanso ---------- */
let REST=null,ACX=null,FT=null;
function audioPrime(){try{if(LS.get('restSound')==='0')return;ACX=ACX||new (window.AudioContext||window.webkitAudioContext)();if(ACX.state==='suspended')ACX.resume()}catch(e){}}
function beep(){try{if(!ACX)return;const t=ACX.currentTime;[0,.24].forEach(d=>{const o=ACX.createOscillator(),g=ACX.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.22,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.18);o.connect(g);g.connect(ACX.destination);o.start(t+d);o.stop(t+d+.2)})}catch(e){}}
function restFor(p,e){const r=e.rid&&p.rut.find(x=>x.id===e.rid);return (r&&restSec(r.rest))||p.restDef||90}
function startRest(sec){if(!(sec>0))return;REST={end:Date.now()+sec*1000,dur:sec};restTick();fitTickStart();if(typeof restNotifPerm==='function')restNotifPerm()}
function restTick(){let bar=$('#restBar');if(!REST){if(bar)bar.remove();document.body.classList.remove('resting');return}
  if(!bar){bar=document.createElement('div');bar.id='restBar';bar.className='restbar';bar.setAttribute('role','timer');
    bar.innerHTML=`<div class="rbf"></div><div class="rbt"><small>Descanso</small><b>0:00</b></div><button type="button" data-a="fRest" data-d="-15" aria-label="Restar 15 segundos">−15</button><button type="button" data-a="fRest" data-d="15" aria-label="Sumar 15 segundos">+15</button><button type="button" data-a="fRest" data-d="x">Listo</button>`;document.body.appendChild(bar)}
  bar.hidden=!inFit();document.body.classList.toggle('resting',!bar.hidden);const left=REST.end-Date.now();
  if(left<=0){if(!REST.at){REST.at=Date.now();try{navigator.vibrate&&navigator.vibrate([250,120,250])}catch(e){}if(LS.get('restSound')!=='0')beep();bar.classList.add('done');bar.querySelector('small').textContent='¡Dale, siguiente serie!';bar.querySelector('b').textContent='0:00';bar.querySelector('.rbf').style.transform='scaleX(0)'}
    if(Date.now()-REST.at>6000){REST=null;bar.remove()}return}
  bar.classList.remove('done');bar.querySelector('small').textContent='Descanso';bar.querySelector('b').textContent=clk(left+999);bar.querySelector('.rbf').style.transform=`scaleX(${Math.min(1,left/(REST.dur*1000)).toFixed(4)})`}
function fitTickStart(){if(!FT)FT=setInterval(fitTick,500)}
function fitTick(){document.querySelectorAll('.wk-clock[data-t0]').forEach(el=>{el.textContent=clk(Date.now()-+el.dataset.t0)});restTick();if(!REST&&!document.querySelector('.wk-clock[data-t0]')){clearInterval(FT);FT=null}}

/* ---------- inicio de Fitness ---------- */
function fitHomeHTML(){const me=meP(),al=FITS().filter(p=>!p.me).sort((a,b)=>b.updated-a.updated);
  return `<div class="wrap"><div class="hhead"><h2>Fitness</h2><span class="muted" style="margin-bottom:4px">Tu entrenamiento y el de tus atletas</span></div>
  ${meCardHTML(me)}
  <div class="hhead fh2"><h3>Atletas</h3><span class="sp"></span>${FITS().some(p=>p.demo)?'':'<button class="btn ghost" data-a="fDemo">Ver un atleta de ejemplo</button>'}<button class="btn" data-a="fNew">+ Nuevo atleta</button></div>
  ${al.length?`<div class="pgrid">${al.map(fcardHTML).join('')}</div>`:`<p class="muted pad">Si entrenás a alguien, creá su perfil: solo pide un nombre o apodo y el objetivo. Nada de ficha clínica.</p>`}</div>`}
function weekCount(L){const w0=monOf(today());return new Set(L.filter(w=>w.date>=w0).map(w=>w.date)).size}
function streakW(L){const has=new Set(L.map(w=>monOf(w.date)));let k=monOf(today()),n=0;if(!has.has(k))k=addDays(k,-7);while(has.has(k)){n++;k=addDays(k,-7)}return n}
function meCardHTML(me){if(!me)return `<section class="card mecard new"><div class="mc-ic" aria-hidden="true">${icon('<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>','currentColor',30)}</div>
    <div class="mc-b"><h3>Tu entrenamiento</h3><p class="muted">Armá tu rutina por días, anotá cada serie en el gimnasio y mirá cómo progresás.</p></div><button class="btn pri" data-a="fMe">Empezar</button></section>`;
  const L=wkDone(me),o=wkOpen(me),nd=nextDay(me),last=L[L.length-1];
  return `<section class="card mecard" data-ctx="fit" data-id="${esc(me.id)}"><button class="mc-open" data-a="openF" data-id="${esc(me.id)}" aria-label="Abrir tu perfil"></button><div class="mc-ic" aria-hidden="true">${icon('<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>','currentColor',30)}</div>
    <div class="mc-b"><h3>${esc(pcode(me))}${me.f.obj?` <span class="ptag ftag">${esc(me.f.obj)}</span>`:''}</h3>
      <p class="muted small">${L.length?`${weekCount(L)} esta semana · racha de ${streakW(L)} ${streakW(L)===1?'semana':'semanas'} · último ${relD(last.date)}`:'Todavía sin entrenamientos'}</p></div>
    ${o?`<button class="btn pri" data-a="fGoWk" data-id="${esc(me.id)}">Seguir · <span class="wk-clock" data-t0="${o.t0}">${clk(Date.now()-o.t0)}</span></button>`:nd?`<button class="btn pri" data-a="fStart" data-id="${esc(nd.id)}" data-pid="${esc(me.id)}" title="Entrenar ${esc(nd.name)}">Entrenar ${esc(trunc(nd.name,26))}</button>`:`<button class="btn pri" data-a="openF" data-id="${esc(me.id)}" data-t="rutina">Armar rutina</button>`}</section>`}
function fcardHTML(p){const L=wkDone(p),last=L[L.length-1],o=wkOpen(p);
  return `<button class="pcard fcard" data-a="openF" data-id="${esc(p.id)}" data-ctx="fit"><span class="fav" aria-hidden="true">${esc(fInit(p))}</span><span class="pi">
    <span class="pc-top"><b>${esc(pcode(p))}</b>${o?'<span class="ptag ftag live">Entrenando</span>':''}</span>
    ${p.f.obj?`<span class="small" style="color:var(--ink2)">${esc(p.f.obj)}</span>`:''}
    <span class="muted small">${L.length?`${L.length} ${L.length===1?'entrenamiento':'entrenamientos'} · último ${relD(last.date)}`:'Sin entrenamientos todavía'}</span></span></button>`}
const fInit=p=>{const sg=pcode(p).split(/[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]+/).filter(Boolean);return ((sg[0]||'?')[0]+((sg[1]||'')[0]||(sg[0]||'')[1]||'')).toUpperCase()};
function fitRecentsHTML(){const list=FITS().sort((a,b)=>b.updated-a.updated).slice(0,4);if(!list.length)return '';
  return '<span class="rl">Recientes</span>'+list.map(p=>`<button class="av fav2${S.view==='fitp'&&S.pid===p.id?' on':''}" data-a="openF" data-id="${esc(p.id)}" data-ctx="fit" title="${esc(pcode(p))}" aria-label="Abrir ${esc(pcode(p))}"><span>${esc(fInit(p))}</span></button>`).join('')}
function openFit(id,tab){const p=findP(id);if(!p)return;if(!$('#sheet').hidden)closeSheetNow(true);go('fitp',id,tab||(wkOpen(p)?'entrenar':LAST[id]||(p.rut.length?'entrenar':'rutina')))}
function newFitSheet(){openSheet(`<h2>Nuevo atleta</h2><label class="f"><span>Nombre o apodo</span><input id="fnName" autocomplete="off" placeholder="Ej.: Juan, JP, Cliente 3"></label>
  <div class="f"><span>Objetivo</span><div class="chips">${FOBJ.map(o=>`<button type="button" class="chip" data-a="fNObj" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div><input id="fnObj" placeholder="u otro objetivo"></div>
  <p class="muted small">Es un perfil de entrenamiento: no lleva ficha clínica, EVA ni anamnesis.</p>
  <div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="fNewOk">Crear</button></div>`);setTimeout(()=>{const i=$('#fnName');if(i)i.focus()},60)}

/* ---------- perfil: cabecera y columna ---------- */
const DBELL='<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>';
function fitBandHTML(p,slim){const L=wkDone(p),o=wkOpen(p),nd=nextDay(p),last=L[L.length-1],sw=streakW(L);
  if(slim)return `<section class="pband fband slim" aria-label="Perfil de entrenamiento"><span class="fav" aria-hidden="true">${esc(fInit(p))}</span><span class="pb-code">${esc(pcode(p))}</span><span class="ptag ftag">${p.me?'Vos':'Atleta'}</span></section>`;
  const meta=[p.f.obj,p.f.inicio?'desde el '+fmtD(p.f.inicio):''].filter(Boolean).map(esc).join(' · ');
  return `<section class="pband fband" aria-label="Perfil de entrenamiento"><svg class="art" width="300" height="170" viewBox="0 0 300 170" aria-hidden="true"><g fill="none" style="stroke:var(--pri)" stroke-width="2" opacity=".55"><path d="M40 85h220"/><rect x="58" y="45" width="16" height="80" rx="4"/><rect x="78" y="55" width="12" height="60" rx="4"/><rect x="226" y="45" width="16" height="80" rx="4"/><rect x="210" y="55" width="12" height="60" rx="4"/><path d="M28 78v14M272 78v14"/></g></svg>
    <div class="pb-fig"><span class="fav big" aria-hidden="true">${esc(fInit(p))}</span></div>
    <div class="pb-body"><div class="pb-main"><div class="pb-top"><span class="pb-code">${esc(pcode(p))}</span><span class="ptag ftag">${p.me?'Vos':'Atleta'}</span></div>
      ${meta?`<div class="pb-meta">${meta}</div>`:''}<div class="pb-pain">${last?`Último entrenamiento ${relD(last.date)} · ${esc(last.dayName)}`:'Todavía sin entrenamientos'}</div></div>
    <div class="pb-stats"><div class="stat"><small>Esta semana</small><b>${weekCount(L)} ${weekCount(L)===1?'entreno':'entrenos'}</b></div><div class="stat"><small>Racha</small><b>${sw} ${sw===1?'semana':'semanas'}</b></div>
      <div class="pb-act">${o?`<button class="btn pri small" data-a="fGoWk">Seguir · <span class="wk-clock" data-t0="${o.t0}">${clk(Date.now()-o.t0)}</span></button>`:nd?`<button class="btn pri small" data-a="fStart" data-id="${esc(nd.id)}" title="Entrenar ${esc(nd.name)}">Entrenar ${esc(trunc(nd.name,26))}</button>`:`<button class="btn pri small" data-a="tab" data-t="rutina">Armar rutina</button>`}</div></div></div></section>`}
function fitSideHTML(p){const L=wkDone(p),nd=nextDay(p),rems=[];
  if(nd&&!wkOpen(p))rems.push(`<div class="rem">${icon(DBELL,'var(--pri)')}<div><b>Te toca</b><span>${esc(nd.name)} · ${p.rut.filter(r=>r.day===nd.id).length} ejercicios</span></div></div>`);
  const pr=[...L].reverse().flatMap(w=>w.ex.flatMap(e=>e.sets.filter(s=>s.ok&&s.pr).map(s=>({w,e,s})))).shift();
  if(pr)rems.push(`<div class="rem">${icon('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>','var(--acc)')}<div><b>Último récord</b><span>${esc(pr.e.name)}: ${esc(setTxt(pr.s,pr.e))} · ${fmtDs(pr.w.date)}</span></div></div>`);
  const B=[...p.body].filter(b=>b.peso!=null&&b.peso!=='').sort((a,b)=>a.date.localeCompare(b.date));
  if(B.length)rems.push(`<div class="rem">${icon('<path d="M5 20h14l-2-11H7z"/><path d="M9 9a3 3 0 0 1 6 0"/>','var(--pril)')}<div><b>Peso corporal</b><span>${fmtR(+B[B.length-1].peso)} kg · ${fmtDs(B[B.length-1].date)}</span></div></div>`);
  if(p.f.notas)rems.push(`<div class="rem">${icon('<path d="M5 4h14v16H5z"/><path d="M9 9h6M9 13h6"/>','var(--mut)')}<div><b>Notas</b><span>${esc(p.f.notas)}</span></div></div>`);
  return `<h3>Resumen</h3><div class="sbox">${rems.join('')||'<span class="small muted">Cuando entrenes, acá vas a ver qué día toca, tu último récord y tu peso.</span>'}</div>
  ${L.length?`<div class="sbox"><b class="small">Totales</b><span class="small muted">${L.length} entrenamientos · ${fmtVol(L.reduce((a,w)=>a+wkVol(w),0))} kg levantados</span></div>`:''}`}

/* ---------- pestaña Entrenar ---------- */
function fitTrainHTML(p){const w=wkOpen(p);if(w)return wkHTML(p,w);const L=wkDone(p),nd=nextDay(p);
  const days=p.days.map(d=>({d,items:p.rut.filter(r=>r.day===d.id)})).filter(x=>x.items.length);
  if(!days.length)return `<div class="empty fempty"><div class="emark" aria-hidden="true">${icon(DBELL,'currentColor',34)}</div><h2>Armá tu rutina</h2><p>Dividí la semana en días (por ejemplo Empuje, Tirón y Piernas) y cargá los ejercicios con series, repeticiones y carga. Después, desde acá, entrenás anotando cada serie.</p>
    <button class="btn pri" data-a="tab" data-t="rutina">Armar rutina</button><button class="btn" data-a="fStart">Entrenamiento libre</button></div>${L.length?wkListHTML(p,L):''}`;
  return `<h3 class="fh">¿Qué toca hoy?</h3><div class="fdays">${days.map(({d,items})=>{const last=[...L].reverse().find(x=>x.day===d.id),tk=nd&&nd.id===d.id;
    return `<div class="fdc${tk?' next':''}"><div class="fdc-h"><b>${esc(d.name)}</b>${tk?'<span class="ptag ftag">Te toca</span>':''}</div>
      <p class="small muted">${items.length} ${items.length===1?'ejercicio':'ejercicios'} · ${last?'última vez '+relD(last.date):'sin hacer todavía'}</p>
      <p class="fdc-ex">${items.slice(0,6).map(r=>esc(r.name)).join(' · ')}${items.length>6?' …':''}</p>
      <button class="btn${tk?' pri':''}" data-a="fStart" data-id="${esc(d.id)}">Empezar</button></div>`}).join('')}</div>
  <button class="btn ghost" data-a="fStart">+ Entrenamiento libre</button>${L.length?wkListHTML(p,L):''}`}
function wkListHTML(p,L){const R=[...L].reverse(),show=S.fAll?R:R.slice(0,8);
  return `<section class="card wkls"><h3>Entrenamientos anteriores</h3><ul class="wkl">${show.map(w=>{const n=setsN(w),pr=prN(w);
    return `<li><button class="wkli" data-a="fWkView" data-id="${esc(w.id)}" data-ctx="fwk"><span class="wkd"><b>${fmtDs(w.date)}</b><small>${relD(w.date)}</small></span><span class="wkm"><b>${esc(w.dayName)}</b><small>${n} series${wkVol(w)?` · ${fmtVol(wkVol(w))} kg en total`:''}${w.t1&&w.t0?' · '+durTxt(w.t1-w.t0):''}</small></span>${pr?`<span class="wkpr" title="Récords">🏆 ${pr}</span>`:''}</button></li>`}).join('')}</ul>
  ${R.length>8&&!S.fAll?`<button class="btn ghost small" data-a="fAllWk">Ver los ${R.length}</button>`:''}</section>`}
function wkHTML(p,w){const names=fexNames(p);
  return `<section class="card wkh"><div class="wkh-top"><div><span class="eyebrow">${w._ed?'Editando el entrenamiento del '+fmtD(w.date):w.date===today()?'Entrenando ahora':'Entrenamiento del '+fmtD(w.date)}</span><h2>${esc(w.dayName)}</h2></div>
    ${w._ed?'':`<span class="wk-clock big" data-t0="${w.t0}" aria-label="Tiempo de entrenamiento">${clk(Date.now()-w.t0)}</span>`}</div>
    <div class="wkh-row"><span class="wkst" id="wkSt" title="Kilos levantados en total: kilos × repeticiones de cada serie hecha, sumados">${wkStTxt(w)}</span><span class="sp"></span><button class="btn ghost small" data-a="fWkMenu" data-id="${esc(w.id)}" aria-label="Más opciones del entrenamiento">⋯</button><button class="btn pri small" data-a="fFin">Terminar</button></div></section>
  ${w.ex.map(e=>wxHTML(p,w,e)).join('')}
  <section class="card wxadd"><form id="wxAddF" class="wxaf"><input id="wxName" list="fexList" placeholder="Agregar ejercicio" required autocomplete="off" aria-label="Agregar ejercicio"><button class="btn">Agregar</button></form>
    ${w.day&&p.days.some(d=>d.id===w.day)?`<label class="tgl small"><input type="checkbox" id="wxToRut"> Sumarlo también a la rutina de ${esc(w.dayName)}</label>`:''}
    <datalist id="fexList">${names.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></section>
  <button class="btn pri big" data-a="fFin">Terminar entrenamiento</button>`}
function wxHTML(p,w,e){const r=e.rid&&p.rut.find(x=>x.id===e.rid),k=gkOf(p,e),lp=lastPerf(p,k,w),sg=r&&!e.sugDone&&!e.sets.some(s=>s.ok)?suggest(p,r,w):null,time=!!e.time;
  return `<section class="card wx" data-wx="${esc(e.id)}"><div class="wx-h"><div class="wx-t"><h3>${esc(e.name)}</h3>${r?`<span class="small muted">${esc(presTxt(normR(r))||'sin dosis')}${r.rest?' · descanso '+esc(r.rest):''}</span>`:''}</div>
      <button class="btn ghost small" data-a="fExMenu" data-id="${esc(e.id)}" data-ctx="wx" aria-label="Opciones de ${esc(e.name)}">⋯</button></div>
    ${lp?`<p class="wx-last">La vez pasada <span class="muted">(${relD(lp.w.date)})</span>: ${lp.sets.map(s=>setTxt(s,e)).join(' · ')}</p>`:`<p class="wx-last muted">Primera vez con este ejercicio${r&&kgOf(r.load)!=null?': arrancá con lo indicado':''}</p>`}
    ${sg?`<div class="wx-sug"><span>💡 ${esc(sg.txt)}</span>${sg.w?`<button class="btn small pri" data-a="fSug" data-id="${esc(e.id)}">Usar ${fmtR(sg.w)} kg</button>`:''}</div>`:''}
    <div class="sets"><div class="srow sh"><span>Serie</span><span>kg</span><span>${time?'seg':'reps'}</span><span></span></div>
    ${e.sets.map((s,i)=>{const ph=phFor(e,i,lp,r);return `<div class="srow${s.ok?' ok':''}"><span class="sn">${s.ok&&s.pr?'🏆':i+1}</span>
      <input data-fs="${esc(e.id)}" data-i="${i}" data-k="w" inputmode="decimal" value="${esc(s.w)}" placeholder="${esc(ph.w||'—')}" aria-label="Kilos, serie ${i+1}" autocomplete="off">
      <input data-fs="${esc(e.id)}" data-i="${i}" data-k="r" inputmode="numeric" value="${esc(s.r)}" placeholder="${esc(ph.r||'—')}" aria-label="${time?'Segundos':'Repeticiones'}, serie ${i+1}" autocomplete="off">
      <button type="button" class="sok" data-a="fSet" data-id="${esc(e.id)}" data-i="${i}" aria-pressed="${!!s.ok}" aria-label="Serie ${i+1} hecha">✓</button></div>`}).join('')}</div>
    <div class="wx-f"><button type="button" class="btn ghost small" data-a="fAddSet" data-id="${esc(e.id)}">+ Serie</button>${e.sets.length>1?`<button type="button" class="btn ghost small" data-a="fDelSet" data-id="${esc(e.id)}">− Serie</button>`:''}
      <input class="wx-nota" data-fn="${esc(e.id)}" value="${esc(e.nota||'')}" placeholder="Nota (opcional)" aria-label="Nota de ${esc(e.name)}"></div></section>`}
function fexNames(p){return [...new Set(p.rut.map(r=>r.name).concat(FITS().flatMap(q=>q.rut.map(r=>r.name).concat((q.wk||[]).flatMap(w=>w.ex.map(e=>e.name)))),FIT_PRESET))]}
function refreshWx(p,w,e){const el=document.querySelector(`.wx[data-wx="${CSS.escape(e.id)}"]`);if(!el){rerender();return}const t=document.createElement('template');t.innerHTML=wxHTML(p,w,e).trim();el.replaceWith(t.content.firstChild);wkStatsUpd(w)}
const wkStTxt=w=>{const n=setsN(w),v=wkVol(w);return `<b>${n}</b> ${n===1?'serie hecha':'series hechas'}${v?` · <b>${fmtVol(v)}</b> kg levantados en total`:''}`};
function wkStatsUpd(w){const a=$('#wkSt');if(a)a.innerHTML=wkStTxt(w)}
function wkSheet(p,w){const n=setsN(w),v=wkVol(w);openSheet(`<span class="eyebrow">${fmtD(w.date)}${w.t1&&w.t0?' · '+durTxt(w.t1-w.t0):''}</span><h2>${esc(w.dayName)}</h2>
  <p class="muted">${n} series${v?` · ${fmtVol(v)} kg levantados en total`:''}${prN(w)?` · 🏆 ${prN(w)} ${prN(w)===1?'récord':'récords'}`:''}</p>
  <div class="wks">${w.ex.map(e=>`<div class="wkse"><b>${esc(e.name)}</b><span>${okSets(e).map(s=>esc(setTxt(s,e))+(s.pr?' 🏆':'')).join(' · ')}</span>${e.nota?`<small>${esc(e.nota)}</small>`:''}</div>`).join('')}</div>
  <div class="actions"><button class="btn danger" data-a="fWkDel" data-id="${esc(w.id)}">Eliminar</button><span class="sp"></span><button class="btn" data-a="fWkCopy" data-id="${esc(w.id)}">Copiar</button><button class="btn" data-a="fWkEdit" data-id="${esc(w.id)}">Editar</button><button class="btn pri" data-a="close">Cerrar</button></div>`)}
const wkTxt=(p,w)=>[`${w.dayName} · ${fmtD(w.date)}${w.t1&&w.t0?' · '+durTxt(w.t1-w.t0):''}`,...w.ex.filter(e=>okSets(e).length).map(e=>`${e.name}: ${okSets(e).map(s=>setTxt(s,e)+(s.pr?' (récord)':'')).join(', ')}${e.nota?' — '+e.nota:''}`),wkVol(w)?`Kilos levantados en total: ${fmtVol(wkVol(w))} kg`:''].filter(Boolean).join('\n');
function finSheet(p,w){const c=JSON.parse(JSON.stringify(w));wkClean(c);const n=setsN(c);
  if(!n){openSheet(`<h2>No marcaste ninguna serie</h2><p class="muted">Si entrenaste, marcá las series con ✓ (o escribí las repeticiones) y terminá de nuevo. Si no, podés descartarlo.</p><div class="actions"><button class="btn danger" data-a="fDiscard" data-id="${esc(w.id)}">${w._ed&&EDSNAP[w.id]?'Descartar los cambios':'Descartar entrenamiento'}</button><span class="sp"></span><button class="btn pri" data-a="close">Seguir</button></div>`);return}
  const prs=markPRs(p,c),ups=rutUpdates(p,c),v=wkVol(c),prev=w.day?wkDone(p).filter(x=>x.id!==w.id&&x.day===w.day&&wkOrd(x,w)<0).pop():null,pv=prev?wkVol(prev):0,upOn=LS.get('fUpd')!=='0';
  const drop=w.ex.reduce((a,e)=>a+e.sets.filter(s=>!s.ok&&!numRp(s.r)).length,0);
  openSheet(`<div class="fin"><span class="eyebrow">${esc(w.dayName)}</span><h2>${prs.length?'¡Entrenamiento con récord!':'¡Bien ahí, entrenamiento hecho!'}</h2>
    <div class="finst"><div><b>${w._ed?'—':durTxt(Date.now()-w.t0)}</b><small>duración</small></div><div><b>${n}</b><small>series</small></div><div><b>${fmtVol(v)}</b><small>kg levantados en total</small></div></div>
    ${v?'<p class="muted small">Kilos levantados en total = kilos × repeticiones de cada serie, sumados. Sirve para comparar un entrenamiento con otro.</p>':''}
    ${pv&&v?`<p class="muted small">${v>=pv?'+':''}${Math.round((v-pv)/pv*100)} % de kilos levantados comparado con el ${esc(w.dayName)} anterior (${fmtDs(prev.date)}).</p>`:''}
    ${prs.length?`<div class="finpr"><b>🏆 Récords</b><ul>${prs.map(x=>`<li><b>${esc(x.name)}</b>: ${esc(x.txt)}</li>`).join('')}</ul></div>`:''}
    ${ups.length?`<label class="tgl finup"><input type="checkbox" id="finUpd"${upOn?' checked':''}><span>Actualizar las cargas de la rutina<small>${ups.map(u=>`${esc(u.r.name)}: ${esc(u.from)} → ${esc(u.to)}`).join(' · ')}</small></span></label>`:''}
    ${drop?`<p class="muted small">${drop} ${drop===1?'serie vacía sin marcar no se guarda':'series vacías sin marcar no se guardan'}.</p>`:''}</div>
    <div class="actions"><span class="sp"></span><button class="btn" data-a="close">Seguir entrenando</button><button class="btn pri" data-a="fFinOk" data-id="${esc(w.id)}">Guardar entrenamiento</button></div>`)}

/* ---------- pestaña Rutina ---------- */
function fitRutHTML(p){p.rut.forEach(normR);const names=fexNames(p);
  if(!p.days.length&&!p.rut.length)return `<section class="card"><h3>¿Cómo dividís la semana?</h3><p class="muted small">Elegí una forma de empezar. Después podés renombrar, agregar o quitar días.</p>
    <div class="ftpl"><button class="btn" data-a="fTpl" data-t="full"><b>Full body</b><small>2 días</small></button><button class="btn" data-a="fTpl" data-t="tp"><b>Torso / Pierna</b><small>2 días</small></button><button class="btn" data-a="fTpl" data-t="ppl"><b>Empuje / Tirón / Piernas</b><small>3 días</small></button><button class="btn" data-a="fTpl" data-t="one"><b>Una sola rutina</b><small>1 día</small></button></div></section>`;
  const loose=p.rut.filter(r=>!r.day||!p.days.some(d=>d.id===r.day));
  return `<div class="rhead"><h3>Rutina por días</h3><button class="btn" data-a="fCopyR">Copiar para enviar</button></div>
  ${p.days.map(d=>dayHTML(p,d,p.rut.filter(r=>r.day===d.id))).join('')}${loose.length?dayHTML(p,null,loose):''}
  <button class="btn" data-a="fAddDay">+ Agregar día</button>
  <label class="f" style="margin-top:16px"><span>Indicaciones generales</span><input id="rInd" value="${esc(p.rutInd)}" placeholder="Ej.: calentar 10 min, técnica antes que carga"></label>
  <datalist id="fexList">${names.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`}
function dayHTML(p,d,items){return `<section class="card fday"${d?` data-ctx="fday" data-id="${esc(d.id)}"`:''}><div class="fday-h">${d?`<input class="fday-n" data-fday="${esc(d.id)}" value="${esc(d.name)}" aria-label="Nombre del día">`:'<h3>Sin día asignado</h3>'}
    <span class="muted small">${items.length} ${items.length===1?'ejercicio':'ejercicios'}</span><span class="sp"></span>${d&&items.length?`<button class="btn small pri" data-a="fStart" data-id="${esc(d.id)}">Empezar</button>`:''}${d?`<button class="btn ghost small" data-a="fDayMenu" data-id="${esc(d.id)}" data-ctx="fday" aria-label="Opciones de ${esc(d.name)}">⋯</button>`:''}</div>
  ${items.length?`<ol class="rlist2">${items.map(r=>{const sg=suggest(p,r);return rxRow(p,r,sg&&sg.w?`<span class="ptag ftag up" title="${esc(sg.txt)}">↑ ${fmtR(sg.w)} kg</span>`:'')}).join('')}</ol>`:'<p class="muted small" style="margin:4px 2px 10px">Todavía sin ejercicios.</p>'}
  ${d?`<form class="fadd rform2" data-day="${esc(d.id)}"><input name="n" list="fexList" placeholder="Ejercicio" required autocomplete="off" aria-label="Ejercicio para ${esc(d.name)}"><input name="s" inputmode="numeric" placeholder="Series" aria-label="Series"><input name="r" placeholder="Reps (8–12)" aria-label="Repeticiones o tiempo"><input name="l" placeholder="Carga" aria-label="Carga"><button class="btn pri">Agregar</button></form>`:''}</section>`}
function fitRutTxt(p){const L=[`Rutina${p.me?'':' de '+pcode(p)}${p.f.obj?' · objetivo: '+p.f.obj.toLowerCase():''}`];
  const grp=p.days.map(d=>[d.name,p.rut.filter(r=>r.day===d.id)]);const loose=p.rut.filter(r=>!r.day||!p.days.some(d=>d.id===r.day));if(loose.length)grp.push(['Otros',loose]);
  grp.forEach(([n,it])=>{if(!it.length)return;L.push('',n.toUpperCase());it.forEach(r=>L.push(`• ${r.name}${rutTxt(r)?': '+rutTxt(r):''}${r.nota?' ('+r.nota+')':''}`))});
  if(p.rutInd)L.push('','Indicaciones: '+p.rutInd);return L.join('\n')}
function fitRutCtx(p,id){const r=p.rut.find(x=>x.id===id);if(!r)return null;const same=p.rut.filter(x=>x.day===r.day),i=same.indexOf(r),it=[];
  const swap=j=>{const a=p.rut.indexOf(r),b=p.rut.indexOf(same[j]);[p.rut[a],p.rut[b]]=[p.rut[b],p.rut[a]];touch(p);rerender()};
  it.push({l:'Editar e historial',f:()=>rSheet(r)});if(i>0)it.push({l:'Subir',f:()=>swap(i-1)});if(i<same.length-1)it.push({l:'Bajar',f:()=>swap(i+1)});
  p.days.filter(d=>d.id!==r.day).forEach(d=>it.push({l:'Mover a '+d.name,f:()=>{r.day=d.id;touch(p);rerender();toast(`${r.name} ahora está en ${d.name}`)}}));
  it.push({l:'Duplicar',f:()=>{const c=JSON.parse(JSON.stringify(r));c.id=uid();c.hist=[];p.rut.splice(p.rut.indexOf(r)+1,0,c);touch(p);rerender();toast('Ejercicio duplicado')}},{l:'Quitar de la rutina',d:1,f:()=>delRut(p,r.id)});
  return {t:r.name,it}}

/* ---------- pestaña Progreso ---------- */
function exGroups(p,L){const m=new Map();L.forEach(w=>w.ex.forEach(e=>{if(!okSets(e).length)return;const k=gkOf(p,e),g=m.get(k)||{k,last:'',n:0};g.last=w.date;g.n++;m.set(k,g)}));return [...m.values()].sort((a,b)=>b.last.localeCompare(a.last))}
function exPts(p,k,L){return L.map(w=>{const es=w.ex.filter(e=>gkOf(p,e)===k),ss=es.flatMap(okSets);if(!ss.length)return null;const W=ss.map(s=>numW(s.w)),R=ss.map(s=>numRp(s.r));
  return {date:w.date,w:Math.max(...W),e1:Math.max(...ss.map(s=>e1rm(numW(s.w),numRp(s.r)))),vol:ss.reduce((a,s)=>a+numW(s.w)*numRp(s.r),0),reps:Math.max(...R),tot:R.reduce((a,b)=>a+b,0),ss,time:es.some(e=>e.time)}}).filter(Boolean)}
function metricsFor(pts){const time=pts.some(x=>x.time),M=[],tf=v=>v>=120?`${fmtR(Math.round(v/6)/10)} min`:`${Math.round(v)} s`;
  if(!time&&pts.some(x=>x.w>0)){M.push({k:'w',l:'Peso máximo',s:'Máx.',fmt:kgTxt});if(pts.filter(x=>x.e1>0).length)M.push({k:'e1',l:'1RM estimado',s:'1RM est.',fmt:kgTxt});M.push({k:'vol',l:'Kilos en total',s:'Total',fmt:v=>`${fmtVol(v)} kg`})}
  M.push(time?{k:'reps',l:'Tiempo máximo',s:'Máx.',fmt:tf}:{k:'reps',l:'Reps máximas',s:'Reps',fmt:v=>`${v} reps`},time?{k:'tot',l:'Tiempo total',s:'Total',fmt:tf}:{k:'tot',l:'Reps totales',s:'Total',fmt:v=>`${v} reps`});return M}
function exSer(p,k,L){const pts=exPts(p,k,L),ms=metricsFor(pts),m=ms.find(x=>x.k===FMET[k])||ms[0];return {pts,ms,m,ser:pts.filter(x=>x[m.k]>0).map(x=>({date:x.date,v:Math.round(x[m.k]*10)/10}))}}
function fitProgHTML(p){const L=wkDone(p);for(const k in FCH)delete FCH[k];return constHTML(L)+fitExHTML(p,L)+fBodyHTML(p)+recHTML(p,L)}
function constHTML(L){if(!L.length)return `<section class="card"><h3>Constancia</h3><p class="muted small">Cuando termines entrenamientos, acá vas a ver los días que entrenaste, tu racha y tu promedio semanal.</p></section>`;
  const cnt=new Map();L.forEach(w=>cnt.set(w.date,(cnt.get(w.date)||0)+1));const w0=monOf(today()),W=17,st=addDays(w0,-7*(W-1)),t=today();
  const avg=new Set(L.filter(w=>w.date>=addDays(w0,-49)).map(w=>w.date)).size/8,sw=streakW(L),DL=['L','M','X','J','V','S','D'],DN=['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
  /* una columna por semana (de lunes a domingo), una fila por día */
  let g='<span></span>';for(let c=0;c<W;c++){const d0=addDays(st,7*c),pm=c?addDays(st,7*(c-1)).slice(5,7):'';g+=`<span class="fcm">${c===0||d0.slice(5,7)!==pm?MES[+d0.slice(5,7)-1]:''}</span>`}
  for(let r=0;r<7;r++){g+=`<span class="fcd">${DL[r]}</span>`;for(let c=0;c<W;c++){const d=addDays(st,7*c+r),n=cnt.get(d)||0,fu=d>t;
    g+=`<span class="cd${n?' on':''}${n>1?' l2':''}${d===t?' td':''}${fu?' fu':''}" title="${DN[r]} ${fmtD(d)}${d===t?' (hoy)':''}${n?' · entrenaste'+(n>1?' '+n+' veces':''):fu?'':' · sin entrenar'}"></span>`}}
  return `<section class="card fconst"><h3>Constancia</h3><div class="fcs"><div><b>${weekCount(L)}</b><small>esta semana</small></div><div><b>${fmtR(Math.round(avg*10)/10)}</b><small>por semana (últimas 8)</small></div><div><b>${sw}</b><small>${sw===1?'semana seguida':'semanas seguidas'}</small></div><div><b>${L.length}</b><small>en total</small></div></div>
  <div class="fcal" data-noswipe><div class="fcgrid" style="--w:${W}">${g}</div>
  <p class="fcleg"><span><i class="cd on"></i>entrenaste</span><span><i class="cd"></i>no entrenaste</span><span><i class="cd td"></i>hoy</span><span class="muted">Cada columna es una semana, de lunes a domingo.</span></p></div></section>`}
function fitExHTML(p,L){const G=exGroups(p,L);if(!G.length)return `<section class="card"><h3>Progreso por ejercicio</h3><p class="muted small">Cuando termines tu primer entrenamiento, acá vas a ver cómo progresa cada ejercicio.</p></section>`;
  return `<section class="card exprog"><div class="eh2"><h3>Progreso por ejercicio</h3><span class="small muted">Tocá uno para ver el gráfico</span></div>${G.map(g=>{const {pts,ms,m,ser}=exSer(p,g.k,L),name=gName(p,g.k,L),id='ex:'+g.k;FCH[id]={pts:ser,fmt:m.fmt};
    const a=ser.length?ser[0].v:0,z=ser.length?ser[ser.length-1].v:0,pc=ser.length>1&&a?Math.round((z-a)/a*100):0;
    return `<details class="exr" data-fch="${esc(id)}"${OPENF.has(id)?' open':''}><summary><span class="exn">${esc(name)}</span>${ser.length>1?sparkEx(ser):'<span></span>'}<b>${ser.length>1?`${m.s} ${esc(m.fmt(a))} → ${esc(m.fmt(z))}`:ser.length?esc(m.fmt(z)):''}</b>${pc?`<span class="vd ${pc>0?'up':'down'}">${pc>0?'+':''}${pc} %</span>`:'<span></span>'}</summary>
      ${ms.length>1?`<div class="fmet" data-noswipe>${ms.map(x=>`<button type="button" data-a="fMet" data-id="${esc(g.k)}" data-m="${x.k}" aria-pressed="${x.k===m.k}">${x.l}</button>`).join('')}</div>`:''}
      ${ser.length>1?`<div class="fig sm"><svg data-fsvg role="img" aria-label="${esc(m.l)} en ${esc(name)}"></svg></div>`:'<p class="muted small">Con un entrenamiento más vas a ver el gráfico.</p>'}
      <p class="small muted">Últimas veces: ${pts.slice(-3).reverse().map(x=>`${fmtDs(x.date)}: ${x.ss.map(s=>setTxt(s,{time:x.time})).join(', ')}`).join(' · ')}</p>
      ${ser.length>1?`<button class="btn small" data-a="fShow" data-id="${esc(g.k)}">Mostrar progreso</button>`:''}</details>`}).join('')}</section>`}
function fBodyHTML(p){const B=[...p.body].sort((a,b)=>a.date.localeCompare(b.date));
  const rows=BM.map(([k,l,u])=>{const pts=B.filter(b=>b[k]!=null&&b[k]!=='').map(b=>({date:b.date,v:+b[k]}));if(!pts.length)return '';const a=pts[0],z=pts[pts.length-1],d=Math.round((z.v-a.v)*10)/10,id='bm:'+k;
    FCH[id]={pts,fmt:v=>`${fmtR(Math.round(v*10)/10)} ${u}`};
    return `<details class="exr" data-fch="${id}"${OPENF.has(id)?' open':''}><summary><span class="exn">${l}</span>${pts.length>1?sparkEx(pts):'<span></span>'}<b>${fmtR(z.v)} ${u}</b>${pts.length>1&&d?`<span class="vd neu">${d>0?'+':'−'}${fmtR(Math.abs(d))} desde el ${fmtDs(a.date)}</span>`:'<span></span>'}</summary>
      ${pts.length>1?`<div class="fig sm"><svg data-fsvg role="img" aria-label="${l}"></svg></div>`:'<p class="muted small">Con una medición más vas a ver el gráfico.</p>'}</details>`}).join('');
  const hist=B.length?`<details class="exr" data-fch="bmh"${OPENF.has('bmh')?' open':''}><summary><span class="exn">Todas las mediciones</span><span></span><b class="muted">${B.length}</b><span></span></summary><ul class="bml">${[...B].reverse().map(b=>`<li><span><b>${fmtD(b.date)}</b> ${BM.filter(([k])=>b[k]!=null&&b[k]!=='').map(([k,l,u])=>`${l.toLowerCase()} ${fmtR(+b[k])} ${u}`).join(' · ')}</span><button class="btn ghost small" data-a="fBodyDel" data-id="${esc(b.id)}" aria-label="Borrar la medición del ${fmtD(b.date)}">✕</button></li>`).join('')}</ul></details>`:'';
  return `<section class="card exprog fbody"><div class="eh2"><h3>Peso corporal y medidas</h3><span class="sp"></span><button class="btn small pri" data-a="fBodyNew">+ Registrar</button></div>${B.length?rows+hist:'<p class="muted small">Registrá el peso y, si querés, cintura, cadera, brazo o grasa corporal. Cada medida tiene su gráfico.</p>'}</section>`}
function recHTML(p,L){const G=exGroups(p,L);if(!G.length)return '';
  const R=G.map(g=>{let bw=null,be=null,br=null;exPts(p,g.k,L).forEach(x=>x.ss.forEach(s=>{const w=numW(s.w),r=numRp(s.r),e=e1rm(w,r);
    if(w>0&&(!bw||w>bw.w||(w===bw.w&&r>bw.r)))bw={w,r,date:x.date};if(e>0&&(!be||e>be.e))be={e,w,r,date:x.date};if(!w&&(!br||r>br.r))br={r,date:x.date,time:x.time}}));return {name:gName(p,g.k,L),bw,be,br}});
  const rec=L.filter(w=>dayDiff(w.date)<=30).flatMap(w=>w.ex.flatMap(e=>e.sets.filter(s=>s.ok&&s.pr).map(s=>`${e.name} ${setTxt(s,e)} · ${fmtDs(w.date)}`))).reverse().slice(0,6);
  return `<section class="card frec"><div class="eh2"><h3>Récords personales</h3></div>${rec.length?`<div class="chips small">${rec.map(x=>`<span class="chip prc">🏆 ${esc(x)}</span>`).join('')}</div>`:''}
  <details class="exr" data-fch="recs"${OPENF.has('recs')?' open':''}><summary><span class="exn">Mejor marca de cada ejercicio</span><span></span><b class="muted">${R.length}</b><span></span></summary><ul class="recl">${R.map(x=>`<li><b>${esc(x.name)}</b><span>${[x.bw?`máx. ${fmtR(x.bw.w)} kg × ${x.bw.r} (${fmtDs(x.bw.date)})`:'',x.be?`1RM est. ${fmtR(r05(x.be.e))} kg`:'',!x.bw&&x.br?`${x.br.r} ${x.br.time?'s':'reps'} (${fmtDs(x.br.date)})`:''].filter(Boolean).join(' · ')}</span></li>`).join('')}</ul></details></section>`}
function fitDrawCharts(){document.querySelectorAll('details[data-fch]').forEach(d=>{const draw=()=>{const c=FCH[d.dataset.fch],svg=d.querySelector('svg[data-fsvg]');if(c&&svg&&c.pts.length>1)requestAnimationFrame(()=>drawExLine(svg,c.pts,c.fmt,false))};
  if(!d._fw){d._fw=1;d.addEventListener('toggle',()=>{if(d.open){OPENF.add(d.dataset.fch);draw()}else OPENF.delete(d.dataset.fch)})}if(d.open)draw()})}
function fitShowSheet(p,k){const L=wkDone(p),{m,ser}=exSer(p,k,L);if(ser.length<2)return;const a=ser[0],z=ser[ser.length-1],d=z.v-a.v,pc=a.v?Math.round(d/a.v*100):null;
  const days=Math.max(1,dayDiff(a.date)-dayDiff(z.date)),span=days>=14?`${Math.round(days/7)} semanas`:`${days} ${days===1?'día':'días'}`;
  const what={e1:'tu fuerza estimada',w:'el peso máximo',vol:'los kilos levantados',reps:'tu mejor serie',tot:'el total'}[m.k];
  const head=d>0?(pc>=100?`¡${pc>=200?'Triplicaste':'Duplicaste'} ${what}!`:`+${pc} % en ${what}`):d<0?'Bajamos para consolidar':'Sostenido en el tiempo';
  openSheet(`<div class="exshow"><p class="muted">${esc(pcode(p))} · ${esc(gName(p,k,L))}</p><h2>${esc(head)}</h2>
    <div class="exbig"><div><small>Al empezar</small><b>${esc(m.fmt(a.v))}</b><span>${fmtD(a.date)}</span></div><div class="arr">→</div><div class="now"><small>${z.date===today()?'Hoy':'Último'}</small><b>${esc(m.fmt(z.v))}</b><span>${fmtD(z.date)}</span></div></div>
    <p class="muted">${esc(m.l)} en ${span} · ${ser.length} entrenamientos</p><div class="fig big"><svg id="exShowSvg" role="img" aria-label="${esc(m.l)}"></svg></div></div>
    <div class="actions"><span class="sp"></span><button class="btn pri" data-a="close">Cerrar</button></div>`,true);requestAnimationFrame(()=>{const sv=$('#exShowSvg');if(sv)drawExLine(sv,ser,m.fmt,true)})}
function bodySheet(p){const last={};[...p.body].sort((a,b)=>a.date.localeCompare(b.date)).forEach(b=>BM.forEach(([k])=>{if(b[k]!=null&&b[k]!=='')last[k]=b[k]}));
  openSheet(`<h2>Registrar medición</h2><label class="f"><span>Fecha</span><input type="date" id="bmDate" value="${today()}" max="${today()}"></label>
  <div class="grid2">${BM.map(([k,l,u])=>`<label class="f"><span>${l} (${u})</span><input id="bm_${k}" inputmode="decimal" autocomplete="off" placeholder="${last[k]!=null?'antes '+esc(fmtR(+last[k])):''}"></label>`).join('')}</div>
  <p class="muted small">Completá solo lo que mediste.</p><div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="fBodyOk">Guardar</button></div>`);setTimeout(()=>{const i=$('#bm_peso');if(i)i.focus()},60)}

/* ---------- pestaña Perfil ---------- */
function fitPerfilHTML(p){const rd=p.restDef||90,snd=LS.get('restSound')!=='0';
  return `<section class="card"><h3>Datos</h3><label class="f"><span>${p.me?'Cómo te llamamos':'Nombre o apodo'}</span><input data-ff="code" value="${esc(p.f.code)}" autocomplete="off"></label>
    <div class="f"><span>Objetivo</span><div class="chips">${FOBJ.map(o=>`<button type="button" class="chip" data-a="fObj" data-v="${esc(o)}" aria-pressed="${p.f.obj===o}">${esc(o)}</button>`).join('')}</div><input data-ff="obj" value="${esc(FOBJ.includes(p.f.obj)?'':p.f.obj||'')}" placeholder="u otro objetivo"></div>
    <label class="f"><span>Empezó a entrenar</span><input type="date" data-ff="inicio" value="${esc(p.f.inicio||'')}"></label>
    <label class="f"><span>Notas</span><textarea data-ff="notas" rows="3" placeholder="Lesiones, molestias, preferencias, horarios…">${esc(p.f.notas||'')}</textarea></label></section>
  <section class="card"><h3>Durante el entrenamiento</h3><label class="f"><span>Descanso si el ejercicio no tiene uno</span><select data-fp="restDef">${[45,60,90,120,150,180,240].map(s=>`<option value="${s}"${s===rd?' selected':''}>${s<120?s+' s':(s/60)+' min'}</option>`).join('')}</select></label>
    <label class="tgl"><input type="checkbox" data-fls="restSound"${snd?' checked':''}> <span>Sonido al terminar el descanso <small>En este dispositivo. El celular vibra igual.</small></span></label></section>
  <section class="card"><h3>${p.me?'Borrar tu perfil':'Eliminar atleta'}</h3><p class="muted small">Borra el perfil con su rutina, sus entrenamientos y sus medidas. Vas a poder deshacerlo durante unos segundos.</p><button class="btn danger" data-a="fDelP">${p.me?'Borrar mi perfil':'Eliminar este atleta'}</button></section>`}

/* ---------- dibujar la vista ---------- */
function fitRender(p,v,th,bh,sd){$('#ttl').textContent=pcode(p);bh.innerHTML=fitBandHTML(p,!!wkOpen(p)&&S.tab==='entrenar');sd.hidden=false;sd.innerHTML=fitSideHTML(p);
  if(!FTABS.some(([k])=>k===S.tab))S.tab='entrenar';const o=wkOpen(p);
  th.innerHTML=`<nav class="tabs" role="tablist">${FTABS.map(([k,l])=>`<button role="tab" aria-selected="${S.tab===k}" data-a="tab" data-t="${k}">${l}${k==='entrenar'&&o?' <span class="cnt live" aria-label="en curso">●</span>':''}</button>`).join('')}</nav>`;
  v.innerHTML=`<div class="wrap">${({entrenar:fitTrainHTML,rutina:fitRutHTML,progreso:fitProgHTML,perfil:fitPerfilHTML})[S.tab](p)}</div>`;
  if(S.tab==='progreso')fitDrawCharts();v.querySelectorAll('textarea').forEach(grow);if(document.querySelector('.wk-clock[data-t0]')||REST)fitTickStart()}
function fitAfterRender(){const f=inFit();document.body.dataset.space=f?'fit':'clin';const m=document.querySelector('meta[name=theme-color]');if(m)m.content=f?'#100c0d':'#0b1417';
  const tg=document.querySelector('.brand .tg');if(tg)tg.textContent=f?'coach & fitness':'registro kinésico';const nf=$('#navFit');if(nf)nf.setAttribute('aria-current',f);
  const nh=$('#navHome');if(nh)nh.setAttribute('aria-current',S.view==='home');restTick();if(document.querySelector('.wk-clock[data-t0]'))fitTickStart()}

/* ---------- menús contextuales ---------- */
function fitCtx(kind,el){if(!['fit','fday','fwk','wx','wkm'].includes(kind))return undefined;const id=el.dataset.id,p=P();
  if(kind==='fit'){const q=findP(id);if(!q)return null;const nd=nextDay(q),it=[{l:'Abrir',f:()=>openFit(q.id)}];
    if(wkOpen(q))it.push({l:'Seguir el entrenamiento',f:()=>openFit(q.id,'entrenar')});else if(nd)it.push({l:'Entrenar '+nd.name,f:()=>{openFit(q.id,'entrenar');startWk(q,nd.id)}});
    it.push({l:'Copiar rutina',f:()=>copyTxt(fitRutTxt(q),'Rutina copiada')},{l:q.me?'Borrar mi perfil':'Eliminar atleta',d:1,f:()=>{if(S.pid!==q.id||S.view!=='fitp')openFit(q.id,'perfil');else{S.tab='perfil';render()}}});return {t:pcode(q),it}}
  if(!isFit(p))return null;
  if(kind==='fday'){const i=p.days.findIndex(d=>d.id===id);if(i<0)return null;const d=p.days[i],it=[];
    if(p.rut.some(r=>r.day===id)&&!wkOpen(p))it.push({l:'Empezar '+d.name,f:()=>startWk(p,id)});
    const mv=k=>{[p.days[i],p.days[i+k]]=[p.days[i+k],p.days[i]];touch(p);rerender()};if(i>0)it.push({l:'Subir',f:()=>mv(-1)});if(i<p.days.length-1)it.push({l:'Bajar',f:()=>mv(1)});
    it.push({l:'Duplicar día',f:()=>{const nd={id:uid(),name:d.name+' (copia)'};p.days.splice(i+1,0,nd);p.rut.filter(r=>r.day===id).forEach(r=>{const c=JSON.parse(JSON.stringify(r));c.id=uid();c.hist=[];c.day=nd.id;p.rut.push(c)});touch(p);rerender();toast('Día duplicado')}},
      {l:'Eliminar día',d:1,f:()=>{const pid=p.id,sd=JSON.parse(JSON.stringify(p.days)),sr=JSON.parse(JSON.stringify(p.rut));p.days.splice(i,1);p.rut=p.rut.filter(r=>r.day!==id);touch(p);rerender();
        toastUndo(`${d.name} eliminado`,()=>{const q=findP(pid);if(!q)return;q.days=sd;q.rut=sr;touch(q);rerender()})}});return {t:d.name,it}}
  if(kind==='fwk'){const w=p.wk.find(x=>x.id===id);if(!w)return null;
    return {t:`${w.dayName} · ${fmtDs(w.date)}`,it:[{l:'Ver',f:()=>wkSheet(p,w)},{l:'Copiar como texto',f:()=>copyTxt(wkTxt(p,w),'Entrenamiento copiado')},{l:'Editar',f:()=>wkEdit(p,w)},{l:'Eliminar entrenamiento',d:1,f:()=>wkDel(p,w.id)}]}}
  if(kind==='wx'){const w=wkOpen(p);if(!w)return null;const i=w.ex.findIndex(e=>e.id===id);if(i<0)return null;const e=w.ex[i],it=[];
    const mv=k=>{[w.ex[i],w.ex[i+k]]=[w.ex[i+k],w.ex[i]];touch(p);rerender()};
    it.push({l:'Ver historial',f:()=>exHistSheet(p,e)});if(i>0)it.push({l:'Subir',f:()=>mv(-1)});if(i<w.ex.length-1)it.push({l:'Bajar',f:()=>mv(1)});
    it.push({l:'Quitar de este entrenamiento',d:1,f:()=>{const pid=p.id,wid=w.id,snap=JSON.parse(JSON.stringify(e));w.ex.splice(i,1);touch(p);rerender();
      toastUndo(`${e.name} quitado`,()=>{const q=findP(pid),ww=q&&q.wk.find(x=>x.id===wid);if(!ww)return;ww.ex.splice(Math.min(i,ww.ex.length),0,snap);touch(q);rerender()})}});return {t:e.name,it}}
  if(kind==='wkm'){const w=p.wk.find(x=>x.id===id);if(!w)return null;
    const disc=w._ed?{l:'Descartar los cambios',f:()=>wkUndoEdit(p,w)}:{l:'Descartar entrenamiento',d:1,f:()=>wkDel(p,w.id)};
    return {t:w.dayName,it:[{l:'Cambiar la fecha',f:()=>openSheet(`<h2>Fecha del entrenamiento</h2><label class="f"><span>Fecha</span><input type="date" id="fwDate" value="${esc(w.date)}" max="${today()}"></label><div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="fDateOk" data-id="${esc(w.id)}">Guardar</button></div>`)},
      disc].concat(w._ed?[{l:'Eliminar entrenamiento',d:1,f:()=>wkDel(p,w.id)}]:[])}}
  return undefined}
function exHistSheet(p,e){const k=gkOf(p,e),L=wkDone(p),pts=exPts(p,k,L).reverse().slice(0,12);
  openSheet(`<h2>${esc(e.name)}</h2>${pts.length?`<ul class="recl">${pts.map(x=>`<li><b>${fmtD(x.date)}</b><span>${x.ss.map(s=>esc(setTxt(s,{time:x.time}))+(s.pr?' 🏆':'')).join(' · ')}</span></li>`).join('')}</ul>`:'<p class="muted">Todavía no hay registros anteriores.</p>'}
  <div class="actions"><span class="sp"></span><button class="btn pri" data-a="close">Cerrar</button></div>`)}
function wkUndoEdit(p,w){const s=EDSNAP[w.id],i=p.wk.indexOf(w);if(i<0)return;if(s){p.wk[i]=s;delete EDSNAP[w.id]}else{w.open=false;delete w._ed;wkClean(w);if(!w.t1)w.t1=w.t0}REST=null;touch(p);render();toast('Cambios descartados')}
function wkDel(p,wid){const pid=p.id,i=p.wk.findIndex(x=>x.id===wid);if(i<0)return;const snap=JSON.parse(JSON.stringify(p.wk[i]));if(snap.open)REST=null;p.wk.splice(i,1);touch(p);if(!$('#sheet').hidden)closeSheetNow();render();
  toastUndo(snap.open?'Entrenamiento descartado':'Entrenamiento eliminado',()=>{const q=findP(pid);if(!q||q.wk.some(x=>x.id===wid))return;if(snap.open&&wkOpen(q))snap.open=false;q.wk.push(snap);touch(q);render()})}
const EDSNAP={};
function wkEdit(p,w){const o=wkOpen(p);if(o&&o.id!==w.id){toast('Primero terminá el entrenamiento en curso');return}if(!$('#sheet').hidden)closeSheetNow();EDSNAP[w.id]=JSON.parse(JSON.stringify(w));w.open=true;w._ed=1;touch(p);S.tab='entrenar';LAST[p.id]='entrenar';render();window.scrollTo(0,0)}

/* ---------- acciones ---------- */
function fitClick(a,b){const id=b.dataset.id,p=P();
  switch(a){
  case 'fit':if(!$('#sheet').hidden)closeSheet();go('fit');return true;
  case 'openF':openFit(id,b.dataset.t);return true;
  case 'fMe':{let me=meP();if(!me){me=newFit({me:true,f:{code:'Yo'}});DATA.patients.push(me);touch(me)}openFit(me.id,me.rut.length?'entrenar':'rutina');return true}
  case 'fNew':newFitSheet();return true;
  case 'fDemo':fitDemo();return true;
  case 'fNObj':{const i=$('#fnObj');if(i)i.value=i.value===b.dataset.v?'':b.dataset.v;b.parentElement.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b&&i.value===b.dataset.v));return true}
  case 'fNewOk':{const n=($('#fnName').value||'').trim();if(!n){toast('Escribí un nombre o apodo');$('#fnName').focus();return true}const q=newFit({f:{code:n,obj:($('#fnObj').value||'').trim()}});DATA.patients.push(q);touch(q);closeSheet(true);openFit(q.id,'rutina');toast('Perfil creado: armale la rutina');return true}
  case 'fStart':{const q=b.dataset.pid?findP(b.dataset.pid):p;if(q&&isFit(q))startWk(q,id);return true}
  case 'fGoWk':{const q=id?findP(id):p;if(q)openFit(q.id,'entrenar');return true}
  }
  if(!isFit(p))return false;const w=wkOpen(p);
  switch(a){
  case 'fSet':{if(!w)return true;const e=w.ex.find(x=>x.id===id),i=+b.dataset.i,s=e&&e.sets[i];if(!s)return true;audioPrime();
    if(s.ok){s.ok=false;delete s.pr}else{const r=e.rid&&p.rut.find(x=>x.id===e.rid),ph=phFor(e,i,lastPerf(p,gkOf(p,e),w),r);if(!s.w&&ph.w)s.w=ph.w;if(!s.r&&ph.r)s.r=ph.r;
      if(!numRp(s.r)){toast(e.time?'Anotá los segundos':'Anotá las repeticiones');const ri=document.querySelector(`[data-fs="${CSS.escape(e.id)}"][data-i="${i}"][data-k="r"]`);if(ri)ri.focus();return true}
      s.ok=true;const pr=prCheck(p,w,e,s);if(pr){s.pr=1;toast(`🏆 Récord en ${e.name}: ${pr}`);try{navigator.vibrate&&navigator.vibrate([40,60,40,60,120])}catch(err){}}else delete s.pr;
      if(e.sets.some(x=>!x.ok)||w.ex.some(x=>x!==e&&x.sets.some(y=>!y.ok)))startRest(restFor(p,e))}
    touch(p);refreshWx(p,w,e);return true}
  case 'fAddSet':{const e=w&&w.ex.find(x=>x.id===id);if(!e)return true;e.sets.push({w:'',r:'',ok:false});touch(p);refreshWx(p,w,e);return true}
  case 'fDelSet':{const e=w&&w.ex.find(x=>x.id===id);if(!e||e.sets.length<2)return true;let j=-1;for(let k=e.sets.length-1;k>=0;k--)if(!e.sets[k].ok){j=k;break}if(j<0)j=e.sets.length-1;const sn=e.sets.splice(j,1)[0];touch(p);refreshWx(p,w,e);
    if(sn.ok){const pid=p.id,wid=w.id,eid=e.id;toastUndo(`Serie ${j+1} quitada`,()=>{const q=findP(pid),ww=q&&q.wk.find(x=>x.id===wid),ee=ww&&ww.ex.find(x=>x.id===eid);if(!ee)return;ee.sets.splice(Math.min(j,ee.sets.length),0,sn);touch(q);if(S.pid===pid)refreshWx(q,ww,ee)})}return true}
  case 'fSug':{const e=w&&w.ex.find(x=>x.id===id),r=e&&e.rid&&p.rut.find(x=>x.id===e.rid),sg=r&&suggest(p,r,w);if(!sg||!sg.w)return true;e.sug=sg.w;e.sugDone=1;e.sets.forEach(s=>{if(!s.ok){s.w='';s.r=''}});touch(p);refreshWx(p,w,e);toast(`Hoy probás ${fmtR(sg.w)} kg`);return true}
  case 'fExMenu':case 'fDayMenu':case 'fWkMenu':{const el=a==='fWkMenu'?document.createElement('div'):b;if(a==='fWkMenu'){el.dataset.ctx='wkm';el.dataset.id=id}const rc=b.getBoundingClientRect();openCtx(el,rc.left,rc.bottom+4,false);return true}
  case 'fFin':if(w)finSheet(p,w);return true;
  case 'fFinOk':{const ww=p.wk.find(x=>x.id===id);if(!ww)return true;wkClean(ww);if(!setsN(ww)){closeSheet(true);return true}const prs=markPRs(p,ww),up=$('#finUpd');if(up)LS.set('fUpd',up.checked?'1':'0');
    const ups=up&&up.checked?rutUpdates(p,ww):[];ups.forEach(u=>setR(p,u.r,{load:u.to}));if(!ww._ed||!ww.t1)ww.t1=Date.now();delete ww._ed;delete EDSNAP[ww.id];ww.open=false;REST=null;restTick();touch(p);closeSheet(true);S.tab='entrenar';LAST[p.id]='entrenar';render();window.scrollTo(0,0);
    toast(`Entrenamiento guardado${prs.length?` · 🏆 ${prs.length} ${prs.length===1?'récord':'récords'}`:''}${ups.length?' · rutina actualizada':''}`);return true}
  case 'fDiscard':{const ww=p.wk.find(x=>x.id===id);if(ww&&ww._ed&&EDSNAP[id]){closeSheet(true);wkUndoEdit(p,ww)}else wkDel(p,id);return true}
  case 'fDateOk':{const ww=p.wk.find(x=>x.id===id),v=$('#fwDate').value;if(ww&&v){ww.date=v>today()?today():v;touch(p)}closeSheet(true);render();return true}
  case 'fRest':{if(!REST)return true;const d=b.dataset.d;if(d==='x')REST=null;else{REST.end+=(+d)*1000;if(REST.at&&REST.end>Date.now())delete REST.at;REST.dur=Math.max(REST.dur,(REST.end-Date.now())/1000)}restTick();return true}
  case 'fWkView':{const ww=p.wk.find(x=>x.id===id);if(ww)wkSheet(p,ww);return true}
  case 'fWkCopy':{const ww=p.wk.find(x=>x.id===id);if(ww)copyTxt(wkTxt(p,ww),'Entrenamiento copiado');return true}
  case 'fWkEdit':{const ww=p.wk.find(x=>x.id===id);if(ww)wkEdit(p,ww);return true}
  case 'fWkDel':wkDel(p,id);return true;
  case 'fAllWk':S.fAll=1;rerender();return true;
  case 'fTpl':{(FTPL[b.dataset.t]||['Día A']).forEach(n=>p.days.push({id:uid(),name:n}));touch(p);render();const f=document.querySelector('.fadd input[name=n]');if(f)f.focus();return true}
  case 'fAddDay':{const d={id:uid(),name:'Día '+String.fromCharCode(65+p.days.length%26)};p.days.push(d);touch(p);rerender();const i=document.querySelector(`[data-fday="${CSS.escape(d.id)}"]`);if(i){i.focus();i.select()}return true}
  case 'fCopyR':copyTxt(fitRutTxt(p),'Rutina copiada');return true;
  case 'fMet':FMET[id]=b.dataset.m;OPENF.add('ex:'+id);rerender();return true;
  case 'fShow':fitShowSheet(p,id);return true;
  case 'fBodyNew':bodySheet(p);return true;
  case 'fBodyOk':{const date=$('#bmDate').value||today(),o={};let n=0;BM.forEach(([k])=>{const v=numOf($('#bm_'+k).value);if(v!=null&&v>0){o[k]=v;n++}});if(!n){toast('Anotá al menos una medida');return true}
    const ex=p.body.find(x=>x.date===date);if(ex)Object.assign(ex,o);else p.body.push(Object.assign({id:uid(),date},o));touch(p);closeSheet(true);rerender();toast('Medición guardada');return true}
  case 'fBodyDel':{const pid=p.id,i=p.body.findIndex(x=>x.id===id);if(i<0)return true;const snap=p.body.splice(i,1)[0];touch(p);rerender();toastUndo('Medición borrada',()=>{const q=findP(pid);if(!q)return;q.body.push(snap);touch(q);rerender()});return true}
  case 'fObj':{p.f.obj=p.f.obj===b.dataset.v?'':b.dataset.v;touch(p);rerender();return true}
  case 'fDelP':if(!armed(b,p.me?'¿Seguro? Tocá de nuevo para borrar':'¿Seguro? Tocá de nuevo para eliminar'))return true;REST=null;delPatient(p);return true;
  }
  return false}
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||(!t.dataset.fs&&!t.dataset.fn))return;const p=P();if(!isFit(p))return;const w=wkOpen(p);if(!w)return;
  const ex=w.ex.find(x=>x.id===(t.dataset.fs||t.dataset.fn));if(!ex)return;if(t.dataset.fn){ex.nota=t.value;touch(p);return}
  const s=ex.sets[+t.dataset.i];if(!s)return;s[t.dataset.k]=t.value.trim();touch(p);wkStatsUpd(w)});
document.addEventListener('keydown',e=>{const t=e.target;if(e.key!=='Enter'||!t.dataset||!t.dataset.fs)return;e.preventDefault();const row=t.closest('.srow');if(!row)return;
  if(t.dataset.k==='w'){const r=row.querySelector('[data-k=r]');if(r)r.focus()}else{const ok=row.querySelector('.sok');if(ok&&ok.getAttribute('aria-pressed')!=='true')ok.click();else t.blur()}});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset)return;const p=P();
  if(t.dataset.fls){LS.set(t.dataset.fls,t.checked?'1':'0');return}
  if(!isFit(p))return;
  if(t.dataset.ff){const k=t.dataset.ff;let v=t.value;if(k==='code'){v=v.trim();if(!v){t.value=p.f.code;return}}p.f[k]=k==='notas'?v:v.trim();touch(p);if(k!=='notas'){rerender()}return}
  if(t.dataset.fday){const d=p.days.find(x=>x.id===t.dataset.fday);if(!d)return;const v=t.value.trim();if(!v){t.value=d.name;return}d.name=v;(p.wk||[]).forEach(w=>{if(w.open&&w.day===d.id)w.dayName=v});touch(p);return}
  if(t.dataset.fp==='restDef'){p.restDef=+t.value||90;touch(p);return}});
document.addEventListener('submit',e=>{const f=e.target,p=P();if(!isFit(p))return;
  if(f.classList.contains('fadd')){e.preventDefault();const n=(f.n.value||'').trim();if(!n)return;let s=f.s.value.trim(),r=f.r.value.trim();const d=parseDose(r);if(d.sets&&!s){s=d.sets;r=d.reps}
    const prev=lastUse(n);const it=normR({id:uid(),name:n,sets:s||(prev&&prev.sets)||'',reps:r||(prev&&prev.reps)||'',load:f.l.value.trim()||(prev&&prev.load)||'',rest:(prev&&prev.rest)||'',freq:'',nota:'',hist:[],day:f.dataset.day});
    p.rut.push(it);touch(p);rerender();const nf=document.querySelector(`.fadd[data-day="${CSS.escape(f.dataset.day)}"] input[name=n]`);if(nf)nf.focus();return}
  if(f.id==='wxAddF'){e.preventDefault();const w=wkOpen(p);if(!w)return;const n=($('#wxName').value||'').trim();if(!n)return;
    let r=p.rut.find(x=>exKey(x.name)===exKey(n)&&(!w.day||x.day===w.day))||p.rut.find(x=>exKey(x.name)===exKey(n));
    const tr=$('#wxToRut');if(!r&&tr&&tr.checked&&w.day&&p.days.some(d=>d.id===w.day)){r=normR({id:uid(),name:n,sets:'3',reps:'',load:'',rest:'',freq:'',nota:'',hist:[],day:w.day});p.rut.push(r)}
    const e2=newEx(p,r,n,lastPerf(p,exKey(r?r.name:n),w));w.ex.push(e2);touch(p);rerender();const el=document.querySelector(`.wx[data-wx="${CSS.escape(e2.id)}"]`);if(el)el.scrollIntoView({block:'center'});return}},true);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('brand')){e.preventDefault();e.target.click()}});

/* ---------- atleta de ejemplo: ~10 semanas de entrenamiento para ver los gráficos ---------- */
function fitDemo(){const ex=FITS().find(p=>p.demo);if(ex){openFit(ex.id,'progreso');return}
  let sd=11;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
  const w0=addDays(monOf(today()),-63),p=newFit({demo:true,f:{code:'Ejemplo',obj:'Hipertrofia',inicio:w0,notas:'Atleta de ejemplo para ver cómo se ven los gráficos. Podés borrarlo desde Perfil cuando quieras.'}});
  const D=[['Empuje',[['Press banca','4','8–10',90,47.5,'w'],['Press militar','3','8–10',90,25,'w'],['Fondos','3','8–12',60,0,'bw']]],
    ['Tirón',[['Dominadas','3','6–10',120,0,'bw'],['Remo con barra','3','8–10',90,40,'w']]],
    ['Piernas',[['Sentadilla','4','5',150,70,'lin'],['Peso muerto rumano','3','8–10',120,50,'w'],['Plancha','3','30 s',45,0,'time']]]];
  const st={};
  D.forEach(([dn,exs])=>{const d={id:uid(),name:dn};p.days.push(d);exs.forEach(([n,s,r,rest,w,t])=>{const it=normR({id:uid(),name:n,sets:s,reps:r,load:w?`${fmtR(w)} kg`:'',rest:rest+' s',freq:'',nota:'',hist:[],day:d.id});p.rut.push(it);
    const rg=repRange(r);st[it.id]={t,w,lo:rg.lo||rg.time,hi:rg.hi||rg.time,reps:Array(+s).fill(t==='bw'?rg.lo-1:rg.lo||rg.time),n:0}})});
  let k=0;
  for(let wk=0;wk<10;wk++)for(const off of [0,2,4]){const date=addDays(w0,7*wk+off);if(date>=today()||(wk>0&&rnd()<.08))continue;
    const d=p.days[k%3],items=p.rut.filter(r=>r.day===d.id);k++;
    const ex=items.map(r=>{const s=st[r.id],ns=+r.sets;let sets;
      if(s.t==='w'){sets=s.reps.map((x,i)=>({w:fmtR(s.w),r:String(Math.max(s.lo-1,x-(i===ns-1&&rnd()<.4?1:0))),ok:true}))}
      else if(s.t==='lin'){const fail=rnd()<.15;sets=Array.from({length:ns},(_,i)=>({w:fmtR(s.w),r:String(fail&&i===ns-1?4:5),ok:true}))}
      else if(s.t==='bw'){const b=s.reps[0];sets=Array.from({length:ns},(_,i)=>({w:'',r:String(Math.max(1,b-(i?1:0)-(i===ns-1&&rnd()<.5?1:0))),ok:true}))}
      else{const b=s.reps[0];sets=Array.from({length:ns},(_,i)=>({w:'',r:String(b-(i===ns-1?5:0)),ok:true}))}
      return {id:uid(),rid:r.id,name:r.name,sets,nota:'',...(s.t==='time'?{time:1}:{})}});
    const t0=pd(date).getTime()+(18*60+Math.round(rnd()*60))*6e4;p.wk.push({id:uid(),date,day:d.id,dayName:d.name,t0,t1:t0+(44+Math.round(rnd()*22))*6e4,open:false,ex,nota:''});
    items.forEach(r=>{const s=st[r.id],old=s.w;s.n++;
      if(s.t==='w'){if(s.reps.every(x=>x>=s.hi)){s.w=r05(s.w+fitStep(s.w));s.reps=s.reps.map(()=>s.lo)}else s.reps=s.reps.map(x=>Math.min(s.hi,x+(rnd()<.85?1:0)))}
      else if(s.t==='lin'){if(rnd()<.85)s.w+=2.5}
      else if(s.t==='bw'){if(rnd()<.55)s.reps=s.reps.map(x=>Math.min(s.hi+3,x+1))}
      else if(s.n%2===0)s.reps=s.reps.map(x=>x+5);
      if(s.w!==old){r.hist.push({date,txt:`${r.sets}×${r.reps} · ${fmtR(old)} kg`,sets:r.sets,reps:r.reps,load:`${fmtR(old)} kg`});r.load=`${fmtR(s.w)} kg`}
      if(s.t==='time')r.reps=`${s.reps[0]} s`})}
  for(let wk=0;wk<10;wk++){const date=addDays(w0,7*wk);if(date>today())break;const b={id:uid(),date,peso:Math.round((80.4-.27*wk+(rnd()-.5)*.6)*10)/10};
    if(wk%2===0)b.cin=Math.round((89-.4*wk)*10)/10;if(wk%3===0){b.pec=Math.round((101+.2*wk)*10)/10;b.bra=Math.round((35+.12*wk)*10)/10}p.body.push(b)}
  wkDone(p).forEach(w=>markPRs(p,w));DATA.patients.push(p);touch(p);openFit(p.id,'progreso');toast('Atleta de ejemplo creado: mirá su progreso')}
