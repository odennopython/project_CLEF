# 撮った物を一枚に並べる：python3 narabe.py 出力 列 頭 名,名…
import sys; from PIL import Image
o,c,h,ks=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4].split(','); I=[Image.open(h+k+'.png').convert('RGBA') for k in ks]; w,q=I[0].size; O=Image.new('RGBA',(w*c,q*-(-len(I)//c)),(90,95,100,255))
for i,m in enumerate(I): O.alpha_composite(m,(i%c*w,i//c*q))
O.convert('RGB').save(o,quality=92)
