#!/bin/bash
# 装備画面の絵を撮り直す：e.sh [並べた物.jpg]　白い像が入らないよう、撮る時は本人と光だけにする（studio.js）
H=$(dirname $(readlink -f "$0")); O=$H/../../shisan/assets/yoroi/i/; A=ami,hasu,torikago,tsurigane,haguruma9,rousoku,kabutogani,warabocchi,noubi,taruhi,enrai,hikishio,konoe,rofu,kujira,moraiki,shimogitsune,kamome,todai,ryuurin,nanazao,mumei,kaerazu,sabi; T=$(mktemp -d)/
node $H/studio.cjs $A $T '{"W":330,"H":300,"cy":1.725,"D":2.62,"up":0.12,"gm":0.82}'; python3 - $T $O $A ${1:-/dev/null} <<'P'
import sys; from PIL import Image, ImageEnhance as E
T,O,A,J=sys.argv[1:]; ks=A.split(','); o=Image.new('RGBA',(330*6,300*4),(58,60,62,255))
for i,k in enumerate(ks):
    im=Image.open(T+k+'.png').convert('RGBA'); a=im.getchannel('A'); q=im.convert('RGB').point(lambda v:min(255,int((v/255)**1.10*255))); q=E.Color(E.Contrast(q).enhance(1.18)).enhance(1.10); q.putalpha(a); q.save(O+k+'.webp',quality=90,method=6); o.alpha_composite(q,(i%6*330,i//6*300))
if J!='/dev/null': o.convert('RGB').save(J,quality=92)
P
