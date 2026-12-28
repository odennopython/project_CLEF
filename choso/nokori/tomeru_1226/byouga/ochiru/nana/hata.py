# 立ち旗：平らな一枚を、裂けて垂れた布に替える（骨組みはそのまま）。python3 hata.py <形>
import json,sys,os,numpy as np
O=sys.argv[1]+'/assets/'; p=O+'kit.json'; J=json.load(open(p)); PI=np.pi
CL={'banner':(('dyed','burlap'),3),'banner_b':(('linen','dyed'),7),'banner_c':(('burlap','linen'),12)}
def nuno(x0,x1,y0,y1,z0,sd,mats):
    r=np.random.default_rng(sd); C=15; R=34; u=np.linspace(0,1,C); W=x1-x0; H=y1-y0; cut=sorted(r.choice(np.arange(2,C-2),4,replace=False)); cut=[c for i,c in enumerate(cut) if i==0 or c-cut[i-1]>1]; seg=np.zeros(C-1,int)
    for c in cut: seg[c:]+=1
    ns=seg.max()+1; ln=1-r.uniform(.0,.30,ns); st=r.uniform(.42,.80,ns+1); P=[];A=[];T=[[],[]]; n=lambda a,s:np.interp(a*7+s*3.1,np.arange(40),np.random.default_rng(sd+5).uniform(-1,1,40))
    for side in (0,1):
        for s in range(ns):
            cs=[c for c in range(C-1) if seg[c]==s]; cols=list(range(cs[0],cs[-1]+2)); base=len(P); m=len(cols)
            for j in range(R+1):
                v=j/R
                for c in cols:
                    uu=u[c]; hem=ln[s]*(1-.05*abs(n(uu*2.3,s)))-(.035*((c*7+s)%3)); vv=v*hem; op=max(0,vv-(st[s] if c==cols[0] and s>0 else st[s+1] if c==cols[-1] and s<ns-1 else 9)); sh=(+1 if c==cols[0] else -1)*op*.16 if op>0 else 0; sway=(.10*np.sin(s*2.1+1)*max(0,vv-.4)**1.3)
                    fo=np.sin(uu*PI*2*3.4+sd+vv*1.6)*.030*(.35+vv)+np.sin(uu*PI*2*1.3+sd*2+vv*3.)*.045*vv; x=x0+W*uu+sh+sway*W+.012*np.sin(vv*19+c); y=y1-H*vv+(.035*np.sin(uu*PI*5)**2*-1 if j==0 else 0); z=z0+fo+.05*np.sin(vv*2.6+s)*vv
                    d=np.cos(uu*PI*2*3.4+sd+vv*1.6)*.030*(.35+vv)*2*PI*3.4/W; nx,nz=-d,1.; l=np.hypot(nx,nz); g=1 if side==0 else -1; P.append((x,y,z+(.004 if side==0 else -.004))); A.append((nx/l*g,0,nz/l*g,.55+.45*np.clip(.5+np.sin(uu*PI*2*3.4+sd+vv*1.6)*.6*g,0,1)))
            for j in range(R):
                for k in range(m-1):
                    a=base+j*m+k; q=[a,a+m,a+1,a+1,a+m,a+m+1]; q=q if side==0 else q[::-1]; v=(j+.5)/R; uu=(u[cols[k]]+u[cols[k+1]])/2; band=v<.055 or .11<v<.135 or ((uu-.5)*W)**2+((v-.36)*H)**2<(.23*W)**2 and ((uu-.5)*W)**2+((v-.36)*H)**2>(.12*W)**2; T[1 if band else 0].append(q)
    return np.array(P,np.float32),np.array(A),[np.array(t).ravel() for t in T]
for n,(mt,sd) in CL.items():
    k=J[n]
    if k.get('nuno'): continue
    f=O+k['f']; b=open(f,'rb').read(); v,o=k['v'],k['o']; P=np.frombuffer(b,np.float32,v*3,o).reshape(-1,3); na=np.frombuffer(b,np.int8,v*4,o+v*12).reshape(-1,4); uv=np.frombuffer(b,np.uint16,v*2,o+v*16).reshape(-1,2); I=np.frombuffer(b,np.uint16,k['i'],o+v*20).astype(int); ci=I[:1224]; ri=I[1224:]; c=np.unique(ci); keep=np.unique(ri); mp=np.full(v,-1); mp[keep]=np.arange(len(keep)); lo,hi=P[c].min(0),P[c].max(0); Q,A,T=nuno(lo[0],hi[0],lo[1],hi[1],(lo[2]+hi[2])*.5*.6+.03,sd,mt)
    nk=len(keep); P2=np.concatenate([P[keep],Q]).astype(np.float32); N2=np.concatenate([na[keep],np.round(A*127).astype(np.int8)]).astype(np.int8); U2=np.concatenate([uv[keep],np.zeros((len(Q),2),np.uint16)]).astype(np.uint16); I2=np.concatenate([T[0]+nk,T[1]+nk,mp[ri]]).astype(np.uint16); g=[[mt[0],0,len(T[0])],[mt[1],len(T[0]),len(T[1])]]; o2=len(T[0])+len(T[1])
    for m,a,cn in k['g'][1:]: g.append([m,a-1224+o2,cn])
    pad=(-len(b))%4; o=len(b)+pad; os.remove(f); open(f,'wb').write(b+b'\0'*pad+P2.tobytes()+N2.tobytes()+U2.tobytes()+I2.tobytes()); k.update(v=len(P2),i=len(I2),o=o,g=g,mat=mt[0],nuno=1); print(n,len(P2),len(I2)//3)
os.remove(p); json.dump(J,open(p,'w'),separators=(',',':'))
