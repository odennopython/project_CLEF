import json,numpy as np
from PIL import Image,ImageDraw
b=open('kib/kib.bin','rb').read(); M=json.load(open('kib/kib.json')); K=list(M); W=300; out=Image.new('RGB',(W*6,W)); 
def draw(m,ang,el=.22):
    p=np.frombuffer(b,np.int16,m['n']*3,m['op']).reshape(-1,3)/32767*m['q']; na=np.frombuffer(b,np.int8,m['n']*4,m['oa']).reshape(-1,4)/127; I=np.frombuffer(b,np.uint16,m['i'],m['oi']).reshape(-1,3); c,s=np.cos(ang),np.sin(ang); f=lambda v:(v[:,0]*c-v[:,2]*s, v[:,1], v[:,0]*s+v[:,2]*c)
    X,Y,Z=f(p); Y2=Y*np.cos(el)-Z*np.sin(el)*-1*-1; Y2=Y*np.cos(el)-Z*np.sin(el); Z2=Y*np.sin(el)+Z*np.cos(el); nx,ny,nz=f(na[:,:3]); k=(W-20)/max(X.max()-X.min(),Y2.max()-Y2.min()); sx=(X-(X.max()+X.min())/2)*k+W/2; sy=W/2-(Y2-(Y2.max()+Y2.min())/2)*k; im=np.zeros((W,W,3)); im[:]=(.45,.5,.56); zb=np.full((W,W),-1e9); l=np.clip(nx*.55+ny*.6+nz*.58,0,1); col=(.2*na[:,3]+.8*l)*na[:,3]
    for t in I:
        x=sx[t];y=sy[t];x0,x1=int(max(0,x.min())),int(min(W-1,x.max()+1));y0,y1=int(max(0,y.min())),int(min(W-1,y.max()+1)); d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-6 or x1<x0 or y1<y0: continue
        yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; u=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/d; v=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/d; w=1-u-v; ok=(u>=-.01)&(v>=-.01)&(w>=-.01); z=u*Z2[t[0]]+v*Z2[t[1]]+w*Z2[t[2]]; ok&=z>zb[yy,xx]
        if ok.any(): im[yy[ok],xx[ok]]=(u*col[t[0]]+v*col[t[1]]+w*col[t[2]])[ok][:,None]; zb[yy[ok],xx[ok]]=z[ok]
    return Image.fromarray((np.clip(im,0,1)**.45*255).astype(np.uint8))
from concurrent.futures import ProcessPoolExecutor
if __name__=='__main__':
    J=[(M[k],a) for k in ('men',) for a in (0,.5,1.5,2.6,3.4,-1.0)]
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(draw,[j[0] for j in J],[j[1] for j in J]))
    for i,r in enumerate(R):
        ImageDraw.Draw(r).text((6,4),'x',fill=(255,220,120)); out.paste(r,(i%6*W,i//6*W))
    out.save('kib_e.png')
