"""塩の壁の陰を、網の上でならす（抉れの縁に、櫛の様な黒い筋が出ていた）。 python toke_ao.py   一度だけ効く"""
import glob,json,numpy as np
for f in sorted(glob.glob('kitc/shio_toke_*.npz')):
    d=dict(np.load(f))
    if 'ao_narashi' in d: continue
    P=d['P'];N=d['N'].astype(float);I=d['I'].astype(int);g=json.loads(str(d['g']));_,v=np.unique(np.round(P,3),axis=0,return_inverse=True);v=v.ravel();n=v.max()+1;ao=np.bincount(v,N[:,3],n)/np.bincount(v,minlength=n);m=np.zeros(len(P),bool)
    for k,a,c in g:
        if k.startswith('v_tokeshio'): m[I[a:a+c]]=1
    T=v[I.reshape(-1,3)];E=np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]];E=np.r_[E,E[:,::-1]];w=np.bincount(E[:,0],minlength=n);a0=ao.copy()
    for _ in range(10): ao=.35*ao+.65*np.bincount(E[:,0],ao[E[:,1]],n)/np.maximum(w,1)
    ao=np.maximum(ao,46);N[m,3]=np.clip(ao[v[m]],0,127);d['N']=np.round(N).astype('i1');d['ao_narashi']=np.uint8(1);np.savez(f,**d);print(f[-6:-4],'一番暗い',round(a0.min()/127,2),'→',round(ao.min()/127,2),end='  ')
