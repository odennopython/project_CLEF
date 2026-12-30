# 画を小さく並べ、色相（hue）・色の濃さ（s）・橙の割合（warm）・青の割合（cool）を書く：python3 iro.py 出力の名 列 名…（/home/user/w/e/ の jpg）
import sys,colorsys;from PIL import Image,ImageDraw;import numpy as np
o,c,*N=sys.argv[1:];c=int(c);w,h=330,152;r=(len(N)+c-1)//c;A=Image.new('RGB',(w*c,(h+14)*r))
for i,n in enumerate(N):
    m=Image.open(f'/home/user/w/e/{n}.jpg').convert('RGB').resize((w,h));A.paste(m,(i%c*w,i//c*(h+14)))
    a=(np.asarray(m,float)/255)**2.2;s=a.max(2)-a.min(2);v=a.max(2)+1e-4
    ang=np.array([1,np.exp(2j*np.pi/3),np.exp(4j*np.pi/3)]);z=(a@ang)/v;q=z[(v>.04)];m0=q.mean();
    warm=(np.cos(np.angle(q)-np.radians(35))>.8)&(abs(q)>.12);cool=(np.cos(np.angle(q)-np.radians(215))>.8)&(abs(q)>.12)
    t=f'{n} hue{np.degrees(np.angle(m0))%360:.0f} s{abs(m0):.2f} warm{warm.mean()*100:.0f} cool{cool.mean()*100:.0f}';print(t)
    ImageDraw.Draw(A).text((i%c*w+3,i//c*(h+14)+h+1),t,fill=(255,255,255))
A.save(f'/home/user/w/e/{o}.jpg',quality=90)
