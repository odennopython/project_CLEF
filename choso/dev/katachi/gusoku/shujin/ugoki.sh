. $(dirname $(readlink -f $0))/kankyo; cd $T/../dev/katachi/gusoku; O=$S/hero/$1; mkdir -p $O
sh() { BAN=$1 timeout 170 node shu.cjs $O/$2.jpg "$3" > $O/$2.txt 2>&1; }
(sh 9333 u0 '{"an":0.6,"D":3.0,"cy":1.0,"cl":"l3","ct":0.35}'; sh 9333 u1 '{"an":2.6,"D":3.0,"cy":1.0,"cl":"l1","ct":0.45}') & (sh 9334 u2 '{"an":0.6,"D":3.0,"cy":0.8,"cl":"roll","ct":0.28}'; sh 9334 u3 '{"an":0.5,"D":3.0,"cy":0.8,"cl":"kneel","ct":0.9}') & (sh 9335 u4 '{"an":0.4,"D":2.6,"cy":1.1,"cl":"uke","ct":0.3}'; sh 9335 u5 '{"an":2.4,"D":3.0,"cy":0.9,"sp":5.6}') & wait
python3 - $O <<'P'
import sys; from PIL import Image
o=sys.argv[1]; W=Image.new('RGB',(2100,1400))
for i in range(6):
    im=Image.open(f'{o}/u{i}.jpg'); w,h=im.size; s=min(w,h); im=im.crop(((w-s)//2,0,(w+s)//2,s)).resize((700,700),Image.LANCZOS); W.paste(im,(i%3*700,i//3*700))
W.save(o+'/u6.jpg',quality=92)
P
