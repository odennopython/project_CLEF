# 岩の穴：体の形（頭は細く、外套は広い）に近い縦長に、今より小さく。明るい背景が輪に見える隙間を無くす。python3 ana.py <js>
import sys,pathlib
p=pathlib.Path(sys.argv[1])/'engine.js'; s=p.read_text()
def r(a,b):
    global s
    if s.count(a)!=1: sys.exit(f'{s.count(a)} 個 {a[:80]}')
    s=s.replace(a,b)
r("y-=clamp(y,-.45*k,.50*k); float r=sqrt(x2+y*y); a=max(a,uHero.w*smoothstep(.55,.40,r)*","float hy=y/k; y-=clamp(y,-.80*k,.48*k); float r=sqrt(x2+y*y), b=mix(.46,.36,smoothstep(.10,.42,hy)); a=max(a,uHero.w*smoothstep(b,b-.20,r)*")
r("主人公の体（頭から腰、太さ .40〜.55m）","主人公の体（頭から足、太さは頭 .36m・外套 .46m まで。縁の 20cm は網点で薄れる）"); r("体の芯（胸の下 .45 〜 上 .50m の縦の線）","体の芯（胸の下 .80 〜 上 .48m の縦の線）"); r("縁の 15cm だけ網点。",""); p.write_text(s); print('できた 穴')
