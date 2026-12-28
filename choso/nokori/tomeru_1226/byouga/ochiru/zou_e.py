import json,numpy as np,sys
from PIL import Image
b=open('zou/zou.bin','rb').read(); M=json.load(open('zou/zou.json')); W,Hh=420,560; out=Image.new('RGB',(W*6,Hh*2))
for mi,m in enumerate(M):
    p=np.frombuffer(b,np.int16,m['n']*3,m['op']).reshape(-1,3)/32767*m['q']; na=np.frombuffer(b,np.int8,m['n']*4,m['oa']).reshape(-1,4)/127; I=np.frombuffer(b,np.uint16,m['i'],m['oi']).reshape(-1,3)
    for vi,ang in enumerate((M[mi].get('a',0),2.2)):
        a={'shio':170,'oto':150,'kuro':200,'sake':40,'shimo':120,'ashi':100}[m['id']]*np.pi/180+(0.5 if vi==0 else 2.6)
        c,s=np.cos(a),np.sin(a); X=p[:,0]*c-p[:,2]*s; Z=p[:,0]*s+p[:,2]*c; k=Hh/108; sx=X*k+W/2; sy=Hh-30-p[:,1]*k
        n=na[:,:3]; nx=n[:,0]*c-n[:,2]*s; nz=n[:,0]*s+n[:,2]*c; L=np.array([.55,.6,.58]); im=np.zeros((Hh,W,3)); im[:]=(.55,.6,.66); zb=np.full((Hh,W),-1e9)
        for t in I:
            x=sx[t];y=sy[t];x0,x1=int(max(0,x.min())),int(min(W-1,x.max()+1));y0,y1=int(max(0,y.min())),int(min(Hh-1,y.max()+1))
            if x1<x0 or y1<y0: continue
            d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
            if abs(d)<1e-6: continue
            yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; u=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/d; v=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/d; w=1-u-v; ok=(u>=0)&(v>=0)&(w>=0); z=u*Z[t[0]]+v*Z[t[1]]+w*Z[t[2]]; ok&=z>zb[yy,xx]
            if not ok.any(): continue
            q=[u*f[t[0]]+v*f[t[1]]+w*f[t[2]] for f in (nx,n[:,1],nz,na[:,3])]; sg=np.where(q[2]<0,-1,1); l=np.clip((q[0]*L[0]+q[2]*L[2])*sg+q[1]*L[1],0,1); col=(.25*q[3]+.75*l)*q[3]
            im[yy[ok],xx[ok]]=col[ok][:,None]*np.array([1,.97,.9]); zb[yy[ok],xx[ok]]=z[ok]
        out.paste(Image.fromarray((np.clip(im,0,1)**.45*255).astype(np.uint8)),(mi*W,vi*Hh))
out.resize((W*4,int(Hh*2*4/6))).save('zou_e.png')
