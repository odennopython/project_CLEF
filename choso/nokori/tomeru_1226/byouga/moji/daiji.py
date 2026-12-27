# 題字の案を並べる
import glob,ji
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
def rom(fam,w,text,size,gap,ver='6.0.0'):
    f=TTFont(glob.glob(ji.KO+f'fontsource-{fam}-*/package/files/{fam}-latin-{w}-normal.woff2')[0]); c=f.getBestCmap(); gs=f.getGlyphSet(); u=f['head'].unitsPerEm; x=0; D=[]
    for ch in text:
        if ch==' ': x+=size*.32+gap; continue
        g=gs[c[ord(ch)]]; k=size/u; p=SVGPathPen(gs,ntos=lambda v:f'{v:.1f}'); g.draw(TransformPen(p,(k,0,0,-k,x,0))); D.append(p.getCommands()); x+=g.width*k+gap
    return ' '.join(D),x-gap
def kan(fam,w,ch,size): d,x=ji.line(fam,w,ch,size); return d,x
def G(d,x,y,f,o=1): return f'<path transform="translate({x:.0f},{y:.0f})" d="{d}" fill="{f}" opacity="{o}"/>'
def an(i):
    W=2120
    if i==0: # 漢字を上、英字を下（隻狼の置き方）
        k,kx=kan('yuji-syuku','400','殯',640); r,rx=rom('cinzel','500','MOGARI',210,150); s,sx=rom('cinzel','400','NAME THE DROWNED',62,34)
        return G(k,(W-kx)/2,-20,'#efe8d8')+G(r,(W-rx)/2,840,'#efe8d8')+G(s,(W-sx)/2,960,'#c9c1ae')
    if i==1: # 英字の後ろに、朱の殯
        k,kx=kan('yuji-syuku','400','殯',1000); r,rx=rom('cinzel','500','MOGARI',400,70); s,sx=rom('cinzel','400','NAME THE DROWNED',70,44)
        return G(k,(W-kx)/2,-60,'#8d1f18',.92)+G(r,(W-rx)/2,640,'#f3ecdc')+G(s,(W-sx)/2,800,'#d9d0bd')
    if i==2: # 横：殯｜MOGARI
        k,kx=kan('yuji-syuku','400','殯',760); r,rx=rom('cinzel','500','MOGARI',290,40); s,sx=rom('cinzel','400','NAME THE DROWNED',66,30); T=kx+70+rx; x=(W-T)/2
        return G(k,x,80,'#efe8d8')+G(r,x+kx+70,560,'#efe8d8')+G(s,x+kx+74,690,'#c9c1ae')
    if i==3:
        r,rx=rom('cinzel','500','DROWNED',330,60); s,sx=rom('cinzel','500','CROWN',330,60)
        return G(r,(W-rx)/2,430,'#efe8d8')+G(s,(W-sx)/2,800,'#efe8d8')
if __name__=='__main__':
    H='<body style="margin:0;background:#101416">'
    for i in range(4): H+=f'<div style="position:relative;float:left;width:852px;height:393px;background:url(../omoi/{"haikei.png" if glob.glob("../omoi/haikei.png") else "x"}) 0 0/852px 393px"><div style="position:absolute;inset:0;background:radial-gradient(60% 60% at 50% 38%,#080b0dbb,#080b0d00)"></div><svg style="position:absolute;left:50%;top:{"5%" if i in(0,1) else "10%"};width:{430 if i in (0,1) else 400}px;margin-left:-{215 if i in (0,1) else 200}px" viewBox="0 0 2120 1000">{an(i)}</svg></div>'
    open('daiji.html','w').write(H)
