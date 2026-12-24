"""オルドレク前半：80〜250Hz の溜まりを引く。いつも少し、溜まった時だけ深く"""
import moto
import numpy as np, json
from orch import SR, lufs, W
from scipy.signal import butter, sosfiltfilt
from scipy.ndimage import uniform_filter1d, minimum_filter1d
x=np.load(W+'/mus/boss_oldrek_p1.npy').astype(np.float32); L0=lufs(x); P=SR*2; y=np.concatenate([x[-P:],x,x[:P]]).astype(np.float64)
B=sosfiltfilt(butter(1,[85,240],'band',fs=SR,output='sos'),y,axis=0); M=sosfiltfilt(butter(2,[250,4000],'band',fs=SR,output='sos'),y,axis=0)
e=lambda z: np.sqrt(uniform_filter1d((z**2).mean(1),int(.25*SR)))+1e-6
r=20*np.log10(e(B)/e(M)); cut=np.clip(6.5+.9*(r-np.median(r)),4,10.5); cut=uniform_filter1d(cut,int(.2*SR)); k=1-10**(-cut/20); y=y-(k[:,None]*B)
y+= .25*sosfiltfilt(butter(1,2200,'high',fs=SR,output='sos'),y,axis=0)
c=10**(-1.5/20)
for _ in range(3): y*=10**((L0-lufs(y[P:-P].astype(np.float32)))/20); pk=np.abs(y).max(1); g=np.minimum(1,c*.97/np.maximum(pk,1e-9)); w=int(.006*SR); g=uniform_filter1d(minimum_filter1d(g,2*w+1),w); y*=g[:,None]
z=np.clip(y[P:-P],-c,c).astype(np.float32); print('引いた量 真ん中',round(float(np.median(cut)),1),'最大',round(float(cut.max()),1),'音量',round(L0,1),round(lufs(z),1))
D=W+'/mus2'; import os; os.makedirs(D+'/mus',exist_ok=True); np.save(D+'/mus/boss_oldrek_p1.npy',z); json.dump(json.load(open(W+'/mus/boss_oldrek_p1.json')),open(D+'/mus/boss_oldrek_p1.json','w'))
