from sim import dem,quad; from terr import *; from kit import MOD; import json,math
from PIL import ImageDraw
J=json.load(open(R+'design/regions/oto.json')); t=T(); t.h=np.load('t_final.npy')
FT={}
def ft(m):
    if m not in FT:
        c=MOD[m][1]; FT[m]=(max([abs(q['x'])+q.get('r',q.get('w',0)) for q in c] or [.6]),max([abs(q['z'])+q.get('r',q.get('l',0)) for q in c] or [.6]))
    return FT[m]
COLR=dict(stairs=(255,255,120),bridge=(255,200,0),citygate=(255,120,60),citywall=(255,150,90),gate=(255,60,200),belfry=(255,230,150),tree=(90,170,80),pine_dead=(90,140,90),lantern_post=(255,210,90),torch=(255,170,60),campfire=(255,140,40),grave=(190,190,230),coffin=(190,190,230),boat=(170,120,80))
EN={'cityhouse_a','cityhouse_c','house','sunken_hall','foundry','lighthouse','tent','reedhut'}
def ov(D,P,sc):
    for p in J['paths']: D.line([P(*q) for q in wob(p['p'])],fill=(205,180,130),width=max(2,int(p['w']*sc*.8)))
    for v in J.get('scatter',[]): X,Z=P(v[1],v[2]); r=max(1,MOD[v[0]][0][0]/2*v[4]*sc*.6); D.ellipse([X-r,Z-r*.5,X+r,Z+r*.5],fill=(120,130,110))
    for s in J['sites']:
        for b in s['build']:
            w,l=ft(b['m']); k=b.get('s',1); D.polygon([P(*q) for q in quad(s['x']+b['x'],s['z']+b['z'],b['a'],max(w*k,.5),max(l*k,.5))],fill=COLR.get(b['m'],(240,228,205) if b['m'] in EN else (200,190,175)),outline=(25,25,25))
        for m in s.get('mech',[]):
            D.polygon([P(*q) for q in quad(s['x']+m['x'],s['z']+m['z'],m['a'],m['w'],m['l'])],outline=(80,220,255),fill=(80,255,255) if m['type']=='lift' else None)
        if 'arena' in s: a=s['arena']; D.rectangle([*P(s['x']+a['x']-a['w'],s['z']+a['z']-a['l']),*P(s['x']+a['x']+a['w'],s['z']+a['z']+a['l'])],outline=(255,60,60),width=2)
        for f in s['foes']: X,Z=P(s['x']+f['x'],s['z']+f['z']); r=5 if f['k'].startswith('boss') else 2; D.ellipse([X-r,Z-r,X+r,Z+r],fill=(255,60,60) if f.get('tide')!='high' else (90,120,255))
        if 'bell' in s: X,Z=P(s['x']+s['bell']['x'],s['z']+s['bell']['z']); D.ellipse([X-5,Z-5,X+5,Z+5],outline=(255,240,80),width=3)
        if sc>1.6: D.text(P(s['x']-12,s['z']-3),s['id'][4:],fill=(255,255,0))
for fn,b,sc in(('d_all.png',(-1000,960,-700,960),1.0),('d_s.png',(-330,190,520,900),3.2),('d_n.png',(-420,220,-640,-150),2.7),('d_t4.png',(-420,260,150,520),2.6),('d_e.png',(380,860,-340,240),2.9)): dem(t,fn,b,sc,ov)
