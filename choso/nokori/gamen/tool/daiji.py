# 題字：Shippori Mincho B1（OFL 1.1）の輪郭から、塩に食われた字を作る。輪郭を細かく割り、法線へ揺らし、ところどころ欠き、粒をこぼす
import sys,json,numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
F=TTFont('font_dl/shippori/files/shippori-mincho-b1-japanese-%s-normal.woff2'%(sys.argv[2] if len(sys.argv)>2 else '600')); gs=F.getGlyphSet(); cm=F.getBestCmap(); U=F['head'].unitsPerEm
f=lambda v:('%d'%round(v))
def rings(ch):
    p=DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(p); R=[]; c=[]
    for op,a in p.value:
        if op=='moveTo': c=[np.array(a[0],float)]
        elif op=='lineTo': c.append(('l',np.array(a[0],float)))
        elif op=='curveTo': c.append(('c',*[np.array(q,float) for q in a]))
        elif op=='qCurveTo':
            pts=[np.array(q,float) for q in a]
            for i in range(len(pts)-1): c.append(('q',pts[i],pts[i+1] if i==len(pts)-2 else (pts[i]+pts[i+1])/2))
        elif op in('closePath','endPath'): R.append(c)
    return R
def flat(c,step):
    o=[c[0]]; p=c[0]
    for s in c[1:]+[('l',c[0])]:
        e=s[-1]; L=max(np.linalg.norm(e-p),1e-6); n=max(1,int(np.ceil(L/step)))
        for t in np.linspace(0,1,n+1)[1:]:
            o.append(p+(e-p)*t if s[0]=='l' else (1-t)**2*p+2*t*(1-t)*s[1]+t*t*e if s[0]=='q' else (1-t)**3*p+3*t*(1-t)**2*s[1]+3*t*t*(1-t)*s[2]+t**3*e)
        p=e
    return np.array(o[:-1])
def inside(p,RR):   # 非零の巻き数で、字の中か
    w=0
    for P in RR:
        Q=np.roll(P,-1,0); up=(P[:,1]<=p[1])&(Q[:,1]>p[1]); dn=(P[:,1]>p[1])&(Q[:,1]<=p[1]); z=(Q[:,0]-P[:,0])*(p[1]-P[:,1])-(p[0]-P[:,0])*(Q[:,1]-P[:,1]); w+=(up&(z>0)).sum()-(dn&(z<0)).sum()
    return w!=0
def shio(text,W=1.12,step=.013,seed=5,amp=.0011):
    r=np.random.default_rng(seed); K=1000/U; out=[]; grains=[]; x0=0
    from numpy import sin
    ph=r.uniform(0,6.28,8); fld=lambda P:(sin(P[:,0]*.031+ph[0])*sin(P[:,1]*.027+ph[1])+sin(P[:,0]*.013+P[:,1]*.017+ph[2]))/2
    for ch in text:
        RR=[flat(c,step*U)*K for c in rings(ch)]
        for q in RR: q[:,1]=880-q[:,1]
        for c in RR:
            P=c.copy(); n=len(P); d=np.roll(P,-1,0)-np.roll(P,1,0); d/=np.linalg.norm(d,axis=1)[:,None]+1e-9; N=np.stack([d[:,1],-d[:,0]],1); m=n//3; N=-N if inside(P[m]+N[m]*4,RR) else N; P=P+[x0,0]   # N は字の外へ向く
            dry=np.clip(fld(P)*2.6-.55+np.clip((P[:,1]-560)/900,0,.5),0,1); e=r.normal(size=n)*amp*1000*(.35+2.2*dry); bite=(r.uniform(size=n)<.20*dry)*r.uniform(5,15,n); Q=P+N*(e-bite)[:,None]
            out.append('M'+'L'.join(f(a)+' '+f(b) for a,b in Q)+'Z')
            for i in np.nonzero(r.uniform(size=n)<.30*dry)[0]:
                g=P[i]+N[i]*(3+r.exponential(9)); s=r.uniform(1.6,4.6); a=r.uniform(0,3.14); grains.append('M'+'L'.join(f(g[0]+s*np.cos(a+k*1.571)*(1 if k%2 else .7))+' '+f(g[1]+s*np.sin(a+k*1.571)*(1 if k%2 else .7)) for k in range(4))+'Z')
        x0+=1000*W
    return ''.join(out),''.join(grains),x0-1000*(W-1)
if __name__=='__main__':
    D={}
    for k,t in (('chouso','潮葬'),('dekibotsu','溺没'),('chinkon','鎮魂')): a,b,w=shio(t); D[k]=[a,b,w]; print(t,len(a),len(b),w)
    json.dump(D,open(sys.argv[1],'w'))
