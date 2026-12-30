. $(dirname $(readlink -f $0))/kankyo; cd $T/../dev/katachi/gusoku; O=$S/hero/$1; M=${MOTO:-0}; mkdir -p $O
sh() { BAN=$1 timeout 170 node shu.cjs $O/$2.jpg "$3" > $O/$2.txt 2>&1; }
(sh 9333 y0 '{"an":0.05,"D":0.75,"cy":1.68,"up":0.0,"moto":'$M'}'; sh 9333 y1 '{"an":0.9,"D":0.75,"cy":1.62,"up":0.0,"moto":'$M'}') & (sh 9334 y2 '{"an":0.7,"D":0.7,"cy":1.02,"dx":-0.25,"moto":'$M'}'; sh 9334 y3 '{"an":3.4,"D":1.5,"cy":1.35,"moto":'$M'}') & (sh 9335 y4 '{"an":0.3,"D":0.9,"cy":1.15,"moto":'$M'}'; sh 9335 y5 '{"an":0.5,"D":0.9,"cy":0.3,"moto":'$M'}') & wait
python3 - $O <<'P'
import sys; from PIL import Image
o=sys.argv[1]; W=Image.new('RGB',(2100,1400))
for i in range(6):
    im=Image.open(f'{o}/y{i}.jpg'); w,h=im.size; im=im.crop(((w-h)//2,0,(w+h)//2,h)).resize((700,700),Image.LANCZOS); W.paste(im,(i%3*700,i//3*700))
W.save(o+'/y6.jpg',quality=92)
P
