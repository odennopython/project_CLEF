# 姿勢の下見：遊びの式（pose.js）と同じ回し方で骨を曲げて描く
import json,sys,subprocess,numpy as np; sys.path.insert(0,'/tmp/claude-0/s/678062605581/scratchpad/omoi/nana'); import miru; from PIL import Image
from concurrent.futures import ProcessPoolExecutor
D=miru.D
def one(j):
    k,ps,ang,el=j; M=json.load(open(D+k+'.json')); b=open(D+k+'.bin','rb').read(); m=M['L'][1]; p=np.frombuffer(b,np.int16,m['n']*3,m['p']).reshape(-1,3)/32767*m['q']; na=np.frombuffer(b,np.int8,m['n']*4,m['a']).reshape(-1,4)/127; si=np.frombuffer(b,np.uint8,m['n']*4,m['s']).reshape(-1,4); sw=np.frombuffer(b,np.uint8,m['n']*4,m['w']).reshape(-1,4)/255; I=np.frombuffer(b,np.uint16,m['i'],m['x']).reshape(-1,3)
    out=json.loads(subprocess.run(['node',D+'pose_dump.mjs',k,json.dumps(ps)],capture_output=True,text=True).stdout); Ms=np.array(out).reshape(-1,4,4).transpose(0,2,1); P=np.concatenate([p,np.ones((len(p),1))],1); q=sum((np.einsum('nij,nj->ni',Ms[si[:,i]],P)*sw[:,i:i+1])[:,:3] for i in (0,1)); nn=sum((np.einsum('nij,nj->ni',Ms[si[:,i]][:,:3,:3],na[:,:3])*sw[:,i:i+1]) for i in (0,1)); W=480; c,s=np.cos(ang),np.sin(ang); f=lambda v:(v[:,0]*c-v[:,2]*s,v[:,1],v[:,0]*s+v[:,2]*c); X,Y,Z=f(q); Y2=Y*np.cos(el)-Z*np.sin(el); Z2=Y*np.sin(el)+Z*np.cos(el); nx,ny,nz=f(nn); K=(W-10)/26; sx=X*K+W/2; sy=W*.72-Y2*K; im=np.full((W,W),.42); zb=np.full((W,W),-1e9); l=np.clip(-nx*.4+ny*.65+nz*.5,0,1); col=(.16+.85*l)*(.3+.7*na[:,3])
    for t in I:
        x=sx[t];y=sy[t];x0,x1=int(max(0,x.min())),int(min(W-1,x.max()+1));y0,y1=int(max(0,y.min())),int(min(W-1,y.max()+1)); d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-6 or x1<x0 or y1<y0: continue
        yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; u=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/d; v=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/d; w=1-u-v; ok=(u>=-.01)&(v>=-.01)&(w>=-.01); z=u*Z2[t[0]]+v*Z2[t[1]]+w*Z2[t[2]]; ok&=z>zb[yy,xx]
        if ok.any(): im[yy[ok],xx[ok]]=(u*col[t[0]]+v*col[t[1]]+w*col[t[2]])[ok]; zb[yy[ok],xx[ok]]=z[ok]
    g=int(sy.max()) if 0 else int(W*.72); im[g:g+1,:]=.2; return Image.fromarray((np.clip(im,0,1)**.5*255).astype(np.uint8))
if __name__=='__main__':
    J=json.loads(sys.argv[1])
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(one,J))
    c=4; o=Image.new('L',(480*c,480*((len(J)+c-1)//c))); [o.paste(r,(i%c*480,i//c*480)) for i,r in enumerate(R)]; o.save(D+'pose.png')
