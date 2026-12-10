"""Arma Healper desde estas piezas.
  python3 build.py        -> escribe ../index.html, ../manifest.webmanifest y ../sw.js (la app publicada en GitHub Pages)
  python3 build.py claude -> además arma la versión para Claude (nube de Claude en vez de Google Drive) en ./dist-claude/index.html
Los íconos se regeneran con: python3 make_icons.py (necesita playwright)."""
import os,sys,shutil
H=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(H)
rd=lambda f:open(os.path.join(H,f),encoding='utf-8').read()
sh=rd('shell.html');css=rd('app.css')
common=['catalog.js','app.js','features.js','design.js','crypto.js']
def bundle(parts):return sh.replace('/*CSS*/',css).replace('/*JS*/','\n'.join(rd(p) for p in parts))
cid=rd('client_id.txt').strip() if os.path.exists(os.path.join(H,'client_id.txt')) else ''
head=f"""<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0b1417">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Healper">
<script>window.HEALPER_CLIENT_ID={cid!r};</script>
"""
web=bundle(common+['drive.js','webboot.js','boot.js']).replace('</title>','</title>\n'+head,1)
open(os.path.join(R,'index.html'),'w',encoding='utf-8').write(web)
for f in ('manifest.webmanifest','sw.js'):shutil.copy(os.path.join(H,f),os.path.join(R,f))
print('web',len(web))
if 'claude' in sys.argv[1:]:
  os.makedirs(os.path.join(H,'dist-claude'),exist_ok=True)
  open(os.path.join(H,'dist-claude','index.html'),'w',encoding='utf-8').write(bundle(common+['cloud.js','boot.js']));print('claude ok')
