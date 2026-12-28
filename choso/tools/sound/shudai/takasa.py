# 高さの点検：鳴っている音の十二音の割合が、譜面の音階と合っているか（半音ずらした時より合うか）
from mieru import rd
import numpy as np; from scipy.signal import stft; from shudai import T, mel, chd
for k,d in T.items():
    w=np.zeros(12)
    for n in 'AB':
        for b,dd,r,ba,p in chd(d[n+'c'])[0]:
            for q in p: w[q]+=dd
        for b,dd,p in mel(d[n])[0]: w[p%12]+=dd
    w/=w.sum(); o=[]
    for z in ('hon','dai','michi','ikusa'):
        x=rd(k+'_'+z); f,t,Z=stft(x,24000,nperseg=16384); P=(np.abs(Z)**2).sum(1); m=(f>110)&(f<2000); c=np.zeros(12); pc=np.round(12*np.log2(f[m]/440)+69).astype(int)%12; np.add.at(c,pc,P[m]); c/=c.sum(); r=[np.corrcoef(np.roll(w,i),c)[0,1] for i in range(12)]; o.append(f"{z} 合い{r[0]:.2f} 他の最高{max(r[1:]):.2f} 外の音{c[w==0].sum()*100:.0f}%")
    print(k,'｜'.join(o))
