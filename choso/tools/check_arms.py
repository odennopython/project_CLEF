"""武具の影の形の差を測る。同じ種の中で、向きを変えずに重ねた影の違い（1-IoU）と輪郭の離れ(m)が小さい組を出す。python tools/check_arms.py"""
import json,os,sys,itertools,numpy as np
from scipy.ndimage import distance_transform_edt as edt
H=os.path.dirname(os.path.abspath(__file__))+'/..'; G=H+'/game/assets/arsenal/'; W={w['id']:w for w in json.load(open(H+'/design/arsenal/weapons.json'))['items']}; cl=list(dict.fromkeys(w['class'] for w in W.values()))
def sil(b,e,px):
    o=e['o']; n=e['v']; P=np.frombuffer(b,'<f4',n*3,o).reshape(-1,3); I=np.frombuffer(b,'<u2',e['i'],o+n*28).reshape(-1,3); t=P[I]; ax=[2,1] if e.get('sh') else [0,1]; return P,t[:,:,ax]
out=[]; mis=[]; tri=[]
for c in cl:
    if not os.path.exists(G+c+'.json'): mis.append(c); continue
    J=json.load(open(G+c+'.json')); b=open(G+c+'.bin','rb').read(); T={}; ids=[i for i in J if W.get(i,{}).get('class')==c]
    for w in W.values():
        if w['class']==c and w['id'] not in J: mis.append(w['id'])
    hi=max(J[i]['hi'][1] for i in ids); lo=min(J[i]['lo'][1] for i in ids); px=max((hi-lo)/220,.003); wd=max(max(abs(J[i]['lo'][0]),abs(J[i]['hi'][0]),abs(J[i]['lo'][2]),abs(J[i]['hi'][2])) for i in ids); nx=int(2*wd/px)+4; ny=int((hi-lo)/px)+4
    for i in ids:
        tri.append(J[i]['i']//3); _,t=sil(b,dict(J[i],sh=c=='shield'),px); m=np.zeros((ny,nx),bool); q=(t-np.array([-wd,lo]))/px+1
        for k in range(9):   # 三角を細かく打って塗る
            for l in range(9-k): u,v=k/8,l/8; p=q[:,0]*(1-u-v)+q[:,1]*u+q[:,2]*v; p=np.clip(p.astype(int),0,[nx-1,ny-1]); m[p[:,1],p[:,0]]=1
        T[i]=(m,edt(~m)*px)
    for a,d in itertools.combinations(ids,2):
        A,B=T[a],T[d]; iou=(A[0]&B[0]).sum()/max(1,(A[0]|B[0]).sum()); ch=max(np.percentile(A[1][B[0]],97),np.percentile(B[1][A[0]],97)); out.append((1-iou,ch,c,a,d))
out.sort(key=lambda x:x[0]+x[1]*3); print('網の無い物',mis); print(f'三角 {min(tri)}〜{max(tri)} 平均{sum(tri)//len(tri)} / {len(tri)}本'); print('近い組'); 
for x in out[:24]: print(f'{x[2]:12} {W[x[3]]["name"]} / {W[x[4]]["name"]}  違い{x[0]:.2f} 輪郭{x[1]*100:.1f}cm')
print('違い0.30未満かつ輪郭2cm未満:',sum(x[0]<.30 and x[1]<.02 for x in out),'/',len(out))
