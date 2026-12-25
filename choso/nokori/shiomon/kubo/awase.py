"""地面の便（r43）：窪地・忘れ鐘と籠の乗り場の岩肌・塔の下の窪みの材の印。 python awase.py <本物の design/fine> <出す所>   変わる npz だけを書く"""
import sys,os,numpy as np;from scipy.ndimage import gaussian_filter,distance_transform_edt
A,O=sys.argv[1:3];H=os.path.dirname(os.path.abspath(__file__));os.makedirs(O,exist_ok=True);S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));sl=lambda h:np.hypot(*np.gradient(np.nan_to_num(h.astype(float)),.5))
# 浜：元の道具の「窪地あり」と「窪地なし」の差が在る所だけ、いまの地面（角を均し、浜の下りを足した物）と入れ替える
d=dict(np.load(A+'/shima_hama.npz'))
if 'kubo' not in d:
    m,k=(np.load(H+f'/{n}.npz') for n in('hama_moto','hama_kubo'));h=d['h'].astype(float);hm,hk=m['h'].astype(float),k['h'].astype(float);x=float(d['x0'])+np.arange(h.shape[1])*.5+1147;z=float(d['z0'])+np.arange(h.shape[0])*.5-2165;X,Z=np.meshgrid(x,z);M=np.abs(hk-hm)>.03
    n=hk.copy();g=gaussian_filter(n,1.3);R=np.hypot(X-2.5,Z-9.1);up=S(8.0,9.6,R)*S(5.3+3.6,5.3+4.8,n);n=n*(1-up)+np.minimum(n,g+.18)*up;n=n*(1-up*.5)+gaussian_filter(n,.9)*up*.5      # 壁の上の尖った角を均す（棺と根の付く、下 4m には触らない）
    w=1-S(0,1.6,distance_transform_edt(~M)*.5);w=np.where(M,1,w);w*=S(1.5,3.2,np.hypot(X,Z))*(1-S(12.8,15.6,np.hypot(X-2.5,Z-9.1)))                 # 拠点の真ん中（船の部品の高さの元）は動かさない
    d['h']=(h*(1-w)+n*w).astype('f4');d['kind']=np.where((w>.5)&(k['kind']>0),k['kind'],d['kind']);d['wet']=np.where(w>.5,k['wet'],d['wet']);d['kubo']=np.uint8(1);np.savez_compressed(O+'/shima_hama.npz',**d);print('浜 変えた㎡',int((np.abs(d['h']-h)>.05).sum()/4),'真ん中',round(float(d['h'][np.argmin(abs(z)),np.argmin(abs(x))]),2))
# 岩肌の印は、立った面だけに。寝た所に付けると、面を横から貼るので、板の木目の様に伸びる
for f in('shima_mura','sake_wasure'):
    d=dict(np.load(A+f'/{f}.npz'));s=sl(d['h']);b=(d['kind']==6)&(s<.75)
    if f=='sake_wasure': c=d['kind']==5;d['kind']=np.where(c,6,d['kind']);b=(d['kind']==6)&(s<.75)
    else: c=np.zeros(1)
    if b.any() or c.any(): d['kind']=np.where(b,0,d['kind']).astype(np.uint8);np.savez_compressed(O+f'/{f}.npz',**d)
    print(f,'寝た岩肌を外した',int(b.sum()),'石垣→岩肌',int(c.sum()))
d=dict(np.load(A+'/sake_tei_noriba.npz'));s=sl(d['h']);c=(d['kind']==5)&(s>.75);print('籠の乗り場 石垣の印',int((d['kind']==5).sum()),'うち急',int(c.sum()))
g=d['h'];hi=np.nan_to_num(g,nan=np.nanmin(g));from scipy.ndimage import maximum_filter,minimum_filter
dr=maximum_filter(hi,5)-minimum_filter(hi,5);c=(d['kind']==5)&(dr>2.5);d['kind']=np.where(c,6,d['kind']).astype(np.uint8);print('  落差2.5m以上を岩肌へ',int(c.sum()));c.any() and np.savez_compressed(O+'/sake_tei_noriba.npz',**d)
