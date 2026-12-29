#!/usr/bin/env python3
"""画を並べる：narabe.py <出力> <列> <横幅> <画>…"""
import sys; from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(f).convert('RGB') for f in sys.argv[4:]]; I=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in I]; h=max(i.height for i in I); S=Image.new('RGB',(c*w,(h+3)*((len(I)+c-1)//c)))
for k,i in enumerate(I): S.paste(i,(k%c*w,k//c*(h+3)))
S.save(o,quality=92)
