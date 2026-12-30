# 主人公の寄り六枚を撮って並べる：miru.sh 名
. $(dirname $(readlink -f $0))/kankyo; cd $T/../dev/katachi/gusoku; O=$S/hero/$1; mkdir -p $O; i=0
sh() { BAN=$1 timeout 170 node shu.cjs $O/$2.jpg "$3" > $O/$2.txt 2>&1; }
(sh 9333 a0 '{"an":0.5,"D":3.2,"cy":0.98}'; sh 9333 a3 '{"an":0.5,"D":1.15,"cy":1.62,"up":0.02}') & (sh 9334 a1 '{"an":3.3,"D":3.2,"cy":0.98}'; sh 9334 a4 '{"an":0.35,"D":1.5,"cy":1.28}'; [ -n "$ZEN" ] && sh 9334 a6 '{"an":0.7,"D":3.4,"cy":0.95,"sp":5.6}') & (sh 9335 a2 '{"an":1.75,"D":3.2,"cy":0.98}'; sh 9335 a5 '{"an":0.4,"D":1.7,"cy":0.55}'; [ -n "$ZEN" ] && sh 9335 a7 '{"an":3.3,"D":4.6,"cy":1.35,"up":0.9,"ba":1}') & wait
python3 - $O <<'P'
import sys; from PIL import Image
o=sys.argv[1]; W=Image.new('RGB',(2100,1400))
for i in range(6):
    im=Image.open(f'{o}/a{i}.jpg'); w,h=im.size; s=min(w,h); im=im.crop(((w-s)//2,(h-s)//2,(w+s)//2,(h+s)//2)).resize((700,700),Image.LANCZOS); W.paste(im,(i%3*700,i//3*700))
W.save(o+'/x6.jpg',quality=92)
P
cat $O/a0.txt
