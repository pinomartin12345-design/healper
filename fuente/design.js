/* ================= DISEÑO "ARCO": piezas visuales ================= */
const NEG_TAGS=new Set(['Dolor aumentó','No hizo tareas','Inasistencia']);
const POS_TAGS=new Set(['Buena tolerancia','Dolor disminuyó','Progresé carga','Hizo tareas en casa']);
const tagCls=t=>NEG_TAGS.has(t)?' neg':POS_TAGS.has(t)?' pos':'';
const icon=(d,c='currentColor',w=18)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

/* --- silueta con zonas marcadas --- */
function silhouette(p,w){const sel=new Set(Array.isArray(p.f.mapa)?p.f.mapa:[]);const nf=[...sel].filter(x=>x[0]==='f').length,nb=[...sel].filter(x=>x[0]==='b').length;
  const v=nf>nb?'f':'b';const regs=bodyRegions(v);const zones=regs.filter(r=>sel.has(r.id)).map(r=>r.label);
  const svg=regs.map(r=>{const on=sel.has(r.id);return r.svg.replace('/>',` fill="${on?'#ff7fa3':'#16292d'}" stroke="${on?'#ff7fa3':'#2b4a50'}" stroke-width="1.4"/>`)}).join('');
  return `<svg viewBox="0 0 200 392" width="${w}" role="img" aria-label="${esc(zones.length?(v==='f'?'Frente':'Espalda')+': '+zones.join(', '):'Sin zonas de dolor marcadas')}">${svg}</svg>`}
const painZones=p=>(Array.isArray(p.f.mapa)?p.f.mapa:[]).map(id=>REG[id]).filter(Boolean);

/* --- ilustración anatómica según la región --- */
function regionKey(p){const m=Array.isArray(p.f.mapa)?p.f.mapa:[];const n={lumbar:0,rodilla:0,hombro:0,cervical:0};
  for(const id of m){const c=id.split('-')[1];
    if(['abd','tor','cad'].includes(c))n.lumbar++;else if(['rod','mus','pie','tob'].includes(c))n.rodilla++;
    else if(['hom','brz','cod','ant','man'].includes(c))n.hombro++;else if(['cue','cab'].includes(c))n.cervical++}
  const best=Object.entries(n).sort((a,b)=>b[1]-a[1])[0];if(best[1])return best[0];
  const dx=((p.f.dx||'')+' '+(p.f.motivo||'')).toLowerCase();
  if(/lumb|column|ciát|cadera/.test(dx))return 'lumbar';if(/rodill|lca|menisc|tobill|pierna/.test(dx))return 'rodilla';
  if(/hombr|manguito|codo|muñec/.test(dx))return 'hombro';if(/cervic|cuello/.test(dx))return 'cervical';
  if(has(p,'neu'))return 'neuro';if(has(p,'cam'))return 'cama';return 'columna'}
const ART={
 lumbar:(()=>{let v='';[[20,46],[64,50],[108,54],[152,58],[196,60]].forEach(([y,w],n)=>{v+=`<rect x="${150-w/2}" y="${y}" width="${w}" height="30" rx="10"/><path d="M${150-w/2} ${y+12}h-${22+n*2}M${150+w/2} ${y+12}h${22+n*2}"/>`});
   return v+'<path d="M118 240Q150 232 182 240L170 300Q150 318 130 300Z"/><path d="M118 248Q70 226 40 250Q30 290 70 310Q100 318 126 296"/><path d="M182 248Q230 226 260 250Q270 290 230 310Q200 318 174 296"/>'})(),
 rodilla:'<path d="M128 0L131 98Q112 128 136 146Q160 160 186 146Q204 128 182 100L176 0"/><path d="M140 118Q158 128 178 116"/><ellipse cx="206" cy="122" rx="11" ry="21" transform="rotate(-12 206 122)"/><path d="M134 166Q158 156 190 162L184 182L180 320"/><path d="M134 166L142 184L146 320"/><path d="M120 184Q112 190 118 198L122 320"/>',
 hombro:'<path d="M14 74C64 60 108 82 150 68C170 62 186 64 198 72"/><path d="M198 72C216 66 234 72 240 88"/><circle cx="214" cy="114" r="30"/><path d="M188 132C194 184 196 254 194 330M238 130C234 184 232 254 232 330"/><path d="M182 88L122 98L152 256C172 206 184 154 186 122"/><path d="M182 96C176 104 168 108 158 106"/>',
 cervical:(()=>{let v='<path d="M84 84C84 34 116 10 156 10C200 10 226 42 222 88C220 112 206 126 188 130L128 132C100 128 84 110 84 84Z"/><path d="M128 132C124 112 136 104 150 104"/>';for(let k=0;k<7;k++){const y=146+k*26,w=38+k*3,x=150+Math.sin(k/6*Math.PI)*-8;v+=`<rect x="${(x-w/2).toFixed(1)}" y="${y}" width="${w}" height="19" rx="7"/><path d="M${(x-w/2).toFixed(1)} ${y+9}h-14M${(x+w/2).toFixed(1)} ${y+9}h14"/>`}return v+'<path d="M40 330C80 318 116 322 150 330C184 322 220 318 260 330"/>'})(),
 neuro:'<path d="M60 170C40 120 70 60 140 50C200 40 260 70 268 130C274 170 250 200 216 206C200 230 170 236 150 222C120 228 80 214 60 170Z"/><path d="M100 90C120 110 108 130 128 150M150 62C140 90 160 110 150 138C144 158 160 172 176 180M200 70C190 100 214 116 206 146M238 104C220 124 244 140 232 166M96 162C130 150 170 160 204 170"/><path d="M198 206C214 238 252 234 262 202M208 216C222 228 242 226 254 212"/><path d="M174 222C178 252 174 284 168 330M196 224C198 254 194 286 190 330"/>',
 cama:'<rect x="40" y="200" width="232" height="22" rx="6"/><path d="M40 146V286M272 176V286M40 250H272"/><circle cx="62" cy="298" r="10"/><circle cx="250" cy="298" r="10"/><ellipse cx="82" cy="188" rx="30" ry="11"/><circle cx="88" cy="168" r="16"/><path d="M106 184C150 176 204 178 256 188"/><path d="M122 164H224M122 164V200M224 164V200M156 164V200M190 164V200"/><path d="M290 40V286M278 286H300"/><rect x="278" y="46" width="24" height="40" rx="7"/><path d="M290 86C284 130 250 160 236 182"/>',
 columna:(()=>{let v='';const n=17;for(let k=0;k<n;k++){const t=k/(n-1),y=26+t*250,x=150+16*Math.sin(t*2.4*Math.PI),dx=16*2.4*Math.PI*Math.cos(t*2.4*Math.PI)/250,a=Math.atan(dx)*-57.3,w=22+t*20,h=10+t*5;
   v+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})"><rect x="${(-w/2).toFixed(1)}" y="${(-h/2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h/2.4).toFixed(1)}"/><path d="M${(w/2).toFixed(1)} 0h${(8+t*8).toFixed(1)}"/></g>`}
   return v+'<path d="M126 290Q150 284 174 290L164 326Q150 336 136 326Z"/><path d="M126 296Q86 280 62 300Q54 322 70 330M174 296Q214 280 238 300Q246 322 230 330"/>'})()};
function regionArt(p){const k=regionKey(p);return `<svg class="art" width="300" height="330" viewBox="0 0 300 330" aria-hidden="true"><g fill="none" stroke="#24575d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ART[k]||ART.cuerpo}</g></svg>`}

/* --- avance de la ficha --- */
function fichaPct(p){let n=0,t=0;for(const b of BLOCKS){const c=blockCount(p,b);n+=c.n;t+=c.t}return t?Math.round(100*n/t):0}
const arcSmall=(pct,w=54)=>{const L=Math.PI*26;return `<svg width="${w}" height="${Math.round(w*38/64)}" viewBox="0 0 64 38" role="img" aria-label="Ficha completa al ${pct} %"><path d="M6 34a26 26 0 0 1 52 0" fill="none" stroke="#1b3034" stroke-width="7" stroke-linecap="round"/><path d="M6 34a26 26 0 0 1 52 0" fill="none" stroke="#2dd4bf" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(L*pct/100).toFixed(1)} 200"/></svg>`};

/* --- cabecera del paciente --- */
function painTrend(p){const ss=[...p.ses].sort(bySesDate).filter(s=>s.evaPre!=null);
  if(ss.length>=2){const a=ss[0].evaPre,b=ss[ss.length-1].evaPre,ys=ss.slice(-6);
    return `<div class="stat"><small>Dolor al inicio de sesión</small><div style="display:flex;align-items:center;gap:8px"><b>${a} → ${b}</b><svg width="44" height="20" viewBox="0 0 44 20" aria-hidden="true"><polyline points="${ys.map((s,i)=>`${(2+i*40/Math.max(1,ys.length-1)).toFixed(1)},${(18-16*(s.evaPre/10)).toFixed(1)}`).join(' ')}" fill="none" stroke="#ff7fa3" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>`}
  if(p.f.evaAct!=null&&p.f.evaAct!=='')return `<div class="stat"><small>EVA actual</small><b>${esc(p.f.evaAct)}<span style="font-size:13px;color:var(--mut)"> / 10</span></b></div>`;
  return ''}
function pBandHTML(p){const zones=painZones(p),pct=fichaPct(p);
  const meta=[p.f.fnac?ageFrom(p.f.fnac):p.f.edad?p.f.edad+' años':'',p.f.dx,p.f.ocup].filter(Boolean).map(esc).join(' · ');
  const tipo=Array.isArray(p.f.tipoD)&&p.f.tipoD.length?esc(p.f.tipoD.join(', ').toLowerCase()):'',irr=p.f.irrad?'irradia: '+esc(p.f.irrad):'';
  const pain=zones.length?'Duele: '+[`<b>${esc(zones.join(', '))}</b>`,tipo,irr].filter(Boolean).join(' · '):(tipo||irr)?'Dolor '+[tipo,irr].filter(Boolean).join(' · '):'';
  return `<section class="pband" aria-label="Paciente">${regionArt(p)}
    <div class="pb-fig">${silhouette(p,84)}</div>
    <div class="pb-body"><div class="pb-main"><div class="pb-top"><span class="pb-code">${esc(pcode(p))}</span>${p.alta?`<span class="ptag altag">De alta · ${fmtD(p.alta)}</span>`:''}${p.pops.map(k=>`<span class="ptag p-${k}">${esc(POPL[k])}</span>`).join('')}<button class="btn ghost small" data-a="editPops">${p.pops.length?'Cambiar población':'Elegir población'}</button><button class="btn ghost small pmore" data-a="pMenu" aria-label="Más opciones del paciente" title="Más opciones">⋯</button></div>
      ${meta?`<div class="pb-meta" title="${meta}">${meta}</div>`:''}<div class="pb-pain">${pain||'Sin zonas de dolor marcadas (Entrevista → Dolor)'}</div></div>
    <div class="pb-stats">${painTrend(p)}<div class="stat" style="display:flex;align-items:center;gap:10px">${arcSmall(pct)}<div><b style="font-size:16px">${pct} %</b><small>de la ficha</small></div></div>
      <div class="pb-act"><button class="btn pri small" data-a="quickS">+ Sesión</button><button class="btn small" data-a="expOpen">Exportar</button></div></div></div></section>`}

/* --- barra lateral: recientes --- */
function recentsHTML(){if(inFit())return fitRecentsHTML();const list=CLIN().filter(p=>!p.alta).sort((a,b)=>b.updated-a.updated).slice(0,4);if(!list.length)return '';
  const L=2*Math.PI*19;
  return '<span class="rl">Recientes</span>'+list.map(p=>{const on=S.view==='patient'&&S.pid===p.id,pct=fichaPct(p),ini=(()=>{const sg=pcode(p).split(/[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]+/).filter(Boolean);let s=sg[0]||'?';if(s.length<2&&sg[1])s+=sg[1];return s.slice(0,3).toUpperCase()})();
    return `<button class="av${on?' on':''}" data-a="openP" data-id="${esc(p.id)}" title="${esc(pcode(p))}" aria-label="Abrir ${esc(pcode(p))}"><svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" fill="none" stroke="#1b3034" stroke-width="3"/><circle cx="23" cy="23" r="19" fill="none" stroke="${on?'#2dd4bf':'#4f7a80'}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(L*pct/100).toFixed(1)} 200" transform="rotate(-90 23 23)"/></svg><span>${esc(ini)}</span></button>`}).join('')}

/* --- columna derecha --- */
function nextReeval(p){const re=[...p.ses].filter(s=>s.reeval).sort(bySesDate).pop();const base=re?re.date:(p.f.feval||([...p.ses].sort(bySesDate)[0]||{}).date);if(!base)return null;
  const d=pd(base);d.setDate(d.getDate()+28);return isoDay(d)}
const evoCol=b=>b>0?'#7eeadb':b<0?'#ff9fbc':'#8fa9ad';
function sideHTML(p){const last=[...p.ses].sort(bySesDate).pop(),nr=nextReeval(p);
  const goal=(()=>{for(const o of p.objs){const s=o.spec.find(x=>x.status==='prog')||o.spec.find(x=>x.status==='pend');if(s)return s.text;if(o.status!=='ok')return o.text}return null})();
  const rems=[];
  if(last&&last.plan)rems.push(`<div class="rem">${icon('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>','#f5c76b')}<div><b>Para hoy</b><span>${esc(last.plan)}</span></div></div>`);
  if(nr&&!p.alta){const late=nr<today();rems.push(`<div class="rem">${icon('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>','#f5c76b')}<div><b>${late?'Reevaluación pendiente':'Próxima reevaluación'}</b><span>${late?'Sugerida desde el ':'Sugerida para el '}${fmtD(nr)}</span></div></div>`)}
  if(goal)rems.push(`<div class="rem">${icon('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>','#2dd4bf')}<div><b>Objetivo en curso</b><span>${esc(goal)}</span></div></div>`);
  const ms=evoMeasures(p).filter(x=>x.pts.length>1&&!x.small).slice(0,5);
  const spark=x=>{const v=x.pts.slice(-6).map(q=>q.v),lo=Math.min(...v),hi=Math.max(...v),r=hi-lo||1;return `<svg width="58" height="20" viewBox="0 0 58 20" aria-hidden="true"><polyline points="${v.map((y,i)=>`${(2+i*54/Math.max(1,v.length-1)).toFixed(1)},${(18-16*(y-lo)/r).toFixed(1)}`).join(' ')}" fill="none" stroke="${evoCol(evoStats(x).better)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
  return `${rems.length?`<h3>Recordatorios</h3><div class="sbox">${rems.join('')}</div>`:''}
  <h3>${icon('<path d="M3 20h18"/><path d="M5 15l4-5 4 3 6-8"/>','#2dd4bf')}Evolución</h3>
  <div class="sbox" style="gap:0">${ms.length?ms.map(x=>{const st=evoStats(x);return `<div class="erow"><span>${esc(x.name)}</span>${spark(x)}<b style="color:${evoCol(st.better)}">${esc(x.fmt(st.first))} → ${esc(x.fmt(st.last))}</b></div>`}).join(''):'<span class="small muted">Aparece cuando hay al menos dos mediciones: reevaluaciones o EVA de las sesiones.</span>'}
    <button class="btn ghost small" data-a="tab" data-t="evolucion" style="margin-top:8px;align-self:flex-start">Ver evolución completa</button></div>
  <div class="cloudln${V.on?'':' off'}">${icon('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>','currentColor',14)}${cloudLine()}</div>`}

/* --- línea del tratamiento --- */
function timelineHTML(p){const ss=[...p.ses].sort(bySesDate);if(!ss.length)return '';const show=ss.slice(-12),n=show.length;
  const W=matchMedia('(max-width:760px)').matches?400:800,x0=24,x1=W-24,ym=58,yc=-6,xm=W/2;
  const B=t=>[(1-t)**2*x0+2*(1-t)*t*xm+t*t*x1,(1-t)**2*ym+2*(1-t)*t*yc+t*t*ym];
  const step=W<800?0.11:0.08,t0=0.04,t1=n>1?Math.min(0.92,t0+step*(n-1)):t0,lblEvery=W<800?(n>5?Math.ceil(n/4):1):(n>7?Math.ceil(n/6):1);
  let dots='';show.forEach((s,i)=>{const t=n>1?t0+(t1-t0)*i/(n-1):t0,[x,y]=B(t),last=i===n-1,X=x.toFixed(1),Y=y.toFixed(1);
    if(s.reeval)dots+=`<rect x="${(x-6).toFixed(1)}" y="${(y-6).toFixed(1)}" width="12" height="12" rx="2" transform="rotate(45 ${X} ${Y})" fill="#f5c76b"/>`;
    else if(last)dots+=`<circle cx="${X}" cy="${Y}" r="11" fill="none" stroke="#2dd4bf" stroke-width="2" opacity=".5"/><circle cx="${X}" cy="${Y}" r="6.5" fill="#2dd4bf"/>`;
    else dots+=`<circle cx="${X}" cy="${Y}" r="5.5" fill="#7eeadb"/>`;
    if(i===0||last||(i%lblEvery===0&&n-1-i>=lblEvery)){const d=+s.date.slice(8),m=+s.date.slice(5,7);dots+=`<text x="${X}" y="${(y+25).toFixed(1)}" text-anchor="middle" font-size="12" fill="${last?'#e6f1f2':'#8fa9ad'}" font-weight="${last?700:500}" font-family="Plus Jakarta Sans,sans-serif">${d}/${m}</text>`}});
  const wk=Math.floor((daysSince(ss[0].date)||0)/7)+1,nre=ss.filter(s=>s.reeval).length,P=`M${x0} ${ym}Q${xm} ${yc} ${x1} ${ym}`;
  let len=0;{let [px,py]=B(0);for(let k=1;k<=40;k++){const [qx,qy]=B(t1*k/40);len+=Math.hypot(qx-px,qy-py);px=qx;py=qy}}
  return `<section class="tline" aria-label="Línea del tratamiento"><div class="th"><b>Tratamiento</b><span>Semana ${wk} · ${ss.length} ${ss.length===1?'sesión':'sesiones'}${nre?` · <span style="color:#f5c76b">◆</span> ${nre} ${nre===1?'reevaluación':'reevaluaciones'}`:''}</span></div>
    <svg width="100%" height="${W<800?86:92}" viewBox="0 0 ${W} 92" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="${P}" fill="none" stroke="#1b3034" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><path d="${P}" fill="none" stroke="#2b4a50" stroke-width="3" stroke-linecap="round" stroke-dasharray="${len.toFixed(0)} 4000"/>${dots}</svg></section>`}
/* --- diales de EVA --- */
const DIAL={R:118,cx:150,cy:136,r2:92};
function dialHTML(k,label,val){const {R,cx,cy,r2}=DIAL;let b='';
  for(let i=0;i<=10;i++){const th=Math.PI-i*Math.PI/10,x=cx+R*Math.cos(th)-17,y=cy-R*Math.sin(th)-17;
    b+=`<button type="button" class="ev" data-v="${i}" aria-pressed="${val===i}" aria-label="${label} ${i}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${i}</button>`}
  const L=Math.PI*r2;
  return `<div class="dialbox"><div class="eva-row dial" data-k="${k}" role="group" aria-label="${label}">
    <svg width="300" height="160" viewBox="0 0 300 160" aria-hidden="true"><path d="M${cx-r2} ${cy}a${r2} ${r2} 0 0 1 ${2*r2} 0" fill="none" stroke="#16292d" stroke-width="10" stroke-linecap="round"/><path class="dfill" d="M${cx-r2} ${cy}a${r2} ${r2} 0 0 1 ${2*r2} 0" fill="none" stroke="#ff7fa3" stroke-width="10" stroke-linecap="round" stroke-dasharray="${val==null?0:(L*val/10).toFixed(1)} 999"/></svg>
    ${b}<div class="dial-c"><b>${val==null?'–':val}</b><span>${label}</span></div><span class="dial-l">Sin dolor</span><span class="dial-r">Máximo dolor</span></div></div>`}
function deltaHTML(a,b){if(a==null||b==null)return `<div class="delta none" id="sDelta"><b>–</b><span>cambio en<br>la sesión</span></div>`;
  const d=b-a;return `<div class="delta${d>0?' up':d===0?' none':''}" id="sDelta" role="status">${icon(d>0?'<path d="M12 20V5M6 11l6-6 6 6"/>':d<0?'<path d="M12 4v15M6 13l6 6 6-6"/>':'<path d="M5 12h14"/>',d>0?'#ff9fbc':d<0?'#7eeadb':'#8fa9ad',22)}<b>${d>0?'+':d<0?'−':''}${Math.abs(d)}</b><span>en la<br>sesión</span></div>`}
function refreshDial(row){const k=row.dataset.k,v=draft[k],L=Math.PI*DIAL.r2;row.querySelector('.dfill').setAttribute('stroke-dasharray',`${v==null?0:(L*v/10).toFixed(1)} 999`);row.querySelector('.dial-c b').textContent=v==null?'–':v;
  const d=$('#sDelta');if(d){d.outerHTML=deltaHTML(draft.evaPre,draft.evaPost)}}
