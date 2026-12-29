arc=lambda f,n=14:[f(i/(n-1)) for i in range(n)]
def mikazuki(R=.13,r=.022,a0=.25): # 三日月
    A=np.linspace(a0-PI/2-2.0*.9,a0*0-PI/2+2.0*.9-a0*0,17); e=np.sin(np.linspace(0,PI,17))*r+.0015; c=np.stack([np.cos(A),np.sin(A)],-1); return [list(map(tuple,c*(R-e)[:,None])),list(map(tuple,c*(R+e)[:,None]))]
def hinowa(R=.05): y=np.linspace(-R,R,11); x=np.sqrt(np.maximum(0,R*R-y*y))+.0005; return [list(zip(-x,y)),list(zip(x,y))]
def yaiba(l=.20,w=.018,k=.0): y=np.linspace(0,l,9); x=w*(1-(y/l)**2.2)+.001; c=k*(y/l)**2; return [list(zip(c-x,y)),list(zip(c+x,y))]
def k_(m,both=('L','R'),**k):
    for s in both: kote(m,s,**k)
def s_(m,both=('L','R'),**k):
    for s in both: suneate(m,s,**k)
def d_(m,both=('L','R'),**k):
    for s in both: sode(m,s,**k)
def noubi(m): # 野火：焼け焦げた当世具足。片肌を脱ぐように右の肩が無い。角は折れている
    dou(m,mat=0,rows=7); obi(m,1.0,.011); d_(m,('L',),rows=6,l=.26,w=1.15); kusazuri(m,7,rows=4); k_(m); s_(m); men(m,trim=None); hachi(m,ribs=1,brow=.15); shikoro(m,rows=4); tsuno(m,'L',[[.05,1.80,.12],[.075,1.86,.135],[.105,1.93,.125],[.115,2.00,.095],[.105,2.05,.06]],.013); tsuno(m,'R',[[.05,1.80,.12],[.072,1.85,.133],[.085,1.875,.130]],.013); saya(m)
def taruhi(m): # 垂氷：白糸、すらりと。三日月
    dou(m,mat=0,rows=8,off=0.021,step=.005); obi(m,1.0,.009,mat=3); d_(m,rows=4,l=.17,w=.95,flare=.02); kusazuri(m,5,rows=5,l=.33,flare=.07,gapf=.06); k_(m,off=.008); s_(m,off=.009); hachi(m,brow=.17,peak=.03); shikoro(m,rows=5,l=.15,fl=.06); maedate(m,mikazuki(.135,.016),HC+[0,.175,.150]); nuno(m,0,l=.46,w=.13,a0=0); saya(m)
def enrai(m): # 遠雷：笠。軽い胴だけ
    dou(m,mat=1,rows=3,off=0.021,step=.006); obi(m,1.0,.012); d_(m,('L',),mat=1,rows=3,l=.15,w=.9); kusazuri(m,6,rows=3,l=.17,flare=.03); k_(m,rows=4); s_(m,rows=3,knee=0); kasa(m); nuno(m,0,l=.52,w=.10,a0=2.6); nuno(m,0,l=.44,w=.09,a0=-2.4); saya(m)
def hikishio(m): # 引潮：目を布で巻いた。肩に苔むした毛の襟
    dou(m,mat=4,rows=2,off=0.023,step=.004,trim=3); obi(m,1.02,.016); obi(m,.985,.013); kegawa(m); d_(m,mat=4,rows=2,l=.20,w=1.1,flare=.03,trim=None); k_(m,mat=4,rows=5,trim=None); s_(m,mat=4,rows=5,trim=None,knee=0); nuno(m,0,l=.55,w=.16,a0=0); nuno(m,0,l=.50,w=.12,a0=1.3); nuno(m,0,l=.58,w=.12,a0=-1.2); nuno(m,0,l=.56,w=.16,a0=PI)
    def pos(U,V,of): a=(U-.5)*2*PI; y=1.722-.040*V+.006*np.sin(a*2); c=np.stack([0*y,y,.012+0*y],-1); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); sh=a.shape; r=soto(c.reshape(-1,3),d.reshape(-1,3),.006,.15,.03,.002).reshape(sh); r=smooth(r,2,True) if min(sh)>2 else r; return c+d*(r+of)[...,None]
    ita(m,pos,1,30,4,HEAD,step=.001,per=3,trim=None,thick=.004,wrap=True); m.tube([[.0,1.705,-.135],[.02,1.66,-.17],[.035,1.60,-.185],[.03,1.52,-.20]],.007,3,HEAD); saya(m)

def konoe(m): # 近衛：白銀の板と金の縁。左右のそろった大きな肩
    dou(m,mat=1,rows=2,off=0.022,step=.010); obi(m,1.0,.012,mat=2); d_(m,mat=1,rows=3,l=.21,w=1.25,off=.026,flare=.045,step=.011); d_(m,mat=1,rows=1,l=.10,w=1.0,off=.050,up=.06,flare=.02); kusazuri(m,7,mat=1,rows=2,l=.22,step=.010); k_(m); s_(m); hachi(m,brow=.17,ribs=1); shikoro(m,mat=1,rows=2,l=.10,fl=.05); maedate(m,yaiba(.21,.020),HC+[0,.10,.155],rx=-.35); men(m,mat=1,hi=1.675,trim=2)
def rofu(m): # 炉守り：革の前掛けと、焼けた鉄の板。割れ目に火
    dou(m,mat=4,rows=2,off=0.023,trim=None); d_(m,('R',),mat=8,rows=2,l=.24,w=1.2,off=.030,flare=.05,step=.014); d_(m,('L',),mat=4,rows=2,l=.18); obi(m,1.0,.018,mat=4); nuno(m,0,l=.56,w=.25,a0=0); kusazuri(m,5,mat=4,rows=2,l=.24,skip=(2,)); k_(m,mat=8,off=.016); s_(m,mat=1); men(m,mat=7,hi=1.70,trim=2); hachi(m,mat=7,brow=.22)
def kujira(m): # 鯨骨：肋と、骨の肩
    dou(m,mat=4,rows=3,off=0.021,trim=3); hone(m); obi(m,1.0,.015); obi(m,.975,.011); d_(m,mat=11,rows=2,l=.17,w=1.0,off=.026,step=.012,trim=None); kusazuri(m,6,mat=4,rows=2,l=.30,trim=3); k_(m,mat=11,trim=3); s_(m,mat=11,trim=3); hachi(m,mat=11,brow=.12,trim=None,off=.018)
    for s in 'LR': tsuno(m,s,[[.10,1.74,.10],[.125,1.70,.15],[.115,1.655,.19],[.080,1.625,.215],[.035,1.615,.225]],.013,mat=11)
def moraiki(m): # 葦編み：蓑と小さな笠
    dou(m,mat=6,rows=5,off=0.021,step=.012,trim=None); obi(m,1.0,.014); d_(m,mat=6,rows=3,l=.24,w=1.35,flare=.07,step=.016,off=.026,trim=None); kusazuri(m,8,mat=6,rows=3,l=.36,flare=.09,step=.016,trim=None,gapf=.02); s_(m,mat=4,rows=4,knee=0,trim=3); k_(m,mat=4,rows=4,trim=3); kasa(m,R=.25,h=.10,y=1.895)
def shimogitsune(m): # 霜狼：毛皮と綿入れ
    dou(m,mat=4,rows=5,off=0.022,step=.009,trim=None); obi(m,1.0,.017); kegawa(m,R=.065,drop=.15); kusazuri(m,5,mat=5,rows=1,l=.24,flare=.05,off=.035,gapf=.02,trim=None); k_(m,mat=5,off=.020,trim=3); s_(m,mat=5,off=.020,trim=3,knee=0); hachi(m,mat=5,brow=.17,off=.024,trim=None)
    for s in 'LR': tsuno(m,s,[[.075,1.83,.03],[.090,1.875,.025],[.098,1.925,.012]],.034,mat=5)
def kamome(m): # 鴎羽：羽を重ねた肩
    dou(m,mat=4,rows=2,off=0.023,trim=2); obi(m,1.0,.011,mat=2); d_(m,mat=13,rows=5,l=.30,w=1.3,off=.024,flare=.06,step=.014,trim=None); kusazuri(m,6,mat=13,rows=4,l=.30,flare=.08,step=.013,trim=None,gapf=.0); k_(m,mat=4,rows=3); s_(m,mat=4,rows=3); kegawa(m,mat=13,R=.03,drop=.09); men(m,mat=11,hi=1.70); tsuno(m,'L',[[0,1.665,.13],[0,1.655,.175],[0,1.630,.215],[0,1.600,.232]],.024,mat=11)
def ryuurin(m): # 竜鱗：細かい鱗と、背びれ
    dou(m,mat=12,rows=9,off=0.021,step=.006); obi(m,1.0,.013,mat=4); d_(m,mat=12,rows=5,l=.23,w=1.15,flare=.045,off=.026); kusazuri(m,7,mat=12,rows=5,l=.30); k_(m,mat=12,rows=4); s_(m,mat=12,rows=4); hachi(m,mat=12,ribs=0,brow=.15,off=.018); shikoro(m,mat=12,rows=4)
    for s in 'LR':
        tsuno(m,s,[[.075,1.81,.08],[.115,1.85,.03],[.150,1.90,-.05],[.165,1.965,-.14]],.020,mat=11)
        for i in range(3): W=bone(**{'arm'+s:.62,'clav'+s:.38}); x=.175+.055*i; y=1.545-.055*i; tsuno(m,s,[[x,y-.02,-.01],[x+.035,y+.035,-.02],[x+.055,y+.085,-.045]],.015-.002*i,mat=11,W=W)
def todai(m): # 灯台守：真鍮の潜り兜
    dou(m,mat=4,rows=2,off=0.021,trim=2); dou(m,mat=2,rows=1,off=0.034,y0=1.30,yt=1.47,ys=1.36,trim=2); obi(m,1.0,.018,mat=4); d_(m,mat=2,rows=2,l=.14,w=1.0,off=.028); kusazuri(m,5,mat=4,rows=2,l=.26,trim=2); k_(m,mat=4,rows=3); s_(m,mat=2,rows=1); hachi(m,mat=2,brow=-.02,low=-.10,off=.030,ribs=0); kan(m,1.600,.150,.016); kan(m,1.79,.145,.007)
    a=np.arange(18)/18*2*PI; m.tube(np.stack([np.cos(a)*.070,1.695+np.sin(a)*.062,.172-.02*np.cos(a)**2],-1),.012,2,HEAD,k=7,closed=True,up=[0,0,1.])
    for x in (-.03,.0,.03): m.tube([[x,1.640,.176],[x,1.750,.176]],.0042,2,HEAD,k=5)
def nanazao(m): # 七挺櫓：船板と舫い綱
    dou(m,mat=10,rows=5,off=0.026,step=.012,trim=None); obi(m,1.0,.018); obi(m,.968,.014); obi(m,1.22,.012); d_(m,('L',),mat=10,rows=4,l=.27,w=1.2,off=.030,flare=.05,step=.014,trim=3); d_(m,('R',),mat=10,rows=2,l=.15,off=.028,step=.013,trim=3); kusazuri(m,7,mat=10,rows=3,l=.27,step=.012,trim=None); k_(m,mat=4,rows=5,trim=3); s_(m,mat=10,rows=1,trim=3); hachi(m,mat=10,brow=.14,off=.018); 
    a=np.linspace(-.9,2.6,16); P=np.stack([np.sin(a)*.215,1.18+.17*np.cos(a-.9),np.cos(a)*.20],-1); y9=np.linspace(1.47,1.06,18); a9=np.linspace(-.95,.75,18); c9=np.stack([0*y9,y9,-.012+0*y9],-1); d9=np.stack([np.sin(a9),0*a9,np.cos(a9)],-1); q9=uchi(c9,d9,.046,.30,.05); [m.tube(c9+d9*(q9*1.0)[:,None]+[0,o9,0],.0115,3,bone(chest=.8,spine=.2),k=7) for o9 in (0,.024)]
def mumei(m): # 名乗らず：黒一色。飾りが無い
    dou(m,mat=0,rows=6,trim=7); obi(m,1.0,.011,mat=4); d_(m,mat=0,rows=4,l=.19,w=1.0,trim=7); kusazuri(m,6,rows=3,l=.22,trim=7); k_(m,trim=7); s_(m,trim=7); men(m,mat=7,hi=1.695)
def kaerazu(m): # 孵らず：卵の殻。割れ目が光る
    dou(m,mat=14,rows=2,off=0.026,step=.016,trim=None); obi(m,1.0,.012,mat=4); d_(m,mat=14,rows=2,l=.20,w=1.25,off=.032,flare=.05,step=.016,trim=None); kusazuri(m,5,mat=14,rows=2,l=.26,step=.014,flare=.08,trim=None); k_(m,mat=14,off=.014,trim=None); s_(m,mat=14,off=.014,trim=None); hachi(m,mat=14,brow=.20,off=.024,trim=None,peak=.02); men(m,mat=14,hi=1.68,off=.020,trim=None)
# ---- 追加の八揃い（docs/72）：遠くから影だけで見分けがつくよう、頭か背に一つだけ大きな形を置く ----
def suri(m,prof,mat,W,n=30,c=(0,.012),th=.006,tilt=0.,wav=None,am3=0,uw=1.,inn=True): # 回して作る面。prof：[(半径, 高さ)…] 上から下へ
    pr=np.array(prof,float); a=np.arange(n)/n*2*PI; A,I_=np.meshgrid(a,np.arange(len(pr))); 
    def sh(o): r=pr[I_,0]+o; y=pr[I_,1]+(wav(A,I_/(len(pr)-1)) if wav else 0); z=np.cos(A)*r; return np.stack([np.sin(A)*r+c[0],y-z*tilt,z+c[1]],-1)
    T_=I_/(len(pr)-1); U=np.stack([A*pr[:,0].max()*uw,T_*.98+.01],-1); am=np.stack([np.full(A.shape,mat),60+110*T_**3,T_*250,np.full(A.shape,am3)],-1).reshape(-1,4); P=sh(0); m.grid(P,U,am,W,.75+.25*T_,wrap=True)
    if inn: Q=sh(-th); m.grid(Q,U,[mat,30,0,1],W,.22+.25*T_,wrap=True,flip=True); m.grid(np.stack([P[-1],Q[-1]]),np.stack([U[-1],U[-1]]),[mat,160,255,am3],W,np.array([[.9],[.5]]),wrap=True)
    return P
SH=lambda s:bone(**{'clav'+s:.55,'arm'+s:.45})
def tama(m,p,r,mat,W): t=np.linspace(.02,.98,6)*PI; suri(m,[(r*np.sin(x),p[1]+r*np.cos(x)) for x in t],mat,W,n=9,c=(p[0],p[2]),inn=False)
def tsurigane(m): # 釣鐘守：小さな鐘を頭にかぶる。覗き穴は一筋
    dou(m,mat=4,rows=3,off=0.022,trim=None); obi(m,1.0,.016); obi(m,.972,.012); nuno(m,0,l=.60,w=.15,a0=0); nuno(m,0,l=.56,w=.13,a0=1.25); nuno(m,0,l=.56,w=.13,a0=-1.25); nuno(m,0,l=.58,w=.15,a0=PI); k_(m,mat=4,rows=4,trim=3); s_(m,mat=4,rows=4,trim=3,knee=0); d_(m,mat=2,rows=2,l=.16,w=1.0,off=.028)
    suri(m,[(.004,1.985),(.065,1.978),(.125,1.948),(.158,1.895),(.172,1.83),(.179,1.76),(.186,1.69),(.198,1.625),(.220,1.580),(.225,1.564)],2,HEAD,n=36,th=.012,c=(0,.030))
    for y,r in ((1.915,.147),(1.868,.166),(1.650,.194),(1.634,.197)): kan(m,y,r,.0048,z=.030)
    for i in range(4): a=PI/4+i*PI/2; m.tube([[np.sin(a)*.193,1.655,np.cos(a)*.193+.030],[np.sin(a)*.181,1.75,np.cos(a)*.181+.030],[np.sin(a)*.167,1.868,np.cos(a)*.167+.030]],.0045,2,HEAD,k=5)
    a=np.linspace(-.62,.62,13); m.tube(np.stack([np.sin(a)*.1775,0*a+1.765,np.cos(a)*.1775+.030],-1),.0105,9,HEAD,k=6); a=np.linspace(0,PI,9); m.tube(np.stack([np.cos(a)*.030,1.982+np.sin(a)*.045,0*a+.030],-1),.010,2,HEAD)
    for i,x in enumerate((-.13,.0,.13)): suri(m,[(.003,.93-.02*(i%2)),(.016,.922-.02*(i%2)),(.021,.90-.02*(i%2)),(.028,.875-.02*(i%2))],2,bone(hips=.7,thighL=.15,thighR=.15),n=10,c=(x,.205-.4*x*x),inn=False)
def torikago(m): # 籠番：胸を鳥籠で囲う
    dou(m,mat=4,rows=3,off=0.020,trim=None); obi(m,1.0,.015,mat=4); W=lambda P:(lambda k:bone(chest=1)*k+bone(spine=1)*(1-k))(np.clip((P[:,1]-1.10)/.18,0,1)[:,None])
    R=lambda y:.275+.035*np.sin((y-1.02)/.46*PI)-.13*np.clip((y-1.38)/.12,0,1)**1.4
    for i in range(16):
        a=(i+.5)/16*2*PI
        if abs(np.sin(a))>.93: continue
        y=np.linspace(1.03,1.50 if abs(np.sin(a))<.75 else 1.36,10); r=R(y); m.tube(np.stack([np.sin(a)*r,y,np.cos(a)*r*.98-.005],-1),.0055,7,W,k=5)
    for y in (1.03,1.20,1.36): a=np.arange(34)/34*2*PI; m.tube(np.stack([np.sin(a)*R(y),0*a+y,np.cos(a)*R(y)*.98-.005],-1),.0075,7,W,k=6,closed=True)
    a=np.linspace(-.55,.55,9); m.tube(np.stack([np.sin(a)*.42,1.20+.0*a,.235-.10*a*a],-1),.007,3,W,k=5); m.tube([[-.085,1.205,.228],[-.035,1.225,.232],[.005,1.250,.234],[.035,1.285,.234],[.048,1.310,.236]],[.006,.022,.032,.024,.017],14,W,k=9); tama(m,[.050,1.318,.238],.021,14,W); m.tube([[.066,1.320,.248],[.094,1.313,.256]],[.008,.001],2,W,k=5); [m.tube([[x,1.232,.236],[x+.004,1.205,.242]],.0035,2,W,k=4) for x in (-.008,.014)]
    d_(m,mat=7,rows=3,l=.18,w=1.0); kusazuri(m,6,mat=4,rows=2,l=.30,trim=3); k_(m,mat=7,rows=2); s_(m,mat=7); hachi(m,mat=7,brow=.10,off=.018)
    for i in range(9): a=(i-4)*.20; m.tube(np.stack([np.sin(a)*np.array([.132,.146,.140,.118]),[1.805,1.74,1.67,1.605],np.cos(a)*np.array([.132,.150,.146,.122])+.012],-1),.0042,7,HEAD,k=5)
    a=np.linspace(-.9,.9,13); m.tube(np.stack([np.sin(a)*.120,0*a+1.605,np.cos(a)*.124+.012],-1),.006,7,HEAD,k=5)
def rousoku(m): # 燭持ち：頭と肩に蝋燭を立てる。垂れた蝋が襟になる
    def rou(p,h,r,W): tama(m,[p[0],p[1]+.004,p[2]],r*1.7,14,W); m.tube([[p[0],p[1]-.02,p[2]],[p[0],p[1]+h*.5,p[2]],[p[0]+.002,p[1]+h,p[2]]],[r*1.18,r,r*.96],14,W,k=9); t=p[1]+h; m.tube([[p[0],t+.004,p[2]],[p[0],t+.022,p[2]],[p[0]+.003,t+.062,p[2]]],[.004,.0125,.001],15,W,k=7); [m.tube([[p[0]+np.sin(q)*r,p[1]+h*.96,p[2]+np.cos(q)*r],[p[0]+np.sin(q)*r*1.1,p[1]+h*(.35+.3*(i%2)),p[2]+np.cos(q)*r*1.1]],[r*.28,r*.42],14,W,k=5) for i,q in enumerate((.6,2.7,4.6))]
    dou(m,mat=4,rows=3,off=0.024,trim=2); kegawa(m,mat=14,R=.028,drop=.09); obi(m,1.0,.013,mat=3); obi(m,.975,.010,mat=2); nuno(m,0,l=.64,w=.20,a0=0); nuno(m,0,l=.60,w=.16,a0=1.1); nuno(m,0,l=.60,w=.16,a0=-1.1); nuno(m,0,l=.62,w=.20,a0=PI); nuno(m,0,l=.58,w=.14,a0=2.1); nuno(m,0,l=.58,w=.14,a0=-2.1); k_(m,mat=4,rows=2); s_(m,mat=4,rows=3,knee=0); d_(m,mat=4,rows=2,l=.24,w=1.2,flare=.06); hachi(m,mat=4,brow=.12,low=-.06,off=.018,trim=2); kan(m,1.812,.166,.010,z=.012,tilt=.012)
    for i in range(7): a=(i-3)*.62; rou([np.sin(a)*.166,1.818+.012*np.cos(a),np.cos(a)*.166+.012],[.13,.09,.11,.16,.10,.12,.08][i],.0125,HEAD)
    for s,q in (('L',1),('R',-1)): [rou([q*x,y,z],h,.0155,SH(s)) for x,y,z,h in ((.175,1.505,.045,.10),(.205,1.500,-.035,.14),(.240,1.480,.020,.07))]
def kabutogani(m): # 兜蟹：大きな甲羅を頭から背へ。尾の棘が背中に垂れる
    dou(m,mat=1,rows=4,off=0.023,trim=None,step=.012); obi(m,1.0,.013,mat=4); d_(m,mat=1,rows=4,l=.24,w=1.2,off=.028,flare=.05,step=.012,trim=None); kusazuri(m,7,mat=1,rows=3,l=.27,step=.011,trim=None); k_(m,mat=1,rows=4,trim=None); s_(m,mat=1,rows=3,trim=None)
    n=56; k=11; a=np.arange(n)/n*2*PI; A,T_=np.meshgrid(a,np.linspace(0,1,k)); f=np.cos(A); R=(.255+.045*np.clip(f,0,1)-.030*np.clip(-f,0,1)**4)*np.sin(T_*PI/2*1.04)+.002; Y=1.920-.215*(1-np.cos(T_*PI/2*1.04))**.8-.055*np.clip(-f,0,1)*T_**2-.020*np.clip(f,0,1)*T_; dx=np.sin(A)*R; Y=Y+(1-T_**3)*(.016*np.exp(-(dx/.016)**2)*np.sin(np.clip(T_*1.15,0,1)*PI)**.5+.020*np.exp(-((np.abs(dx)-.115-.02*f*T_)/.020)**2)-.012*np.exp(-((np.abs(dx)-.060)/.030)**2)*T_)
    P=np.stack([np.sin(A)*R,Y,f*R*.95-.020],-1); U=np.stack([A*.2,T_*.98+.01],-1); am=lambda w,q:np.stack([np.full(A.shape,1),w+80*T_**4,T_*230,np.full(A.shape,q)],-1).reshape(-1,4); m.grid(P,U,am(60,2),HEAD,wrap=True); Q=P-[0,.012,0]; m.grid(Q,U,am(20,2),HEAD,.2+.2*T_,wrap=True,flip=True); m.tube(P[-1]-[0,.006,0],.010,1,HEAD,k=6,closed=True)
    for s in 'LR': m.tube([[q*(1 if s=='L' else -1),y,z] for q,y,z in ((.02,1.925,.10),(.075,1.915,.06),(.105,1.895,-.04),(.12,1.86,-.13))],[.006,.011,.010,.004],1,HEAD,k=6); tama(m,[(.112 if s=='L' else -.112),1.897,.045],.018,9,HEAD)
    [m.tube([[q*r*np.sin(w),1.735-.01*w,r*np.cos(w)*.95-.02],[q*(r+.045)*np.sin(w+.10),1.700,(r+.045)*np.cos(w+.10)*.95-.03]],[.014,.001],1,HEAD,k=6) for q in (1,-1) for w,r in ((1.75,.255),(2.05,.250),(2.35,.244),(2.65,.236))]
    m.tube([[0,1.34,-.165],[0,1.25,-.215],[.01,1.05,-.275],[.015,.80,-.315],[.01,.52,-.33]],[.026,.022,.016,.010,.002],1,bone(chest=.45,spine=.55),k=8)
    for i in range(6): y=1.43-.05*i; [m.tube([[q*(.10+.012*i),y,-.135],[q*(.155+.012*i),y-.02,-.185],[q*(.185+.010*i),y-.065,-.225]],[.013,.009,.001],1,bone(chest=.8,spine=.2),k=6) for q in (1,-1)]
def ami(m): # 網元：漁網を何重にも着る。浮きと錘
    dou(m,mat=4,rows=2,off=0.018,trim=None); obi(m,1.0,.019); obi(m,.966,.014); k_(m,mat=4,rows=5,trim=3); s_(m,mat=4,rows=5,trim=3,knee=0); kusazuri(m,5,mat=4,rows=1,l=.34,flare=.05,trim=3,gapf=.02)
    W=lambda P:(lambda k:bone(chest=1)*k+bone(spine=1)*(1-k))(np.clip((P[:,1]-1.10)/.18,0,1)[:,None])
    for d in (1,-1):
        for i in range(17):
            t=np.linspace(0,1,15); a=i/17*2*PI+d*t*1.55; y=1.46-.47*t; f=np.abs(np.cos(a)); y=np.minimum(y,1.345+.115*np.clip((f-.35)/.5,0,1)); c=np.stack([0*y,y,-.012+0*y],-1); e=np.stack([np.sin(a),0*a,np.cos(a)],-1); r=smooth(uchi(c,e,.034+.004*d,.30,.05)[None],2)[0]; m.tube(c+e*r[:,None],.0036,3,W,k=4)
    for i in range(13): a=i/13*2*PI; c=np.array([[0,.985,-.012]]); e=np.array([[np.sin(a),0,np.cos(a)]]); r=uchi(c,e,.05,.30,.05)[0]; p=c[0]+e[0]*r; tama(m,p-[0,.03,0],.021 if i%3 else .030,10 if i%3 else 7,bone(hips=.8,spine=.2))
    a=np.linspace(-.6,2.5,20); [m.tube(np.stack([np.sin(a+o)*.232,1.21+.19*np.cos(a-.95+o),np.cos(a+o)*.205],-1),.012,3,bone(chest=.8,spine=.2),k=7) for o in (0,.09,.18)]; d_(m,('R',),mat=3,rows=3,l=.17,w=1.0,trim=None)
    for i in range(4): tama(m,[.20+.018*i,1.545-.045*i+.006*(i%2),.03-.045*(i%2)],.034,10,SH('L'))
    kasa(m,R=.21,h=.085,y=1.885)
def hasu(m): # 蓮守：大きな蓮の葉を笠に、肩にも二枚
    wv=lambda q:(lambda A,T_:(.030*np.sin(A*3+q)+.016*np.sin(A*7+q*2))*T_**2+.040*T_**3)
    dou(m,mat=6,rows=4,off=0.021,step=.012,trim=None); obi(m,1.0,.015); k_(m,mat=4,rows=5,trim=3); s_(m,mat=4,rows=5,trim=3,knee=0); [nuno(m,0,l=.46+.05*(i%2),w=.17,a0=i/7*2*PI,flare=.10) for i in range(7)]
    P=suri(m,[(.004,1.868),(.06,1.884),(.13,1.876),(.20,1.846),(.28,1.812),(.35,1.790),(.385,1.794)],4,HEAD,n=44,wav=wv(.4),tilt=.10,th=.007,am3=1)
    for i in range(0,44,4): m.tube(P[:,i][1:]+[0,.003,0],np.linspace(.0052,.0018,6),4,HEAD,k=5)
    m.tube([[0,1.862,.012],[.01,1.925,-.005],[.045,1.975,-.03]],[.013,.010,.009],4,HEAD,k=7)
    for s in (-1,1): m.tube([[s*.115,1.80,.03],[s*.105,1.72,.055],[s*.070,1.635,.10],[0,1.60,.118]],.004,3,HEAD,k=5)
    for s,q in (('L',1),('R',-1)):
        n=26; k=6; A,T_=np.meshgrid(np.arange(n)/n*2*PI,np.linspace(0,1,k)); r=.165*T_+.002; x=np.sin(A)*r; z=np.cos(A)*r*1.1; P=np.stack([q*(.215+x),1.555-.62*(x+.05)-1.7*np.clip(x,0,1)**2-1.2*z*z+(.018*np.sin(A*3+q)+.008*np.sin(A*7))*T_**2,z-.01],-1); P=P if q>0 else P[:,::-1]; U=np.stack([A*.13,T_*.98+.01],-1); m.grid(P,U,np.stack([np.full(A.shape,4),60+100*T_**3,T_*240,np.ones(A.shape)],-1).reshape(-1,4),SH(s),wrap=True); m.grid(P-[0,.007,0],U,[4,20,0,1],SH(s),.3+.2*T_,wrap=True,flip=True); [m.tube(P[1:,i]+[0,.002,0],np.linspace(.004,.0014,k-1),4,SH(s),k=5) for i in range(0,n,4)]
    m.tube([[-.05,1.02,.17],[-.06,.93,.20],[-.055,.83,.215]],[.007,.006,.008],4,bone(hips=1)); suri(m,[(.030,.838),(.034,.826),(.028,.806),(.010,.780)],4,bone(hips=1),n=14,c=(-.055,.215),inn=False)
def warabocchi(m): # 雪囲い：頭から肩まで藁で包む。顔だけが開いている
    dou(m,mat=6,rows=4,off=0.030,step=.016,trim=None); obi(m,1.0,.018); obi(m,1.20,.013); kusazuri(m,6,mat=6,rows=2,l=.42,flare=.11,step=.020,trim=None,gapf=.0,off=.040); k_(m,mat=6,rows=3,off=.020,trim=3); s_(m,mat=6,rows=4,off=.026,trim=3,knee=0)
    def pos(U,V,of): a=PI+(U-.5)*2*(PI-.50+.42*np.clip((V-.55)/.3,0,1)); y=2.085-.70*V; r=.012+.165*np.clip(V/.42,0,1)**.62+.145*np.clip((V-.50)/.50,0,1)**1.25; return np.stack([np.sin(a)*r*1.10,y+.02*np.cos(a),np.cos(a)*r*.98-.004+.05*(1-V)**3*0],-1)+np.stack([np.sin(a),0*a,np.cos(a)],-1)*np.asarray(of)[...,None]
    W=lambda P:(lambda k:HEAD*k+bone(neck=.3,chest=.5,clavL=.1,clavR=.1)*(1-k))(np.clip((P[:,1]-1.50)/.12,0,1)[:,None])
    ita(m,pos,6,38,6,W,step=.020,per=3,trim=None,top=False,thick=.016); m.tube(pos(np.zeros(12)[:,None],np.linspace(.16,.80,12)[:,None],np.full((12,1),.012))[:,0],.011,3,W,k=6); m.tube(pos(np.ones(12)[:,None],np.linspace(.16,.80,12)[:,None],np.full((12,1),.012))[:,0],.011,3,W,k=6)
    u=np.linspace(0,1,26)[:,None]; m.tube(pos(u,np.full(u.shape,.60),np.full(u.shape,.026))[:,0],.012,3,W,k=6); m.tube([[0,2.06,0],[.01,2.14,-.01],[.05,2.19,-.03]],[.020,.014,.004],3,HEAD,k=7); men(m,mat=4,hi=1.69)
def haguruma9(m): # 時計守：背と左肩に、止まった時計の歯車
    def gear(c,R,n,W,ax,th=.014,mat=2):
        ax=nz(np.array(ax,float)); u=nz(np.cross(ax,[.01,1,.02])); v=np.cross(ax,u); c=np.array(c,float); a=np.arange(n*2)/(n*2)*2*PI; ci=lambda r,o,a=a:c+(u*np.cos(a)[:,None]+v*np.sin(a)[:,None])*r+ax*o; ro=np.where(np.arange(n*2)%2==0,R,R*.88)[:,None]; a4=np.repeat(a,2)+np.tile([-.34,.34],n*2)*PI/n; r4=np.repeat(ro[:,0],2)[:,None]; g=lambda r,o:ci(r,o,a4)
        L=[g(R*.70,-th/2),g(R*.70,th/2),g(r4,th/2),g(r4,-th/2),g(R*.70,-th/2)]; U=np.stack([np.broadcast_to(a4*R,(5,len(a4))),np.broadcast_to(np.linspace(0,1,5)[:,None],(5,len(a4)))],-1); m.grid(np.stack(L),U,[mat,170,220,0],W,np.array([.5,.9,1,.8,.5])[:,None],wrap=True); b=np.arange(18)/18*2*PI; m.tube(ci(R*.17,0,b),R*.06+.004,mat,W,k=6,closed=True)
        for i in range(5): e=i/5*2*PI; q=u*np.cos(e)+v*np.sin(e); m.tube([c+q*R*.18,c+q*R*.74],[R*.05+.003]*2,mat,W,k=5)
    dou(m,mat=1,rows=2,off=0.022,step=.010); obi(m,1.0,.014,mat=4); d_(m,('R',),mat=1,rows=3,l=.21,w=1.1,off=.026); d_(m,('L',),mat=4,rows=2,l=.17); kusazuri(m,6,mat=4,rows=2,l=.33,trim=2); nuno(m,0,l=.50,w=.13,a0=PI); k_(m); s_(m); hachi(m,brow=.16,off=.018); men(m,mat=1,hi=1.69,trim=2)
    gear([.265,1.520,.060],.125,14,SH('L'),[.62,.42,.66]); gear([.215,1.640,.010],.062,9,SH('L'),[.62,.42,.66],mat=7); gear([0,1.27,-.235],.205,20,bone(chest=.75,spine=.25),[0,.08,-1],th=.018); gear([-.155,1.43,-.225],.095,11,bone(chest=1),[0,.08,-1],mat=7); gear([0,1.785,.178],.036,8,HEAD,[0,.2,1],th=.008)
    a=np.arange(22)/22*2*PI; m.tube(np.stack([np.sin(a)*.062-.06,1.30+np.cos(a)*.062,.196+.0*a-.02*np.sin(a)**2],-1),.007,2,bone(chest=.8,spine=.2),k=6,closed=True); m.tube([[-.06,1.30,.200],[-.06,1.345,.198]],.004,2,bone(chest=.8,spine=.2),k=5); m.tube([[-.06,1.30,.200],[-.030,1.285,.200]],.004,2,bone(chest=.8,spine=.2),k=5)
SETS={k:v for k,v in list(globals().items()) if callable(v) and k in ("noubi","taruhi","enrai","hikishio","moraiki","konoe","rofu","kujira","shimogitsune","kamome","todai","ryuurin","nanazao","mumei","kaerazu","tsurigane","torikago","rousoku","kabutogani","ami","hasu","warabocchi","haguruma9")}
if __name__=='__main__':
    for k in (sys.argv[1:] or SETS): m=Me(); SETS[k](m); m.out(k)
