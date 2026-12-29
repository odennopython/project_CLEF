# 奇物と石像を、墨の小さな絵にする（地図に置く）。形は、遊びの中の物と同じ
import json,numpy as np,sys
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
O='/tmp/claude-0/s/678062605581/scratchpad/omoi/'; W=400; OUT=160
def load(k):
    if k=='zou': M=json.load(open(O+'zou/zou.json')); b=open(O+'zou/zou.bin','rb').read(); m=M[0]
    else: M=json.load(open(O+'kib/kib.json')); b=open(O+'kib/kib.bin','rb').read(); m=M[k]
    p=np.frombuffer(b,np.int16,m['n']*3,m['op']).reshape(-1,3)/32767*m['q']; a=np.frombuffer(b,np.int8,m['n']*4,m['oa']).reshape(-1,4)/127; I=np.frombuffer(b,np.uint16,m['i'],m['oi']).reshape(-1,3); return p,a,I
def draw(j):
    k,ang,el=j; p,na,I=load(k); c,s=np.cos(ang),np.sin(ang); f=lambda v:(v[:,0]*c-v[:,2]*s,v[:,1],v[:,0]*s+v[:,2]*c); X,Y,Z=f(p); Y2=Y*np.cos(el)-Z*np.sin(el); Z2=Y*np.sin(el)+Z*np.cos(el)
    if k!='ukishima': kp=Y>-.6
    nx,ny,nz=f(na[:,:3]); q=(W-24)/max(X.max()-X.min(),Y2.max()-Y2.min()); sx=(X-(X.max()+X.min())/2)*q+W/2; sy=W/2-(Y2-(Y2.max()+Y2.min())/2)*q; zb=np.full((W,W),-1e9); L=np.zeros((W,W)); l=np.clip(-nx*.62+ny*.62+nz*.42,0,1)*(.35+.65*na[:,3])
    for t in I:
        x=sx[t];y=sy[t];x0,x1=int(max(0,x.min())),int(min(W-1,x.max()+1));y0,y1=int(max(0,y.min())),int(min(W-1,y.max()+1)); d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-6 or x1<x0 or y1<y0: continue
        yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; u=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/d; v=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/d; w=1-u-v; ok=(u>=-.01)&(v>=-.01)&(w>=-.01); z=u*Z2[t[0]]+v*Z2[t[1]]+w*Z2[t[2]]; ok&=z>zb[yy,xx]
        if ok.any(): L[yy[ok],xx[ok]]=(u*l[t[0]]+v*l[t[1]]+w*l[t[2]])[ok]; zb[yy[ok],xx[ok]]=z[ok]
    M=zb>-1e8; L=nd.gaussian_filter(L,1.6)*(1 if k!='zou' else 1.5)+(.13 if k=='zou' else 0); R=(X.max()-X.min()+Y.max()-Y.min())/2; zz=np.where(M,zb,zb[M].min()-R); g=np.maximum(np.abs(nd.sobel(zz,0)),np.abs(nd.sobel(zz,1)))/8
    ink=np.clip((g/R-.018)*60,0,1); ol=nd.binary_dilation(M,iterations=4)&~nd.binary_erosion(M,iterations=1); ink=np.maximum(ink,ol*1.)
    yy,xx=np.mgrid[0:W,0:W]; h1=(np.sin((xx+yy*.9)*.62)+1)/2; h2=(np.sin((xx-yy*1.1)*.62)+1)/2; ink=np.maximum(ink,M*np.clip((h1-L*2.6+.10)*3,0,1)); ink=np.maximum(ink,M*np.clip((h2-L*5.5+.05)*3,0,1)); ink=np.maximum(ink,M*np.clip((.07-L)*18,0,1))
    if k=='me': # 瞳
        e=np.array([0,9.4,2.55]); ex=(e[0]*c-e[2]*s); ez=e[0]*s+e[2]*c; ey=e[1]*np.cos(el)-ez*np.sin(el); ux=(ex-(X.max()+X.min())/2)*q+W/2; uy=W/2-(ey-(Y2.max()+Y2.min())/2)*q; r=np.hypot(xx-ux,(yy-uy)*1.05); ink=np.where(r<1.35*q,np.maximum(ink*0,(r>1.22*q)*1.+(r<.62*q)*1.+((r>.62*q)&(r<1.22*q))*np.clip(np.sin(np.arctan2(yy-uy,xx-ux)*22)*1.2,0,1)*.8),ink); ink=np.clip(ink,0,1); ink=np.where(np.hypot(xx-ux+.25*q,yy-uy+.25*q)<.2*q,0,ink)
    A=nd.binary_dilation(M,iterations=4)*1.; C=np.array([206,188,152])*(1-ink[...,None])+np.array([46,33,24])*ink[...,None]; im=Image.fromarray(np.dstack([C,A*255]).astype(np.uint8),'RGBA'); return im.resize((OUT,OUT),Image.LANCZOS)
J=[('te',.35,.12),('dokuro',.45,.1),('abara',.9,.18),('wa',.35,.08),('maki',.2,.12),('men',.35,.05),('sharin',.3,.08),('okan',.3,.32),('hebi',1.25,.1),('ukishima',.2,.0),('me',.35,.05),('ken1',.35,.1),('kagari',.2,.12),('zou',.35,.05),('fune',.75,.12),('ikari',.35,.05),('tobira',.35,.05),('kujira',1.1,.05)]
if __name__=='__main__':
    # 仕上げ済みの剣の束は out/ に在る
    import zlib
    MM=json.load(open(O+'kib/out/kib.json')); B=zlib.decompress(open(O+'kib/out/kib.bin','rb').read(),-15); _l=load
    def load(k):
        if k!='ken1': return _l(k)
        m=MM[k]; p=np.frombuffer(B,np.int16,m['n']*3,m['op']).reshape(-1,3)/32767*m['q']; a=np.frombuffer(B,np.int8,m['n']*4,m['oa']).reshape(-1,4)/127; return p,a,np.frombuffer(B,np.uint16,m['i'],m['oi']).reshape(-1,3)
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(draw,J))
    o=Image.new('RGBA',(OUT*7,OUT*3)); 
    for i,r in enumerate(R): o.paste(r,(i%7*OUT,i//7*OUT))
    o.save(O+'chizu/out/sumi.webp',quality=88,method=6); b=Image.new('RGB',o.size,(178,160,126)); b.paste(o,(0,0),o); b.save(O+'chizu/t2.png')
