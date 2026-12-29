O='{"ang":[0.42],"W":330,"H":300,"cy":1.69,"D":2.5,"type":"image/webp","ext":".webp","gm":0.80,"out":"'$PWD'/nana/yo/i/"}'; timeout 50 node studio.cjs ${1:-ami,hasu,torikago,tsurigane,haguruma9,rousoku,kabutogani,warabocchi,noubi,taruhi,enrai,hikishio,konoe,rofu,kujira,moraiki,shimogitsune,kamome,todai,ryuurin,nanazao,mumei,kaerazu,sabi} "$O" 2>&1 | tail -4 | cut -c1-400; python3 - <<'P'
from PIL import Image
ks="ami hasu torikago tsurigane haguruma9 rousoku kabutogani warabocchi noubi taruhi enrai hikishio konoe rofu kujira moraiki shimogitsune kamome todai ryuurin nanazao mumei kaerazu sabi".split(); o=Image.new('RGBA',(330*6,300*4),(90,95,100,255))
from PIL import ImageEnhance as E
import sys
for i,k in enumerate(ks):
    im=Image.open(f'nana/yo/i/{k}.webp').convert('RGBA')
    if not im.info.get('exif'):
        A=im.getchannel('A'); q=im.convert('RGB'); q=q.point(lambda v:min(255,int((v/255)**1.12*255))); q=E.Contrast(q).enhance(1.22); q=E.Color(q).enhance(1.18); q.putalpha(A); q.save(f'nana/yo/i/{k}.webp',quality=90,method=6); im=q
    o.alpha_composite(im.resize((330,300)),(i%6*330,i//6*300))
o.convert('RGB').save('kansa/E_gusoku.jpg',quality=92)
P
