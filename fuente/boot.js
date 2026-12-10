/* ================= ARRANQUE ================= */
(async()=>{idb=await openDB();
  if(idb){try{const d=await req('kv','readonly',s=>s.get('data'));
      if(d&&d.enc){V.localEnc=d;let key=null;try{key=await req('kv','readonly',s=>s.get('vkey'))}catch(e){}
        if(key&&cryptoOk()){try{loadData(await decJSON(key,d.enc));V.key=key;V.salt=ub64(d.salt);V.iter=d.iter||V.iter;V.on=true;V.localEnc=null}catch(e){}}
        if(!V.key)S.view='lock'}
      else if(d&&Array.isArray(d.patients)){loadData(d);if(d.v!==2)writeNow()}}catch(e){}
    try{V.upq=(await req('kv','readonly',s=>s.get('upq')))||[]}catch(e){}
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}}
  render();if(!idb)toast('Este navegador no deja guardar: hacé respaldos');
  cloudConnect()})();
try{if(window.claude&&claude.use)claude.use('downloads').then(d=>{dl=d;if(S.view==='backup')render()}).catch(()=>{})}catch(e){}
