import numpy as np, json, sys
from scipy.ndimage import distance_transform_edt, label, gaussian_filter
from scipy.spatial import cKDTree
from view import *
F={ # 迷宮
'tatara':(1788,92),'minato':(1122,482),'kama':(1966,-296),'sendai':(2205,1235),'haigura':(2070,1095),'hitomi':(2225,640),'happa':(1745,-790),'fuigo':(1630,-470),'sumi':(1165,-540),'sunanobe':(1880,600),'kanade':(1040,-20),'yuke':(1625,-895),'okamado':(1215,25),
# 主
'b_hien':(1870,810),'b_futa':(1325,460),'b_hachi':(2050,340),'b_dora':(1238,345),'b_kyo':(1530,668),'b_tako':(1885,1478),'b_yama':(1805,-345),'b_ushi':(1540,-205),'b_odori':(1600,980),'b_yado':(2030,1550),'b_shira':(2335,715),'b_kata':(1690,1112),'b_yashi':(2110,30),'b_sakai':(1400,-770),'b_tsura':(1500,-1170),'b_kana':(1488,412),
# 鐘
'k_susu':(1618,650),'k_michi':(1866,722),'k_tsuji':(1552,358),'k_ware':(1282,403),'k_hama':(1772,186),'k_kako':(1600,-236),'k_fuchi':(1815,-270),'k_kamazoko':(1905,-330),'k_iso':(1130,8),'k_owari':(1245,-478),'k_hone':(1345,-748),'k_shimo':(1434,-1150),'k_kita':(1690,-845),'k_kaze':(1670,-420),'k_hi':(2065,75),'k_hari':(2000,300),'k_hitomi':(2283,672),'k_gake':(2140,1190),'k_kata':(1642,1045),'k_nami':(1962,1515),'k_ura':(1185,450),
# 中（草稿から）
'kuchi':(1452,884),'suna':(1702,500),'hinoshio':(2292,418),'entotsu':(1700,262),'kaji':(1398,250),'inu':(1318,186),'iki':(1538,-58),'saka':(1462,-292),'fuchi':(1868,-128),'yaki':(1488,-140),'hai':(1238,-204),'garasu':(1962,430)}
d=np.load('crop.npz'); h=d['h'];reg=d['reg'];ox,oz=d['o'];path=d['path']
q=h[::2,::2]; r=reg[::2,::2]; g=np.hypot(*np.gradient(q,4)); W=(q>-1.15)&(g<1)&(r==3)
def dt(P):
    m=np.ones(W.shape,bool)
    for x,z in P: m[int(round((z-oz)/4)),int(round((x-ox)/4))]=0
    return distance_transform_edt(m)*4
def met(P): D=dt(P)[W]; return len(P),round(float(np.median(D)),1),round(float(np.percentile(D,95)),1),round(float(D.max()),1)
if __name__=='__main__':
    N=int(sys.argv[1]); jj,ii=np.where(W); X=np.c_[ii*4+ox,jj*4+oz].astype(float); fx=np.array(list(F.values()),float); nf=len(fx); P=fx.copy(); print(nf,met(list(F.values())))
    while len(P)<N: # 遠い所から足す（面積の重みつき）
        D=dt(P); D=np.where(W,D,0); k=np.unravel_index(D.argmax(),D.shape); P=np.vstack([P,[k[1]*4+ox,k[0]*4+oz]])
    for it in range(40):
        l=cKDTree(P).query(X)[1]
        for k in range(nf,N):
            m=l==k
            if m.any(): c=X[m].mean(0); P[k]=X[m][np.argmin(((X[m]-c)**2).sum(1))]
        if it%8==7: # 小さすぎる区画の点を、最も遠い所へ
            n=np.bincount(l,minlength=N); k=nf+n[nf:].argmin(); D=np.where(W,dt(P),0); z=np.unravel_index(D.argmax(),D.shape); P[k]=[z[1]*4+ox,z[0]*4+oz]
    # 平らな所へ寄せる
    for k in range(nf,N):
        m=np.hypot(X[:,0]-P[k][0],X[:,1]-P[k][1])<16; c=X[m]; gg=np.array([g[int((z-4-oz)//4):int((z-4-oz)//4)+3,int((x-4-ox)//4):int((x-4-ox)//4)+3].mean() for x,z in c]); P[k]=c[np.argmin(gg+.006*np.hypot(*(c-P[k]).T))]
    P=P.round().astype(int); print(met([tuple(p) for p in P]))
    np.save('fill.npy',P[nf:]); names=list(F)+[f's{i}' for i in range(N-nf)]
    rd=dt.__call__; im,Dr,Pp=render(860,2460,-1300,1740,.62,20)
    for n,(x,z) in zip(names,P): u,v=Pp(x,z); c=(255,70,60) if n[:2]=='b_' else (255,220,60) if n[:2]=='k_' else (120,220,255) if n[0]=='s' and n[1:].isdigit() else (255,140,255); Dr.ellipse([u-3,v-3,u+3,v+3],fill=c); Dr.text((u+4,v-6),n.replace('b_','').replace('k_',''),fill=c)
    im.save('lay.png'); pr=distance_transform_edt(path<.4)*2
    for n,(x,z) in list(zip(names,P))[nf:]:
        i,j=int((z-oz)//2),int((x-ox)//2); gz,gx=np.gradient(h[i-4:i+5,j-4:j+5],2); a,b=gx.mean(),gz.mean(); w=h[max(0,i-40):i+41,max(0,j-40):j+41]
        sea=distance_transform_edt(h>2.75)[i,j]*2; print(n,x,z,'h%.1f'%h[i,j],'傾%.2f→%s'%(np.hypot(a,b),'NESW'[int(((np.degrees(np.arctan2(-a,b))+405)%360)//90)]),'海%d'%sea,'道%d'%pr[i,j],end=' | ')
