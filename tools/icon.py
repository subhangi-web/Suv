# builds the site icon: favicon.ico (16, 32, 48), icon.svg, icon-180.png (phone home screen)
from playwright.sync_api import sync_playwright as P
from PIL import Image
import io,base64
out='./'
S='M6 6H26V10H12V14H26V18H24V22H26V26H6V22H20V18H6V14H8V10H6Z'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><!-- S for Subhangi: three floor slabs joined by two columns --><path fill="#07331f" d="M4 0H28L32 4V28L28 32H4L0 28V4Z"/><path fill="#b9e284" d="{S}"/></svg>'''
open(out+'icon.svg','w').write(svg+'\n')
full=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="1 1 30 30"><path fill="#07331f" d="M0 0H32V32H0Z"/><path fill="#b9e284" d="{S}"/></svg>'
u=lambda s:'data:image/svg+xml;base64,'+base64.b64encode(s.encode()).decode()
with P() as p:
    b=p.chromium.launch(args=['--no-proxy-server'])
    def r(s,z):
        g=b.new_page(viewport={'width':z,'height':z});g.set_content(f'<body style="margin:0;background:transparent"><img src="{u(s)}" width={z} height={z} style="display:block">');g.wait_for_timeout(60);im=Image.open(io.BytesIO(g.screenshot(omit_background=True)));im.load();g.close();return im.convert('RGBA')
    a,c,d=r(svg,16),r(svg,32),r(svg,48);d.save(out+'favicon.ico',sizes=[(16,16),(32,32),(48,48)],append_images=[a,c]);r(full,180).convert('RGB').save(out+'icon-180.png')
