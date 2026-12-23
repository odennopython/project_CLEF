"""平らを切る「うねり」：半径15mの高低差が4m未満の所へ、風に直角な低い峰（3〜6m、風上は緩く風下は急）を起こす。
拠点・置いた物・道・深い水・始まりの島は避ける。fill.py の地面の読み込みと --tsugi が、同じ式で当てる（何度やっても同じ形）。"""
import json,glob,math; import numpy as np, okdan
N=2561; NAMES=['shio','ashi','oto','kuro','sake','shimo']
AMP=dict(shio=7.4,ashi=6.,kuro=5.6,oto=6.)          # 起こす高さ(m)。書いていない地方には入れない
WIND=(.85,.52)
def flat(h,k=15):
    """半径15m（15ます＝30m四方）の高低差"""
    from scipy.ndimage import maximum_filter as mx,minimum_filter as mn; return mx(h,k)-mn(h,k)
def noise(x,z,seed):
    """なめらかな値の雑音（-1〜1）"""
    i,j=np.floor(x).astype(np.int64),np.floor(z).astype(np.int64); f,g=x-i,z-j; f,g=f*f*(3-2*f),g*g*(3-2*g)
    q=lambda a,b:(((a*374761393+b*668265263+seed*1274126177)^((a*374761393+b*668265263+seed*1274126177)>>13))*1274126177&0x7fffffff)/0x3fffffff-1
    return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g
def apply(h,path,reg,low,root,high=None):
    """h(2561²) へ足した物を返す。reg は 0〜5 の地方番号(N,N)、low は引き潮の水面(N,N)"""
    from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as gf
    block=np.ones(h.shape,bool); J,I=lambda z:int(np.clip(round((z+2560)/2),0,N-1)),lambda x:int(np.clip(round((x+2560)/2),0,N-1))
    for f in glob.glob(root+'/design/regions/*.json'):
        if f.endswith('_ume.json'): continue
        for s in json.load(open(f)).get('sites',[]):
            r=min(24,max(9,s.get('r',12)*.8)); a,b=J(s['z']),I(s['x']); k=int(r/2)+1; q,p=np.ogrid[-k:k+1,-k:k+1]; m=q*q+p*p<=(r/2)**2; a0,b0=max(0,a-k),max(0,b-k); a1,b1=min(N,a+k+1),min(N,b+k+1); block[a0:a1,b0:b1]&=~m[a0-a+k:a1-a+k,b0-b+k:b1-b+k]
            for q in s.get('build',[])+s.get('foes',[]): block[J(s['z']+q.get('z',0)),I(s['x']+q.get('x',0))]=0
    d=edt(block)*2; dp=edt(path<.25)*2; am=np.zeros(h.shape,np.float32)
    for n,v in AMP.items(): am[reg==NAMES.index(n)]=v
    am=gf(am,6); fl=gf(np.clip((6.-flat(h,17))/2.5,0,1).astype(np.float32),3)
    w=am*fl*np.clip((d-5)/12,0,1)*np.clip((dp-3)/9,0,1)*np.clip((h+1.6)/1.2,0,1)
    sl=np.s_[(1690+2560)//2:(2270+2560)//2+1,(-1350+2560)//2:(-990+2560)//2+1]; w[sl]=0; w[:24]=w[-24:]=0; w[:,:24]=w[:,-24:]=0
    Z,X=np.nonzero(w>.05); x,z=X*2.-2560,Z*2.-2560; u=x*WIND[0]+z*WIND[1]; v=-x*WIND[1]+z*WIND[0]
    u=u+noise(x/70,z/70,3)*22+noise(x/31,z/31,5)*7; gap=46.; t=(u/gap+noise(v/95,u/160,7)*.55)%1.       # 峰の間 46m。峰は風に直角、うねって切れる
    ridge=np.where(t<.68,.5-.5*np.cos(np.pi*t/.68),.5+.5*np.cos(np.pi*(t-.68)/.32)); cut=np.clip(.72+.55*noise(v/58,u/90,11),.25,1.)      # 風上 31m 緩く・風下 15m 急。高さは峰ごとに変え、所々に切れ目（通り道）
    o=h.copy(); o[Z,X]+=(w[Z,X]*np.where(reg[Z,X]==NAMES.index('oto'),okdan.dan(x,z,noise),ridge*cut-.18)+w[Z,X]*.10*noise(x/9,z/9,13)).astype(h.dtype); return o
