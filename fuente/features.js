/* ================= VALORACIÓN ARTICULAR ================= */
const AMP=['Completa','Limitada','Muy limitada'],TOPE=['Blando','Fibroelástico','Duro','Doloroso'];
function romHTML(p,f){const rows=Array.isArray(p.f[f.id])?p.f[f.id]:[];
  const sel=(i,c,opts,v,lbl)=>`<select data-rom="${f.id}" data-r="${i}" data-c="${c}" aria-label="${lbl}"><option value="">${lbl.split(' ')[0]}</option>${opts.map(o=>`<option${o===v?' selected':''}>${o}</option>`).join('')}</select>`;
  return `${rows.map((r,i)=>`<div class="romr"><div class="romh"><input data-rom="${f.id}" data-r="${i}" data-c="n" value="${esc(r.n)}" list="dl-${f.id}" placeholder="Movimiento" aria-label="Movimiento"><button type="button" class="x" data-a="romDel" data-id="${f.id}" data-r="${i}" aria-label="Quitar">×</button></div>
    ${['d','i'].map(sd=>`<div class="roms"><span class="rsl">${sd.toUpperCase()}</span>${sel(i,sd+'A',AMP,r[sd+'A'],'Amplitud '+(sd==='d'?'derecha':'izquierda'))}${sel(i,sd+'T',TOPE,r[sd+'T'],'Tope '+(sd==='d'?'derecho':'izquierdo'))}</div>`).join('')}</div>`).join('')}
  <button type="button" class="btn small" data-a="romAdd" data-id="${f.id}">+ Agregar movimiento</button><datalist id="dl-${f.id}">${(f.sugg||[]).map(s=>`<option value="${esc(s)}">`).join('')}</datalist>`}

/* ================= BATERÍA DE TESTS ================= */
function batteryHTML(p){return TGROUPS.map(g=>{const ks=Object.keys(TESTS).filter(k=>TESTS[k].group===g);
  return `<h4 class="bgrp">${esc(g)}</h4><div class="bgrid">${ks.map(k=>testCardHTML(p,{k})).join('')}</div>`}).join('')}
const batCount=p=>new Set((p.tests||[]).filter(t=>TESTS[t.k]).map(t=>t.k)).size;

function afterTest(T){if(S.reeval){reevalSheet();toast(`${T.name} guardado`)}else{rerender();toast(`${T.name} guardado`)}}
function saveSettings(){DATA.su=Date.now();save();if(typeof pushSettings==='function')pushSettings()}

/* ================= TEXTO DE CADA CAMPO (para exportar) ================= */
function valText(p,f){const v=p.f[f.id];
  switch(f.type){
  case 'text':case 'area':return v||'';
  case 'num':return v?`${v}${f.unit?' '+f.unit:''}`:'';
  case 'date':return v?fmtD(v):'';
  case 'age':return p.f.fnac?ageFrom(p.f.fnac):(v?v+' años':'');
  case 'calc':return f.calc(p)||'';
  case 'choice':return v||'';
  case 'multi':{const a=(Array.isArray(v)?v:[]).slice();if(f.other&&p.f[f.id+'Otro'])a.push(p.f[f.id+'Otro']);return a.join(', ')}
  case 'checks':{const o=v&&typeof v==='object'?v:{};return Object.entries(o).map(([k,d])=>d?`${k} (${d})`:k).join(', ')}
  case 'eva':return v!=null&&v!==''?`${v}/10`:'';
  case 'body':return (Array.isArray(v)?v:[]).map(r=>REG[r]).filter(Boolean).join(', ');
  case 'lr':return (Array.isArray(v)?v:[]).filter(r=>r.d||r.i).map(r=>`${r.n||'—'}: D ${r.d||'–'} · I ${r.i||'–'}`).join('\n');
  case 'rom':return (Array.isArray(v)?v:[]).filter(r=>r.dA||r.dT||r.iA||r.iT).map(r=>`${r.n||'—'}: D ${[r.dA,r.dT].filter(Boolean).join(', ')||'–'} · I ${[r.iA,r.iT].filter(Boolean).join(', ')||'–'}`).join('\n');
  case 'injuries':return (Array.isArray(v)?v:[]).map(r=>[r.t,r.z,r.a,r.b&&('baja: '+r.b),r.n].filter(Boolean).join(' · ')).join('\n');
  case 'studies':return (p.f.est||[]).map(s=>[s.t,s.d&&fmtD(s.d),s.h,(s.imgs||[]).length?`${s.imgs.length} archivo(s) adjunto(s)`:''].filter(Boolean).join(' · ')).join('\n');
  case 'objs':return p.objs.map(o=>`${o.text} [${STL[o.status]}]`+o.spec.map(s=>`\n   – ${s.text} [${STL[s.status]}]`).join('')).join('\n');
  case 'link':return p.f[f.src]||'';
  case 'test':{const r=recs(p,f.k)[0];return r?`${TESTS[f.k].name}: ${r.disp}. ${r.txt} (${fmtD(r.date)})`:''}
  case 'glasgow':{const g=v||{};return g.o&&g.v&&g.m?`O${g.o} V${g.v} M${g.m} = ${+g.o+(g.v==='T'?1:+g.v)+ +g.m}${g.v==='T'?'T':''}`:''}
  case 'battery':return '';
  }return ''}
function exportModel(p){const blocks=[];const seen=new Set();
  for(const b of BLOCKS){const secs=[];for(const s of b.secs){if(p.na[s.id]||s.bat)continue;const items=[];
      for(const f of visFields(p,s)){if(f.type==='test'){if(seen.has(f.k))continue;seen.add(f.k)}const t=valText(p,f);if(t)items.push([lab(f,p)||(f.type==='test'?'':s.t),t])}
      if(items.length)secs.push({t:s.t,items})}
    if(b.id==='ev'){const extra=Object.keys(TESTS).filter(k=>!seen.has(k)&&recs(p,k).length).map(k=>{const r=recs(p,k)[0];seen.add(k);return ['',`${TESTS[k].name}: ${r.disp}. ${r.txt} (${fmtD(r.date)})`]});if(extra.length)secs.push({t:'Otros tests aplicados',items:extra})}
    if(secs.length)blocks.push({t:b.t,secs})}
  return blocks}
function exportSheet(p){const m=exportModel(p);
  openSheet(`<h2>Ficha de ${esc(pcode(p))}</h2><p class="muted small" style="margin-top:-8px">${p.pops.map(k=>POPL[k]).join(' · ')}${p.f.feval?` · Evaluación: ${fmtD(p.f.feval)}`:''}</p>
  <div class="xopts"><label class="ck"><input type="checkbox" id="xSes" checked> Incluir sesiones</label><label class="ck"><input type="checkbox" id="xRut" checked> Incluir rutina</label><label class="ck"><input type="checkbox" id="xEvo" checked> Incluir evolución</label></div>
  <div class="actions" style="position:static;border:0;padding-top:0"><button class="btn pri" data-a="expWord"${dl?'':' disabled'}>Descargar Word (.docx)</button><button class="btn" data-a="expTxt">Copiar como texto</button></div>
  ${dl?'':'<p class="muted small">La descarga no está disponible en esta vista. Abrí la app desde claude.ai.</p>'}
  <div class="xview">${m.length?m.map(b=>`<h3 class="xh">${esc(b.t)}</h3>${b.secs.map(s=>`<h4 class="xs">${esc(s.t)}</h4><dl class="xdl">${s.items.map(([l,t])=>`${l?`<dt>${esc(l)}</dt>`:''}<dd>${esc(t)}</dd>`).join('')}</dl>`).join('')}`).join(''):'<p class="muted">Todavía no hay datos cargados en la ficha.</p>'}</div>
  <div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cerrar</button></div>`,1)}
function exportText(p,o){const m=exportModel(p);let t=`FICHA KINÉSICA · ${pcode(p)}\n${p.pops.map(k=>POPL[k]).join(' · ')}\n`;
  for(const b of m){t+=`\n${b.t.toUpperCase()}\n`;for(const s of b.secs){t+=`\n${s.t}\n`;for(const [l,v] of s.items)t+=l?`- ${l}: ${v}\n`:`- ${v}\n`}}
  if(o.rut&&p.rut.length)t+=`\nRUTINA\n`+p.rut.map((r,i)=>`${i+1}. ${r.name}${rutTxt(r)?': '+rutTxt(r):''}`).join('\n')+(p.rutInd?`\n${p.rutInd}`:'')+'\n';
  if(o.ses&&p.ses.length)t+=`\nSESIONES\n`+[...p.ses].sort(bySesDate).map((s,i)=>`${i+1}. ${fmtD(s.date)}${s.reeval?' (reevaluación)':''}${s.evaPre!=null?` · EVA ${s.evaPre}${s.evaPost!=null?'→'+s.evaPost:''}`:''}${s.nota?` · ${s.nota}`:''}${sesExTxt(p,s)?` · ${sesExTxt(p,s)}`:''}`).join('\n')+'\n';
  if(o.evo){const ms=evoMeasures(p).filter(x=>x.pts.length>1);if(ms.length)t+=`\nEVOLUCIÓN\n`+ms.map(x=>{const st=evoStats(x);return `- ${x.name}: ${x.fmt(st.first)} → ${x.fmt(st.last)} (${st.sign}${x.fmt(Math.abs(st.diff))}${st.pct!=null?`, ${st.sign}${Math.abs(st.pct)} %`:''}) · ${st.verdict}`}).join('\n')+'\n'}
  return t}
let docxP=null;
function loadDocx(){if(window.docx)return Promise.resolve(window.docx);if(docxP)return docxP;
  docxP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/docx@9.5.1/dist/index.iife.js';s.onload=()=>window.docx?res(window.docx):rej(new Error('docx'));s.onerror=()=>{docxP=null;rej(new Error('docx'))};document.head.appendChild(s)});return docxP}
async function exportWord(p,o){const D=await loadDocx();const {Document,Packer,Paragraph,TextRun,HeadingLevel,Table,TableRow,TableCell,WidthType,BorderStyle}=D;
  const lines=(txt,opts={})=>String(txt).split('\n').map((l,i)=>new TextRun({text:l,break:i?1:0,...opts}));
  const kids=[new Paragraph({heading:HeadingLevel.TITLE,children:[new TextRun(`Ficha kinésica · ${pcode(p)}`)]}),
    new Paragraph({children:[new TextRun({text:[p.pops.map(k=>POPL[k]).join(' · '),p.f.feval?'Evaluación: '+fmtD(p.f.feval):'','Exportada: '+fmtD(today())].filter(Boolean).join('   ·   '),color:'5A6775'})]})];
  for(const b of exportModel(p)){kids.push(new Paragraph({heading:HeadingLevel.HEADING_1,children:[new TextRun(b.t)]}));
    for(const s of b.secs){kids.push(new Paragraph({heading:HeadingLevel.HEADING_2,children:[new TextRun(s.t)]}));
      for(const [l,v] of s.items)kids.push(new Paragraph({spacing:{after:80},children:[...(l?[new TextRun({text:l+': ',bold:true})]:[]),...lines(v)]}))}}
  const cell=(t,bold)=>new TableCell({children:[new Paragraph({children:lines(t||'',{bold:!!bold,size:20})})]});
  const table=(head,rows)=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[new TableRow({tableHeader:true,children:head.map(h=>cell(h,1))}),...rows.map(r=>new TableRow({children:r.map(x=>cell(x))}))]});
  if(o.evo){const ms=evoMeasures(p).filter(x=>x.pts.length>1);if(ms.length){kids.push(new Paragraph({heading:HeadingLevel.HEADING_1,children:[new TextRun('Evolución')]}));
    kids.push(table(['Medida','Inicial','Actual','Cambio','Interpretación'],ms.map(x=>{const st=evoStats(x);return [x.name,`${x.fmt(st.first)} (${fmtD(x.pts[0].d)})`,`${x.fmt(st.last)} (${fmtD(x.pts[x.pts.length-1].d)})`,`${st.sign}${x.fmt(Math.abs(st.diff))}${st.pct!=null?` (${st.sign}${Math.abs(st.pct)} %)`:''}`,st.verdict]})))}}
  if(o.rut&&p.rut.length){kids.push(new Paragraph({heading:HeadingLevel.HEADING_1,children:[new TextRun('Rutina')]}));
    kids.push(table(['Ejercicio','Dosis','Carga','Indicaciones'],p.rut.map(r=>[r.name,r.dose,r.load,[r.freq,r.nota].filter(Boolean).join(' · ')])));if(p.rutInd)kids.push(new Paragraph({spacing:{before:120},children:[new TextRun(p.rutInd)]}))}
  if(o.ses&&p.ses.length){kids.push(new Paragraph({heading:HeadingLevel.HEADING_1,children:[new TextRun('Sesiones')]}));
    kids.push(table(['Nº','Fecha','EVA','Nota','Para la próxima'],[...p.ses].sort(bySesDate).map((s,i)=>[String(i+1)+(s.reeval?' (reev.)':''),fmtD(s.date),s.evaPre!=null||s.evaPost!=null?`${s.evaPre??'–'} → ${s.evaPost??'–'}`:'',[s.tags&&s.tags.join(', '),s.nota,sesExTxt(p,s)].filter(Boolean).join('\n'),s.plan||''])))}
  const doc=new Document({creator:'Healper',title:`Ficha ${pcode(p)}`,styles:{default:{document:{run:{font:'Calibri',size:22}}}},sections:[{children:kids}]});
  return await Packer.toBlob(doc)}

/* ================= REEVALUACIÓN ================= */
const EVA_F=[['evaAct','EVA actual'],['evaRep','EVA en reposo'],['evaActiv','EVA en actividad']];
const LR_F=[['fuerza','Fuerza muscular (MRC)',1],['tono','Tono (Ashworth modificada)',-1]];
const ashN=v=>v===''||v==null?null:v==='1+'?1.5:+v;
const visF=(p,id)=>!!findVis(p,id);
function reevalSheet(){const p=P(),R=S.reeval;if(!p||!R)return;
  const evas=EVA_F.filter(([id])=>visF(p,id));
  const lrs=LR_F.filter(([id])=>visF(p,id)&&lrRows(p,findField(id)).some(r=>r.d||r.i));
  const applied=[...new Set(p.tests.map(t=>t.k))].filter(k=>TESTS[k]);
  const done=k=>p.tests.some(t=>t.k===k&&t.ses===R.sid);
  openSheet(`<h2>Reevaluación · ${fmtD(R.date)}</h2><p class="muted small" style="margin-top:-8px">Volvé a medir lo que quieras comparar. Lo que no midas queda con el valor anterior.</p>
  ${evas.length?`<h3 class="rvh">Dolor</h3>${evas.map(([id,l])=>{const rec=p.tests.find(t=>t.k==='eva:'+id&&t.ses===R.sid);const base=p.f[id];
    return `<div class="f"><span>${l}${base!=null&&base!==''?` <small class="muted">(inicial ${base})</small>`:''}</span><div class="eva-row" data-rvk="${id}">${Array.from({length:11},(_,i)=>`<button type="button" class="ev" data-rv="${id}" data-v="${i}" aria-pressed="${rec&&rec.val===i}">${i}</button>`).join('')}</div></div>`}).join('')}`:''}
  ${applied.length?`<h3 class="rvh">Tests y escalas</h3><div class="rvtests">${applied.map(k=>{const last=recs(p,k).find(t=>t.ses!==R.sid);const now=recs(p,k).find(t=>t.ses===R.sid);
    return `<div class="rvt${now?' done':''}"><div><b>${esc(TESTS[k].name)}</b><span class="small muted">${now?`Hoy: ${esc(now.disp)}`:last?`Anterior: ${esc(last.disp)} (${fmtD(last.date)})`:''}</span></div><button type="button" class="btn small${now?'':' pri'}" data-a="openTest" data-k="${k}">${now?'Repetir':'Medir'}</button></div>`}).join('')}</div>`:''}
  ${lrs.map(([id,l])=>{const f=findField(id),base=lrRows(p,f).filter(r=>r.d||r.i),rec=p.tests.find(t=>t.k==='lr:'+id&&t.ses===R.sid);const cur=rec?rec.rows:base.map(r=>({n:r.n,d:'',i:''}));
    return `<h3 class="rvh">${l}</h3><table class="lr"><thead><tr><th>Músculo</th><th>D</th><th>I</th></tr></thead><tbody>${cur.map((r,i)=>{const b0=base.find(x=>x.n===r.n)||{};
      return `<tr><td>${esc(r.n)}<br><small class="muted">antes D ${b0.d||'–'} · I ${b0.i||'–'}</small></td>${['d','i'].map(c=>`<td><select data-rvlr="${id}" data-r="${i}" data-c="${c}" aria-label="${c==='d'?'Derecho':'Izquierdo'}"><option value="">–</option>${f.scale.map(s=>`<option${s===r[c]?' selected':''}>${s}</option>`).join('')}</select></td>`).join('')}</tr>`}).join('')}</tbody></table>`}).join('')}
  ${!evas.length&&!applied.length&&!lrs.length?'<p class="muted">Todavía no hay mediciones iniciales para comparar. Cargá EVA, fuerza o aplicá tests en la ficha.</p>':''}
  <div class="actions"><button class="btn ghost" data-a="tab" data-t="evolucion">Ver evolución</button><span class="sp"></span><button class="btn pri" data-a="rvDone">Listo</button></div>`,1)}
function rvSet(p,k,patch){const R=S.reeval;let rec=p.tests.find(t=>t.k===k&&t.ses===R.sid);if(!rec){rec={id:uid(),k,date:R.date,ts:Date.now(),ses:R.sid};p.tests.push(rec)}Object.assign(rec,patch);touch(p);return rec}

/* ================= EVOLUCIÓN ================= */
function evoMeasures(p){const out=[];const base=p.f.feval||isoDay(p.created||Date.now());
  for(const [id,l] of EVA_F){if(!visF(p,id))continue;const pts=[];if(p.f[id]!=null&&p.f[id]!=='')pts.push({d:base,v:+p.f[id]});
    p.tests.filter(t=>t.k==='eva:'+id&&t.val!=null).forEach(t=>pts.push({d:t.date,v:t.val,ts:t.ts}));if(pts.length)out.push({key:'eva:'+id,name:l,dir:-1,min:0,max:10,pts,fmt:v=>fmtN(Math.round(v*10)/10)})}
  const sp=[...p.ses].sort(bySesDate).filter(s=>s.evaPre!=null);if(sp.length>1)out.push({key:'ses',name:'EVA al inicio de cada sesión',dir:-1,min:0,max:10,pts:sp.map(s=>({d:s.date,v:s.evaPre})),fmt:v=>fmtN(v)});
  for(const k of Object.keys(TESTS)){const T=TESTS[k],rs=p.tests.filter(t=>t.k===k).sort((a,b)=>a.date.localeCompare(b.date)||a.ts-b.ts);if(!rs.length)continue;
    const fmt=T.kind==='timer'?(v=>T.fmt(v)):(v=>fmtN(Math.round(v*10)/10));
    if(k==='hads')['Ansiedad','Depresión'].forEach(n=>out.push({key:k+n,name:`HADS ${n.toLowerCase()}`,dir:-1,min:0,max:21,pts:rs.map(r=>({d:r.date,v:r.sub[n]})),fmt}));
    else if(T.sides)['D','I'].forEach(sd=>{const pts=rs.map(r=>{const b=r.best||(r.trials&&r.trials[sd]&&r.trials[sd].length?{[sd]:Math.max(...r.trials[sd])}:{});return b[sd]!=null?{d:r.date,v:b[sd]}:null}).filter(Boolean);
      if(pts.length)out.push({key:k+sd,name:`${T.name} ${sd==='D'?'derecho':'izquierdo'}`,dir:T.dir,min:0,pts,fmt})});
    else out.push({key:k,name:T.name,dir:T.dir,min:T.min??0,max:T.max,pts:rs.map(r=>({d:r.date,v:r.val!=null?r.val:r.total})).filter(x=>x.v!=null),fmt})}
  for(const [id,l,dir] of LR_F){const rows0=(p.f[id]||[]).filter(r=>r.d||r.i);if(!rows0.length)continue;const recs2=p.tests.filter(t=>t.k==='lr:'+id).sort((a,b)=>a.date.localeCompare(b.date));
    const num=id==='tono'?ashN:(v=>v===''||v==null?null:+v);
    for(const r of rows0)for(const sd of ['d','i']){const pts=[];if(num(r[sd])!=null)pts.push({d:base,v:num(r[sd])});
      recs2.forEach(rc=>{const x=(rc.rows||[]).find(y=>y.n===r.n);if(x&&num(x[sd])!=null)pts.push({d:rc.date,v:num(x[sd])})});
      if(pts.length)out.push({key:`${id}:${r.n}:${sd}`,name:`${id==='tono'?'Ashworth':'Fuerza'} · ${r.n} ${sd==='d'?'D':'I'}`,dir,min:0,max:id==='tono'?4:5,pts,small:1,fmt:id==='tono'?(v=>v===1.5?'1+':String(v)):(v=>String(v))})}}
  return out}
function evoStats(x){const first=x.pts[0].v,last=x.pts[x.pts.length-1].v,diff=last-first,pct=first?Math.round(diff/first*100):null;
  const better=diff===0?0:Math.sign(diff)===x.dir?1:-1;
  return {first,last,diff,pct,sign:diff>0?'+':diff<0?'−':'',better,verdict:x.pts.length<2?'Falta reevaluar':better>0?'Mejoró':better<0?'Empeoró':'Sin cambios'}}
function evoHTML(p){const ms=evoMeasures(p);const two=ms.filter(x=>x.pts.length>1),one=ms.filter(x=>x.pts.length===1);
  return `<button class="btn pri big" data-a="newRe">+ Nueva reevaluación</button>
  ${two.length?`<div class="evo">${two.filter(x=>!x.small).map(x=>{const st=evoStats(x);
    return `<section class="card ecard"><div class="eh2"><h3>${esc(x.name)}</h3><span class="vd ${st.better>0?'up':st.better<0?'down':''}">${st.verdict}</span></div>
    <div class="estat"><div><small>Inicial</small><b>${esc(x.fmt(st.first))}</b></div><div><small>Actual</small><b>${esc(x.fmt(st.last))}</b></div><div><small>Cambio</small><b>${st.sign}${esc(x.fmt(Math.abs(st.diff)))}${st.pct!=null?` <span class="small">(${st.sign}${Math.abs(st.pct)} %)</span>`:''}</b></div></div>
    <div class="fig sm"><svg data-evo="${esc(x.key)}" role="img" aria-label="Gráfico de ${esc(x.name)}"></svg></div></section>`}).join('')}</div>`:''}
  ${two.some(x=>x.small)?`<section class="card"><h3>Fuerza y tono por músculo</h3><table class="lr evt"><thead><tr><th>Músculo</th><th>Inicial</th><th>Actual</th><th>Cambio</th></tr></thead><tbody>
    ${two.filter(x=>x.small).map(x=>{const st=evoStats(x);return `<tr><td>${esc(x.name)}</td><td>${esc(x.fmt(st.first))}</td><td>${esc(x.fmt(st.last))}</td><td class="${st.better>0?'up':st.better<0?'down':''}">${st.diff?st.sign+esc(x.fmt(Math.abs(st.diff))):'='}</td></tr>`}).join('')}</tbody></table></section>`:''}
  ${one.length?`<section class="card"><h3>Con una sola medición</h3><p class="muted small">Se van a comparar cuando hagas una reevaluación.</p><ul class="onel">${one.map(x=>`<li><span>${esc(x.name)}</span><b>${esc(x.fmt(x.pts[0].v))}</b></li>`).join('')}</ul></section>`:''}
  ${!ms.length?'<p class="muted pad">Todavía no hay mediciones. Completá la EVA, la fuerza o aplicá tests en la ficha, y después hacé una reevaluación desde una sesión.</p>':''}`}
function drawEvo(p){const ms=evoMeasures(p);if(window._evoRO)window._evoRO.disconnect();const ro=new ResizeObserver(es=>es.forEach(e=>drawOne(e.target)));window._evoRO=ro;
  function drawOne(s){const x=ms.find(m=>m.key===s.dataset.evo);if(!x)return;const W=s.clientWidth,H=s.clientHeight;if(!W||!H)return;
    const L=34,R=16,T=16,B=28,n=x.pts.length,vals=x.pts.map(q=>q.v);let lo=x.min??Math.min(...vals),hi=x.max??Math.max(...vals);if(x.max==null)hi=Math.max(...vals)*1.15||1;if(lo===hi)hi=lo+1;
    const X=i=>L+(n===1?(W-L-R)/2:i*(W-L-R)/(n-1)),Y=v=>T+(hi-v)*(H-T-B)/(hi-lo);
    let g=`<line x1="${L}" x2="${W-R}" y1="${Y(lo)}" y2="${Y(lo)}" class="gl"/><line x1="${L}" x2="${W-R}" y1="${Y(hi)}" y2="${Y(hi)}" class="gl"/>
      <text x="${L-6}" y="${Y(hi)+4}" class="ax" text-anchor="end">${esc(x.fmt(hi).replace(/ .*/,''))}</text><text x="${L-6}" y="${Y(lo)+4}" class="ax" text-anchor="end">${esc(x.fmt(lo).replace(/ .*/,''))}</text>`;
    const step=Math.max(1,Math.ceil(n/(W<480?3:6)));
    x.pts.forEach((q,i)=>{if(i%step===0||i===n-1){const [yy,mm,dd]=q.d.split('-');g+=`<text x="${X(i)}" y="${H-8}" class="ax" text-anchor="${i===0&&n>1?'start':i===n-1&&n>1?'end':'middle'}">${+dd}/${+mm}</text>`}});
    g+=`<polyline points="${x.pts.map((q,i)=>X(i)+','+Y(q.v)).join(' ')}" class="ln post"/>`+x.pts.map((q,i)=>`<circle cx="${X(i)}" cy="${Y(q.v)}" r="4.5" class="dt post"/>`).join('');
    const li=n-1;g+=`<text x="${Math.min(X(li),W-R)}" y="${Y(x.pts[li].v)-10}" class="vl" text-anchor="${n>1?'end':'middle'}">${esc(x.fmt(x.pts[li].v))}</text>`;
    s.innerHTML=g}
  document.querySelectorAll('svg[data-evo]').forEach(s=>{ro.observe(s);drawOne(s)})}

/* ================= DETALLE DE EJERCICIOS EN LA SESIÓN ================= */
const detTxt=d=>d?[d.dose,d.load,d.nota].filter(Boolean).join(' · '):'';
function sesExHTML(p){const det=draft.det||{},op=draft._op||[];
  const rows=p.rut.map(r=>{const on=draft.hechos.includes(r.id),d=det[r.id]||{},open=on&&(op.includes(r.id)||!!detTxt(d));
    return `<div class="sx${on?' on':''}"><div class="sxh"><button type="button" class="chip" aria-pressed="${on}" data-h="${esc(r.id)}">${esc(r.name)}</button>${rutTxt(r)?`<span class="small muted">${esc(rutTxt(r))}</span>`:''}<span class="sp"></span>${on&&!open?`<button type="button" class="btn ghost small" data-a="exDet" data-id="${esc(r.id)}">+ detalle</button>`:''}</div>
    ${open?`<div class="sxd"><input data-sd="${esc(r.id)}" data-c="dose" value="${esc(d.dose)}" placeholder="Hecho (${esc(r.dose||'3×10')})" aria-label="Dosis realizada en ${esc(r.name)}"><input data-sd="${esc(r.id)}" data-c="load" value="${esc(d.load)}" placeholder="Carga${r.load?' ('+esc(r.load)+')':''}" aria-label="Carga en ${esc(r.name)}"><input class="full" data-sd="${esc(r.id)}" data-c="nota" value="${esc(d.nota)}" placeholder="Observación: tolerancia, técnica, dolor…" aria-label="Observación de ${esc(r.name)}"></div>`:''}</div>`}).join('');
  const extra=(draft.extra||[]).map((x,i)=>`<div class="sx on"><div class="sxd"><input class="full" data-sx="${i}" data-c="name" value="${esc(x.name)}" placeholder="Ejercicio fuera de la rutina" aria-label="Ejercicio"><input data-sx="${i}" data-c="dose" value="${esc(x.dose)}" placeholder="Dosis" aria-label="Dosis"><input data-sx="${i}" data-c="load" value="${esc(x.load)}" placeholder="Carga" aria-label="Carga"><input class="full" data-sx="${i}" data-c="nota" value="${esc(x.nota)}" placeholder="Observación" aria-label="Observación"></div><button type="button" class="btn ghost small" data-a="exXDel" data-i="${i}">Quitar</button></div>`).join('');
  return rows+extra+`<button type="button" class="btn ghost small" data-a="exXAdd">+ Otro ejercicio</button>`}
function sesExList(p,s){return (s.hechos||[]).map(id=>{const r=p.rut.find(x=>x.id===id);return r?{n:r.name,d:detTxt((s.det||{})[id])}:null}).filter(Boolean)
  .concat((s.extra||[]).filter(x=>x.name).map(x=>({n:x.name,d:detTxt(x)})))}
const sesExTxt=(p,s)=>{const l=sesExList(p,s);return l.length?'Ejercicios: '+l.map(x=>x.d?`${x.n} (${x.d})`:x.n).join(', '):''};
function exLogHTML(r){const p=P();if(!p)return '';const log=[...p.ses].sort(bySesDate).reverse().filter(s=>(s.hechos||[]).includes(r.id)).slice(0,15);
  return log.length?`<div class="f"><span>Registro en sesiones</span><ul class="hl">${log.map(s=>{const d=detTxt((s.det||{})[r.id]);return `<li>${fmtD(s.date)}${d?': '+esc(d):' · sin detalle'}</li>`}).join('')}</ul></div>`:''}

/* ================= FICHA EN BLANCO PARA IMPRIMIR ================= */
const COND={acvTipo:'si es ACV',acvTerr:'si es ACV',trAgudo:'si es ACV',etapa:'si es ACV',hombroH:'si es ACV',etapaM:'lesión medular o TEC',fcir:'si es quirúrgico',dpo:'si es quirúrgico',
  cargaDet:'si es parcial',vmParam:'si tiene soporte',o2L:'si tiene oxígeno',presionDet:'si es media o alta',parestDet:'si hay',brotes:'esclerosis múltiple',fluct:'Parkinson',edema:'si hay edema',clonusDet:'si hay clonus'};
const POPWHEN=new Set(['antecQx','antecFx','fini','tevol']);
function blankFields(fp,s){if(s.pops&&!has(fp,...s.pops))return [];return s.f.filter(f=>f.type!=='battery'&&f.id!=='legacy'&&f.type!=='link'&&(!f.pops||has(fp,...f.pops))&&(!f.when||!POPWHEN.has(f.id)||f.when(fp)))}
function bodyPNG(){return new Promise(res=>{const W=420,H=410;
  const fig=(v,dx)=>`<g transform="translate(${dx},14)"><text x="14" y="18" font-family="Arial" font-size="14" fill="#555">${v==='f'?'D':'I'}</text><text x="186" y="18" font-family="Arial" font-size="14" fill="#555" text-anchor="end">${v==='f'?'I':'D'}</text>${bodyRegions(v).map(r=>r.svg.replace('/>',' fill="#fff" stroke="#888" stroke-width="1.3"/>')).join('')}<text x="100" y="392" font-family="Arial" font-size="13" fill="#555" text-anchor="middle">${v==='f'?'Frente':'Espalda'}</text></g>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${fig('f',0)}${fig('b',215)}</svg>`;
  const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.scale(2,2);g.drawImage(img,0,0);c.toBlob(b=>b?b.arrayBuffer().then(res):res(null),'image/png')};img.onerror=()=>res(null);
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})}
async function blankWord(pops){const D=await loadDocx();const {Document,Packer,Paragraph,TextRun,HeadingLevel,Table,TableRow,TableCell,WidthType,ImageRun}=D;
  const fp={pops,f:{}},LINE='_'.repeat(60),SHORT='_'.repeat(22),BOX='☐ ';
  const P_=(runs,o={})=>new Paragraph({spacing:{after:100},...o,children:runs});
  const L=(t,c)=>new TextRun({text:t+(c?` (${c})`:'')+': ',bold:true});
  const cell=(t,b,w)=>new TableCell({width:w?{size:w,type:WidthType.PERCENTAGE}:undefined,children:[new Paragraph({children:[new TextRun({text:t||' ',bold:!!b,size:20})]})]});
  const grid=(head,rows,n)=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[new TableRow({tableHeader:true,children:head.map(h=>cell(h,1))}),...(rows||Array.from({length:n},()=>head.map(()=>''))).map(r=>new TableRow({height:{value:420,rule:'atLeast'},children:r.map(x=>cell(x))}))]});
  const kids=[new Paragraph({heading:HeadingLevel.TITLE,children:[new TextRun('Ficha kinésica')]}),
    P_([new TextRun({text:pops.map(k=>POPL[k]).join(' · '),color:'5A6775'})]),
    P_([L('Paciente'),new TextRun(SHORT+'   '),L('Fecha'),new TextRun('____/____/________')])];
  const png=pops.length?await bodyPNG():null;
  for(const b of BLOCKS){const secs=b.secs.map(s=>({s,fs:blankFields(fp,s)})).filter(x=>x.fs.length);if(!secs.length)continue;
    kids.push(new Paragraph({heading:HeadingLevel.HEADING_1,children:[new TextRun(b.t)]}));
    for(const {s,fs} of secs){kids.push(new Paragraph({heading:HeadingLevel.HEADING_2,children:[new TextRun(s.t)]}));
      for(const f of fs){const l=lab(f,fp),c=COND[f.id];
        switch(f.type){
        case 'text':case 'calc':case 'age':kids.push(P_([L(l,c),new TextRun(SHORT+SHORT)]));break;
        case 'num':kids.push(P_([L(l,c),new TextRun(`__________ ${f.unit||''}`)]));break;
        case 'date':kids.push(P_([L(l,c),new TextRun('____/____/________')]));break;
        case 'area':kids.push(P_([L(l,c)]),P_([new TextRun(LINE)]),P_([new TextRun(LINE)]));break;
        case 'choice':case 'multi':kids.push(P_([L(l,c),new TextRun(optList(fp,f).map(o=>BOX+o).join('    ')+(f.other?'    '+BOX+'Otro: ________':''))]));break;
        case 'checks':kids.push(P_([L(l,c)]),...optList(fp,f).map(o=>P_([new TextRun(`${BOX}${o}   ${f.detail?f.detail.toLowerCase()+': ':''}________________`)],{indent:{left:360}})));break;
        case 'eva':kids.push(P_([L(l,c),new TextRun(Array.from({length:11},(_,i)=>i).join('    '))]));break;
        case 'glasgow':kids.push(P_([L(l,c),new TextRun('O ____   V ____   M ____   = ____ / 15')]));break;
        case 'body':if(png)kids.push(P_([L(l,c)]),new Paragraph({children:[new ImageRun({data:png,type:'png',transformation:{width:380,height:371}})]}));break;
        case 'lr':kids.push(P_([L(l,c)]),grid([f.fixed?'Reflejo':'Músculo / movimiento','D','I'],f.fixed?f.fixed.map(n=>[n,'','']):null,6),P_([new TextRun({text:'Escala: '+f.scale.join(' · '),size:18,color:'5A6775'})]));break;
        case 'rom':kids.push(P_([L(l,c)]),grid(['Movimiento','D amplitud','D tope','I amplitud','I tope'],null,6),P_([new TextRun({text:`Amplitud: ${AMP.join(' · ')}. Tope: ${TOPE.join(' · ')}.`,size:18,color:'5A6775'})]));break;
        case 'injuries':kids.push(grid(['Tipo','Zona y lado','Cuándo','Tiempo de baja','Tratamiento y evolución'],null,4));break;
        case 'studies':kids.push(grid(['Estudio','Fecha','Hallazgo relevante'],null,4));break;
        case 'objs':kids.push(P_([L('Objetivos generales')]),P_([new TextRun('1. '+LINE)]),P_([new TextRun('2. '+LINE)]),P_([L('Objetivos específicos')]),...[1,2,3,4].map(i=>P_([new TextRun(`${i}. ${LINE}`)])));break;
        case 'test':{const T=TESTS[f.k];kids.push(P_([L(T.name),new TextRun(`__________   ${T.range?'('+T.range+')':T.kind==='timer'?'s':''}`)]));break}
        }}}}
  const doc=new Document({creator:'Healper',title:'Ficha en blanco',styles:{default:{document:{run:{font:'Calibri',size:22}}}},sections:[{properties:{page:{margin:{top:1000,bottom:1000,left:1100,right:1100}}},children:kids}]});
  return await Packer.toBlob(doc)}
function blankSheet(){draft={pops:[],_kind:'blank'};
  openSheet(`<h2>Ficha en blanco</h2><p class="muted" style="margin-top:-8px">Para imprimir y completar en papel. Elegí las poblaciones: la ficha trae solo sus campos.</p>
  <div class="chips">${POPS.map(([k,l])=>`<button type="button" class="chip" data-np="${k}" aria-pressed="false">${esc(l)}</button>`).join('')}</div>
  ${dl?'':'<p class="muted small">La descarga no está disponible en esta vista. Abrí la app desde claude.ai.</p>'}
  <div class="actions"><span class="sp"></span><button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="blankGo"${dl?'':' disabled'}>Descargar Word</button></div>`)}
