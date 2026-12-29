#!/usr/bin/env python3
"""面の裏返りを探す：omote.py 名…（CHOSO_KIT の npz）。材ごとに、面の向きと頂点の法線が逆の三角の割合と、閉じた形の体積の符号を出す"""
import sys,os,json,numpy as np
for n in sys.argv[1:]:
    z=np.load(f"{os.environ['CHOSO_KIT']}/{n}.npz"); P,N,I=z['P'].astype(float),z['N'][:,:3]/127.,z['I'].reshape(-1,3).astype(int); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); a=np.einsum('ij,ij->i',f,N[I].mean(1))<0; c=P[I].mean(1); out=[]
    for m,o,k in json.loads(str(z['g'])): q=slice(o//3,(o+k)//3); T=I[q]; m0=P[T].reshape(-1,3).mean(0); v=np.einsum('ij,ij',P[T[:,0]]-m0,np.cross(P[T[:,1]]-m0,P[T[:,2]]-m0))/6; out.append(f'{m} 逆{a[q].mean()*100:.0f}% 体積{v:+.4f}')
    print(n,' / '.join(out))
