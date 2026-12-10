/* ================= CIFRADO Y PIEZAS COMUNES DE LA NUBE ================= */
const te=new TextEncoder(),td=new TextDecoder();
function b64(buf){const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function ub64(str){const bin=atob(str);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u}
const cryptoOk=()=>!!(window.crypto&&crypto.subtle&&crypto.getRandomValues);
async function deriveKey(pass,salt,iter){const base=await crypto.subtle.importKey('raw',te.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function encBytes(key,bytes){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);return {iv:b64(iv),ct:b64(ct)}}
async function decBytes(key,o){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(o.iv)},key,ub64(o.ct)))}
const encJSON=(key,obj)=>encBytes(key,te.encode(JSON.stringify(obj)));
const decJSON=async(key,o)=>JSON.parse(td.decode(await decBytes(key,o)));
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
function loadData(d){DATA={v:2,patients:(d.patients||[]).map(migrate),qtext:obj(d.qtext),qfiles:obj(d.qfiles),del:obj(d.del),su:d.su||0}}
function allFileIds(){const ids=[];DATA.patients.forEach(p=>ids.push(...fileIds(p)));Object.values(DATA.qfiles||{}).forEach(f=>f&&f.id&&ids.push(f.id));return ids}
async function saveUpq(){try{await req('kv','readwrite',s=>s.put(V.upq,'upq'))}catch(e){}}
function refreshAfterRemote(){const a=document.activeElement;
  if(!$('#sheet').hidden||(a&&a.closest&&a.closest('#view')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))){V.pending=true;return}
  if(S.view==='patient'&&!P())S.view='home';rerender()}
document.addEventListener('focusout',()=>{if(V.pending)setTimeout(()=>{const a=document.activeElement;if(V.pending&&$('#sheet').hidden&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))){V.pending=false;if(S.view==='patient'&&!P())S.view='home';rerender()}},400)});
async function remember(key,yes){try{if(yes)await req('kv','readwrite',s=>s.put(key,'vkey'));else await req('kv','readwrite',s=>s.delete('vkey'))}catch(e){}}
const LOCK_SVG='<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
