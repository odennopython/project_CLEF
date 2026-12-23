import numpy as np, json
from scipy.spatial import cKDTree
from scipy.ndimage import label
R='/home/user/project_CLEF/choso'; H2=np.load('h1.npy'); w=np.load(R+'/build/world.npz'); reg=w['reg'].argmax(-1); lo=w['low']
D=json.load(open('draft_orig.json')); FX=[(s['id'][5:],s['x'],s['z']) for s in D['sites']]
FX+=[(a,x,z) for a,x,z in [
('koegura',-1288,-112),('kaeru',-2072,1080),('kanenuma',-1224,-360),('kiridana',-2064,-456),('dakigi',-2152,176),('yakiba',-1864,1464),('moguri',-2085,735),('sagidou',-1368,720),('hakari',-1488,-968),('tsunaba',-1896,-984),
('B_kakashi',-1965,50),('B_unagi',-1752,496),('B_usu',-1905,470),('B_amembo',-1336,-336),('B_tsunoshika',-1984,-368),('B_ukihitsugi',-2096,40),('B_kabashira',-2000,1208),('B_kame',-1808,1368),('B_hiuchi',-1784,1216),('B_kawa',-1688,1112),('B_nakigo',-2152,616),('B_futakubi',-1480,784),('B_mukade',-1360,-1010),('B_shizumi',-1792,-1024),('B_futamimi',-1152,-104),('B_kama',-1504,616),('B_doro',-1840,-400),('B_fukurou',-1136,112),('B_fue',-2208,-512),('B_nure',-1224,584),
('K_kakashi',-1955,122),('K_naka',-1828,524),('K_numa',-1278,-352),('K_kiri',-2024,-412),('K_daki',-2124,108),('K_kaeru',-2036,1144),('K_yaki',-1836,1416),('K_minami',-1736,1164),('K_moguri',-2118,676),('K_sagi',-1424,752),('K_hakari',-1424,-990),('K_tsuna',-1844,-1004),('K_koe',-1220,-108),('K_kama',-1545,560),('K_doro',-1800,-345),('K_fukurou',-1165,165),('K_fue',-2235,-445),('K_nure',-1185,525),('K_shizuka',-2030,858)]]
F=np.array([[a,b] for _,a,b in FX]); nf=len(F)
g=np.hypot(*np.gradient(H2,2))[::4,::4]; h=H2[::4,::4]; walk=(h>lo[:641,:641]-.6)&(g<1.0)&(reg[::4,::4]==1); I,J=np.nonzero(walk); P=np.c_[J*8-2560.,I*8-2560.]
print('面積',len(P)*64e-6)
rng=np.random.default_rng(7); N=nf+138; d0,_=cKDTree(F).query(P); C=np.vstack([F]+[P[rng.choice(np.nonzero(d0>70)[0],N-nf,replace=False)]])
# 大きい拠点の近くには置かない
for it in range(34):
    d,k=cKDTree(C).query(P); s=np.bincount(k,minlength=N); C0=C.copy()
    for q in range(nf,N):
        m=k==q
        if m.any(): C[q]=P[m][np.argmin(((P[m]-P[m].mean(0))**2).sum(1))]
    if it%6==5 and it<27:
        for e in np.argsort(s[nf:])[:3]: d,k=cKDTree(np.delete(C,nf+e,0)).query(P); C[nf+e]=P[d.argmax()]
d,k=cKDTree(C).query(P); print(N,nf,np.median(d).round(),np.percentile(d,95).round(),d.max().round())
E_=C[nf:]; E_=E_[np.lexsort((E_[:,0],np.round(E_[:,1]/130)))]; np.save('cells.npy',E_); json.dump(FX,open('fixed.json','w'))
prof=json.load(open('prof.json')); RP=np.vstack([np.array(v)[:,:2] for v in prof.values()]); rk=[a for a,v in prof.items() for _ in v]; rt=cKDTree(RP)
AL=np.vstack([F,E_]); T=cKDTree(AL)
nm=[a for a,_,_ in FX]+[str(i) for i in range(len(E_))]
for n,(x,z) in enumerate(E_):
    i,j=int(round((z+2560)/2)),int(round((x+2560)/2)); W=H2[i-7:i+8,j-7:j+8]; B=H2[max(0,i-30):i+31,max(0,j-30):j+31]; D_=H2[np.clip(np.arange(-48,49,16)+i,0,2560)][:,np.clip(np.arange(-48,49,16)+j,0,2560)]
    dd,kk=rt.query([x,z]); q=T.query([x,z],k=3)[1][1:]
    dirs=''.join(c for c,(a,b) in dict(北=(-1,0),東=(0,1),南=(1,0),西=(0,-1)).items() if H2[min(2560,max(0,i+a*18)),min(2560,max(0,j+b*18))]<1.3)
    print(n,int(x),int(z),'h%.1f %.1f~%.1f'%(H2[i,j],W.min(),W.max()),'水'+dirs,'沈%d'%((B<1.4).mean()*100),'道%d%s'%(dd,rk[kk].replace('ashi_','')) if dd<90 else '道遠','隣',' '.join(nm[a] for a in q))
from PIL import Image,ImageDraw
hh=H2[(1160)//2:(4260)//2,:1760//2]; X=np.zeros(hh.shape+(3,))
def band(a,b,c): X[(hh>=a)&(hh<b)]=c
band(-99,-1.85,(8,14,30));band(-1.85,-1.15,(20,40,70));band(-1.15,1.45,(40,90,120));band(1.45,2.4,(90,160,150));band(2.4,5,(90,130,60));band(5,12,(150,160,80));band(12,25,(190,160,100));band(25,99,(230,210,190))
im=Image.fromarray(X.astype(np.uint8)).resize((1760,3100)); dr=ImageDraw.Draw(im); u=lambda x,z:(x+2560,z+1400)
for v in prof.values(): dr.line([u(a[0],a[1]) for a in v],fill=(230,60,60),width=4)
for (n,x,z) in FX: a,b=u(x,z); c={'B':(255,60,200),'K':(255,220,60)}.get(n[0] if n[1:2]=='_' else '',(255,130,40)); dr.ellipse([a-8,b-8,a+8,b+8],fill=c); dr.text((a+9,b-8),n,fill=c,font_size=20)
for n,(x,z) in enumerate(E_): a,b=u(x,z); dr.ellipse([a-4,b-4,a+4,b+4],fill=(255,255,255)); dr.text((a+5,b-6),str(n),fill=(255,255,0),font_size=22)
im.crop((160,100,1760,1600)).save('p1.png'); im.crop((160,1500,1760,3100)).save('p2.png')
