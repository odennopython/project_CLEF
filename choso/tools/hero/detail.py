"""全員で共用する細かい目（game/assets/chars/detail.webp）：赤＝布の織り、緑＝毛織と塩の粒、青＝肌と革のきめ。Poly Haven（CC0）の高さの写真から。
  CHOSO_HERO=… python detail.py 出力先"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter
H=os.environ['CHOSO_HERO']; SC=os.environ.get('CHOSO_SCAN',H+'/scan'); T=512; o=[]
for n,m,k in(('hessian_230',.34,.115),('caban',.42,.150),('leather_white',.10,.060)): # 写真の一辺(m) から、繰り返しの一枚ぶんを切り出し、端をなじませて継ぎ目を消す
    a=np.asarray(Image.open(f'{SC}/{n}_h.jpg').convert('F')); s=int(a.shape[0]*min(1,k/m)); b=int(s*.18); a=a[:min(s+b,a.shape[0]),:min(s+b,a.shape[1])]; s=min(s,a.shape[0]-b)
    w=np.linspace(0,1,b); w=w/np.hypot(w,1-w)*1.; u_=np.linspace(0,1,b); wi=(1-u_)/np.hypot(u_,1-u_); a=a-gaussian_filter(a,s*.10); x=a[:s].copy(); x[:b]=a[:b]*w[:,None]+a[s:s+b]*wi[:,None]; y=x[:,:s].copy(); y[:,:b]=x[:,:b]*w+x[:,s:s+b]*wi; y=y-gaussian_filter(y,s*.10,mode='wrap'); y=np.asarray(Image.fromarray(y.astype(np.float32)).resize((T,T),Image.LANCZOS)); y=(y-y.mean())/y.std(); o.append(np.clip(.5+y*.17,0,1))
im=(np.stack(o,-1)*255+.5).astype(np.uint8); f=sys.argv[1]; Image.fromarray(im).save(f,quality=82,method=6); print(f,os.path.getsize(f)); Image.fromarray(np.concatenate([np.tile(im[...,c],(2,2)) for c in range(3)],1)).save(H+'/t/detail.png')
