/* ================= CATÁLOGO DE LA FICHA ================= */
const POPS=[['dc','Dolor crónico'],['dep','Deportista'],['tra','Traumatológico'],['neu','Neurológico'],['cam','Internado / en cama']];
const POPL=Object.fromEntries(POPS);
const has=(p,...k)=>k.some(x=>(p.pops||[]).includes(x));
const NT=p=>p.f.neuTipo||'';
const pd=s=>{if(!s)return null;const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const daysSince=s=>{const d=pd(s);if(!d)return null;const t=new Date();t.setHours(0,0,0,0);return Math.round((t-d)/864e5)};
function since(s,detail){const n=daysSince(s);if(n==null)return '';if(n<0)return 'Fecha futura';
  if(n<14)return n===1?'1 día':n+' días';
  if(n<60){const w=Math.floor(n/7);return w+' semanas'+(detail?` (${n} días)`:'')}
  if(n<730){const m=Math.floor(n/30.44);return m+' meses'+(detail?` (${Math.floor(n/7)} semanas)`:'')}
  const y=Math.floor(n/365.25),m=Math.floor((n-y*365.25)/30.44);return y+' años'+(m?` y ${m} ${m===1?'mes':'meses'}`:'')}
function ageFrom(s){const d=pd(s);if(!d)return '';const t=new Date();let a=t.getFullYear()-d.getFullYear();if(t.getMonth()<d.getMonth()||(t.getMonth()===d.getMonth()&&t.getDate()<d.getDate()))a--;return a>=0?a+' años':''}
function acvStage(p){const n=daysSince(p.f.fini);if(n==null)return '';if(n<0)return '';
  if(n<7)return 'Aguda (< 7 días)';if(n<90)return 'Subaguda temprana (7 días – 3 meses)';if(n<180)return 'Subaguda tardía (3–6 meses)';return 'Crónica (> 6 meses)'}
const tevolCalc=p=>since(p.f.fini);
const SIDES=['Derecho','Izquierdo','Bilateral'];

/* Tipos: text, area, num, date, choice, multi, checks, eva, calc, age, body, lr, injuries, studies, objs, link, test, glasgow
   Opciones: pops (poblaciones), when(p), o (opciones), half, ph, hint, unit */
const F=(id,l,type,o={})=>Object.assign({id,l,type},o);
const BLOCKS=[
{id:'hc',t:'Historia clínica',sub:'Antes de ver al paciente',secs:[
 {id:'ident',t:'Identificación',f:[
  F('code','Código / iniciales','text',{ph:'Ej.: PAAD-04'}),
  F('hc','Nº de historia clínica','text',{half:1}),
  F('feval','Fecha de evaluación','date',{half:1}),
  F('fnac','Fecha de nacimiento','date',{half:1}),
  F('edad','Edad','age',{half:1}),
  F('sexo','Sexo','choice',{o:['Femenino','Masculino']}),
  F('deriv','Servicio y médico derivante','text',{pops:['tra']})]},
 {id:'dx',t:'Diagnóstico',f:[
  F('neuTipo','Diagnóstico neurológico','choice',{pops:['neu'],o:['ACV','Parkinson','Esclerosis múltiple','Lesión medular','TEC','Otro']}),
  F('dx',p=>has(p,'cam')?'Diagnóstico de ingreso':has(p,'neu')?'Diagnóstico (detalle)':has(p,'tra')?'Diagnóstico de la lesión':'Diagnóstico de derivación','area',{pops:['dc','dep','tra','neu','cam']}),
  F('acvTipo','Tipo de ACV','choice',{pops:['neu'],when:p=>NT(p)==='ACV',o:['Isquémico','Hemorrágico'],half:1}),
  F('acvTerr','Territorio','text',{pops:['neu'],when:p=>NT(p)==='ACV',ph:'Ej.: ACM izquierda',half:1}),
  F('trAgudo','Tratamiento en la etapa aguda','multi',{pops:['neu'],when:p=>NT(p)==='ACV',o:['Trombólisis','Trombectomía','Ninguno']}),
  F('hemi','Hemicuerpo afectado','choice',{pops:['neu'],o:SIDES}),
  F('lado','Lado','choice',{pops:['tra'],o:SIDES}),
  F('fini',p=>has(p,'neu')?'Fecha del evento / diagnóstico':'Fecha de la lesión','date',{pops:['neu','tra'],half:1}),
  F('tevol','Tiempo de evolución','calc',{pops:['neu','tra'],calc:tevolCalc,half:1}),
  F('etapa','Etapa','calc',{pops:['neu'],when:p=>NT(p)==='ACV',calc:acvStage}),
  F('etapaM','Etapa','choice',{pops:['neu'],when:p=>['Lesión medular','TEC'].includes(NT(p)),o:['Aguda','Subaguda','Crónica']})]},
 {id:'tra',t:'Traumatológico',pops:['tra'],f:[
  F('trat','Tratamiento','choice',{o:['Conservador','Quirúrgico']}),
  F('fcir','Fecha de la cirugía','date',{when:p=>p.f.trat==='Quirúrgico',half:1}),
  F('dpo','Tiempo desde la cirugía','calc',{when:p=>p.f.trat==='Quirúrgico',calc:p=>since(p.f.fcir,true),half:1}),
  F('cirujano','Cirujano / equipo tratante','text'),
  F('protocolo','Protocolo indicado','area'),
  F('carga','Restricción de carga','choice',{o:['Sin carga','Carga parcial','A tolerancia','Carga total']}),
  F('cargaDet','Detalle de la carga parcial','text',{when:p=>p.f.carga==='Carga parcial',ph:'Ej.: 30 % del peso hasta la semana 6'}),
  F('romRest','Restricción de rango de movimiento','text',{ph:'Ej.: flexión de rodilla hasta 90° por 4 semanas'}),
  F('inmov','Inmovilización','text',{ph:'Tipo y tiempo: yeso, férula, ortesis…'}),
  F('precau','Precauciones específicas','area'),
  F('fcontrol','Próximo control con traumatología','date')]},
 {id:'camHc',t:'Internación',pops:['cam'],f:[
  F('servicio','Servicio','choice',{o:['Sala','Cuidados intermedios','CTI']}),
  F('fing','Fecha de ingreso','date',{half:1}),
  F('dint','Días de internación','calc',{calc:p=>{const n=daysSince(p.f.fing);return n==null||n<0?'':n+(n===1?' día':' días')},half:1}),
  F('soporte','Soporte ventilatorio','choice',{o:['Ninguno','VNI','VM invasiva']}),
  F('vmParam','Parámetros','text',{when:p=>['VNI','VM invasiva'].includes(p.f.soporte),ph:'Modo, FiO₂, PEEP, PS…'}),
  F('o2','Oxigenoterapia','choice',{o:['Aire ambiente','Cánula nasal','Máscara simple','Máscara con reservorio','Alto flujo']}),
  F('o2L','Flujo / FiO₂','text',{when:p=>p.f.o2&&p.f.o2!=='Aire ambiente',ph:'Ej.: 3 L/min'}),
  F('via','Vía aérea','choice',{o:['Natural','TOT','TQT']}),
  F('disp','Dispositivos','multi',{o:['Vía periférica','Vía central','Línea arterial','SNG','Sonda vesical','Drenaje torácico','Otros drenajes','Diálisis'],other:1})]},
 {id:'antec',t:'Antecedentes',f:[
  F('antec','Antecedentes personales','checks',{o:['HTA','Diabetes','Cardiopatía','Asma / EPOC','Osteoporosis / osteopenia','Artrosis',{v:'Salud mental',pops:['dc']}],detail:'Detalle'}),
  F('antecQx','Antecedentes quirúrgicos','text',{when:p=>!has(p,'dep','tra')}),
  F('antecFx','Fracturas / traumatismos previos','text',{when:p=>!has(p,'dep','tra')}),
  F('antecOtros','Otros antecedentes','area')]},
 {id:'est',t:'Estudios complementarios',f:[F('est','','studies')]},
 {id:'legacy',t:'Notas de la versión anterior',f:[F('legacy','Datos que tenías cargados antes de la ficha nueva','area',{when:p=>!!p.f.legacy})]}
]},
{id:'ent',t:'Entrevista',sub:'Lo que cuenta el paciente',secs:[
 {id:'perfil',t:'Datos personales y contexto',f:[
  F('educ','Nivel educativo','choice',{o:['Primaria','Secundaria','Terciaria','Universitaria']}),
  F('ocup','Ocupación / tarea principal','text'),
  F('lab','Situación laboral','choice',{o:['Activo','Desempleado','Jubilado','Certificación / baja','Pensión','Estudiante']}),
  F('conv','Convivencia','choice',{o:['Solo/a','Pareja','Familia','Institución']}),
  F('barrio','Barrio / localidad','text',{half:1}),
  F('contacto','Contacto de referencia','text',{pops:['dc','dep','tra'],half:1}),
  F('domin',p=>has(p,'neu')?'Dominancia (previa al evento)':'Dominancia','choice',{o:['Diestro','Zurdo','Ambidiestro']})]},
 {id:'motivo',t:'Motivo de consulta',f:[
  F('motivo','Motivo de consulta, con sus palabras','area'),
  F('limit','Principal limitación actual','area',{pops:['dc','dep','tra','cam']}),
  F('expect',p=>has(p,'neu')?'Qué esperan de la fisioterapia (paciente y familia)':'Qué espera de la fisioterapia','area',{hint:'Se muestra también en el cierre como objetivo del paciente.'})]},
 {id:'hea',t:'Historia actual',f:[
  F('fini','Fecha de inicio','date',{pops:['dc','dep'],when:p=>!has(p,'neu','tra'),half:1}),
  F('tevol','Tiempo de evolución','calc',{pops:['dc','dep'],when:p=>!has(p,'neu','tra'),calc:tevolCalc,half:1}),
  F('forma','Forma de inicio','choice',{pops:['dc','dep','tra'],o:['Súbito','Insidioso','Traumático']}),
  F('mecan','Mecanismo lesional','choice',{pops:['dep','tra'],o:['Contacto directo','Contacto indirecto','Sin contacto']}),
  F('mecanDet','Cómo ocurrió / gesto','area',{pops:['dep','tra']}),
  F('contexto','Contexto','choice',{pops:['dep','tra'],o:['Competencia','Entrenamiento','Vida diaria','Trabajo']}),
  F('estres','Evento estresante o contexto emocional al inicio','area',{pops:['dc']}),
  F('evol','Evolución','choice',{pops:['dc','dep','tra'],o:['Mejor','Igual','Peor','Fluctuante']}),
  F('epis','Episodios previos similares','text',{pops:['dep','tra','neu','cam']}),
  F('tratPrev','Tratamientos previos y su resultado','area'),
  F('profs','Profesionales consultados','text',{pops:['dep','tra','neu','cam']})]},
 {id:'les',t:'Lesiones y cirugías previas',pops:['dep','tra'],f:[F('les','','injuries')]},
 {id:'dep',t:'Perfil deportivo',pops:['dep'],f:[
  F('deporte','Deporte(s)','text'),
  F('nivel','Nivel','choice',{o:['Recreativo','Amateur','Competitivo','Profesional']}),
  F('anios','Años de práctica','num',{unit:'años',half:1}),
  F('frec','Frecuencia semanal','num',{unit:'días',half:1}),
  F('vol','Volumen semanal','num',{unit:'horas',half:1}),
  F('temp','Momento de la temporada','choice',{o:['Pretemporada','Competencia','Transición']}),
  F('sesTipo','Tipos de sesión','multi',{o:['Técnica / táctica','Fuerza','Resistencia','Potencia / velocidad','Movilidad']}),
  F('comp','Próxima competencia / fecha objetivo','text',{ph:'Ej.: torneo regional, 15 de marzo'}),
  F('cargaCamb','Cambios recientes de carga','area',{ph:'Volumen, intensidad, frecuencia, superficie, calzado…'}),
  F('gesto','Demandas del gesto','multi',{o:['Saltos','Aterrizajes','Cambios de dirección','Sprints','Lanzamientos','Por encima de la cabeza','Contacto']}),
  F('ladoGesto','Lado dominante en el gesto','choice',{o:['Derecho','Izquierdo','Ambos']}),
  F('otrosDep','Otros deportes','text'),
  F('objDep','Objetivo deportivo','area'),
  F('presion','Presión por volver','choice',{o:['Baja','Media','Alta']}),
  F('presionDet','¿De quién viene?','text',{when:p=>['Media','Alta'].includes(p.f.presion),ph:'Propia, entrenador, club, familia…'}),
  F('recup','Recuperación','text',{ph:'Sueño, descanso entre sesiones'}),
  F('entrenador','Contacto del entrenador / preparador físico','text')]},
 {id:'hab',t:'Hábitos',f:[
  F('toxicos','Hábitos tóxicos','checks',{o:['Tabaco','Alcohol'],detail:'Cantidad / frecuencia'}),
  F('toxOtros','Otros hábitos tóxicos','text'),
  F('af','Actividad física actual','text'),
  F('sueno','Horas de sueño','num',{unit:'h',half:1}),
  F('hidrat','Hidratación','choice',{o:['Adecuada','Escasa'],half:1}),
  F('descansado','¿Se levanta descansado/a?','choice',{pops:['dc'],o:['Sí','A veces','No']}),
  F('alim','Alimentación','text',{pops:['cam']}),
  F('retomar','Actividades que dejó de hacer y quiere retomar','area',{pops:['dc','dep','tra']})]},
 {id:'med',t:'Medicación',f:[
  F('meds','¿Qué medicación toma?','area',{ph:'Lo que el paciente menciona'}),
  F('rescate','Analgesia de rescate','choice',{pops:['dc'],o:['No usa','Ocasional','Frecuente','Diaria']})]},
 {id:'dolor',t:'Dolor',f:[
  F('evaAct','EVA actual','eva'),
  F('evaRep','EVA en reposo','eva',{pops:['dc','dep','tra']}),
  F('evaActiv','EVA en actividad','eva',{pops:['dc','dep','tra','cam']}),
  F('mapa','Mapa corporal','body'),
  F('loc','Localización (detalle)','text'),
  F('tipoD','Tipo de dolor','multi',{o:['Quemante','Punzante','Opresivo','Eléctrico','Sordo','Pulsátil','Calambre']}),
  F('profD','Superficial o profundo','choice',{pops:['dep','tra','neu','cam'],o:['Superficial','Profundo','Ambos']}),
  F('irrad','Irradiación','text'),
  F('aumenta','Qué lo aumenta','area',{half:1}),
  F('alivia','Qué lo alivia','area',{half:1}),
  F('noct','Dolor nocturno','choice',{o:['No','Sí, no lo despierta','Sí, lo despierta']}),
  F('parest','Parestesias / hormigueo / adormecimiento','choice',{o:['No','Sí']}),
  F('parestDet','Dónde y cuándo','text',{when:p=>p.f.parest==='Sí'})]},
 {id:'creen',t:'Creencias sobre el problema',pops:['dc'],f:[
  F('causa','¿Qué cree que causa su dolor?','area'),
  F('msgs','Mensajes alarmantes o contradictorios recibidos','area'),
  F('etiq','Etiquetas diagnósticas que vive como limitantes','text')]},
 {id:'cuest',t:'Cuestionarios',pops:['dc'],f:[F('q_tsk11','','test',{k:'tsk11'}),F('q_pcs','','test',{k:'pcs'}),F('q_hads','','test',{k:'hads'}),F('q_pseq','','test',{k:'pseq'}),F('q_start','','test',{k:'start'})]},
 {id:'neuEnt',t:'Neurológico',pops:['neu'],f:[
  F('brotes','Brotes','text',{when:p=>NT(p)==='Esclerosis múltiple',ph:'Cantidad, último brote, secuelas'}),
  F('fluct','Fluctuaciones ON / OFF','area',{when:p=>NT(p)==='Parkinson',ph:'Horarios de levodopa, momentos OFF, discinesias'}),
  F('degl','Deglución','choice',{o:['Sin dificultad','Disfagia a líquidos','Disfagia a sólidos','Alimentación por sonda']}),
  F('comun','Comunicación','multi',{o:['Sin alteración','Afasia de expresión','Afasia de comprensión','Disartria']}),
  F('vision','Visión / heminegligencia','multi',{o:['Sin alteración','Hemianopsia','Heminegligencia','Diplopía']}),
  F('esfint','Control de esfínteres','choice',{o:['Continente','Incontinencia urinaria','Incontinencia fecal','Sonda vesical']}),
  F('fatiga','Fatiga','choice',{o:['No','Leve','Moderada','Severa']}),
  F('hombroH','Dolor de hombro hemipléjico','choice',{when:p=>NT(p)==='ACV',o:['No','Sí']}),
  F('domicilio','Domicilio','area',{ph:'Escaleras, baño, accesos, adaptaciones'})]}
]},
{id:'ev',t:'Evaluación',sub:'Elegí el sistema por el que querés empezar: podés ir en el orden que te convenga.',nav:'tiles',secs:[
 {id:'sv',t:'Signos vitales',pops:['cam'],f:[
  F('svFc','FC','num',{unit:'lpm',half:1}),F('svPa','PA','text',{ph:'120/80',half:1}),F('svFr','FR','num',{unit:'rpm',half:1}),
  F('svSat','SatO₂','num',{unit:'%',half:1}),F('svT','Temperatura','num',{unit:'°C',half:1})]},
 {id:'obs',t:'Observación',f:[
  F('insp','Inspección','area',{ph:'Alineación, piel, mucosas, cicatrices, acompañante, medidas de contención…'}),
  F('post','Evaluación postural','area'),
  F('braden','Escala de Braden','num',{pops:['cam'],unit:'/ 23',hint:'≤ 9 riesgo muy alto · 10–12 alto · 13–14 moderado · 15–18 riesgo',half:1}),
  F('ulceras','Lesiones por presión','text',{pops:['cam'],ph:'Ubicación y grado',half:1})]},
 {id:'conc',t:'Estado de conciencia',pops:['cam'],f:[
  F('gcs','Glasgow','glasgow'),
  F('rass','RASS','choice',{o:['+4 Combativo','+3 Muy agitado','+2 Agitado','+1 Inquieto','0 Alerta y calmo','−1 Somnoliento','−2 Sedación leve','−3 Sedación moderada','−4 Sedación profunda','−5 No despertable']})]},
 {id:'resp',t:'Respiratorio',pops:['cam'],f:[
  F('patron','Patrón respiratorio','choice',{o:['Diafragmático costal superior','Diafragmático costal inferior','Diafragmático puro','Paradojal']}),
  F('torax','Caja torácica','text',{ph:'Simetría, remodelado, movilidad'}),
  F('accesoria','Tirajes / musculatura accesoria','choice',{o:['No','Sí']}),
  F('ausc','Auscultación por campos','area',{ph:'Murmullo vesicular, simetría y ruidos agregados (crepitantes, sibilancias, roncos, frote) por campo'}),
  F('tos','Tos','choice',{o:['Eficaz','Débil','Ineficaz','Ausente']}),
  F('mmrc','Disnea basal (mMRC)','choice',{o:['0','1','2','3','4'],hint:'0: solo con ejercicio intenso · 4: no sale de casa o se ahoga al vestirse'}),
  F('borg','Disnea en sesión (Borg 0–10)','eva')]},
 {id:'palp',t:'Palpación',f:[
  F('palp','Palpación','area',{ph:'Temperatura, cicatrices, puntos dolorosos, tejidos'}),
  F('godet','Edema (Godet)','choice',{pops:['cam'],o:['Sin edema','+1','+2','+3','+4'],hint:'+1: 2 mm, desaparece rápido · +2: 4 mm, 10–15 s · +3: 6 mm, ~30 s · +4: ≥ 8 mm, > 30 s'}),
  F('edema','Localización del edema','text',{pops:['cam'],when:p=>(p.f.godet&&p.f.godet!=='Sin edema')||!!p.f.edema,ph:'Ej.: maléolos, dorso del pie'})]},
 {id:'tono',t:'Tono y reflejos',pops:['neu'],f:[
  F('tono','Tono (Ashworth modificada)','lr',{scale:['0','1','1+','2','3','4'],ph:'Grupo muscular',sugg:['Flexores de codo','Extensores de codo','Flexores de muñeca','Flexores de dedos','Aductores de cadera','Flexores de rodilla','Extensores de rodilla','Flexores plantares']}),
  F('tardieu','Espasticidad (Tardieu)','text'),
  F('clonus','Clonus','choice',{o:['No','Agotable','Inagotable']}),
  F('clonusDet','Dónde','text',{when:p=>p.f.clonus&&p.f.clonus!=='No'}),
  F('rot','Reflejos osteotendinosos','lr',{scale:['0','+','++','+++','++++'],fixed:['Bicipital','Tricipital','Estilorradial','Patelar','Aquiliano']})]},
 {id:'sens',t:'Sensibilidad',pops:['neu'],f:[
  F('sensSupAlt','Sensibilidad superficial (tacto, dolor, temperatura)','multi',{o:['Conservada','Hipoestesia','Hiperestesia','Anestesia','Disestesia','Parestesia','Alodinia','Analgesia','Termoanestesia']}),
  F('sensSup','Detalle superficial','text',{ph:'Zona y modalidad'}),
  F('sensProfAlt','Sensibilidad profunda: modalidades alteradas','multi',{o:['Conservada','Barestesia','Barognosia','Palestesia','Estereognosia','Grafestesia','Batiestesia']}),
  F('sensProf','Detalle profunda','text',{ph:'Zona y hallazgo'})]},
 {id:'musc',t:'Músculo-articular',f:[
  F('fuerza','Fuerza muscular (MRC 0–5)','lr',{scale:['0','1','2','3','4','5'],ph:'Músculo o movimiento',sugg:['Flexores de hombro','Abductores de hombro','Rotadores externos de hombro','Flexores de codo','Extensores de codo','Extensores de muñeca','Flexores de cadera','Extensores de cadera','Abductores de cadera','Cuádriceps','Isquiotibiales','Tibial anterior','Tríceps sural','Core']}),
  F('rom','Valoración articular (amplitud y tope)','rom',{sugg:['Flexión de hombro','Abducción de hombro','Rotación externa de hombro','Rotación interna de hombro','Flexión de codo','Extensión de codo','Flexión de muñeca','Extensión de muñeca','Flexión de cadera','Extensión de cadera','Abducción de cadera','Rotación interna de cadera','Rotación externa de cadera','Flexión de rodilla','Extensión de rodilla','Dorsiflexión','Flexión plantar','Flexión de columna','Extensión de columna','Rotación cervical','Inclinación cervical']}),
  F('flex','Flexibilidad / acortamientos','area')]},
 {id:'coord',t:'Coordinación',pops:['neu'],f:[
  F('coord','Coordinación','text',{ph:'Índice-nariz, diadococinesia, talón-rodilla'}),
  F('temblor','Temblor / dismetría','text'),
  F('q_sara','','test',{k:'sara'})]},
 {id:'equil',t:'Equilibrio y control postural',f:[
  F('ctrlCef','Control cefálico y de tronco','choice',{pops:['cam'],o:['Sin control','Parcial','Completo']}),
  F('tronco','Control de tronco','text',{pops:['neu']}),
  F('q_tct','','test',{pops:['neu'],k:'tct'}),
  F('equil',p=>has(p,'neu')?'Equilibrio (decúbito, sedestación, bipedestación, reacciones)':'Equilibrio','area'),
  F('q_unip','','test',{pops:['dc','dep','tra','neu'],k:'unip'}),
  F('caida','Riesgo de caída','choice',{pops:['cam'],o:['Bajo','Moderado','Alto']})]},
 {id:'marcha',t:'Marcha',f:[
  F('marcha',p=>has(p,'neu')?'Análisis observacional de la marcha':'Marcha','area',{ph:'Inicio, postura, base de sustentación, patrón del paso, disociación de cinturas, giros'}),
  F('ayudas','Ayudas técnicas','multi',{pops:['dc','dep','tra','neu'],o:['Ninguna','Bastón','Muletas','Andador','Silla de ruedas','Ortesis']}),
  F('q_tug','','test',{pops:['dc','dep','tra','neu'],k:'tug'}),
  F('q_vm4','','test',{pops:['dc','dep','tra','neu'],k:'vm4'})]},
 {id:'func',t:'Evaluación funcional',f:[
  F('func','Valoración funcional','area',{ph:'Movilidad en cama, rascado de Apley, triple flexión, sentadilla, escalón, gesto…'}),
  F('transf','Transferencias','choice',{pops:['cam'],o:['Dependiente','Asistencia máxima','Asistencia moderada','Asistencia mínima','Supervisión','Independiente']}),
  F('q_barthel','','test',{pops:['neu','cam'],k:'barthel'}),
  F('q_lawton','','test',{pops:['neu'],k:'lawton'})]},
 {id:'bat',t:'Batería de tests',bat:1,f:[F('battery','','battery')]}
]},
{id:'cx',t:'Cierre',sub:'Razonamiento clínico y plan',secs:[
 {id:'razon',t:'Razonamiento',f:[
  F('mecDolor','Mecanismo predominante del dolor','choice',{o:['Nociceptivo','Neuropático','Nociplástico','Mixto']}),
  F('amarillas','Banderas amarillas','checks',{pops:['dc'],o:['Catastrofización','Miedo al movimiento / evitación','Creencias negativas sobre el dolor'],detail:'Observación'})]},
 {id:'cierre',t:'Cierre',f:[
  F('dxk','Diagnóstico kinésico','area',{ph:'Deficiencias, limitaciones en la actividad y restricciones en la participación'}),
  F('objs','Objetivos generales y específicos','objs'),
  F('facil','Facilitadores','area',{half:1}),
  F('barreras','Barreras','area',{half:1}),
  F('objPac','Objetivo del paciente, con sus palabras','link',{src:'expect',blk:'ent'}),
  F('plan','Plan y frecuencia de sesiones','area')]}
]}];

/* ================= TESTS Y CUESTIONARIOS ================= */
const rng=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const TESTS={
 tsk11:{kind:'q',group:'Cuestionarios',dir:-1,min:11,max:44,name:'TSK-11',full:'Escala Tampa de kinesiofobia (11 ítems)',n:11,vals:rng(1,4),legend:'1 = muy en desacuerdo · 4 = muy de acuerdo',range:'11–44',
  interp:r=>'Mayor puntaje = más miedo al movimiento.'},
 pcs:{kind:'q',group:'Cuestionarios',dir:-1,min:0,max:52,name:'PCS',full:'Escala de catastrofización ante el dolor (13 ítems)',n:13,vals:rng(0,4),legend:'0 = nada en absoluto · 4 = todo el tiempo',range:'0–52',
  subs:{'Rumiación':[8,9,10,11],'Magnificación':[6,7,13],'Desesperanza':[1,2,3,4,5,12]},
  interp:r=>r.total>=30?'≥ 30: catastrofización clínicamente relevante.':'Por debajo del punto de corte clínico (30).'},
 hads:{kind:'q',group:'Cuestionarios',dir:-1,min:0,max:21,name:'HADS',full:'Escala hospitalaria de ansiedad y depresión (14 ítems)',n:14,vals:rng(0,3),legend:'Tocá el puntaje (0–3) que le corresponde a la respuesta según tu planilla: varios ítems puntúan invertidos.',range:'0–21 por subescala',
  subs:{'Ansiedad':[1,3,5,7,9,11,13],'Depresión':[2,4,6,8,10,12,14]},noTotal:1,
  interp:r=>Object.entries(r.sub).map(([k,v])=>`${k} ${v}: ${v<=7?'normal':v<=10?'dudoso':'probable caso'}`).join(' · ')},
 pseq:{kind:'q',group:'Cuestionarios',dir:1,min:0,max:60,name:'PSEQ',full:'Cuestionario de autoeficacia ante el dolor (10 ítems)',n:10,vals:rng(0,6),legend:'0 = nada seguro · 6 = completamente seguro',range:'0–60',
  interp:r=>'Mayor puntaje = más autoeficacia. Suele usarse 40 como referencia: por debajo se asocia a peor evolución.'},
 start:{kind:'q',group:'Cuestionarios',dir:-1,min:0,max:9,name:'STarT Back',full:'Herramienta de estratificación del riesgo en lumbalgia (9 ítems)',n:9,range:'0–9',
  opts:i=>i<9?[['En desacuerdo',0],['De acuerdo',1]]:[['Nada',0],['Un poco',0],['Moderadamente',0],['Mucho',1],['Muchísimo',1]],
  legend:'Ítems 1–8: de acuerdo / en desacuerdo. Ítem 9: cuánto le molestó el dolor en las últimas 2 semanas.',
  subs:{'Psicosocial':[5,6,7,8,9]},
  interp:r=>{const t=r.total,ps=r.sub['Psicosocial'];return t<=3?'Riesgo bajo':ps>=4?'Riesgo alto (psicosocial ≥ 4)':'Riesgo medio'}},
 tct:{kind:'q',group:'Neurológicos',dir:1,min:0,max:100,name:'TCT',full:'Trunk Control Test (control de tronco)',n:4,vals:[0,12,25],range:'0–100',
  items:['Rolar hacia el lado afectado','Rolar hacia el lado sano','Pasar de acostado a sentado','Sedestación en borde de camilla 30 s, pies sin apoyo'],
  legend:'0 = no puede · 12 = lo hace con ayuda o compensación · 25 = lo hace normalmente',
  interp:r=>'Mayor puntaje = mejor control de tronco.'},
 tug:{kind:'timer',group:'Equilibrio y marcha',dir:-1,unit:'s',name:'TUG',full:'Timed Up and Go',trials:3,
  proto:'Sentado en silla con apoyabrazos y la espalda apoyada. A la señal se levanta, camina 3 m a ritmo habitual, gira, vuelve y se sienta. Se cronometra desde la señal hasta que apoya la espalda. Puede usar su ayuda técnica habitual.',
  result:r=>r.mean, fmt:v=>v.toFixed(1).replace('.',',')+' s',
  interp:v=>v>=13.5?'≥ 13,5 s: riesgo de caídas aumentado (Shumway-Cook, 2000).':v>=12?'≥ 12 s: riesgo de caídas según STEADI (CDC).':'< 12 s: dentro de lo esperado.'},
 vm4:{kind:'timer',group:'Equilibrio y marcha',dir:1,unit:'m/s',name:'Velocidad de marcha',full:'Velocidad de marcha en 4 m',trials:2,dist:4,
  proto:'Camina a ritmo habitual una distancia marcada. Idealmente se deja 1 m antes y después para acelerar y frenar, y se cronometra solo el tramo central. Se usa el promedio de los intentos.',
  result:r=>r.dist/r.mean, fmt:v=>v.toFixed(2).replace('.',',')+' m/s',
  interp:(v,p)=>has(p,'neu')?(v<0.4?'< 0,4 m/s: marcha domiciliaria (Perry, 1995).':v<=0.8?'0,4–0,8 m/s: marcha comunitaria limitada (Perry, 1995).':'> 0,8 m/s: marcha comunitaria (Perry, 1995).')
    :(v<0.8?'< 0,8 m/s: se asocia a mayor riesgo de eventos adversos y fragilidad.':v<1?'0,8–1 m/s: zona intermedia.':'≥ 1 m/s: velocidad funcional.')},
 unip:{kind:'timer',group:'Equilibrio y marcha',dir:1,unit:'s',name:'Apoyo unipodal',full:'Apoyo unipodal con ojos abiertos',trials:3,sides:1,cap:30,
  proto:'Brazos cruzados o en la cintura, mirada al frente. Levanta un pie sin apoyarlo en la otra pierna. Se corta cuando apoya el pie, se agarra o mueve el pie de apoyo, o a los 30 s. Se registra el mejor intento de cada lado.',
  result:r=>Math.min(r.best.D??Infinity,r.best.I??Infinity), fmt:v=>v.toFixed(1).replace('.',',')+' s',
  interp:v=>v<5?'< 5 s en algún lado: riesgo de caídas (Vellas, 1997).':'≥ 5 s en ambos lados.'}
};


const ITEM=(t,o)=>({t,o});
Object.assign(TESTS,{
 barthel:{kind:'q',group:'Funcionalidad',dir:1,min:0,max:100,name:'Barthel',full:'Índice de Barthel (actividades básicas de la vida diaria)',range:'0–100',
  legend:'Marcá cómo realiza hoy cada actividad.',
  defs:[ITEM('Comer',[['10 · Independiente',10],['5 · Necesita ayuda (cortar, untar)',5],['0 · Dependiente',0]]),
   ITEM('Bañarse',[['5 · Independiente',5],['0 · Dependiente',0]]),
   ITEM('Vestirse',[['10 · Independiente',10],['5 · Necesita ayuda',5],['0 · Dependiente',0]]),
   ITEM('Arreglarse (aseo personal)',[['5 · Independiente',5],['0 · Dependiente',0]]),
   ITEM('Deposiciones',[['10 · Continente',10],['5 · Accidente ocasional',5],['0 · Incontinente',0]]),
   ITEM('Micción',[['10 · Continente',10],['5 · Accidente ocasional',5],['0 · Incontinente',0]]),
   ITEM('Uso del retrete',[['10 · Independiente',10],['5 · Necesita ayuda',5],['0 · Dependiente',0]]),
   ITEM('Traslado sillón – cama',[['15 · Independiente',15],['10 · Mínima ayuda',10],['5 · Gran ayuda, se mantiene sentado',5],['0 · Dependiente',0]]),
   ITEM('Deambulación',[['15 · Independiente 50 m',15],['10 · Con ayuda 50 m',10],['5 · Independiente en silla de ruedas',5],['0 · Dependiente',0]]),
   ITEM('Subir y bajar escaleras',[['10 · Independiente',10],['5 · Necesita ayuda',5],['0 · Dependiente',0]])],
  interp:r=>{const t=r.total;return t===100?'Independiente.':t>=91?'Dependencia escasa (91–99).':t>=61?'Dependencia moderada (61–90).':t>=21?'Dependencia severa (21–60).':'Dependencia total (0–20).'}},
 lawton:{kind:'q',group:'Funcionalidad',dir:1,min:0,max:8,name:'Lawton y Brody',full:'Actividades instrumentales de la vida diaria',range:'0–8',
  legend:'Cada actividad puntúa 1 o 0 según el nivel. Mayor puntaje = más independencia.',
  defs:[ITEM('Uso del teléfono',[['Lo usa por iniciativa propia',1],['Marca unos pocos números conocidos',1],['Contesta pero no marca',1],['No lo usa',0]]),
   ITEM('Compras',[['Las hace solo/a',1],['Solo compras pequeñas',0],['Necesita compañía',0],['No puede',0]]),
   ITEM('Preparación de comidas',[['Planifica, prepara y sirve solo/a',1],['Prepara si le dan los ingredientes',0],['Calienta o sirve, sin dieta adecuada',0],['Necesita que se las preparen',0]]),
   ITEM('Cuidado de la casa',[['Solo/a o con ayuda ocasional',1],['Tareas livianas',1],['Tareas livianas sin limpieza adecuada',1],['Necesita ayuda en todas',1],['No participa',0]]),
   ITEM('Lavado de ropa',[['Lava toda su ropa',1],['Solo prendas pequeñas',1],['Lo hace otra persona',0]]),
   ITEM('Transporte',[['Viaja solo/a o maneja',1],['Solo taxi, no otro transporte',1],['Transporte público acompañado/a',1],['Taxi o auto acompañado/a',0],['No viaja',0]]),
   ITEM('Medicación',[['Toma la dosis correcta a horario',1],['Solo si se la preparan',0],['No es capaz',0]]),
   ITEM('Manejo del dinero',[['Lo maneja solo/a',1],['Compras diarias, ayuda en el banco',1],['No es capaz',0]])],
  interp:r=>`${r.total} de 8 actividades instrumentales realizadas de forma independiente.`},
 sara:{kind:'q',group:'Neurológicos',dir:-1,min:0,max:40,name:'SARA',full:'Escala para la evaluación y clasificación de la ataxia',range:'0–40',
  legend:'Ítems 5 a 8 se puntúan en cada lado y se usa el promedio. 0 = sin ataxia.',
  defs:[ITEM('Marcha',rng(0,8)),ITEM('Postura (bipedestación)',rng(0,6)),ITEM('Sedestación',rng(0,4)),ITEM('Trastorno del habla',rng(0,6)),
   Object.assign(ITEM('Persecución del dedo',rng(0,4)),{bi:1}),Object.assign(ITEM('Prueba nariz-dedo',rng(0,4)),{bi:1}),
   Object.assign(ITEM('Movimientos alternos rápidos de la mano',rng(0,4)),{bi:1}),Object.assign(ITEM('Deslizamiento talón-espinilla',rng(0,4)),{bi:1})],
  interp:r=>'Mayor puntaje = más ataxia (0–40).'}
});
const TGROUPS=['Cuestionarios','Funcionalidad','Neurológicos','Equilibrio y marcha'];

/* ================= MAPA CORPORAL ================= */
/* [código, etiqueta frente, etiqueta espalda, forma (lado izquierdo de la pantalla), central?] */
const BODY=[
 ['cab','Cabeza','Cabeza (posterior)','e',100,34,22,26,1],
 ['cue','Cuello (anterior)','Cervical','r',91,58,18,16,1],
 ['tor','Tórax','Dorsal','r',76,76,48,54,1],
 ['abd','Abdomen','Lumbar','r',78,132,44,42,1],
 ['hom','Hombro','Hombro (posterior)','c',64,86,13],
 ['brz','Brazo','Brazo (posterior)','r',46,100,16,48],
 ['cod','Codo','Codo (posterior)','c',54,156,8],
 ['ant','Antebrazo','Antebrazo (posterior)','r',41,166,15,44],
 ['man','Mano / muñeca','Dorso de mano / muñeca','e',47,224,9,13],
 ['cad','Cadera / ingle','Glúteo','r',78,176,21,25],
 ['mus','Muslo (anterior)','Muslo (posterior)','r',78,203,21,68],
 ['rod','Rodilla','Hueco poplíteo','c',88,282,10],
 ['pie','Pierna (anterior)','Pantorrilla','r',80,294,17,62],
 ['tob','Tobillo / pie','Talón / tobillo','e',88,369,11,9]
];
