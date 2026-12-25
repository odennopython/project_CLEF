"""遠景の合成形の見立て：区画の三角を、離れた目から寄せて描く。 python mitate.py out.png <hlod.bin>… -- 名,x,z,距離,方角(度),幅(m)[,高さ] …  列＝ファイル、行＝場所"""
import sys,zlib,numpy as np;from PIL import Image,ImageDraw
H='/home/user/project_CLEF/choso/game/assets/world/height.bin'
def yomu(f):
    b=zlib.decompress(open(f,'rb').read(),-15);off=np.frombuffer(b[:4800],'<u4').reshape(400,3);nv=int(off[:,1].sum());ni=int(off[:,2].sum());p=4800;P=np.zeros((nv,3));C=np.zeros((nv,3));u=lambda z:(z>>1)^-(z&1)
    for k in range(3): z=np.frombuffer(b,'u1',nv,p).astype(np.int64)|np.frombuffer(b,'u1',nv,p+nv).astype(np.int64)<<8;p+=2*nv;P[:,k]=u(z)
    for k in range(3): C[:,k]=np.frombuffer(b,'u1',nv,p);p+=nv
    z=sum(np.frombuffer(b,'u1',ni,p+k*ni).astype(np.int64)<<(8*k) for k in range(3));J=u(z);o=[];a=c=0
    for t in range(400):
        n,m=int(off[t,1]),int(off[t,2])
        if not m: o.append(None);continue
        q=(np.cumsum(P[a:a+n],0).astype(np.int64)&65535).astype(float);col=(np.cumsum(C[a:a+n],0).astype(np.int64)&255)/255.;j=np.cumsum(J[c:c+m]).reshape(-1,3);x0=t%20*256-2560-128;z0=t//20*256-2560-128;o.append((np.stack([q[:,0]/65535*512+x0,q[:,1]/65535*640-64,q[:,2]/65535*512+z0],1),col**2*3,j));a+=n;c+=m
    return o,off
N=2561;b=np.frombuffer(zlib.decompress(open(H,'rb').read(),-15),np.uint8);z=b[:N*N].astype(np.int64)|(b[N*N:2*N*N].astype(np.int64)<<8);d=(z>>1)^-(z&1);HC=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
def egaku(T,x,z,D,az,w,hh=None,me=3.,W=560,HH=300):
    y=HC[int((z+2560)/2),int((x+2560)/2)] if hh is None else hh;a=np.radians(az);e=np.array([x+np.sin(a)*D,0,z+np.cos(a)*D]);e[1]=max(3,HC[int(np.clip((e[2]+2560)/2,0,2560)),int(np.clip((e[0]+2560)/2,0,2560))]+me);f=np.array([x,y+w*.22,z])-e;f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f);foc=W/(w/D);im=np.tile(np.linspace([.55,.60,.66],[.78,.76,.72],HH)[:,None],(1,W,1));zb=np.full((HH,W),1e9)
    def ras(P,C,J,fl=0):
        q=P-e;zc=q@f;X=W/2+q@r/zc*foc;Y=HH/2-q@u/zc*foc;tri=J[(zc[J].min(1)>5)];bx=np.stack([X[tri].min(1),X[tri].max(1),Y[tri].min(1),Y[tri].max(1)],1);k=(bx[:,1]>0)&(bx[:,0]<W)&(bx[:,3]>0)&(bx[:,2]<HH)
        for t,(x0,x1,y0,y1) in zip(tri[k],bx[k]):
            i0,i1,j0,j1=max(0,int(x0)),min(W,int(x1)+2),max(0,int(y0)),min(HH,int(y1)+2);gx,gy=np.meshgrid(np.arange(i0,i1)+.5,np.arange(j0,j1)+.5);ax,bx_,cx=X[t];ay,by,cy=Y[t];dd=(by-cy)*(ax-cx)+(cx-bx_)*(ay-cy)
            if abs(dd)<1e-9: continue
            l0=((by-cy)*(gx-cx)+(cx-bx_)*(gy-cy))/dd;l1=((cy-ay)*(gx-cx)+(ax-cx)*(gy-cy))/dd;l2=1-l0-l1;m=(l0>=-.001)&(l1>=-.001)&(l2>=-.001);zz=l0*zc[t[0]]+l1*zc[t[1]]+l2*zc[t[2]];s=zb[j0:j1,i0:i1];m&=zz<s
            if m.any(): c=(l0[m][:,None]*C[t[0]]+l1[m][:,None]*C[t[1]]+l2[m][:,None]*C[t[2]]);s[m]=zz[m];im[j0:j1,i0:i1][m]=c
    g=np.arange(-w*1.1,w*1.1,6.);gx,gz=np.meshgrid(x+g,z+g);ix=np.clip((gx+2560)/2,0,2560).astype(int);iz=np.clip((gz+2560)/2,0,2560).astype(int);P=np.stack([gx,HC[iz,ix],gz],-1).reshape(-1,3);n=len(g);i=np.arange(n*n).reshape(n,n);J=np.concatenate([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]);s=np.gradient(HC[iz,ix].reshape(n,n),6.);l=np.clip(.55-.25*s[1]+.2*s[0],.2,1).ravel();ras(P,l[:,None]*np.array([.32,.27,.22]),J)
    for t in range(400):
        if T[t] is None: continue
        cx=t%20*256-2560+128;cz=t//20*256-2560+128
        if abs(cx-x)<w*1.1+128 and abs(cz-z)<w*1.1+128: ras(*T[t])
    return Image.fromarray((np.clip(np.clip(im*1.15,0,1)**(1/2.2),0,1)*255).astype('u1'))
if __name__=='__main__':
    i=sys.argv.index('--');FS=sys.argv[2:i];B=[yomu(f) for f in FS];SP=[a.split(',') for a in sys.argv[i+1:]];o=Image.new('RGB',(564*len(FS),324*len(SP)),(20,20,20));dr=ImageDraw.Draw(o)
    from PIL import ImageFont;import glob;ft=None
    for p in glob.glob('/usr/share/fonts/**/*CJK*',recursive=True)+glob.glob('/usr/share/fonts/**/*.ttf',recursive=True):
        try: ft=ImageFont.truetype(p,15);break
        except Exception: pass
    for r,s in enumerate(SP):
        for c,(T,off) in enumerate(B):
            x,z=float(s[1]),float(s[2]);t=int((z+2560)//256)*20+int((x+2560)//256);o.paste(egaku(T,x,z,*[float(v) for v in s[3:6]],*[float(v) for v in s[6:8]]),(564*c,324*r+22));dr.text((564*c+4,324*r+2),f'{s[0]} {s[3]}m 三角{off[t,2]//3}',fill=(230,230,230),font=ft)
    o.save(sys.argv[1])
    for f,(T,off) in zip(FS,B): print(f,'点',off[:,1].sum(),'三角',off[:,2].sum()//3)
