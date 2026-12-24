import sys,numpy as np
from PIL import Image
from numpy.fft import fft2,ifft2,fftfreq
T='/home/user/project_CLEF/choso/game/assets/tex/'
import glob,os
def oct(a):
    a=a/ a.mean(); F=np.abs(fft2(a-1))**2/a.size**2; n=a.shape[0]; r=np.hypot(*np.meshgrid(fftfreq(n)*n,fftfreq(n)*n)); o=[]
    k=n/2
    while k>4: o.append(100*np.sqrt(F[(r<=k)&(r>k/2)].sum())); k/=2
    return o
for n in sys.argv[1:] or sorted(os.path.basename(f)[:-7] for f in glob.glob(T+'*_c.webp')):
    im=Image.open(T+n+'_c.webp').convert('RGB'); a=(np.asarray(im)/255.)**2.2@[.3,.6,.1]
    m=min(a.shape); print(f'{n:16}',im.size,os.path.getsize(T+n+'_c.webp')//1024,'KB ',' '.join(f'{v:5.1f}' for v in oct(a[:m,:m])))
