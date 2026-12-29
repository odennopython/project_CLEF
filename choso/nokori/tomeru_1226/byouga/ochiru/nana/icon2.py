import json,sys,numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
D='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'; MC=np.array([(.62,.64,.68),(.27,.26,.27),(.62,.44,.18),(.36,.235,.14),(.24,.15,.105),(.55,.45,.30),(.8,.75,.6),(.9,.9,.86),(.2,.2,.23),(.6,.8,.9),(.8,.5,.4),(.45,.32,.3),(1,.76,.3),(.12,.32,.32),(.5,.48,.44),(.9,.4,.12)])
def draw(k,W=1152,H=576):
    m=json.load(open(D+f'w/{k}.json')); b=open(D+f'w/{k}.bin','rb').read(); n=m['v']; P=np.frombuffer(b,np.float32,n*3).reshape(-1,3); na=np.frombuffer(b,np.int8,n*4,n*20).reshape(-1,4)/127; am=np.frombuffer(b,np.uint8,n*4,n*24).reshape(-1,4); I=np.frombuffer(b,np.uint16,m['i'],n*28).reshape(-1,3); a=(-1.05 if k in ('hotate','ashitaba','kanekake','rotobira','kamenoko','koorimado','funaita') else .42); c,s=np.cos(a),np.sin(a); rot=lambda v:np.stack([v[:,0]*c+v[:,2]*s,v[:,1],-v[:,0]*s+v[:,2]*c],1); t=(-.35 if k in ('hotate','ashitaba','kanekake','rotobira','kamenoko','koorimado','funaita') else -1.13); ct,st=np.cos(t),np.sin(t); r2=lambda v:np.stack([v[:,0]*ct-v[:,1]*st,v[:,0]*st+v[:,1]*ct,v[:,2]],1); p=r2(rot(P)); nn=r2(rot(na[:,:3])); lo,hi=p.min(0),p.max(0); q=min((W-50)/(hi[0]-lo[0]),(H-40)/(hi[1]-lo[1])); X=(p[:,0]-(lo[0]+hi[0])/2)*q+W/2; Y=H/2-(p[:,1]-(lo[1]+hi[1])/2)*q
    L=np.array([-.45,.70,.55]); L/=np.linalg.norm(L); df=np.clip(nn@L,0,1); hv=L+np.array([0,0,1]); hv/=np.linalg.norm(hv); mt=am[:,0]&15; sp=np.clip(nn@hv,0,1)**np.where(mt<3,38,9)*np.where(mt==0,.85,np.where(mt<3,.45,.10)); col=MC[mt]*(.72+.42*am[:,1:2]/255)*((.20+.95*df)*(.35+.65*na[:,3]))[:,None]+(sp*na[:,3])[:,None]*np.array([1,.97,.9]); col+=np.clip(1-nn[:,2:3],0,1)**3*.10
    im=np.zeros((H,W,3)); A=np.zeros((H,W)); zb=np.full((H,W),-1e9)
    for f in I:
        x,y=X[f],Y[f]; x0,x1=int(max(0,x.min())),int(min(W-1,x.max()+1)); y0,y1=int(max(0,y.min())),int(min(H-1,y.max()+1)); d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-6 or x1<x0 or y1<y0: continue
        yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; u=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/d; v=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/d; w=1-u-v; ok=(u>=-.02)&(v>=-.02)&(w>=-.02); z=u*p[f[0],2]+v*p[f[1],2]+w*p[f[2],2]; ok&=z>zb[yy,xx]
        if ok.any(): im[yy[ok],xx[ok]]=(u[...,None]*col[f[0]]+v[...,None]*col[f[1]]+w[...,None]*col[f[2]])[ok]; zb[yy[ok],xx[ok]]=z[ok]; A[yy[ok],xx[ok]]=1
    o=Image.fromarray(np.dstack([np.clip(im,0,1)**.62*255,A*255]).astype(np.uint8),'RGBA').resize((384,192),Image.LANCZOS); o.save(D+f'i/{k}.webp',quality=90,method=6); return o
K=__import__('sys').argv[1:] or ['sokotsuki','katakaji','hobashira','modorimori','funagui','honui','ondo']
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex: R=list(ex.map(draw,K))
    s=Image.new('RGB',(4*400,2*200),(26,26,28)); [s.paste(r,(i%4*400,i//4*200),r) for i,r in enumerate(R)]; s.save(D+'mihon.png')
