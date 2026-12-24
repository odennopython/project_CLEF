import sys;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
# 上：前の版　下：直した版。同じ秒の、画の画素のままの切り抜きを並べ、細かさの数も出す： 前の置き場 後の置き場 場面番号(0=始め) x y out
import jikki as J,json,numpy as np
from PIL import Image,ImageDraw
A,B,x,y,o=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5];LA,LB=[json.load(open(d+'/壊れの記録.json')) for d in(A,B)];bs=LB[0]['場面'];S=[1,3,5,10,30];w,h=380,330;I=Image.new('RGB',((w+6)*5,(h+6)*2))
for j,(d,L) in enumerate(((A,LA),(B,LB))):
    for i,s in enumerate(S):
        m=[q for q in L if q['場面']==bs and q['秒']==s and q['向き']==(sys.argv[6] if len(sys.argv)>6 else '後')][0]; im=Image.open(f"{d}/{m['画']}").convert('RGB'); c=im.crop((x,y,x+w,y+h)); Y=J.Y(np.asarray(im).astype(np.float32)); f=float(np.sqrt((J.band(Y,0)**2).mean())); g=float(np.sqrt((J.band(Y,1)**2).mean())); ImageDraw.Draw(c).text((6,6),f"{'mae' if j==0 else 'ato'} {s}s  {f:.2f}/{g:.2f}",fill=(255,255,0)); I.paste(c,(i*(w+6),j*(h+6))); print('前' if j==0 else '後',s,'秒 細かさ 1〜2画素',round(f,2),'2〜4画素',round(g,2))
I.save(o)
