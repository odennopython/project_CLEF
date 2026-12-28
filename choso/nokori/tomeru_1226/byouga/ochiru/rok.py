import numpy as np
from scipy.signal import butter,sosfilt,find_peaks
SR=44100
for n in __import__('sys').argv[1:] or ('mae','ato'):
    x=np.fromfile(f'rok_{n}.s16',np.int16)/32768; o=[]
    for lo,hi in ((500,1500),(1500,5000),(5000,15000)):
        y=sosfilt(butter(4,(lo,hi),'band',fs=SR,output='sos'),x); h=88; e=np.abs(y[:len(y)//h*h]).reshape(-1,h).max(1); f=np.median(e)+1e-6; p,_=find_peaks(e,height=max(.004,f*3),distance=4,prominence=max(.003,f*2)); o.append(f'{lo}-{hi}Hz 粒{len(p)/(len(x)/SR):.1f}/秒')
    print(n,f'{len(x)/SR:.0f}秒 {20*np.log10(np.sqrt((x**2).mean())+1e-9):.1f}dB 山{np.abs(x).max():.2f}',*o)
