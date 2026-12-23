"""尾根道の門：両脇の足（芯から 1〜7m）の下が崖で、宙に出ていた。足の下へ石の壁を継ぎ、下ほど大きく、根もとは岩で山へつなぐ。二度回さない（印 v='mon_ashi'）"""
import json,math,os,sys
C=os.path.abspath(os.path.dirname(__file__)+'/../../..'); import numpy as np
h=np.load(C+'/build/world_tsugi.npz')['h']
def H(x,z):
    u,v=(x+2560)/2,(z+2560)/2; i,j=int(u),int(v); f,g=u-i,v-j; return float((h[j,i]*(1-f)+h[j,i+1]*f)*(1-g)+(h[j+1,i]*(1-f)+h[j+1,i+1]*f)*g)
P=C+'/design/regions/oto.json'; J=json.load(open(P)); o=[]
for s in J['sites']:
    y0=H(s['x'],s['z']); add=[]
    if any(b.get('v')=='mon_ashi' for b in s['build']): continue
    for b in s['build']:
        if b['m'] not in('gate','citygate') or b.get('s',1)<.5: continue
        a,k=b.get('a',0),b.get('s',1); x,z=s['x']+b['x'],s['z']+b['z']; y=y0+b['y'] if b.get('y') is not None else H(x,z); W=lambda u,v:(x+(u*math.cos(a)+v*math.sin(a))*k,z+(-u*math.sin(a)+v*math.cos(a))*k); w=1 if b['m']=='gate' else 1.2
        for q in(-1,1):
            lo=min(H(*W(q*u*w,v)) for u in(3,5,6.8) for v in(-1.8,0,1.8)); d=y-lo
            if d<2.2: continue
            t=y-.15; n=0; sc=1.
            while t>lo and n<4:      # 上から下へ。一枚 10m（頭は欠けているので 1.2m 重ねる）
                X,Z=W(q*4.4*w,0); add.append(dict(m='wall',x=round(X-s['x'],2),z=round(Z-s['z'],2),a=round(a+(math.pi if (n+(q>0))%2 else 0),3),s=round(sc,2),y=round(t-9.6*sc-y0,2),v='mon_ashi')); t-=8.6*sc; sc*=1.16; n+=1
            for r,(u,v,m,e) in enumerate(((7.4,1.6,'boulder_d',2.4),(5.6,-2.6,'boulder_a',2.),(3.2,2.8,'boulder_c',1.8))):
                X,Z=W(q*u*w,v); g=H(X,Z)
                if g<y-1.5: add.append(dict(m=m,x=round(X-s['x'],2),z=round(Z-s['z'],2),a=round(a+r*1.9+q,3),s=e,y=round(g-.5-y0,2),v='mon_ashi'))
            o.append((s['id'],b['m'],round(x),round(z),'右' if q>0 else '左',round(d,1),n))
    s['build']+=add
if '--write' in sys.argv: json.dump(J,open(P+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(P+'.t',P)
print(len(o)); [print(q) for q in o]
