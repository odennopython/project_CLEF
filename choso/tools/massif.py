"""大地の骨：道と拠点のあいだの空きに、山・断崖・岩塔・峡谷を起こす。谷は道に沿うので、今の道と拠点はそのまま歩ける。
使う側：build_world.py が raise_land(h, …) を呼ぶ。下見：python tools/massif.py --view"""
import numpy as np, json, glob, os, ctypes, subprocess
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, zoom, minimum_filter
from scipy.spatial import cKDTree, Delaunay
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import minimum_spanning_tree
ROOT=os.path.dirname(os.path.abspath(__file__))+'/..'; F=np.float32
def lib():
    so,c=ROOT+'/build/geo.so',ROOT+'/tools/geo.c'
    if not os.path.exists(so) or os.path.getmtime(so)<os.path.getmtime(c): subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',so,c,'-lm'])
    return ctypes.CDLL(so)
P=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); fl=ctypes.c_float
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)).astype(F)
def net(W,G,N,ST,H):
    """歩く網：道・小径・拠点・拠点どうしをつなぐ最短の木。値は 0=網の上"""
    from PIL import Image, ImageDraw
    im=Image.new('L',(N,N),0); d=ImageDraw.Draw(im); q=lambda x,z:((x+H)/ST,(z+H)/ST)
    line=lambda p,w:d.line([q(a[0],a[-1]) for a in p],fill=255,width=max(1,int(round(w/ST))))
    for r in W['roads']: line(r['p'],r['w']+3)
    for p in W['pads']: x,y=q(p['x'],p['z']); r=p['r']/ST; d.ellipse([x-r,y-r,x+r,y+r],fill=255)
    for g in G:
        for r in g.get('roads',[])+g.get('paths',[]): line(r['p'],r.get('w',2.2)+2)
        s=g.get('sites',[]); X=np.array([(a['x'],a['z']) for a in s],float)
        for a in s: x,y=q(a['x'],a['z']); r=(min(a.get('r',12),60)*.62+3)/ST; d.ellipse([x-r,y-r,x+r,y+r],fill=255)
        if len(X)<4: continue
        t=Delaunay(X); e=np.unique(np.sort(np.vstack([t.simplices[:,[0,1]],t.simplices[:,[1,2]],t.simplices[:,[0,2]]]),1),axis=0); L=np.hypot(*(X[e[:,0]]-X[e[:,1]]).T); m=minimum_spanning_tree(coo_matrix((L+1e-3,(e[:,0],e[:,1])),(len(X),len(X)))).tocoo()
        for i,j in zip(m.row,m.col): line([X[i],X[j]],2.5)
    return distance_transform_edt(np.array(im)==0).astype(F)*ST
# 地方の岩の性格：[起こす割合, 高さの中心, 高さの幅, 層の厚み, 頂の平らさ, 崖の幅m, 谷の半幅m]
ROCK=dict(shio=(.52,66,50,11,.92,9,14),ashi=(.44,86,60,17,.30,12,15),oto=(.50,58,40,12,.75,9,11),kuro=(.58,66,56,14,.45,11,14),sake=(.66,70,44,9,.80,9,10),shimo=(.55,90,80,18,.20,14,12))
def raise_land(h,reg,W,G,fbm,x,z,ST,H,log=print,seed=700):
    N=h.shape[0]; I=[r['id'] for r in W['regions']]; d=net(W,G,N,ST,H); log('歩く網')
    w=reg/np.maximum(reg.sum(-1,keepdims=True),1e-6); pr=[sum(w[...,n]*ROCK[i][k] for n,i in enumerate(I)).astype(F) for k in range(7)]; cov,hc,hv,st,flat,cw,vw=pr
    big=fbm(.0021,3,seed); mid=fbm(.0062,4,seed+9); fin=fbm(.021,4,seed+21); wid=fbm(.0095,3,seed+31)
    far=S(118,62,d); i=W['start_island']; far=far*S(262,360,np.hypot(x-i['x'],z-i['z']))
    for c in W.get('no_rock',[]): far=far*S(0,60,np.hypot(np.maximum(np.maximum(c[0]-x,x-c[1]),0),np.maximum(np.maximum(c[2]-z,z-c[3]),0)))   # 眺めの軸を空けておく所
       # 網から遠い所と、始まりの島のまわりは海のまま。崖は海へ落ちる
    d=d+9*mid+3.2*fin; vw=vw*(1+.85*np.clip(wid*1.6,-.55,1.4))                     # 谷は細くなったり、ひらけたりする
    on=S(.5-cov-.05,.5-cov+.13,big*.62+.5-.5+mid*.22+.0)                              # 起こす所と、ひらけた所
    top=(hc+hv*np.clip(1.5*fbm(.0034,3,seed+41),-1,1.2))*on*far                           # 山の高さ
    e=np.clip((d-vw)/np.maximum(cw,1),0,None); wall=1-np.exp(-1.25*e**1.6)             # 谷の縁から切り立つ
    dome=S(0,1,np.clip((d-vw)/46,0,1)); up=top*(wall*(.50+.12*flat)+(.50-.12*flat)*dome*(1+.35*fin))
    # 地層：固い層は垂直に、軟らかい層は棚になる
    q=up/st+.35*mid+.12*fin; f=q-np.floor(q); hard=S(.10,.42,f); up2=(np.floor(q)+hard*.86+f*.14-.35*mid-.12*fin)*st; k=S(2,14,up)*(.55+.4*flat); up=np.maximum(up*(1-k)+up2*k,0)
    tal=np.minimum(.16*top,8)*np.exp(-np.clip(d-vw+5,0,None)/7)*S(vw*.35,vw,d)*on; up=np.maximum(up,tal)   # 崖の下の崩れ
    land=S(-14,-2,h); o=h+up*land; log('岩を起こす 最大 %.0fm 平均 %.1fm'%(up.max(),up.mean()))
    er=np.clip(S(1.5,12,up)*(.35+.65*(1-hard)),0,1).astype(F).copy(); o=np.ascontiguousarray(o.astype(F)); L=lib()
    L.erode(P(o),P(er),N,fl(ST),2600000,11); log('水の浸食')
    lim=np.ascontiguousarray((ST*(2.2+3.4*hard*S(3,12,up))).astype(F)); L.slump(P(o),P(lim),N,24)
    keep=S(vw*.75,vw*.25,d)*(1-S(2,6,up)); o=o*(1-keep)+h*keep; log('崩れ'); return o,up
def isle(t,i):
    """始まりの島：試作の高さを、海から切り立つ島へ引き上げる（1m 格子、513²）。低い浜と干潟は保ち、村は棚、聖堂は高さ約104mの断崖の上"""
    u=np.interp(t,[-12,0,3.2,6,9,13,16,19,21,22.5,26,36],[-12,0,3.2,8,17,30,52,84,99,104,114,150]).astype(F); n=t.shape[0]; g=np.random.default_rng(5).random((66,66)).astype(F); w=lambda f,s:map_coordinates(g,[((np.arange(n)[:,None]*f+s)%64).repeat(n,1),((np.arange(n)[None]*f+s*1.7)%64).repeat(n,0)],order=2,mode='nearest')*2-1
    a=.6*w(.030,3)+.4*w(.082,11); q=u/7.5+.5*a; f=q-np.floor(q); step=(np.floor(q)+S(.12,.40,f)*.88+f*.12-.5*a)*7.5; k=S(9,18,u)*(1-S(101,103,u)*S(108,105,u))*.85; u=u*(1-k)+step*k
    o=np.ascontiguousarray(u.astype(F)); k2=np.ascontiguousarray((S(8,16,o)*(1-S(101,103,o)*S(107,105,o))*.8).astype(F)); lib().erode(P(o),P(k2),n,fl(1.),160000,7); return o
def shade(h,ST):
    gz,gx=np.gradient(h,ST); n=1/np.sqrt(gx*gx+gz*gz+1); L=np.array([.656,.375,-.656]); s=np.clip((-gx*L[0]+L[1]-gz*L[2])*n,0,1); return s,n
def shots(h,V,path,ST,H,col=(.62,.58,.50),sea=-.55,wh=(900,420)):
    from PIL import Image
    s,n=shade(h,ST); c=np.where((n>.78)[...,None],np.array([.46,.44,.30]),np.array(col)).astype(F); band=.88+.12*np.sin(h*1.1)[...,None]; c=np.ascontiguousarray((c*np.where((n>.78)[...,None],1,band)*(.28+.95*s)[...,None]).astype(F)); h=np.ascontiguousarray(h.astype(F)); L=lib(); im=[]
    for ex,ez,yaw,up,pit in V:
        j,i=int((ez+H)/ST),int((ex+H)/ST); o=np.zeros((wh[1],wh[0],3),F); L.view(P(h),P(c),h.shape[0],fl(ST),fl(-H),fl(-H),fl(ex),fl(max(h[j,i],sea)+up),fl(ez),fl(yaw),fl(pit),fl(1.05),wh[0],wh[1],fl(sea),P(o)); im.append(Image.fromarray((np.clip(o,0,1)**.8*255).astype(np.uint8)))
    W_=Image.new('RGB',(wh[0]*2,wh[1]*((len(im)+1)//2)))
    for k,m in enumerate(im): W_.paste(m,(k%2*wh[0],k//2*wh[1]))
    W_.save(path,quality=88)
