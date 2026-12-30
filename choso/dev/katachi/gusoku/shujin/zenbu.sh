# 焼く → 資産へ写す → 組み立て → 番
. $(dirname $(readlink -f $0))/kankyo; [ -z "$NOYAKI" ] && bash $K/yaku.sh; D=$T/../dev; O=$S/hero/out; C=$D/shisan/assets/chars; mkdir -p $C/h; cp $O/shujin.bin $O/shujin.json $O/shujin_*.webp $C/; python3 -c "
from PIL import Image
for k,q in(('color',82),('orm',82),('normal',86)):
    im=Image.open('$O/shujin_%s.webp'%k); im.resize((1024,1024),Image.BOX).save('$C/h/shujin_%s.webp'%k,quality=q,method=6)"
python3 $D/katachi/gusoku/omomi_shujin.py >> $S/hero/log/y.txt # 腰布の揺れの骨（docs/96）。三角の並びが変わったら kakure.py の NOKOSU と omomi_shujin.py の番号を確かめる
bash $D/kumi.sh $PS $KU > $S/hero/log/k.txt 2>&1; bash $K/ban.sh > $S/hero/log/b.txt 2>&1; echo ZENBU >> $S/hero/log/y.txt
