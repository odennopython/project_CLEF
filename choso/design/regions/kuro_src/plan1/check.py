"""段1〜4 を図の寸法で検める：道の勾配、水の下り、戸口から道まで、壁の共有、囲まれ度の見積り（建物は棟高の箱）"""
from land import *
f=lambda G,x,z,o=1: nd.map_coordinates(np.asarray(G,float),[(np.atleast_1d(z)-Z0)/ST,(np.atleast_1d(x)-X0)/ST],order=o); S=solid(); inb=lambda q:(q[:,0]>1340)&(q[:,0]<1640)&(q[:,1]>760)&(q[:,1]<1060); g=np.degrees(np.arctan(np.hypot(*np.gradient(natural,ST)))); b=(X>1340)&(X<1640)&(Z>760)&(Z<1060)
print('自然の傾き','  '.join(f'{a}〜{c}度 {((g>=a)&(g<c))[b].mean():.0%}' for a,c in((0,3),(3,10),(10,25),(25,36),(36,91)))); w=nd.uniform_filter(natural,41); fl=(nd.maximum_filter(natural,41)-nd.minimum_filter(natural,41)); print('20m四方の高低差が1m未満の所',f'{(fl<1)[b].mean():.0%}')
def enc(q,wall=S):
    y0=f(h,q[:,0],q[:,1]); o=np.zeros((len(q),72),bool)
    for k in range(72):
        a=k*np.pi/36
        for d in np.arange(1.,15.1,.5): o[:,k]|=f(wall,q[:,0]+np.cos(a)*d,q[:,1]+np.sin(a)*d,0)-y0>.5
    return o.mean(1)
pts=[]
for k,(p,w_,n) in RD.items():
    q=np.array(curve(p,1.)); q=q[inb(q)]; y=f(h,q[:,0],q[:,1]); d=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))]; yy=nd.gaussian_filter1d(y,4); sl=np.abs(np.gradient(yy,d)); e=enc(q[::5]); pts.append((k,q)); print(f'{n}　長さ{d[-1]:.0f}m 幅{w_} 勾配 中央{np.median(sl):.0%} 最大{sl.max():.0%}　囲まれ度 中央{np.median(e):.0%}')
GAL=[tuple(pt(v,8.)) for v in np.arange(0,sL[-1],2)]; LN={'表店の裏':[at(0,11.6),at(46,11.6)],'宿の廊下道 北':[GAL[4],GAL[20]],'宿の廊下道 南':[GAL[24],GAL[40]],'型場の中庭':[(1506,955),(1518,962)],'坑の縁':[(1526,888),(1527,926)],'冷まし場':[(1504,890),(1508,922)],'割り出し場':[(1474,890),(1490,908)],'仕上げの庭':[(1484,868),(1492,876)],'掘り段2':[tuple(E+al*v+np.array([al[1],-al[0]])*9.6) for E in[np.array([1398.,962.])] for v in(28,58)]}
for n,p in LN.items(): q=np.array(p,float); t=np.linspace(0,1,9)[:,None]; print(f'{n}　囲まれ度 中央{np.median(enc(q[0]*(1-t)+q[1]*t)):.0%}')
x,z=np.meshgrid(np.arange(1345,1640,10),np.arange(765,1060,10)); print(f'区画全体（10m格子）　囲まれ度 中央{np.median(enc(np.c_[x.ravel(),z.ravel()])):.0%}')
G_=np.array(curve(GU,1.)); print('本沢 上りになる所',int((np.diff(G_[:,2])>.01).sum()),'落差 %.1f'%(G_[0,2]-G_[-1,2])); t=np.array([q for q in WATER['toi']],float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(t[:,:2],axis=0).T))]; print('掛樋 長さ%.0f 落差%.1f 上り%d'%(d[-1],t[0,2]-t[-1,2],int((np.diff(t[:,2])>0).sum())),'地面からの高さ',(t[:,2]-f(h,t[:,0],t[:,1])).round(1).tolist())
A_=np.vstack([q[:,:2] for _,q in pts]+[np.linspace(at(-1,11.6),at(47,11.6),60),np.array(GAL)]); print('戸口から道・路地まで最大 %.1fm'%max(min(np.hypot(*(A_-np.array(((a[0]+c[0])/2,(a[1]+c[1])/2))).T).min() for a,c in((q['p'][0],q['p'][1]),(q['p'][2],q['p'][3]))) for q in HOUSE)); 
for k,t in T.items():
    if t['cut']>3.2 or t['fill']>3.2: print('段',t['name'],'切り%.1f 盛り%.1f'%(t['cut'],t['fill']),t['kind'])

gg=np.degrees(np.arctan(np.hypot(*np.gradient(h,ST)))); print('傾き5度未満 自然%.0f%% 人の手の後%.0f%%　35度以上 %.0f%%'%((g<5)[b].mean()*100,(gg<5)[b].mean()*100,(gg>=35)[b].mean()*100))
rl=[h[j:j+200,i:i+200].max()-h[j:j+200,i:i+200].min() for j in range(40,441,50) for i in range(40,441,50)]; print('100m四方の高低差 中央%.0fm 最小%.0fm'%(np.median(rl),min(rl)))
