import json
from PIL import Image,ImageDraw,ImageFont
import glob
S='/tmp/claude-0/s/678062605581/scratchpad/shinsa/';A,B=S+'ko/aa4_2',S+'ko/r29_2';R=[];w,h=190,150;Z=2
def pic(d,s,m):
    L=json.load(open(d+'/壊れの記録.json'));q=[q for q in L if q['場面'].startswith('村') and q['秒']==s and q['向き']==m][0];return Image.open(f"{d}/{q['画']}").convert('RGB')
F=[f for f in glob.glob('/usr/share/fonts/**/*.*tc',recursive=True)+glob.glob('/usr/share/fonts/**/*.otf',recursive=True)+glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if any(k in f for k in('CJK','Noto Sans JP','ipa','takao','wqy','IPA'))]
ft=ImageFont.truetype(F[0],20) if F else None; I=Image.new('RGB',(5*(w*Z+6),4*(h*Z+6)+30))
for r,(t,m,x,y) in enumerate((('板','後',1130,330),('石','前',1480,560))):
    for k,(n,d) in enumerate((('公開中 aa4c782',A),('直し r29',B))):
        for i,s in enumerate((1,3,5,10,30)):
            c=pic(d,s,m).crop((x,y,x+w,y+h)).resize((w*Z,h*Z),0); g=ImageDraw.Draw(c); g.rectangle((0,0,230,28),fill=(0,0,0)); g.text((6,3),f'{n} {s}秒' if ft else f'{"mae" if k==0 else "ato"} {s}s',fill=(255,255,120),font=ft); I.paste(c,(i*(w*Z+6),(r*2+k)*(h*Z+6)+(15 if r else 0)))
I.save(S+'始めのぼけ_aa4とr29.png'); print(bool(F))
