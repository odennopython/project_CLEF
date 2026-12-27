import sys
from PIL import Image
import numpy as np
L=lambda n: np.asarray(Image.open(f't9_{n}.png').convert('RGB')).astype(float)
def ssim(a,b):
    from scipy.ndimage import gaussian_filter as G
    a=a@[.3,.6,.1];b=b@[.3,.6,.1];m,n=G(a,1.5),G(b,1.5);v=G(a*a,1.5)-m*m;w=G(b*b,1.5)-n*n;c=G(a*b,1.5)-m*n
    return (((2*m*n+6.5)*(2*c+58.5))/((m*m+n*n+6.5)*(v+w+58.5))).mean()
sh=lambda a: np.abs(np.diff(a@[.3,.6,.1],axis=1)).mean()
for k in sys.argv[1:] or 'sm':
    g=L(k+'_gt')
    for n in ('85','taa'):
        a=L(f'{k}_{n}'); print(k,n,'誤差RMS %.2f SSIM %.4f 細かさ %.2f（手本 %.2f）'%(np.sqrt(((a-g)**2).mean()),ssim(a,g),sh(a),sh(g)))
    ims=[Image.open(f't9_{k}_{n}.png').convert('RGB') for n in ('85','taa','gt')]; W,H=ims[0].size
    o=Image.new('RGB',(W,H*3)); [o.paste(i,(0,H*j)) for j,i in enumerate(ims)]; o.save(f'hik_{k}.png')
    x,y=W//2-210,H//2-120; o=Image.new('RGB',(420*3,480)); [o.paste(i.crop((x,y,x+210,y+240)).resize((420,480),0),(420*j,0)) for j,i in enumerate(ims)]; o.save(f'hikc_{k}.png')
