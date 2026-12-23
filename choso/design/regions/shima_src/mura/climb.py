"""登り（上の道23.5m → 頂103m）の縦断図"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from land import *
from PIL import Image,ImageDraw,ImageFont
F=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',s); KS=['大石段・一','大石段・二','裂け目の石段','滝の落ち口','東へ抜ける裂け目','崖の足場','頂への石段']; P=[]
for k in KS: P+=[p for p in LANES[k] if not P or math.hypot(p[0]-P[-1][0],p[1]-P[-1][1])>.3]
q=along(np.array(P)+np.r_[0,0,0,0],.2); s=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))]; L=s[-1]; PX=6.2; YX=6.2; W=int(L*PX)+150; Q=int(112*YX)+90; im=Image.new('RGB',(W,Q),(244,240,230)); D=ImageDraw.Draw(im); X_=lambda v:80+v*PX; Y_=lambda v:Q-40-v*YX
def side(i,sg):
    a=q[max(i-2,0),:2]; b=q[min(i+2,len(q)-1),:2]; n_=np.array([(b-a)[1],-(b-a)[0]]); n_/=np.linalg.norm(n_)+1e-9; r=np.arange(q[i,3]/2+.6,9,.5); return float(np.max(at(H,q[i,0]+sg*n_[0]*r,q[i,1]+sg*n_[1]*r))),float(np.min(at(H,q[i,0]+sg*n_[0]*r,q[i,1]+sg*n_[1]*r)))
A=[(side(i,1),side(i,-1)) for i in range(0,len(q),2)]; ss=s[::2]; hi=[max(a[0],b[0]) for a,b in A]; lo=[min(a[1],b[1]) for a,b in A]
D.polygon([(X_(u),Y_(min(v,111))) for u,v in zip(ss,hi)]+[(X_(L),Y_(0)),(X_(0),Y_(0))],fill=(206,196,178)); D.polygon([(X_(u),Y_(v)) for u,v in zip(s,q[:,2])]+[(X_(L),Y_(0)),(X_(0),Y_(0))],fill=(150,138,120)); D.polygon([(X_(u),Y_(min(v,float(np.interp(u,s,q[:,2]))))) for u,v in zip(ss,lo)]+[(X_(L),Y_(0)),(X_(0),Y_(0))],fill=(176,190,196)); D.line([(X_(u),Y_(v)) for u,v in zip(s,q[:,2])],fill=(180,40,30),width=4)
for v in range(0,111,10): D.line([(74,Y_(v)),(80,Y_(v))],fill=(0,0,0)); D.text((36,Y_(v)-9),str(v),font=F(15),fill=(0,0,0))
c=0; NOTE={'大石段・一':'一 谷：滝へ向かう','大石段・二':'二 折り返す：村の真上','裂け目の石段':'三 裂け目：空は一筋','滝の落ち口':'','東へ抜ける裂け目':'四 橋→東の裂け目','崖の足場':'五 崖の足場：下は海','頂への石段':'六 頂へ'}
for k in KS:
    p=LANES[k][0]; i=int(np.argmin(np.hypot(q[:,0]-p[0],q[:,1]-p[1]))); D.line([(X_(s[i]),Y_(0)),(X_(s[i]),40)],fill=(190,170,150)); 
    if NOTE[k]: D.text((X_(s[i])+4,44+22*(c%2)),NOTE[k],font=F(16),fill=(140,30,20)); c+=1
D.text((60,8),f'登りの縦断　上の道 23.5m → 頂 103m　歩く長さ {L:.0f}m（計算：小走りで約{L/4.25:.0f}秒）　薄い茶＝そびえる壁、濃い茶＝足もとから下へ落ちる高さ',font=F(18),fill=(0,0,0)); im.save(ROOT+'/docs/regions/mura/climb.png'); print(L)
