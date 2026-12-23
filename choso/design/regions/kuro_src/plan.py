import json,math,numpy as np
from PIL import Image,ImageDraw,ImageFont
from view import shade,ctr
KIT=json.load(open('/home/user/project_CLEF/choso/design/kit.json'))['modules']
ENV=dict(wall=[6.1,1.3],wallb=[6.1,1.3],tower=[10,10],gate=[13,3],house=[6.6,5.4],pier=[2,2],stub=[2.5,1.5],arch=[5,1.5],archb=[5,1.5],shrine=[2.5,2.5],grave=[1,1],rock1=[2.4,2.4],rock2=[3,3],rock3=[1.4,1.4],stack=[8,8],cliff=[14,6],wreck=[6,12],hulk=[4,12],tree=[3,3],sword=[.3,1],axe=[.3,1],spear=[.3,2],anchor=[2,1])
try: F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',13)
except Exception: F=ImageFont.load_default()
def plan(sim,s,R,out,sc=6,others=()):
    ox,oz=sim.ox,sim.oz; x0,z0=s['x']-R,s['z']-R; n=int(2*R*sc); g=(np.arange(n)+.5)/sc; X,Z=np.meshgrid(x0+g,z0+g); h=sim.at(np.c_[X.ravel(),Z.ravel()]).reshape(n,n)
    q=np.zeros((n,n,3)); gz,gx=np.gradient(h,1/sc); G=np.hypot(gx,gz); lo=h.min(); t=(h-lo)/max(1,h.max()-lo); q[...]=np.stack([.45+.4*t,.42+.38*t,.38+.35*t],-1); q[h<2.75]=q[h<2.75]*.5+np.array([.1,.3,.4])*.5; q[h<-.55]*=.5; q[G>1.25]=[.25,.08,.08]; k=np.floor(h/1.0); e=np.zeros_like(k,bool); e[:,1:]|=k[:,1:]!=k[:,:-1]; e[1:]|=k[1:]!=k[:-1]; q[e]*=.8
    p=sim.path[np.clip(((Z-oz)/2).astype(int),0,sim.path.shape[0]-1),np.clip(((X-ox)/2).astype(int),0,sim.path.shape[1]-1)][...,None]; q=q*(1-.5*p)+np.array([.95,.85,.4])*.5*p
    im=Image.fromarray((np.clip(q,0,1)*255).astype('u1')); D=ImageDraw.Draw(im); P=lambda x,z:((x-x0)*sc,(z-z0)*sc)
    def box(x,z,a,w,l,**k): c,si=math.cos(a),math.sin(a); D.polygon([P(x+u*c+v*si,z-u*si+v*c) for u,v in((-w,-l),(w,-l),(w,l),(-w,l))],**k)
    for t in [s,*others]:
        for b in t['build']:
            m=b['m']; k=KIT.get(m); sz=[k['size'][0],k['size'][2]] if k else ENV.get(m,[2,2]); sc_=b.get('s',1); x,z=t['x']+b['x'],t['z']+b['z']; tall=m in('wall','wallb','citywall','cityhouse_a','foundry','house','cliff','cliff_a','butt_tower','chimney','ice_wall')
            col={'low':(255,120,60),'high':(90,170,255)}.get(b.get('tide'),(30,30,40) if tall else (110,80,150)); box(x,z,b['a'],sz[0]*sc_/2,sz[1]*sc_/2,outline=col,fill=(60,60,70) if m in('wall','wallb','citywall') else None)
            for p in (k or {}).get('plat') or []:
                c,si=math.cos(b['a']),math.sin(b['a']); px,pz=p['x']*sc_,p['z']*sc_; box(x+px*c+pz*si,z-px*si+pz*c,b['a']+p.get('a',0),p['w']*sc_,p['l']*sc_,outline=(255,255,120))
        a=t.get('arena'); 
        if a: box(t['x']+a['x'],t['z']+a['z'],0,a['w'],a['l'],outline=(255,40,40))
        for f in t['foes']: u,v=P(t['x']+f['x'],t['z']+f['z']); r=5 if f['k'].startswith('boss') else 3; D.ellipse([u-r,v-r,u+r,v+r],fill={'low':(255,140,60),'high':(80,160,255)}.get(f.get('tide'),(255,40,40)))
        for i in t['items']: u,v=P(t['x']+i['x'],t['z']+i['z']); D.rectangle([u-3,v-3,u+3,v+3],fill=(90,255,120))
        for i in t['gates']: box(t['x']+i['x'],t['z']+i['z'],i['a'],i['w']/2+.3,.5,fill=(255,0,255))
        if t.get('bell'): u,v=P(t['x']+t['bell']['x'],t['z']+t['bell']['z']); D.ellipse([u-6,v-6,u+6,v+6],outline=(255,230,60),width=3)
        for q_ in t.get('spaces',[]): D.text(P(t['x']+q_['x'],t['z']+q_['z']),q_['name'],fill=(255,255,255),font=F,stroke_width=2,stroke_fill=(0,0,0))
    for g_ in range(-int(R)//20*20,int(R)+1,20): D.text(P(s['x']+g_,z0+.5),str(g_),fill=(255,255,0)); D.text(P(x0+.3,s['z']+g_),str(g_),fill=(255,255,0))
    im.save(out)
