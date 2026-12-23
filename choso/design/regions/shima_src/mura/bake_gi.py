"""空の見え方（L1）と一回の照り返し（L1）を 4m 間隔・2段の高さ（地面+1.2m、+9m）で焼く。pack_world.py から呼ぶ。計算は gi.c。
結果は build/ に置き、地形と建物が変わったときだけ計算し直す。"""
import numpy as np, json, os, ctypes, hashlib, subprocess, time
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom, distance_transform_edt, map_coordinates
from scipy.spatial.transform import Rotation
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=HERE+'/..'; H0=2560; N=2561; M=1281
SUN=np.array([.656,.375,-.656],np.float32); SUN/=np.linalg.norm(SUN); ES=np.array([4.7,2.81,1.50],np.float32)   # engine.js の太陽（強さ×色）と同じ
LK=np.array([.50,.58,.68],np.float32)                                                              # 空の平均の明るさ。engine.js の SKYL と同じ
def lin(c): c=np.asarray(c)/255.; return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def tex(n):
    p=f'{ROOT}/game/assets/tex/{n}_c.webp'
    return lin(np.asarray(Image.open(p).convert('RGB').resize((32,32)))).mean((0,1)) if os.path.exists(p) else np.array([.18,.17,.15])
def zoom_box(b):
    from scipy.ndimage import binary_dilation; return binary_dilation(b,iterations=4)
def geo():
    out={}
    for f in('env','kit'):
        try: j=json.load(open(f'{ROOT}/game/assets/{f}.json'))
        except Exception: continue
        B={}
        for k,e in j.items():
            sz=20 if e.get('uv') else 16; n=e.get('f',f+'.bin')
            if n not in B:
                try: B[n]=open(f'{ROOT}/game/assets/{n}','rb').read()
                except OSError: B[n]=b''
            b=B[n]
            if e['o']+e['v']*sz+e['i']*2>len(b): continue
            P=np.frombuffer(b,'<f4',e['v']*3,e['o']).reshape(-1,3); I=np.frombuffer(b,'<u2',e['i'],e['o']+e['v']*sz).reshape(-1,3); out[k]=(P,I,e)
    return out
def run(h,shade,reg,builds,mats,log=print,rect=None):
    """rect=(x0,z0,x1,z1) なら、前回の結果 build/gi_last.npy のうち、その四角（＋24m）だけを焼き直す"""
    last=f'{ROOT}/build/gi_last.npy'; prev=np.load(last).astype(np.float32) if rect and os.path.exists(last) else None
    if rect and prev is None: log('前回の照り返しが無いので、全部を焼く'); rect=None
    G=geo(); ta={}; t0=time.time(); al={k:tex(next((v for q in('uvtex','scan','tex') if (v:=(mats.get(k) or {}).get(q))),k))*np.array((mats.get(k) or {}).get('tint',[1,1,1])) for k in set(mats)|{'masonry','rock','wood','bark','iron'}}; al.update(metal=np.array([.16,.14,.12]),treewood=al['bark'])
    src=open(HERE+'/gi.c','rb').read(); key=hashlib.md5(src+open(__file__,'rb').read()+h[::3,::3].round(2).tobytes()+repr([(v[0],*np.round(v[1:8],2)) for v in builds]).encode()+repr(sorted((k,len(v[1])) for k,v in G.items())).encode()).hexdigest()[:12]; cache=f'{ROOT}/build/gi_{key}.npz'
    if os.path.exists(cache):
        log('照り返し（保存済み）'); g=np.load(cache)['g']; np.save(last,g.astype(np.float16)); return g
    so=f'{ROOT}/build/gi_{hashlib.md5(src).hexdigest()[:8]}.so'
    if not os.path.exists(so): subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',so,HERE+'/gi.c','-lpthread','-lm'])
    SL={}
    def slim(m):   # 光を遮る形は 25〜80cm の目（部品の大きさの1/18）でまとめる。部屋の壁と戸口は残り、細かな彫りだけが消える。全部で2,000万枚を超えると記憶が足りなくなる
        if m in SL: return SL[m]
        P,I,e=G[m]; c=np.broadcast_to(al.get(e['mat'],al['rock']),(len(I),3)).astype(np.float32).copy()
        for mt,o,n in e.get('g',[]): c[o//3:(o+n)//3]=al.get(mt,al['rock'])
        if len(I)>600:
            u_=float(np.clip(np.linalg.norm(P,axis=1).max()/18,.25,.8)); g=np.round(P/u_).astype(np.int64)+512; key=(g[:,0]*4096+g[:,1])*4096+g[:,2]; u,inv=np.unique(key,return_inverse=True); inv=inv.ravel(); n=np.bincount(inv); Q=np.stack([np.bincount(inv,P[:,k])/n for k in range(3)],-1).astype(np.float32); J=inv[I.astype(np.int64)]; ok=(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2]); q=np.sort(J,1); _,k=np.unique((q[:,0]*2000003+q[:,1])*2000003+q[:,2],return_index=True); w=np.zeros(len(J),bool); w[k]=1; ok&=w; P,I,c=Q,J[ok],c[ok]
        SL[m]=(P,I,e,c); return SL[m]
    INS=[]; near=np.zeros((M,M),bool)   # 三角形は、焼く升ごとに作る（世界の全部を一度に持つと 6GB を超えて落ちる）
    for m,x,y,z,a,s,rx,rz in [v[:8] for v in builds]:
        if m not in G or (rect and not(rect[0]-280<x<rect[2]+280 and rect[1]-280<z<rect[3]+280)): continue
        P,I,e,c0=slim(m); r=np.linalg.norm(P,axis=1).max()*s
        if r<1.5: continue
        INS.append((m,x,y,z,a,s,rx,rz,r)); k=int(r/4)+4; i,j=int(round((x+H0)/4)),int(round((z+H0)/4)); near[max(0,j-k):j+k+1,max(0,i-k):i+k+1]=1
    TILE=640. if not rect else 1e9; XY=np.array([(v[1],v[3],v[8]) for v in INS],np.float64).reshape(-1,3)
    def tris(x0,z0,x1,z1,m_=300.):   # 光線は 260m、日の筋は 320m で打ち切るので、升の外 300m までで足りる
        T=[];C=[]
        for q in np.nonzero((XY[:,0]>x0-m_-XY[:,2])&(XY[:,0]<x1+m_+XY[:,2])&(XY[:,1]>z0-m_-XY[:,2])&(XY[:,1]<z1+m_+XY[:,2]))[0] if len(INS) else []:
            m,x,y,z,a,s,rx,rz,r=INS[q]; P,I,e,c0=slim(m); W=(Rotation.from_euler('YXZ',[a,rx,rz]).as_matrix().astype(np.float32)@(P.T*s)).T+np.array([x,y,z],np.float32); T.append(W[I].reshape(-1,9).astype(np.float32)); C.append(c0)
        return (np.concatenate(T),np.concatenate(C).astype(np.float32)) if T else (np.zeros((0,9),np.float32),np.zeros((0,3),np.float32))
    log('光を遮る置き物',len(INS),'細かく焼く所',int(near.sum()))
    # 地面の色（8m）
    n8=641; h8=h[::4,::4]; rg=reg[::4,::4].astype(np.float32); base=np.array([tex('salt')*.55+tex('mud')*.45,tex('peat')*.6+tex('turf')*.4,tex('turf')*.7+tex('cobble')*.3,tex('blacksand'),tex('mud')*.8,tex('snow')*.92]); al8=(rg/np.maximum(rg.sum(-1,keepdims=True),1e-6))@base; wet=(h8<2.0)&(rg.argmax(-1)!=0); al8[wet]*=.6; al8=(np.clip(al8,0,1)*255).astype(np.uint8).copy()
    hc=np.ascontiguousarray(h,np.float32); sc=np.ascontiguousarray(shade,np.float32); lib=ctypes.CDLL(so); fp=lambda a:a.ctypes.data_as(ctypes.c_void_p)
    def shoot(SETS):
        """[(点, 光線の数), …] をまとめて。升ごとに三角形を作り、全部の組を焼いてから捨てる"""
        SETS=[(np.ascontiguousarray(P,np.float32),r) for P,r in SETS]; OUT=[np.zeros((len(P),11),np.float32) for P,_ in SETS]; n=0
        if rect: G_=[(rect[0],rect[1],rect[2],rect[3],[np.arange(len(P)) for P,_ in SETS])]
        else:
            K=[((P[:,0]+H0)//TILE).astype(int).clip(0,7)*8+((P[:,2]+H0)//TILE).astype(int).clip(0,7) for P,_ in SETS]; G_=[(-H0+(t//8)*TILE,-H0+(t%8)*TILE,-H0+(t//8+1)*TILE,-H0+(t%8+1)*TILE,[np.nonzero(k==t)[0] for k in K]) for t in range(64)]
        for x0,z0,x1,z1,ix in G_:
            if not sum(map(len,ix)): continue
            T,C=tris(x0,z0,x1,z1); n=max(n,len(T))
            for (P,r),k,O in zip(SETS,ix,OUT):
                if len(k): p=np.ascontiguousarray(P[k]); o=np.zeros((len(k),11),np.float32); lib.gi(fp(hc),fp(sc),fp(al8),fp(T),fp(C),len(T),fp(SUN),fp(ES),fp(LK),fp(p),len(k),r,2,fp(o)); O[k]=o
            del T,C
        log('升ごとの三角形 最大',n); return OUT
    h4=h[::2,::2]; land=h4>-5.; low=h4<-30; res=np.zeros((2,M,M,10),np.float32); jj,ii=np.mgrid[:M,:M]; box=np.ones((M,M),bool)
    if rect: box=(ii*4-H0>rect[0]-24)&(ii*4-H0<rect[2]+24)&(jj*4-H0>rect[1]-24)&(jj*4-H0<rect[3]+24); near&=box
    PT=lambda j,i,dy:np.stack([i*4.-H0,h4[j,i]+dy,j*4.-H0],-1); c=np.zeros((M,M),bool); c[::2,::2]=1; c&=(land|low)&(box if not rect else zoom_box(box)); nr=near&(land|low); cj,ci=np.nonzero(c); nj,ni=np.nonzero(nr); RES=shoot([s_ for dy in(1.2,9.) for s_ in((PT(cj,ci,dy),64),(PT(nj,ni,dy),96))])
    for L,dy in enumerate((1.2,9.)):
        f=np.zeros((M,M,11),np.float32); f[...,0]=.5; f[...,2]=.75
        f[cj,ci]=RES[L*2]; q=f[::2,::2]; f=np.stack([zoom(q[...,k],(M/q.shape[0],M/q.shape[1]),order=1,grid_mode=False) for k in range(11)],-1)
        f[nj,ni]=RES[L*2+1]; log('段',L,'点',len(cj)+len(nj),'%.1fs'%(time.time()-t0))
        bad=nr&(f[...,10]>.18)
        if bad.any(): _,(a,b)=distance_transform_edt(bad,return_indices=True); f[bad]=f[a,b][bad]
        for k in range(10): b=gaussian_filter(f[...,k],.6); b2=gaussian_filter(f[...,k],1.3); f[...,k]=np.where(near,b,b2)
        res[L]=f[...,:10]
        if rect: w=np.clip(gaussian_filter(box.astype(np.float32),1.5)*1.0,0,1)[...,None]*box[...,None]; res[L]=prev[L]*(1-w)+res[L]*w
    np.save(last,res.astype(np.float16))
    if not rect: np.savez_compressed(cache,g=res.astype(np.float16))
    log('照り返し %.0fs'%(time.time()-t0)); return res
def pack(g):
    """6枚の RGBA8（段ごとに3枚）：A=空の見え方(平均,向きx,向きy,向きz) B=照り返しの平均RGB＋上下 C=照り返しの向きx,z"""
    g=g.astype(np.float32); out=[]; u8=lambda x:np.clip(np.round(x*255),0,255).astype(np.uint8)
    for L in range(2):
        v=g[L]; lum=np.maximum(v[...,5:6],1e-4); d=np.clip(v[...,7:10]/lum,-2,2); out+=[u8(np.concatenate([v[...,:1]*1.6,v[...,1:4]*.5+.5],-1)),u8(np.concatenate([np.sqrt(np.clip(v[...,4:7],0,1.2)/1.2),d[...,1:2]*.25+.5],-1)),u8(np.stack([d[...,0]*.25+.5,d[...,2]*.25+.5,d[...,0]*0,d[...,0]*0],-1))]
    return np.stack(out)
