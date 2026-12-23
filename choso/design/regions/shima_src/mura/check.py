"""土地と箱だけで測る：歩いてつながるか・幅・囲まれ度・空・父が見える所・槌の音。"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from land import *; import view, heapq, json
save()
_h=HOUSES['魚を干す女']; _c,_s=math.cos(_h['a']),math.sin(_h['a']); _u=(X-_h['x'])*_c-(Z-_h['z'])*_s; _w=(X-_h['x'])*_s+(Z-_h['z'])*_c-_h['fd']/2
solid=(HB-H>.5)|(HOUSE>0)|((_u>-2.1)&(_u<2.8)&(abs(_w-3.19)<.17))|((_u>-1)&(_u<2.7)&(_w>0)&(_w<.1)); # 家8の向かいの干し棚
BR=np.full((nz,nx),-99.)
for nm,a,b,c,e,k,y in BRIDGES: L=math.hypot(c-a,e-b); u=((X-a)*(c-a)+(Z-b)*(e-b))/L; vv=abs((X-a)*(e-b)-(Z-b)*(c-a))/L; BR=np.where((u>-.6)&(u<L+.6)&(vv<k/2),y,BR)
_h=HOUSES['魚を干す女']; _c,_s=math.cos(_h['a']),math.sin(_h['a']); _u=(X-_h['x'])*_c-(Z-_h['z'])*_s; _v=(X-_h['x'])*_s+(Z-_h['z'])*_c-(_h['fd']/2+.62); BR=np.where((abs(_v)<.6)&(_u>-2.07)&(_u<2.7),_h['y']-2.5*(1-np.clip((_u+2.07)/3.22,0,1)),BR) # 家8の外階段（箱の足場と同じ形）
F_=np.maximum(H,BR); free=distance_transform_edt(~solid)*ST; walk=free>.36
def route(P,avoid=None):
    """今の歩ける坂の決まり（1mで1.25mまで上がれる）で、いちばん短い道"""
    tot=0; path=[]
    for (ax,az),(bx,bz) in zip(P,P[1:]):
        s=(round((az-Z0)/ST),round((ax-X0)/ST)); t=(round((bz-Z0)/ST),round((bx-X0)/ST)); D={s:0}; Q=[(0,s)]; pr={}
        while Q:
            d,q=heapq.heappop(Q)
            if q==t: break
            if d>D[q]: continue
            for i in(-1,0,1):
                for j in(-1,0,1):
                    r=(q[0]+i,q[1]+j)
                    if (i or j) and 0<=r[0]<nz and 0<=r[1]<nx and walk[r]:
                        L=math.hypot(i,j)*ST; up=F_[r]-F_[q]
                        if up>L*1.25+.02 or up<-1.2: continue
                        c=d+L*(1+.6*max(0,.7-free[r]))
                        if c<D.get(r,1e9): D[r]=c; pr[r]=q; heapq.heappush(Q,(c,r))
        else: return None,(ax,az,bx,bz)
        seg=[t]
        while seg[-1]!=s: seg.append(pr[seg[-1]])
        path+=seg[::-1]
    p=np.array([(X0+j*ST,Z0+i*ST) for i,j in path]); return p,float(np.hypot(*np.diff(p,axis=0).T).sum())
IN=(-13.4,46.5); GATE=(8.6,5.2)
R={'①表':[IN,(-9.6,35.6),(-8.1,30),(-7.4,23),(0,20),(9,20),(11.9,19),(11.9,13.4),(12,8.8),GATE],'②裏':[IN,(-9.6,35.8),(0,35.4),(12.6,34.8),(13.9,30),(13.4,21.6),(11.9,19),(11.9,13.4),(12,8.8),GATE],'③外':[IN,(-13,36.8),(-17.5,24),(-14.8,11),(0,9.5),(12,8.8),GATE],
 '寄り道 父の庭':[(0,20.4),(1.5,23.8),(4.2,23.8)],'くぐり路地':[(.6,19.6),(.6,9.6)],'下の道':[(-10,36),(-4,43.8),(8,43.7)],'中から下へ':[(12,34.8),(12,43.6)],'舟の段へ':[(8.4,43.9),(12.2,50),(6,50),(5.7,58)],'若者の戸口':[(9,9),(2,6.9)],'長の段へ':[(-14,10.6),(-21,4.4),(-13,3.5)],'墓へ':[(-20.8,4.2),(-24.8,-3),(-16,-8.4)],'沢向こう':[(13.4,20.4),(18.4,20.6),(25.4,21),(28.6,13),(30,10)],'干し場から上の道':[(28,9.8),(18.6,9.1),(12.2,8.7)],'裏の石段から大石段へ':[(24.2,7.4),(20.2,-5.6),(12.6,-6.4)],
 '登り 一・二（谷）':[(12,8.6),(12.4,-6.2),(8.8,4.8)],'登り 三（裂け目）':[(8.6,5.4),(5.2,1),(5.4,-14),(10,-20.6),(12.4,-12.6)],'登り 四（橋と東の裂け目）':[(12.8,-11.8),(20,-11.4),(35,-16.4),(43,-21.6)],'登り 五（崖の足場）':[(43.4,-21.8),(49.4,-33),(50.2,-38),(51,-50)],'登り 六（頂へ）':[(51,-50),(51,-62),(34.8,-64.6),(23.6,-60.4),(26.2,-66.2)]}
E15=[];SK=[];out={}
def look(x,z,y):
    a=np.linspace(0,2*np.pi,72,endpoint=False); d=np.arange(.75,15.01,.25); xx=x+np.outer(np.sin(a),d); zz=z+np.outer(np.cos(a),d); t=at(HB,xx.ravel(),zz.ravel()).reshape(xx.shape); g=y; knee=(t>g+.5).any(1); eye=((t-(g+1.6))>=0).any(1); return knee.mean(),eye.mean()
def sees(x,z,y,tx,tz,ty):
    m=int(math.hypot(tx-x,tz-z)/.2); t=np.linspace(.03,.965,max(4,m)); return bool((at(HB,x+(tx-x)*t,z+(tz-z)*t)<y+(ty-y)*t).all())
for k,P in R.items():
    p,L=route(P)
    if p is None: print('×つながらない',k,L); continue
    c=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; wid=[2*free[int(round((z-Z0)/ST)),int(round((x-X0)/ST))] for x,z in p]; q=[p[np.searchsorted(c,d)] for d in np.arange(0,c[-1],2.)]; seen=[round(float(d)) for d,(x,z) in zip(np.arange(0,c[-1],2.),q) if sees(x,z,float(at(F_,x,z))+1.6,FATHER[0]-.5,FATHER[1],19.8)]
    print(k,f'{L:.0f}m 小走り{L/4.25:.0f}秒　壁の間 いちばん狭い{min(wid):.1f}m 中央{np.median(wid):.1f}m　父の見える所(m)',seen); out[k]=[L]
    if k[0] in'①②③':
        a=[look(x,z,float(at(F_,x,z))) for x,z in q]; E15+=a; sk=[]
        for i in range(0,len(q)-3,3):
            (x,z),(x2,z2)=q[i],q[i+3]; y=float(at(F_,x,z))+1.6; im,b=view.cam(x,z,y,x2,z2,y-.15,66,240,150); sk.append(float((b/150).mean()))
        SK+=sk; print('   囲まれ度（膝より高い）',f'{np.median([v[0] for v in a]):.0%}','（目より高い）',f'{np.median([v[1] for v in a]):.0%}','空',f'{np.median(sk):.0%}','いちばん開く所',[tuple(np.round(q[int(np.argmin([v[1] for v in a]))]).astype(int).tolist())])
print('全体　囲まれ度 中央',f'{np.median([v[0] for v in E15]):.0%}','目の高さ',f'{np.median([v[1] for v in E15]):.0%}','空 中央',f'{np.median(SK):.0%}')
print('槌の音（距離・間に入る壁・見込み）')
for nm,x,z in[('堰',-13.4,46.5),('分かれ目',-10,35.8),('井戸の広場',-3,20.6),('父の庭',3.2,23.8),('中の道',4,35.2),('下の道',4,43.9),('舟の段',8,50),('橋',15.8,20.4),('くぐり路地の上',.6,9.6),('上の道の西',-12,10.4),('長の段',-13,3.6),('墓',-15,-8),('干し場',30,9),('折り返し',8.6,5.4),('滝の上',14,-11.6)]:
    y=float(at(F_,x,z))+1.6; d=math.hypot(x-FATHER[0],z-FATHER[1]); t=np.linspace(.03,.97,80); b=at(HB,x+(FATHER[0]-x)*t,z+(FATHER[1]-z)*t)>y+(19.8-y)*t; walls=int((np.diff(np.r_[0,b.astype(int)])>0).sum()); db=-20*math.log10(max(d,2)/2)-4*min(walls,3); print(f'  {nm}　{d:.0f}m　壁{walls}　{db:.0f}dB')
a=(np.abs(H-E0)); print('動かす土', f'切る {float(((E0-H).clip(0)).sum()*ST*ST):.0f}m3　盛る {float(((H-E0).clip(0)).sum()*ST*ST):.0f}m3')
print('戸に着けるか（どの戸も、外側1m以内まで表の道から歩ける事）')
from collections import deque
s=(round((IN[1]-Z0)/ST),round((IN[0]-X0)/ST)); V={s}; Q=deque([s])
while Q:
    q=Q.popleft()
    for i,j in((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
        r=(q[0]+i,q[1]+j)
        if r in V or not(0<=r[0]<nz and 0<=r[1]<nx) or not walk[r]: continue
        up=F_[r]-F_[q]
        if up>math.hypot(i,j)*ST*1.25+.02 or up<-1.2: continue
        V.add(r); Q.append(r)
vz,vx=np.array(sorted(V)).T; vx=X0+vx*ST; vz=Z0+vz*ST; vy=F_[tuple(np.array(sorted(V)).T)]; n=ng=0
for h in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'houses.json')))['houses']:
    ds=h.get('doors') or ([h['door']] if h.get('door') else [])
    for d in ds:
        x,z,a=(d['x'],d['z'],d['a']) if isinstance(d,dict) else d[:3]; x+=1150; z-=1960; x+=math.sin(a)*.7; z+=math.cos(a)*.7
        y=h.get('floor',h.get('y')); m=np.where(abs(vy-y)<.9,np.hypot(vx-x,vz-z),99).min(); n+=1; ng+=m>1; print('  '+('○' if m<=1 else '×'),h.get('name',h.get('id')),f'{m:.1f}m')
print(f'戸 {n-ng}/{n}')
