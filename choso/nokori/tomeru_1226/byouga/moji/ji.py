import glob,sys,os
KO=os.path.dirname(os.path.abspath(__file__))+'/'
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
def glyph(fam,w,ch):
    for p in glob.glob(KO+f'fontsource-{fam}-6.0.0/package/files/{fam}-*-{w}-normal*.woff2'):
        f=TTFont(p,lazy=True); c=f.getBestCmap()
        if ord(ch) in c:
            gs=f.getGlyphSet(); return gs[c[ord(ch)]],gs,f['head'].unitsPerEm
    raise KeyError(ch)
def line(fam,w,text,size=200,gap=0):
    x=0; D=[]
    for ch in text:
        g,gs,u=glyph(fam,w,ch); k=size/u; pen=SVGPathPen(gs,ntos=lambda v:f'{v:.0f}'); g.draw(TransformPen(pen,(k,0,0,-k,x,size*.88))); D.append(pen.getCommands()); x+=g.width*k+gap-(size*.13 if ch=='鳴' else 0)
    return ' '.join(D),x
if __name__=='__main__':
    H=''; y=0
    for fam,w in [('zen-antique','400'),('shippori-mincho-b1','800'),('yuji-syuku','400'),('kaisei-tokumin','800'),('zen-old-mincho','900')]:
        for i,t in enumerate(['海鳴り','引き潮','六つの鐘']):
            d,x=line(fam,w,t); H+=f'<path transform="translate({20+i*760},{y})" d="{d}" fill="#e8e0cf"/>'
        y+=230
    open('kurabe.html','w').write(f'<body style="margin:0;background:#101416"><svg width="1150" height="{y//2}" viewBox="0 0 2300 {y}">{H}</svg>')
