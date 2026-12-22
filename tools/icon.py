# Builds the site icon: icon.svg (browser tab), favicon.ico (16, 32, 48) and icon-180.png (phone home screen). Run from the site folder.
# The mark is an S that is also a column bending in an earthquake. The straight lines are its bending moment: largest at
# both ends, zero at the dot. The ring and small dot are an atom's orbit. Small sizes leave out the lines and the orbit.
from math import cos,sin,pi,radians,hypot
PINE,DEEP,MID,FAN,EDGE,LIME,MINT='#07331f','#1b5237','#2f6848','#3c7a4f','#6fae55','#b9e284','#f4ffe6'
f=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
def curve(n,size,lean=184,turn=250,p=.4):
    x=y=0;up=[(0,0,radians(lean),0)]
    for i in range(1,n+1):
        h=radians(lean-turn*((i-.5)/n)**(1+p));x+=cos(h);y+=sin(h);up.append((x,y,radians(lean-turn*(i/n)**(1+p)),(i/n)**p))
    c=[(-x,-y,h,-m) for x,y,h,m in up[:0:-1]]+up;k=size/2/max(max(abs(q[0]),abs(q[1])) for q in c)
    return [(16+x*k,16-y*k,h,m) for x,y,h,m in c]
def off(q,d):  # a point moved to the outside of the bend
    x,y,h,m=q;s=1 if m>=0 else -1;return x+cos(h+pi/2)*d*s,y-sin(h+pi/2)*d*s
D=lambda P:'M'+'L'.join(f'{f(x)} {f(y)}' for x,y in P)
def small(size=21,fan=5.6,w=3.9):
    c=curve(30,size);n=len(c)//2;o=''
    for h in(c[:n+1],c[n:]):o+=D([q[:2] for q in h]+[off(q,fan*abs(q[3])) for q in h][::-1])+'Z'
    return f'<path fill="{FAN}" d="{o}"/><path fill="none" stroke="{LIME}" stroke-width="{f(w)}" d="{D([q[:2] for q in c])}"/><circle cx="16" cy="16" r="2.7" fill="{PINE}"/><circle cx="16" cy="16" r="1.75" fill="{MINT}"/>'
def full(size=19.6,fan=5.4,w=3,rays=46,orbit=14.1,at=36):
    c=curve(69,size);n=len(c)//2;fill=edge=ray=''
    for h in(c[:n+1],c[n:]):
        E=[off(q,fan*abs(q[3])) for q in h];fill+=D([q[:2] for q in h]+E[::-1])+'Z';edge+=D([off(q,fan*abs(q[3])) for q in h if fan*abs(q[3])>w/2])
    for i in range(rays+1):
        q=c[round(i*(len(c)-1)/rays)];d=fan*abs(q[3])
        if d>w/2+.45:ray+=D([off(q,-w/2 if i in(0,rays) else 0),off(q,d)])
    ex,ey=16+orbit*cos(radians(at)),16-orbit*sin(radians(at))
    return (f'<circle cx="16" cy="16" r="{orbit}" fill="none" stroke="{MID}" stroke-width=".45"/><path fill="{DEEP}" d="{fill}"/><path fill="none" stroke="{EDGE}" stroke-width=".4" d="{edge}"/><path fill="none" stroke="{LIME}" stroke-width=".42" d="{ray}"/>'
      f'<path fill="none" stroke="{LIME}" stroke-width="{w}" d="{D([q[:2] for q in c])}"/><circle cx="16" cy="16" r="2.35" fill="{PINE}"/><circle cx="16" cy="16" r="1.5" fill="{MINT}"/><circle cx="{f(ex)}" cy="{f(ey)}" r="1.8" fill="{PINE}"/><circle cx="{f(ex)}" cy="{f(ey)}" r="1.2" fill="{MINT}"/>')
disc=f'<circle cx="16" cy="16" r="16" fill="{PINE}"/>'
wrap=lambda body,box='0 0 32 32':f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">{body}</svg>'
if __name__=='__main__':
    import io,base64
    from PIL import Image
    from playwright.sync_api import sync_playwright
    open('icon.svg','w').write(wrap(f'<style>.big{{display:none}}@media(min-width:44px){{.big{{display:block}}.tab{{display:none}}}}</style>{disc}<g class="tab">{small()}</g><g class="big">{full()}</g>')+'\n')
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-proxy-server'])
        def shot(svg,z):
            g=b.new_page(viewport={'width':z,'height':z});g.set_content(f'<body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,{base64.b64encode(svg.encode()).decode()}" width={z} height={z} style="display:block">');g.wait_for_timeout(80)
            i=Image.open(io.BytesIO(g.screenshot(omit_background=True))).convert('RGBA');g.close();return i
        a,c,d=shot(wrap(disc+small()),16),shot(wrap(disc+small()),32),shot(wrap(disc+full()),48);d.save('favicon.ico',sizes=[(16,16),(32,32),(48,48)],append_images=[a,c])
        shot(wrap(f'<path fill="{PINE}" d="M-9-9H41V41H-9Z"/>{full()}','-2 -2 36 36'),180).convert('RGB').save('icon-180.png')
