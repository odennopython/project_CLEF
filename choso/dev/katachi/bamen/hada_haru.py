#!/usr/bin/env python3
"""ほかの土地の崖に、彫った岩肌（js/iwahada.js）を張る所を決める：hada_haru.py <hada_yomu.cjs の出力>…　→ js/iwahada_hoka.js（docs/81 §31）
自然の急な所だけ。道・鐘・品・戸・人の作った物・敵の足もとには張らない"""
import json,sys,os,re,base64,numpy as np
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); OUT={}
DIPS={'shio':[.10,-.06],'ashi':[-.16,.08],'oto':[.05,.12],'kuro':[.02,-.03],'sake':[-.20,-.10],'shimo':[.14,.16]}
NAT=re.compile(r'(boulder|greyrock|mossrock|rock\d|shorerock|log_|stub|coral|driftwood|slab_a|tree|pine|basalt|bones|shell_heap|willow|slag|grass|fern|branch|snowdrift|icicle)')
for f in sys.argv[1:]:
    D=json.load(open(f)); X0,Z0,nx,nz=(D[k] for k in('X0','Z0','nx','nz')); H=np.array(D['H']).reshape(nz,nx); C=np.array(D['C']).reshape(nz,nx); xs=X0+np.arange(nx)/2; zs=Z0+np.arange(nz)/2; X,Z=np.meshgrid(xs,zs); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); W=np.ones_like(H)
    def nuku(x,z,r,s):
        global W; W=np.minimum(W,sm(r,r+s,np.hypot(X-x,Z-z)))
    for k,i,x,y,z,s,r,h,dy,a in D['O']:
        if not NAT.match(k) and dy<1.6: nuku(x,z,min(r,12)*.85+.8,2)
    for n,k,x,z,r,*y in D['Q']:
        if k in('items','doors','talk','npc','foes'): nuku(x,z,2.2,2)
    for b in D['B']: nuku(b[1],b[2],8,3)
    for l in D['L']: nuku(l[0],l[2],1.2,1.5)
    M=np.array(D['michi']).reshape(nz,nx)
    if (M>70).any(): W*=sm(2,4,nd.distance_transform_edt(~(M>70))/2)
    W*=1-nd.gaussian_filter(nd.binary_dilation(np.isin(C,(1,3,4,10)),iterations=3).astype(float),1.5); W*=sm(.1,.9,H-D['mizu']); W*=sm(1,6,np.minimum.reduce([X-X0,X0+160-X,Z-Z0,Z0+160-Z]))
    g=nd.gaussian_filter(H,1.8); T=np.hypot(*np.gradient(g,.5)); near=nd.binary_opening(T>.72,iterations=3); near=nd.binary_dilation(near,iterations=5)
    # 鐘に近い方から 3,400m² まで
    d9=np.hypot(X-X0-80,Z-Z0-80); q=np.sort(d9[(near)&(W>.3)]); R=float(q[min(len(q)-1,3400*4)]); W=nd.gaussian_filter(W,1.)*near*sm(R+3,R-6,d9); A=W[::2,::2]; j,i=np.where(A>.05); j0,j1,i0,i1=j.min(),j.max()+1,i.min(),i.max()+1; A=A[j0:j1,i0:i1]; ar=float((A>.3).sum())
    b=np.round(np.clip(A,0,1)*15).astype(np.uint8).ravel(); b=np.append(b,np.uint8(0)) if len(b)&1 else b; gm=float(np.clip(.2*np.sqrt(ar/2400),.2,.26))
    OUT[D['r']+'_'+D['id']]={'x':int(X0+i0),'z':int(Z0+j0),'w':int(A.shape[1]),'h':int(A.shape[0]),'g':round(gm,2),'e':3.0,'s':.85,'dip':DIPS[D['r']],'m':base64.b64encode((b[0::2]|b[1::2]<<4).tobytes()).decode()}; print(D['r'],D['id'],'張る広さ',int(ar),'m²','目',round(gm,2))
open(HERE+'/../../js/iwahada_hoka.js','w').write('// ほかの土地の、彫った岩肌を張る所（docs/81 §31）。katachi/bamen/hada_haru.py が書き出す。手で直さない\nexport const HADA_HOKA = '+json.dumps(OUT,separators=(',',':'))+';\n')
