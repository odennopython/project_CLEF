from p123 import *
TOP=H.copy()
for i,p in enumerate(P):
    if p['row']!='岩倉': TOP[own==i]=topy(p)+(1.3 if p['rf']=='切' else .9 if p['fl'] else 2.6)
for x in(-98.2,-86.3,-74.3,-45.7,-33.8): TOP[(abs(XX-x)<6)&(abs(ZZ-667.8)<1.4)]=54.7
for x in(-65.4,-54.6): TOP[np.hypot(XX-x,ZZ-668.7)<3.1]=63
for q,h in WALLS:
    b,_,_=seg_d(XX,ZZ,q); m=b<.25; TOP[m]=np.maximum(TOP[m],H[m]+h)
at=lambda A,x,z: A[np.clip(((z-Z0)/G).astype(int),0,N-1),np.clip(((x-X0)/G).astype(int),0,N-1)]
def eye(x,z,y,head=None):
    a=np.linspace(0,2*np.pi,72,endpoint=False); r=np.arange(.5,120,.4); X=x+np.sin(a)[:,None]*r; Z=z+np.cos(a)[:,None]*r; ins=(X>X0)&(X<X1)&(Z>Z0)&(Z<Z1); t=np.where(ins,at(TOP,X,Z),-9)
    kn=((t>y+.5)&(r<15)).any(1).mean(); el=np.degrees(np.arctan2(t-(y+1.6),r)); hz=el.max(1); sky=[]
    for h in(np.arange(8)*45 if head is None else head):
        w=np.abs((np.degrees(a)-h+180)%360-180)<37; sky.append(np.clip((20-np.clip(hz[w],-20,20))/40,0,1).mean())
    return kn,float(np.mean(sky))
rows=[]; tot=[]
for n,q,w,k in R:
    if n in('樋道','樋の刻み段'): cat='棚の上'
    else: cat='通り' if k=='通り' else '路地と段'
    L=length(q); v=[]
    for s_ in np.arange(2,L-1,5):
        c=along(q,s_); t=along(q,min(s_+1,L))-along(q,max(s_-1,0)); h=math.degrees(math.atan2(t[0],t[1])); e=eye(c[0],c[1],c[2],[h,h+180]); v.append(e)
        if not n.startswith('塀外') and c[1]<664: tot.append(e)
    if v: v=np.array(v); rows.append((n,v[:,0].mean(),v[:,1].mean()))
for n,q,y in A: c=np.array(q).mean(0); e=eye(c[0],c[1],y); rows.append((n,)+e); tot.append(e)
tot=np.array(tot); o=[]
o.append('囲まれ度 中央 %.0f%%（合格線 65%%以上）　空 中央 %.0f%%（合格線 35%%以下）　地点 %d'%(np.median(tot[:,0])*100,np.median(tot[:,1])*100,len(tot)))
for n,a_,b_ in sorted(rows,key=lambda t:-t[1]): o.append(f'  {n}：囲まれ {a_*100:.0f}%　空 {b_*100:.0f}%')
def sees(x,z,y):
    out=[]
    for i,p in enumerate(P):
        if p['row']=='岩倉' or p['fl']==0: continue
        c=np.array(p['poly']).mean(0); t=topy(p)+(2.4 if p['rf']=='切' else .8); r=np.linspace(0,1,200)[2:-1]; d=np.hypot(c[0]-x,c[1]-z); X=x+(c[0]-x)*r; Z=z+(c[1]-z)*r; Y=(y+1.6)+(t-y-1.6)*r; b=(at(TOP,X,Z)>Y)&(at(own,X,Z)!=i); 
        if not b.any(): out.append(p['name'])
    return out
tot_n=sum(p['row']!='岩倉' and p['fl']>0 for p in P)
for n,x,z,y in(('籠見の張り出しの縁',-60,556.5,float(F(64.5))),('樋道のまん中',-108,587.6,92.8),('棚の小路の縁',-120,598.2,78.4),('汲み場の広場',-141,637,62),('井戸の辻',-60,618,42.9),('裏段の突き当たり',-40.5,569,63)): s_=sees(x,z,y); o.append(f'{n} から屋根の見える家 {len(s_)}/{tot_n}')
o.append(f'家 {len(P)}（うち岩倉 {sum(p["row"]=="岩倉" for p in P)}・門外 {sum(p["row"] in("門外","塀下") for p in P)}）　道 {len(R)}本 {sum(length(q[1]) for q in R):.0f}m　広場 {len(A)}')
o.append('家の無い戸口が道から離れている：%s'%[p['name'] for p in P if cell(*door(p))[1]>(2.6 if p.get('can') else 1.9)]); o.append('水の逆らい・行き止まり：%s'%(flow_check(),))
nb=0; iso=[]
from scipy.ndimage import binary_dilation
for i,p in enumerate(P):
    m=binary_dilation(own==i,iterations=3); q=set(np.unique(own[m]))-{-1,i}
    if not q and p['row']!='岩倉': iso.append(p['name'])
o.append(f'隣と壁を分け合わない家：{iso}'); bw=[(q[0],q[2]) for q in R if q[3]!='通り' and not 1.6<=q[2]<=4]; o.append(f'幅が1.6〜4mを外れる路地：{bw}')
st=[(n,round(abs(q[-1][2]-q[0][2])/length(q)*100)) for n,q,w,k in R if k=='段']; o.append(f'段の勾配%：{st}'); 
open(OUT+'/check.txt','w').write('\n'.join(o)); print('\n'.join(o)); np.save(OT+'/gate_plan_h.npy',H.astype('f4'))
fr=[]
for n,q,w,k in R:
    if k!='通り' and n not in('裏小路','西の汲み段','石切り段','裏段通り','棚の小路'): continue
    L=length(q); g_=[0,0]; m=0
    for s_ in np.arange(1,L-1,.5):
        c=along(q,s_)[:2]; t=along(q,s_+.5)[:2]-along(q,s_-.5)[:2]; t/=np.hypot(*t)+1e-9; nn=np.array([-t[1],t[0]])
        if n=='大門通り' and c[1]>661: continue
        m+=1
        for j,sg in enumerate((1,-1)):
            p_=c+nn*sg*(w/2+np.arange(.2,2.6,.3))[:,None]; g_[j]+=(at(own,p_[:,0],p_[:,1])>=0).any() or (at(TOP,p_[:,0],p_[:,1])>at(H,c[:1],c[1:])[0]+1.7).any()
    fr.append(f'{n} {g_[0]/m*100:.0f}%・{g_[1]/m*100:.0f}%')
s='通りの両側が建物か壁で続く割合（右・左）：'+'　'.join(fr); print(s); open(OUT+'/check.txt','a').write('\n'+s)

v=0;t=0
for x0 in np.arange(-62.2,-57.6,.5):
    for x1 in np.arange(-64,-55,1.):
        r=np.linspace(0,1,400); X=x0+(x1-x0)*r; Z=663+(572-663)*r; t+=1; v+=(at(TOP,X,Z)<44+r*1.6).all()
s=f'門の内側から籠前の床まで目が通る割合：{v/t*100:.0f}%'; print(s); open(OUT+'/check.txt','a').write('\n'+s)
