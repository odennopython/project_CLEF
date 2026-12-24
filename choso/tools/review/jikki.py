#!/usr/bin/env python3
"""実機に出る画を、数で判定する（docs/stage/実機に出る画.md）。画面は使わない。撮るのは jikki.cjs
使い方：python tools/review/jikki.py han <撮った置き場> [--json 結果.json]   判定（線は docs/stage/jikki_sen.json）
        python tools/review/jikki.py tameshi [画…]                          物差しそのものの試し（わざと荒らした画で、数が正しく動くか）
撮った置き場には 撮った記録.json（1件＝{id, 種, 場面, 状態, 画[], 理想[], 描く倍率, 画面倍率, 縁ならし, 陰, effectなし…}）と、画面の画素そのままの PNG がある
言葉：理想＝同じ瞬間を、画面と同じ画素数・縁ならし4倍・本物の質感で描いた画。明るさの差は 0〜255 の段で書く"""
import sys,os,json
for k in ("OMP_NUM_THREADS","OPENBLAS_NUM_THREADS"): os.environ.setdefault(k,"1")   # 混んだ機械では、糸を増やすと百倍遅くなる
import numpy as np
from PIL import Image
from scipy import ndimage as N
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/stage/')
rd=lambda f:np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
Y=lambda a:a@np.array([.299,.587,.114],np.float32)
G=lambda a,s:N.gaussian_filter(a,s,mode='nearest')
def band(y,k): return G(y,.45*2**k)-G(y,.9*2**k)              # k=0 が画面の1〜2画素の細かさ、1 が2〜4画素、2 が4〜8画素
def edges(r):                                                 # 理想の画の、はっきりした縁（質感と分けるため）
    g=np.hypot(N.gaussian_filter(r,1.6,order=(0,1)),N.gaussian_filter(r,1.6,order=(1,0))); return N.binary_dilation(g>max(6,np.percentile(g,94)),iterations=2)
def saika(t,r,mask=None):
    """細かさ：理想に在る細かさのうち何割が残ったか（残り）、理想に無い細かさがどれだけ足されたか（偽物）、合わせた「忠実さ」（1＝理想と同じ。ぼけても、強めすぎても、ぎざぎざでも下がる）"""
    o={}
    for k in range(3):
        a,b=band(t,k),band(r,k)
        if mask is not None: a,b=a[mask],b[mask]
        e=float((b*b).mean())+1e-6; c=float((a*b).mean())/e; o[k]=(c,float(np.sqrt(((a-c*b)**2).mean()/e)),float(1-((a-b)**2).mean()/e))
    return o
def giza(t,p):
    """縁のぎざぎざ：広く見れば斜めの縁なのに、描いた画素 p の細かさで見ると縦か横に折れている画素の割合（理想の画は要らない）"""
    p=max(1.,p)
    def ori(y,s,w):
        x=N.gaussian_filter(y,s,order=(0,1)); v=N.gaussian_filter(y,s,order=(1,0)); a,b,c=G(x*x,w),G(v*v,w),G(x*v,w); return .5*np.arctan2(2*c,a-b),np.sqrt((a-b)**2+4*c*c)/(a+b+1e-3),np.sqrt(a+b)
    th,co,m=ori(t,2.4*p,3.2*p); f,_,fm=ori(t,.42*p,.3*p); ax=lambda q:np.abs((q+np.pi/4)%(np.pi/2)-np.pi/4)
    M=(m*p>6)&(co>.85)&(ax(th)>np.radians(14))&(fm>m*1.2)
    return (float((ax(f[M])<np.radians(6)).mean()) if M.sum()>400 else None),int(M.sum())
def amime(t,p):
    """網点：描いた画素 p（画面の画素で何個ぶんか）の2倍・4倍の周期の繰り返しが、まわりの細かさより際立つ所の、画に占める割合（%）"""
    if p<1: p=1.
    n=int(round(48*max(1,p/1.5))); h,w=t.shape; yy,xx=np.mgrid[0:n,0:n]; win=np.outer(np.hanning(n),np.hanning(n)); win/=win.sum(); hit=tot=0
    def K(fx,fy): return (win*np.exp(-2j*np.pi*(fx*xx+fy*yy))).astype(np.complex64)
    f2,f4=1/(2*p),1/(4*p); T=[(f2,f2)] if f2<=.5 else []; T+=[(f4,0),(0,f4),(f4,f4),(f4,-f4)]; NB=[]
    for a in(.62,.8,1.25,1.45): NB+=[(f4*a,0),(0,f4*a),(f4*a,f4*a*.5),(f4*a*.5,-f4*a)]
    A=np.stack([K(*q) for q in T]).reshape(len(T),-1); B=np.stack([K(*q) for q in NB]).reshape(len(NB),-1); d=t-G(t,p*3)
    for j in range(0,h-n+1,n//2):
        row=np.stack([d[j:j+n,i:i+n].ravel() for i in range(0,w-n+1,n//2)],1); a=2*np.abs(A@row).max(0); b=2*np.sqrt((np.abs(B@row)**2).mean(0)); hit+=int(((a>4.)&(a>b*3.2)).sum()); tot+=row.shape[1]
    return 100*hit/tot
def wa(t,r,d=2):
    """縁の輪：理想のまわりの一番明るい所より明るい・一番暗い所より暗い画素の割合（%）。鮮明さの強めすぎ"""
    s=2*d+1; hi=N.maximum_filter(r,s); lo=N.minimum_filter(r,s); return 100*float(((t>hi+8)|(t<lo-8)).mean())
def chira(T,R):
    """ちらつき：理想の画で物の動きを追い、同じ物の明るさが 0.1秒後に 12段より多く変わった画素の割合（%）。理想でも変わった所（陰から出た所、光が動いた所）は数えない。返り値：平均、一番、追えた画素の割合
    前の式は動きを追わず、ぼけた画がずれて動くだけで 16% と出た"""
    import cv2; cv2.setNumThreads(1); f=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); u=lambda y:np.clip(y,0,255).astype(np.uint8); h,w=R[0].shape; yy,xx=np.mgrid[0:h,0:w].astype(np.float32); q=[]; s=[]
    for i in range(len(T)-1):
        v=f.calc(u(R[i]),u(R[i+1]),None); mv=lambda y:cv2.remap(y.astype(np.float32),xx+v[...,0],yy+v[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=-999); r=np.abs(mv(R[i+1])-R[i]); m=r<6; s.append(float(m.mean())); q.append(100*float(((np.abs(mv(T[i+1])-T[i])-r)[m]>12).mean()) if m.any() else 0.)
    return float(np.mean(q)),float(np.max(q)),float(np.mean(s))
def sakai(on,off,p):
    """effect の境目：effect だけを取り出し、その外縁のうち、描いた画素1つ分で 24段以上いきなり始まる所の割合（%）。12画素角より小さい火花は数えない"""
    e=np.abs(on-off).max(2); S=N.binary_opening(e>3,iterations=2); l,n=N.label(S)
    if n==0: return None,0.
    a=N.sum(S,l,range(1,n+1)); S=np.isin(l,[i+1 for i,v in enumerate(a) if v>(12*max(1,p))**2])
    if not S.any(): return None,0.
    # 物の陰に入った所（奥行きで正しく切れた縁）と、画の端は除けないので、値は「多い方向の誤り」を持つ
    b=S&~N.binary_erosion(S,border_value=1); k=int(np.ceil(p*1.5)); q=N.maximum_filter(np.where(S,e,0),2*k+1); return 100*float((q[b]>=24).mean()),100*float(S.mean())
def dan(t):
    """色の段：なだらかな所（空・霧）で、同じ値が続いてから1〜3段だけ跳ぶ縁が見える所の割合（%）"""
    s=G(t,6); g=np.hypot(N.sobel(s,0),N.sobel(s,1))/8; sm=(g<.35)&(g>.01)&(N.maximum_filter(t,9)-N.minimum_filter(t,9)<=4); v=N.minimum_filter(t,5)==N.maximum_filter(t,5); return 100*float((sm&v).mean())
def hakaru(t,r,p):
    a,b=Y(t),Y(r); e=edges(b); z=saika(a,b); q=saika(a,b,~e); s=saika(a,b,e); return {'忠実さ':round(z[1][2],3),'細かさ':round(z[1][0],3),'偽の細かさ':round(z[1][1],3),'質感の忠実さ':round(q[1][2],3),'縁の忠実さ':round(s[1][2],3),'縁の偽物':round(s[1][1],3),'ぎざぎざ':None if (g:=giza(a,p))[0] is None else round(100*g[0],1),'ぎざぎざ_理想':None if (h:=giza(b,1))[0] is None else round(100*h[0],1),'網点':round(amime(a,p),2),'網点_理想':round(amime(b,1.),2),'縁の輪':round(wa(a,b),2),'色の段':round(dan(a),2)}
def han(d,out=None):
    L=json.load(open(d+'/撮った記録.json')); C=json.load(open(H+'jikki_sen.json')); V=json.load(open(H+'jikki_views.json')); P=lambda f:os.path.join(d,f); R=[]; cut=lambda s:s.replace('軽い設定・','')
    for m in L:
        S=C['線']|C['状態の線'].get(cut(m['状態']),{}); p=m['画面倍率']/m['描く倍率']; o={'id':m['id'],'種':m['種'],'場面':m['場面'],'状態':m['状態'],'描く画素':round(1/p/p,3)}
        T=[rd(P(f)) for f in m['画']]; Q=[rd(P(f)) for f in m['理想']]; o|=hakaru(T[0],Q[0],p); o['網点の増え']=round(o['網点']-o['網点_理想'],2); o['不合格']=[]
        if len(T)>2:
            o['ちらつき'],o['ちらつき_一番'],o['動きを追えた']=[round(v,2) for v in chira([Y(t) for t in T],[Y(t) for t in Q])]
            if o['動きを追えた']<.5: o['不合格'].append('動きを追えた画素が半分に満たない（ちらつきを測れない）')
        if m['種']=='効':
            v=sakai(T[m['effect番']],rd(P(m['effectなし'])),p) if m.get('effectなし') else (None,0.); o['effectの境目']=None if v[0] is None else round(v[0],1); o['effectの広さ']=round(v[1],2)
            if v[0] is None: o['不合格'].append('effect が写っていない（撮り直す）')
        if 'そろったか' in m and not m['そろったか']: o['不合格'].append('5分たっても、半分の大きさの質感が残っている')
        for k in('文字の小ささ','一番小さい文字','写し','描いた回数'):
            if k in m: o[k]=m[k]
        o['不合格']+=[f'{k} {o[k]}（線 {">=" if "下" in q else "<="} {q.get("下",q.get("上"))}）' for k,q in S.items() if o.get(k) is not None and ('下' in q and o[k]<q['下'] or '上' in q and o[k]>q['上'])]; R.append(o)
        print(o['id'],o['状態'],f"{100*o['描く画素']:.0f}%",'合格' if not o['不合格'] else '不合格：'+'、'.join(o['不合格']),flush=True)
    # 撮れていない物は、合格ではなく「足りない」と数える
    have={(m['種'],m['id'],m['状態'].startswith('軽い設定・')) for m in L}; need=[(s,v['id'],l) for s,k in(('止','止まった画'),('動','動く画'),('効','effect')) for v in V[k] for l in(False,True)]+[('始','始まり',l) for l in(False,True)]
    miss=[f"{i}{'（軽い設定）' if l else ''}" for s,i,l in need if(s,i,l) not in have]+([] if any('文字の小ささ' in m for m in L) else ['文字']); bad=[o for o in R if o['不合格']]
    print(f'\n{len(R)}件のうち不合格 {len(bad)}件。撮れていない物 {len(miss)}件'+('：'+'、'.join(miss) if miss else '')+f'\n→ {"不合格" if bad else "まだ合格と言えない" if miss else "合格"}')
    if out: json.dump({'件':R,'足りない':miss},open(out,'w'),ensure_ascii=False,indent=1)
    return R
def arasu(a,f,aa,sharp=0,mode='拡大'):
    """わざと荒らす：画面の f 倍の画素で描き直した真似。aa=1 は面で平均（縁ならしあり）、0 は1点だけ拾う（縁ならし無し）"""
    h,w=a.shape[:2]; W,Hh=int(w*f),int(h*f); im=Image.fromarray(a.astype(np.uint8)); s=im.resize((W,Hh),Image.BOX if aa else Image.NEAREST) if f<1 else im; q=np.asarray(s.resize((w,h),Image.BILINEAR)).astype(np.float32)
    if sharp: q=np.clip(q+sharp*(q-N.gaussian_filter(q,(1.2,1.2,0))),0,255)
    return q
def tameshi(F):
    C=[('理想と同じ',1,1,0),('2倍・1.0・縁4倍',2/3,1,0),('2倍・1.0・縁なし',2/3,0,0),('2倍・.85',.567,1,0),('2倍・.70',.467,1,0),('1.5倍・1.0',.5,1,0),('1.5倍・.70',.35,1,0),('2倍・.5',1/3,1,0),('1.5倍・.5（オーナーの見た画）',.25,1,0),('1.5倍・.5・縁なし',.25,0,0),('2倍・1.0＋強すぎる鮮明さ',2/3,1,2.5)]
    ks=['忠実さ','細かさ','偽の細かさ','質感の忠実さ','縁の忠実さ','縁の偽物','ぎざぎざ','網点','縁の輪']; A={c[0]:[] for c in C}
    for f in F:
        r=rd(f); r=r[:r.shape[0]//2*2,:r.shape[1]//2*2]
        for n,q,aa,sh in C: A[n].append(hakaru(arasu(r,q,aa,sh),r,1/q))
    print('荒らし方'.ljust(26),*ks)
    for n in A: print(n.ljust(26),*[('—' if not (v:=[x[k] for x in A[n] if x[k] is not None]) else f'{np.mean(v):.2f}').rjust(7) for k in ks])
    # 網点・ちらつき・境目は、答えの分かる作り物で
    r=Y(rd(F[0])); B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
    for p in(1.5,2,3,4):
        yy,xx=np.mgrid[0:r.shape[0],0:r.shape[1]]; m=B[(yy//p).astype(int)%4,(xx//p).astype(int)%4]<.5; t=r.copy(); w=r.shape[1]//3; t[:,:w]=np.where(m[:,:w],r[:,:w],r[:,:w]*.55); print(f'網点を画の33%に足した（描いた画素 {p}）→ {amime(G(t,.4*p),p):.1f}%　足さない画 → {amime(r,p):.1f}%')
    sh=lambda a,d:N.shift(a,(0,d),order=1,mode='nearest'); R=[sh(r,i*3.3) for i in range(5)]; q=lambda a,f:Y(arasu(np.repeat(a[:,:,None],3,2),f,0)); print('動く画のちらつき：理想どうし %.2f%%'%chira(R,R)[0],*[f'{f:.2f}倍・縁なし {chira([q(a,f) for a in R],R)[0]:.2f}%' for f in(2/3,.35,.25)],*[f'{f:.2f}倍・縁あり {chira([Y(arasu(np.repeat(a[:,:,None],3,2),f,1)) for a in R],R)[0]:.2f}%' for f in(2/3,.25)])
    for f,aa in((2/3,1),(2/3,0),(.35,1),(.25,1),(.25,0),(1,1)):
        z=np.zeros((600,900,3),np.float32)+60; yy,xx=np.mgrid[0:600,0:900]
        for k in range(6): z[np.abs((xx-150*k-40)*np.cos(.25+.18*k)-(yy-300)*np.sin(.25+.18*k))<9]=190
        v=giza(Y(arasu(z,f,aa)),1/f); print(f'斜めの柱だけの作り物：{f:.2f}倍・縁{"あり" if aa else "なし"} ぎざぎざ {100*v[0]:.0f}%' if v[0] is not None else f'{f:.2f} 縁が足りない')
    c=rd(F[0]); yy,xx=np.mgrid[0:c.shape[0],0:c.shape[1]]; d=np.hypot(yy-300,xx-800); soft=np.clip(1-d/220,0,1)**2*120; hard=np.where((abs(yy-300)<150)&(abs(xx-800)<150),60,0); print('effect の境目：柔らかい光 %s%%　四角い板 %s%%'%(sakai(np.clip(c+soft[...,None],0,255),c,1.5)[0],sakai(np.clip(c+hard[...,None],0,255),c,1.5)[0]))
if __name__=='__main__':
    a=sys.argv
    if a[1]=='han': han(a[2],a[a.index('--json')+1] if '--json' in a else None)
    else: tameshi(a[2:])
