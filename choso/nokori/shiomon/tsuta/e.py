"""蔦の形を、本編の色の式（立ち枯れ）に寄せて描く"""
import json,sys,numpy as np;from PIL import Image
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def kaku(J,W=620,H=620,ox=.55,view=(.25,.1),dead=1):
    im=np.ones((H,W,3))*.30;tx=np.random.default_rng(2).normal(size=(H//6,W//6));im*=1+.12*np.repeat(np.repeat(tx,6,0),6,1)[:H,:W,None] if H%6==0 else 1
    Z=np.full((H,W),-9.);P=np.array(J['P']).reshape(-1,3);D=np.array(J['D']).reshape(-1,3);N=np.array(J['N']).reshape(-1,3);K=np.array(J['K']).reshape(-1,4);I=np.array(J['I']).reshape(-1,3);pt=np.round(K[:,2]).astype(int);sz=np.ones(len(P));lf=(pt==0)
    if dead: sz[lf]=np.where(K[lf,3]>=.72,.8,0);sz[pt==2]=0
    Q=P+D*sz[:,None];N=N/np.linalg.norm(N,axis=1)[:,None];L=np.array([-.4,.65,.65]);c2=np.array([.19,.115,.05]);kw=K[:,3];bo=np.array([.225,.185,.13])+(np.array([.415,.355,.265])-np.array([.225,.185,.13]))*ss(.15,.85,kw*.55+.2)[:,None];c=c2+(bo-c2)*np.where(pt==1,.9,.72)[:,None];c=c*(.80+.42*kw[:,None]) if not dead else c;ao=.26+(1-.26)*ss(0,.75,K[:,0]);C=c*(.35+.9*np.abs(N@L))[:,None]*ao[:,None]*1.25;C[lf]*=1.0
    sc=min(W,H)*.92;X=(Q[:,0]+ox)*sc+20;y0=Q[:,1].max();Y=(y0-Q[:,1])*sc+20
    for t in I:
        x,y,z,cc=X[t],Y[t],Q[t,2],C[t];a0,a1,b0,b1=int(max(0,x.min())),int(min(W-1,x.max()+1)),int(max(0,y.min())),int(min(H-1,y.max()+1))
        if a1<=a0 or b1<=b0: continue
        gx,gy=np.meshgrid(np.arange(a0,a1+1)+.5,np.arange(b0,b1+1)+.5);d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-6: continue
        u=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/d;v=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/d;w=1-u-v;m=(u>=-.001)&(v>=-.001)&(w>=-.001);zz=u*z[0]+v*z[1]+w*z[2];s=Z[b0:b1+1,a0:a1+1];m&=zz>s;s[m]=zz[m];im[b0:b1+1,a0:a1+1][m]=(u[...,None]*cc[0]+v[...,None]*cc[1]+w[...,None]*cc[2])[m]
    return (np.clip(im,0,1)**(1/2.2)*255).astype('u1')
A,B=json.load(open('mae.json')),json.load(open('ato.json'));r=[np.hstack([kaku(J[n],624,624,dead=q) for J in(A,B)]) for n,q in(('climb0',1),('climb0',0),('climb1',1),('vine0',1))];Image.fromarray(np.vstack([np.hstack(r[:2]),np.hstack(r[2:])])).resize((1660,830)).save('katachi.png')
