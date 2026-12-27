from daiji import rom,kan,G
W=2120; C='#efe8d8'; c='#c9c1ae'
def ei(lines,sub,size,gap):
    o='';y=430
    for t in lines: d,x=rom('cinzel','500',t,size,gap); o+=G(d,(W-x)/2,y,C); y+=size*1.12
    d,x=kan('yuji-syuku','400',sub,74); return o+G(d,(W-x)/2,y-size*1.12+70,c)
def wa(k,r):
    d,x=kan('yuji-syuku','400',k,560); e,ex=rom('cinzel','500',r,150,110); return G(d,(W-x)/2,0,C)+G(e,(W-ex)/2,800,C)
L=[ei(['GRAVETIDE'],'グレイブタイド',330,40),ei(['DROWNED','CROWN'],'ドラウンド クラウン',290,60),wa('鬼籍','KISEKI'),wa('名斬','NAKIRI'),ei(['BLACK EBB'],'ブラック エブ',310,40),ei(['LAST TOLL'],'ラスト トール',310,40)]
H='<body style="margin:0;background:#101416;width:1704px">'
for i,s in enumerate(L): H+=f'<div style="position:relative;float:left;width:852px;height:393px;background:url(../omoi/haikei.png) 0 0/852px 393px"><div style="position:absolute;inset:0;background:radial-gradient(60% 60% at 50% 42%,#080b0dcc,#080b0d00)"></div><b style="position:absolute;left:18px;top:12px;font:700 26px sans-serif;color:#fff;text-shadow:0 0 6px #000">{i+1}</b><svg style="position:absolute;left:50%;top:12%;width:470px;margin-left:-235px;overflow:visible" viewBox="0 0 2120 1000">{s}</svg></div>'
open('an6.html','w').write(H)
