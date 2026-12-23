"""土地と箱だけの見え方（2.5次元の高さの図を、遠近で描く）と、docs/25 の測り。"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from land import *
from PIL import Image,ImageDraw,ImageFont
OUT=ROOT+'/docs/regions/mura'; F=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',s)
gy,gx=np.gradient(HB,ST); nX,nY,nZ=-gx,np.ones_like(gx),-gy; l=np.sqrt(nX*nX+1+nZ*nZ); sun=np.array([-.55,.55,.62]); sun/=np.linalg.norm(sun); sh=np.clip((nX*sun[0]+nY*sun[1]+nZ*sun[2])/l,0,1)*.8+.32
grass=np.array([132,136,88.]);rock=np.array([136,124,108.]);sand=np.array([196,180,140.]);lane=np.array([198,186,160.]); st=np.hypot(*np.gradient(H,ST)); c=np.zeros((nz,nx,3)); c[:]=grass; r=S(.55,1.,st)[...,None]; c=c*(1-r)+rock*r; b=S(3.2,2.6,H)[...,None]; c=c*(1-b)+sand*b; m=LANE.copy()
for k,(P,y) in YARDS.items(): m|=inside(P)
c[m]=lane; c[WATER]=(84,128,146); c[HOUSE>0]=(150,112,84); c[HOUSE==list(HOUSES).index('父の家')+1]=(176,84,66); c[WALL]=(112,100,88); c*=sh[...,None]
def cam(x,z,y,tx,tz,ty,fov=62,W=900,Hh=560,far=140):
    """列ごとに手前から奥へ進み、高さの図を縦の帯で描く"""
    yaw=math.atan2(tx-x,tz-z); f=W/2/math.tan(math.radians(fov/2)); pit=(ty-y)/math.hypot(tx-x,tz-z); hor=Hh/2+f*pit*0+f*pit; im=np.zeros((Hh,W,3)); sky=np.linspace(0,1,Hh)[:,None]; im[:]=(np.array([150,176,200.])*(1-sky)+np.array([232,214,184.])*sky)[:,None]; buf=np.full(W,Hh,float); sx=(np.arange(W)+.5-W/2)/f; d=.35
    fx,fz=math.sin(yaw),math.cos(yaw); rx,rz=-math.cos(yaw),math.sin(yaw)
    while d<far:
        X_=x+fx*d+rx*sx*d; Z_=z+fz*d+rz*sx*d; i=np.round((Z_-Z0)/ST).astype(int); j=np.round((X_-X0)/ST).astype(int); ok=(i>=0)&(j>=0)&(i<nz)&(j<nx); hh=np.full(W,-9.); co=np.zeros((W,3)); hh[ok]=HB[i[ok],j[ok]]; co[ok]=c[i[ok],j[ok]]; hh=np.where(ok,hh,-9)
        yy=np.clip(hor-(hh-y)/d*f,0,Hh); fg=1-math.exp(-d/220); co=co*(1-fg)+np.array([214,204,186.])*fg
        for q in np.where(ok&(yy<buf-0.01))[0]: im[int(yy[q]):int(math.ceil(buf[q])),q]=co[q]; buf[q]=yy[q]
        d*=1.0045; d+=.02
    return Image.fromarray(np.clip(im,0,255).astype('u1')),buf
P_=lambda x,z,e=1.6: float(at(H,x,z))+e
V=[('空から（南東の海の上）',52,76,58,2,12,16,50),('空から（南西の海の上）',-52,62,44,-2,14,17,50),('舟の上から見上げる',8,58.5,2.6,2,14,22,62),
 ('堰を上がった口（①②③の分かれ目）',-12.8,40,P_(-12.8,40),-6,28,23,74),('狭い口を抜けた井戸の広場',-7.4,23.2,P_(-7.4,23.2),3,23,19.4,76),('井戸ごしに父の戸',-4.9,23.4,P_(-4.9,23.4),6,23.8,19.7,60),
 ('井戸の道、橋へ',5,19.9,P_(5,19.9),16,20.4,19.9,66),('くぐり路地を見上げる',.6,20.8,P_(.6,20.8),.6,10,25.6,62),('くぐり路地の上から見返す',.6,11.4,P_(.6,11.4),1.6,26,18.4,66),
 ('上の道の胸壁から下の屋根と海',3.6,11.2,P_(3.6,11.2),1,36,11,78),('中の道（下の家の屋根が足もと）',-6,36.3,P_(-6,36.3),7,40.6,11,72),('下の道から村を見上げる',11.5,43.6,P_(11.5,43.6),2,28,21,74),
 ('長の段から村の全部',-12,3.6,30.4,4,30,13.5,76),('墓の縁から',-17,-7.5,37.6,-9,30,17,74),('大石段の折り返しから見返す',8.6,5.8,40.4,1,30,14,80),('滝の上の橋から、来た浜の方',14.6,-11,61.6,8,60,24,70),('上の渡り板から大滝',15.6,8.9,25.2,17,-9,40,66),('裂け目の中',5.0,-2,P_(5.0,-2),5.4,-14,53,66),('窓を抜けた東の崖',42.6,-21.4,P_(42.6,-21.4),53,-33,68,80),('崖の足場',49.3,-31,P_(49.3,-31),52.4,-46,76,80),('頂へ出て振り返る（東）',24,-62.6,106,70,-75,98,80),('風の側の細道（左は海へ落ちる）',-17.5,25.4,P_(-17.5,25.4),-17.6,14,23.6,66)]
def main():
    cells=[]
    for nm,*a in V: im,_=cam(*a); D=ImageDraw.Draw(im); D.rectangle([0,0,18+len(nm)*19,30],fill=(20,18,16)); D.text((8,4),nm,font=F(18),fill=(255,250,240)); cells.append(im)
    s=Image.new('RGB',(900*3+20,570*8),(20,18,16)); [s.paste(q,((i%3)*910,(i//3)*570)) for i,q in enumerate(cells)]; s.resize((1800,3018)).save(OUT+'/massing.jpg',quality=88)
if __name__=='__main__': main()
