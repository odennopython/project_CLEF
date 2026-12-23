from scarp import *
from PIL import Image,ImageDraw
import sys
def app(t,q): t.pad(q['x'],q['z'],q.get('r',max(q['rect'])*.95+3 if 'rect' in q else 12),q['y'],q.get('e'),q.get('rect'),q.get('a',0.))
def room_pad(r,e=2.2): return dict(x=r['x'],z=r['z'],a=r['a'],rect=[r['hw'],r['hl']],y=r['y'],e=e)
def dem(t,fn='dem.png',box=(-720,800,-140,740),sc=1.5,over=None):
    a,b,c,d=box; H=t.h[(c-Z0)//2:(d-Z0)//2,(a-X0)//2:(b-X0)//2]; gz,gx=np.gradient(H,2); s=np.hypot(gx,gz); sh=np.clip(.62-gx*.3+gz*.22,.12,1.2); C=np.stack([sh*175]*3,-1)
    lv=np.clip((H+2)/165,0,1)[...,None]; C=C*(1-lv*.25)+np.array([90,70,20])*lv*.25
    m=s>1.25; C[m]=C[m]*.45+np.array([170,40,30])*.55; C[H<2.75]=C[H<2.75]*.5+np.array([20,70,150])*.5
    im=Image.fromarray(np.clip(C,0,255).astype(np.uint8)).resize((int((b-a)*sc),int((d-c)*sc)),Image.BILINEAR); D=ImageDraw.Draw(im); P=lambda X,Z:((X-a)*sc,(Z-c)*sc)
    if over: over(D,P,sc)
    im.save(fn); return im
def quad(x,z,a,w,l): c,s=math.cos(a),math.sin(a); return [(x+u*c+v*s,z-u*s+v*c) for u,v in((-w,-l),(w,-l),(w,l),(-w,l))]
COL=dict(shio=(120,190,255),some=(120,120,255),tsuchi=(255,170,80),kuyo=(200,200,200),ichi=(255,230,90),toki=(150,255,150),naien=(255,150,220))
def ov(D,P,sc):
    for e in E:
        D.line([P(*q) for q in e['P']],fill=(255,255,255),width=2)
        for f in e['fl']: X,Z,a=pos(e,f+4.5); D.polygon([P(*q) for q in quad(X,Z,a,2.7,4.5)],fill=(255,255,120))
    for r in ROOM.values(): D.polygon([P(*q) for q in quad(r['x'],r['z'],r['a'],r['hw'],r['hl'])],outline=COL[r['D']],width=2); D.text(P(r['x']-10,r['z']-5),r['id']+' %.0f'%r['y'],fill=(255,255,255))
if __name__=='__main__':
    t=T(); sc=scarps(t); print('崖',len(sc))
    for q in sc: app(t,q)
    for e in E:
        for q in pads_edge(e): app(t,q)
    for r in sorted(ROOM.values(),key=lambda r:-r['y']): app(t,room_pad(r))
    np.save('t1.npy',t.h); dem(t,over=ov)
