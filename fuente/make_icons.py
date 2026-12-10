import sys;import os;H=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(os.path.dirname(H),'icons');sys.path.insert(0,H)
from logo_paths import TD,PD
from playwright.sync_api import sync_playwright
G='<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a3742"/><stop offset="1" stop-color="#10202a"/></linearGradient></defs>'
glyph=f'<path d="{TD}" fill="#2dd4bf" fill-rule="evenodd"/><path d="{PD}" fill="#ff7fa3" fill-rule="evenodd"/>'
def tile(n):return f'<svg xmlns="http://www.w3.org/2000/svg" width="{n}" height="{n}" viewBox="0 0 1020 1020">{G}<rect width="1020" height="1020" rx="210" fill="url(#g)"/>{glyph}</svg>'
def full(n,s):o=1020*(1-s)/2;return f'<svg xmlns="http://www.w3.org/2000/svg" width="{n}" height="{n}" viewBox="0 0 1020 1020">{G}<rect width="1020" height="1020" fill="url(#g)"/><g transform="translate({o:.1f} {o:.1f}) scale({s})">{glyph}</g></svg>'
out={'icon-192.png':tile(192),'icon-512.png':tile(512),'favicon-32.png':tile(32),'icon-maskable-512.png':full(512,.78),'apple-touch-icon.png':full(180,.9)}
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page()
  for name,svg in out.items():
    pg.set_content(f'<html><body style="margin:0;background:transparent">{svg}</body></html>');pg.locator('svg').screenshot(path=os.path.join(OUT,name),omit_background=True)
open(os.path.join(H,'logo.svg'),'w').write(tile(1020))
print('ok')
