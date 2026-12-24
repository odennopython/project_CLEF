import sys; from PIL import Image
# narabe.py 出力 x0,y0,x1,y1 倍率 列 画…
o=sys.argv[1]; b=tuple(map(int,sys.argv[2].split(','))); s=float(sys.argv[3]); n=int(sys.argv[4]); L=sys.argv[5:]; w,h=int((b[2]-b[0])*s),int((b[3]-b[1])*s); W=Image.new('RGB',(n*(w+4),((len(L)+n-1)//n)*(h+4)))
for i,f in enumerate(L):
    try: W.paste(Image.open(f).convert('RGB').crop(b).resize((w,h),Image.LANCZOS),(i%n*(w+4),i//n*(h+4)))
    except FileNotFoundError: pass
W.save(o,quality=92)
