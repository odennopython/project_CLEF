from daiji import rom,kan
W=2120; C='#efe8d8'; c='#c9c1ae'; Y=450
def P(d,x,y,sx=1,sy=1,f=C,e=''): return f'<path transform="translate({x:.0f},{y:.0f}) scale({sx},{sy})" d="{d}" fill="{f}" {e}/>'
def oku(word,size,gap,ov=None):  # 一字ずつ置く。ov: 字の番号→次の字との間の詰め
    r=[];x=0
    for i,ch in enumerate(word):
        d,w=rom('cinzel','500',ch,size,0); r.append([d,x,w]); x+=w+(ov or {}).get(i,gap)
    T=r[-1][1]+r[-1][2]; return [[d,x+(W-T)/2,w] for d,x,w in r]
def kana(t,y=600): d,x=kan('yuji-syuku','400',t,74); return P(d,(W-x)/2,y,f=c)
def sen(x0,x1,y): return f'<rect x="{x0:.0f}" y="{y}" width="{x1-x0:.0f}" height="5" fill="{C}" opacity=".85"/>'
def naga(L,ks,y=Y+45,kx=None,t='ドラウン'): # ks: 長くする字の番号→伸ばす率。水の線は、そこだけ切れる
    o='';cut=[]
    for i,(d,x,w) in enumerate(L):
        k=ks.get(i,1); o+=P(d,x,Y-280+280*k,1,k)
        if k>1: h=w/2*(1-(y-(Y-280))/(280*k))+34; m=x+w/2+4; cut.append((m-h,m+h))
    a=L[0][1]-60; e=L[-1][1]+L[-1][2]+60
    for p,q in cut: o+=sen(a,p,y) if p>a else ''; a=q
    o+=sen(a,e,y); d,kw=kan('yuji-syuku','400',t,74); return o+P(d,L[0][1] if kx is None else kx,620,f=c)
def a1(): return naga(oku('DROVVN',400,85,{3:-30}),{3:1.3,4:1.75})
def a2(): return naga(oku('DROVN',400,120),{3:1.75})
def a3(): # 下へ行くほど水に沈んで消える
    L=oku('DROVN',430,120); y=Y-90
    return '<linearGradient id="su" gradientUnits="userSpaceOnUse" x1="0" y1="-90" x2="0" y2="0"><stop offset="0" stop-color="#efe8d8"/><stop offset="0" stop-color="#7fa3a8" stop-opacity=".62"/><stop offset="1" stop-color="#5d8086" stop-opacity=".08"/></linearGradient>'+''.join(P(d,x,Y,f='url(#su)') for d,x,w in L)+sen(L[0][1]-90,L[4][1]+L[4][2]+90,y)+kana('ドラウン',590)
def a(w,k,size,gap): return ''.join(P(d,x,Y) for d,x,_ in oku(w,size,gap))+kana(k)
if __name__=='__main__':
    L=[a1(),a2(),a3(),a('DROVNIR','ドラウニル',340,70),a('DROVGR','ドラウグル',370,90),a('DROVNED','ドラウンド',340,70)]
    H='<body style="margin:0;background:#101416;width:1704px">'
    for i,s in enumerate(L): H+=f'<div style="position:relative;float:left;width:852px;height:393px;background:url(../omoi/haikei.png) 0 0/852px 393px"><div style="position:absolute;inset:0;background:radial-gradient(60% 60% at 50% 42%,#080b0dcc,#080b0d00)"></div><b style="position:absolute;left:18px;top:12px;font:700 26px sans-serif;color:#fff;text-shadow:0 0 6px #000">{i+1}</b><svg style="position:absolute;left:50%;top:9%;width:500px;margin-left:-250px;overflow:visible" viewBox="0 0 2120 1000">{s}</svg></div>'
    open('an8.html','w').write(H)
