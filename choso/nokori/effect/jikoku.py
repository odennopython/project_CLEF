# 弾き・崩し・突き・抜き の時刻表。横＝秒、縦＝出来事。弾き0秒は「無し」との差で光る面を測る
import sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
B=tuple(map(int,sys.argv[1].split(','))) if len(sys.argv)>1 else (600,250,1960,1130); D='ga/ato/'; T=['0','0.05','0.1','0.3','0.5']; R=['時_弾き','時_崩し','時_突き','時_抜き']; cw=640; ch=int(cw*(B[3]-B[1])/(B[2]-B[0]))
fp=[p for p in ['/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf','/usr/share/fonts/truetype/fonts-japanese-gothic.ttf'] if os.path.exists(p)]; F=ImageFont.truetype(fp[0],22) if fp else ImageFont.load_default()
W=Image.new('RGB',(cw*5+16,(ch+4)*4)); d=ImageDraw.Draw(W)
for r,n in enumerate(R):
    for c,t in enumerate(T):
        p=f'{D}{n}_{c}.png'
        if os.path.exists(p): W.paste(Image.open(p).convert('RGB').crop(B).resize((cw,ch),Image.LANCZOS),(c*(cw+4),r*(ch+4))); d.text((c*(cw+4)+8,r*(ch+4)+6),f'{n[2:]} {t}秒',fill=(255,255,120),font=F)
W.save('jikoku.jpg',quality=90)
for n in R:
    if os.path.exists(f'{D}{n}_なし.png') and os.path.exists(f'{D}{n}_0.png'):
        a,b=[np.asarray(Image.open(f'{D}{n}_{k}.png').convert('RGB')).astype(int).max(2) for k in ('0','なし')]; print(n,'明るく増えた面% (+40):',round(100*np.mean(a-b>40),3),'白く光る(>240で+20):',round(100*np.mean((a>240)&(a-b>20)),3),'変わった面%:',round(100*np.mean(abs(a-b)>14),3))
