# 題字 DROVVN（オーナー決定、2026-12-27）。W を V 二つに割り、二本とも水面の下へ沈める。
# python3 drovvn.py → icon_*.html（絵にするのは icon.cjs）
from an8 import oku,kan,P,Y
KS={3:1.3,4:1.75}; TOP=Y-280; SY=Y+45
def cuts(L,y=SY):
    r=[]
    for i,k in KS.items(): d,x,w=L[i]; h=w/2*(1-(y-TOP)/(280*k))+34; m=x+w/2+4; r.append((m-h,m+h))
    return r
def dai(clip=True):
    L=oku('DROVVN',400,85,{3:-30}); o='<g class="ei">'
    for i,(d,x,w) in enumerate(L):
        o+=(f'<g transform="translate({x:.0f},{TOP})"><g class="v" style="--k:{KS[i]}"><path transform="translate(0,280)" d="{d}"/></g></g>' if i in KS else f'<path transform="translate({x:.0f},{Y})" d="{d}"/>')
    a=x0=L[0][1]-60; e=L[-1][1]+L[-1][2]+60; s=''
    for p,q in cuts(L): s+=f'<rect x="{a:.0f}" y="{SY}" width="{p-a:.0f}" height="5"/>'; a=q
    s+=f'<rect x="{a:.0f}" y="{SY}" width="{e-a:.0f}" height="5"/>'; kd,kw=kan('yuji-syuku','400','ドラウン',74)
    o+=f'<path class="kn" transform="translate({L[0][1]:.0f},620)" d="{kd}"/></g>'
    return (f'<clipPath id="sc"><rect x="{x0:.0f}" y="{SY-10}" width="{e-x0:.0f}" height="25"/></clipPath>' if clip else '')+f'<g clip-path="url(#sc)"><rect class="sen" x="{x0:.0f}" y="{SY}" width="{e-x0:.0f}" height="5"/></g><g class="sek">{s}</g>'+o
CSS='''.drv svg,#dai svg{fill:#efe8d8}.v path{stroke:#efe8d8;stroke-width:2.5}.sen{opacity:0}.sek{opacity:.85}.kn{fill:#c9c1ae}.v{transform-origin:0 0;transform:scaleY(var(--k))}.drv{width:min(calc(var(--vw)*60),640px);margin:auto}.drv svg{display:block;width:100%;overflow:visible}#dai{top:9%!important;width:min(calc(var(--vw)*59),calc(var(--vh)*127),680px)!important}#dai .ei{opacity:.34;transition:opacity 1s}.ui #dai .ei{opacity:1}#dai .v{transform:none;transition:transform 1.5s cubic-bezier(.5,0,.15,1) .35s}.ui #dai .v{transform:scaleY(var(--k))}#dai .sen{opacity:.85;transform-box:fill-box;transform:translateX(calc(-1*var(--m,100%)));transition:transform .5s linear,opacity .5s .5s}.ui #dai .sen{transform:none;opacity:0}#dai .sek{opacity:0;transition:opacity .5s .5s}.ui #dai .sek{opacity:.85}'''.replace('\n','')
def icon():
    L=oku('DROVVN',400,85,{3:-30}); a,b=L[3],L[4]; l=a[1]; r=b[1]+b[2]; s=1024/((r-l)*1.42); cx=(l+r)/2; o=''
    for i in KS: d,x,w=L[i]; o+=P(d,x,TOP+280*KS[i],1,KS[i],e='stroke="#efe8d8" stroke-width="2.5"')
    xs=[cx-900]; 
    for p,q in cuts(L): xs+=[p,q]
    xs.append(cx+900); ln=''.join(f'<rect x="{xs[i]:.0f}" y="{SY}" width="{xs[i+1]-xs[i]:.0f}" height="6" fill="#efe8d8" opacity=".8"/>' for i in range(0,len(xs),2))
    top=TOP-(1024/s-490)/2
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="{cx-512/s:.0f} {top:.0f} {1024/s:.0f} {1024/s:.0f}"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2a3033"/><stop offset="1" stop-color="#14191b"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1c3a41"/><stop offset="1" stop-color="#070b0d"/></linearGradient></defs><rect x="-2000" y="{top:.0f}" width="6000" height="{SY-top:.0f}" fill="url(#a)"/><rect x="-2000" y="{SY}" width="6000" height="1200" fill="url(#b)"/>{ln}{o}</svg>'
if __name__=='__main__': open('icon.svg','w').write(icon())
