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
    dou(m,mat=0,rows=8,off=0.021,step=.005); obi(m,1.0,.009,mat=3); d_(m,rows=4,l=.17,w=.95,flare=.02); kusazuri(m,5,rows=5,l=.33,flare=.07,gapf=.06); k_(m,off=.008); s_(m,off=.009); men(m,mat=1,ki=.2,trim=2); hachi(m,brow=.17,peak=.03); shikoro(m,rows=5,l=.15,fl=.06); nuno(m,0,l=.46,w=.13,a0=0); saya(m); tsurara_(m)
def enrai(m): # 遠雷：笠。軽い胴だけ
    dou(m,mat=1,rows=3,off=0.021,step=.006); obi(m,1.0,.012); d_(m,('L',),mat=1,rows=3,l=.15,w=.9); kusazuri(m,6,rows=3,l=.17,flare=.03); k_(m,rows=4); s_(m,rows=3,knee=0); men(m,mat=4,kuchi=0,ki=.4); kasa(m,R=.35,h=.10,y=1.875,tilt=.18); tare(m); nuno(m,0,l=.52,w=.10,a0=2.6); nuno(m,0,l=.44,w=.09,a0=-2.4); saya(m)
def hikishio(m): # 引潮：目を布で巻いた。肩に苔むした毛の襟
    dou(m,mat=4,rows=2,off=0.023,step=.004,trim=3); obi(m,1.02,.016); obi(m,.985,.013); kegawa(m); d_(m,mat=4,rows=2,l=.20,w=1.1,flare=.03,trim=None); k_(m,mat=4,rows=5,trim=None); s_(m,mat=4,rows=5,trim=None,knee=0); nuno(m,0,l=.55,w=.16,a0=0); nuno(m,0,l=.50,w=.12,a0=1.3); nuno(m,0,l=.58,w=.12,a0=-1.2); nuno(m,0,l=.56,w=.16,a0=PI)
    def pos(U,V,of): a=(U-.5)*2*PI; y=1.722-.040*V+.006*np.sin(a*2); c=np.stack([0*y,y,.012+0*y],-1); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); sh=a.shape; r=soto(c.reshape(-1,3),d.reshape(-1,3),.006,.15,.03,.002).reshape(sh); r=smooth(r,2,True) if min(sh)>2 else r; return c+d*(r+of)[...,None]
    ita(m,pos,1,30,4,HEAD,step=.001,per=3,trim=None,thick=.004,wrap=True); m.tube([[.0,1.705,-.135],[.02,1.66,-.17],[.035,1.60,-.185],[.03,1.52,-.20]],.007,3,HEAD); saya(m)

def konoe(m): # 近衛：白銀の板と金の縁。左右のそろった大きな肩
    dou(m,mat=1,rows=2,off=0.022,step=.010); obi(m,1.0,.012,mat=2); d_(m,mat=1,rows=3,l=.21,w=1.25,off=.026,flare=.045,step=.011); d_(m,mat=1,rows=1,l=.10,w=1.0,off=.050,up=.06,flare=.02); kusazuri(m,7,mat=1,rows=2,l=.22,step=.010); k_(m); s_(m); hachi(m,brow=.17,ribs=1); shikoro(m,mat=1,rows=2,l=.10,fl=.05); maedate(m,mikazuki(.105,.019,.0),HC+[0,.185,.135],rx=-.25); m.tube([[-.022,1.775,.148],[0,1.800,.152],[.022,1.775,.148]],.011,2,HEAD,k=6); maedate(m,yaiba(.095,.013),HC+[0,.075,.150],rx=-.30); men(m,mat=1,trim=2)
def rofu(m): # 炉守り：革の前掛けと、焼けた鉄の板。割れ目に火
    dou(m,mat=4,rows=2,off=0.023,trim=None); d_(m,('R',),mat=8,rows=2,l=.24,w=1.2,off=.030,flare=.05,step=.014); d_(m,('L',),mat=4,rows=2,l=.18); obi(m,1.0,.018,mat=4); nuno(m,0,mat=8,l=.58,w=.27,a0=0); kusazuri(m,5,mat=4,rows=2,l=.24,skip=(2,)); k_(m,mat=8,off=.016); s_(m,mat=1); men(m,mat=7,trim=2); hachi(m,mat=7,brow=.22)
def kujira(m): # 鯨骨：肋と、骨の肩
    dou(m,mat=4,rows=3,off=0.021,trim=3); hone(m,off=.030,r=.0135); [tama(m,[0,y,-.150-.018*np.sin((y-1.05)*7)],.026,11,bone(chest=.7,spine=.3)) for y in np.arange(1.06,1.47,.052)]; m.tube([[0,1.46,.165],[0,1.36,.185],[0,1.25,.180],[0,1.17,.165]],[.013,.017,.015,.008],11,bone(chest=.8,spine=.2),k=7); obi(m,1.0,.015); obi(m,.975,.011); d_(m,mat=11,rows=2,l=.17,w=1.0,off=.026,step=.012,trim=None); kusazuri(m,6,mat=4,rows=2,l=.30,trim=3); k_(m,mat=11,trim=3); s_(m,mat=11,trim=3); hachi(m,mat=11,brow=.12,trim=None,off=.018); men(m,mat=11,ki=0)
    for s in 'LR': tsuno(m,s,[[.118,1.800,.02],[.140,1.745,.075],[.138,1.690,.125],[.105,1.640,.160],[.045,1.612,.172]],.016,mat=11)
def moraiki(m): # 葦編み：蓑と小さな笠
    dou(m,mat=6,rows=5,off=0.021,step=.012,trim=None); obi(m,1.0,.014); d_(m,mat=6,rows=3,l=.24,w=1.35,flare=.07,step=.016,off=.026,trim=None); kusazuri(m,8,mat=6,rows=3,l=.36,flare=.09,step=.016,trim=None,gapf=.02); s_(m,mat=4,rows=4,knee=0,trim=3); k_(m,mat=4,rows=4,trim=3); men(m,mat=10,kuchi=.6,ki=0,ch=.8); kasa(m,R=.235,h=.20,y=1.935,tilt=.05)
def shimogitsune(m): # 霜狼：毛皮と綿入れ
    dou(m,mat=4,rows=5,off=0.022,step=.009,trim=None); obi(m,1.0,.017); kegawa(m,R=.065,drop=.15); kusazuri(m,5,mat=5,rows=1,l=.24,flare=.05,off=.035,gapf=.02,trim=None); k_(m,mat=5,off=.020,trim=3); s_(m,mat=5,off=.020,trim=3,knee=0); hachi(m,mat=5,brow=.17,off=.024,trim=None); men(m,mat=7,ki=1.6); [m.tube([[q*.058,1.785,.020],[q*.088,1.850,.014],[q*.112,1.915,.004]],[.066,.044,.003],5,HEAD,k=8,flat=.40) for q in (1,-1)]; [m.tube([[q*.030,1.690,.150],[q*.034,1.655,.168]],[.011,.002],11,HEAD,k=5) for q in (1,-1)]
def kamome(m): # 鴎羽：羽を重ねた肩
    dou(m,mat=4,rows=2,off=0.023,trim=2); obi(m,1.0,.011,mat=2); d_(m,mat=13,rows=5,l=.30,w=1.3,off=.024,flare=.06,step=.014,trim=None); kusazuri(m,6,mat=13,rows=4,l=.30,flare=.08,step=.013,trim=None,gapf=.0); k_(m,mat=4,rows=3); s_(m,mat=4,rows=3); kegawa(m,mat=13,R=.03,drop=.09); men(m,mat=11); m.tube([[0,1.690,.105],[0,1.675,.165],[0,1.648,.215],[0,1.610,.240],[0,1.592,.236]],[.040,.031,.020,.010,.002],11,HEAD,k=9); [tama(m,[q*.052,1.722,.108],.017,9,HEAD) for q in (1,-1)]
def ryuurin(m): # 竜鱗：細かい鱗と、背びれ
    dou(m,mat=12,rows=9,off=0.021,step=.006); obi(m,1.0,.013,mat=4); d_(m,mat=12,rows=5,l=.23,w=1.15,flare=.045,off=.026); kusazuri(m,7,mat=12,rows=5,l=.30); k_(m,mat=12,rows=4); s_(m,mat=12,rows=4); hachi(m,mat=12,ribs=0,brow=.15,off=.018); shikoro(m,mat=12,rows=4); men(m,mat=7,ki=1.8)
    for s in 'LR':
        tsuno(m,s,[[.075,1.81,.08],[.115,1.85,.03],[.150,1.90,-.05],[.165,1.965,-.14]],.020,mat=11)
        for i in range(3): W=bone(**{'arm'+s:.62,'clav'+s:.38}); x=.175+.055*i; y=1.545-.055*i; tsuno(m,s,[[x,y-.02,-.01],[x+.035,y+.035,-.02],[x+.055,y+.085,-.045]],.015-.002*i,mat=11,W=W)
def todai(m): # 灯台守：真鍮の潜り兜
    dou(m,mat=4,rows=2,off=0.021,trim=2); dou(m,mat=2,rows=1,off=0.034,y0=1.30,yt=1.47,ys=1.36,trim=2); obi(m,1.0,.018,mat=4); d_(m,mat=2,rows=2,l=.14,w=1.0,off=.028); kusazuri(m,5,mat=4,rows=2,l=.26,trim=2); k_(m,mat=4,rows=3); s_(m,mat=2,rows=1); hachi(m,mat=2,brow=-.02,low=-.10,off=.030,ribs=0); suri(m,[(.128,1.640),(.142,1.610),(.168,1.580),(.186,1.555)],2,bone(neck=.4,chest=.6),n=26)
    a=np.arange(18)/18*2*PI; m.tube(np.stack([np.cos(a)*.070,1.695+np.sin(a)*.062,.172-.02*np.cos(a)**2],-1),.012,2,HEAD,k=7,closed=True,up=[0,0,1.])
    for x in (-.03,.0,.03): m.tube([[x,1.640,.176],[x,1.750,.176]],.0042,2,HEAD,k=5)
def nanazao(m): # 七挺櫓：船板と舫い綱
    dou(m,mat=10,rows=5,off=0.026,step=.012,trim=None); obi(m,1.0,.018); obi(m,.968,.014); obi(m,1.22,.012); d_(m,('L',),mat=10,rows=4,l=.27,w=1.2,off=.030,flare=.05,step=.014,trim=3); d_(m,('R',),mat=10,rows=2,l=.15,off=.028,step=.013,trim=3); kusazuri(m,7,mat=10,rows=3,l=.27,step=.012,trim=None); k_(m,mat=4,rows=5,trim=3); s_(m,mat=10,rows=1,trim=3); hachi(m,mat=10,brow=.14,off=.018); men(m,mat=10,ki=0,kuchi=.7); 
    for o9 in (0,.030):
        n=44; a=np.arange(n)/n*2*PI; y=1.235+.165*np.sin(a+.55)+o9; c=np.stack([0*y,y,-.012+0*y],-1); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); q=smooth(uchi(c,d,.040,.30,.05)[None],3,True)[0]; m.tube(c+d*q[:,None],.0125,3,lambda P:(lambda k:bone(chest=1)*k+bone(spine=1)*(1-k))(np.clip((P[:,1]-1.10)/.18,0,1)[:,None]),k=7,closed=True)
def mumei(m): # 名乗らず：黒一色。飾りが無い
    dou(m,mat=0,rows=6,trim=7); obi(m,1.0,.011,mat=4); d_(m,mat=0,rows=4,l=.19,w=1.0,trim=7); kusazuri(m,6,rows=3,l=.22,trim=7); k_(m,trim=7); s_(m,trim=7); men(m,mat=7)
def kaerazu(m): # 孵らず：卵の殻。割れ目が光る
    dou(m,mat=14,rows=2,off=0.026,step=.016,trim=None); obi(m,1.0,.012,mat=4); d_(m,mat=14,rows=2,l=.20,w=1.25,off=.032,flare=.05,step=.016,trim=None); kusazuri(m,5,mat=14,rows=2,l=.26,step=.014,flare=.08,trim=None); k_(m,mat=14,off=.014,trim=None); s_(m,mat=14,off=.014,trim=None); hachi(m,mat=14,brow=.20,off=.024,trim=None,peak=.02); men(m,mat=14,trim=None)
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
def tori(m,c,W,k=1.25): # 籠の鳥：胴・頭・嘴・畳んだ翼・尾
    g=lambda L:[[c[0]+x*k,c[1]+y*k,c[2]+z*k] for x,y,z in L]
    m.tube(g([[-.105,-.030,-.004],[-.060,-.012,0],[-.015,.010,.002],[.022,.040,.004],[.038,.066,.006]]),[.010*k,.026*k,.036*k,.026*k,.014*k],13,W,k=10); tama(m,g([[.044,.082,.008]])[0],.021*k,13,W); m.tube(g([[.062,.084,.014],[.088,.077,.018]]),[.008*k,.001],2,W,k=6)
    for z in (.030,-.022): m.tube(g([[.020,.030,z],[-.030,.012,z*1.12],[-.080,-.018,z*.9],[-.120,-.040,z*.5]]),[.014*k,.024*k,.017*k,.002],13,W,k=8,flat=.45)
    m.tube(g([[-.095,-.030,0],[-.150,-.060,-.004]]),[.013*k,.006*k],13,W,k=6,flat=2.2); [m.tube(g([[x,-.020,.010],[x+.006,-.052,.014]]),.0042*k,2,W,k=4) for x in (-.012,.012)]; tama(m,g([[.052,.088,.026]])[0],.0045*k,9,W)
def tare(m): # 笠の後ろに垂れる、裂けた布
    def pos(U,V,of): a=PI+(U-.5)*2*1.75; r=.318+.030*V+.010*np.sin(a*9+V*3)*V; y=1.800-.075*np.cos(a)*-1*.35-(.235+.05*np.sin(U*31))*V; return np.stack([np.sin(a)*r,y,np.cos(a)*r+.012],-1)+np.stack([np.sin(a),0*a,np.cos(a)],-1)*np.asarray(of)[...,None]
    ita(m,pos,1,30,4,HEAD,step=.0,per=7,trim=None,thick=.004)
def sabi(m): # 錆びた近衛の具足：右の肩が無く、草摺が欠け、縄で継いである
    dou(m,mat=1,rows=3,off=0.022,step=.011); obi(m,1.0,.017,mat=3); obi(m,1.23,.012,mat=3); d_(m,('L',),mat=1,rows=4,l=.23,w=1.2,off=.026,flare=.05,step=.012); kusazuri(m,7,mat=1,rows=2,l=.23,step=.011,skip=(1,4)); k_(m,('L',)); k_(m,('R',),mat=4,rows=4,trim=3); s_(m,('R',)); s_(m,('L',),mat=4,rows=4,trim=3,knee=0); men(m,mat=1,ki=.6); hachi(m,brow=.10,ribs=1,trim=None); nuno(m,0,l=.42,w=.12,a0=2.3); tsuno(m,'L',[[.03,1.80,.13],[.095,1.875,.135],[.150,1.985,.110],[.145,2.10,.070]],.017); m.tube([[-.03,1.80,.13],[-.075,1.850,.135]],[.017,.013],2,HEAD,k=7); shikoro(m,mat=1,rows=3,l=.11); fujitsubo_(m)
def torikago(m): # 籠番：胸を鳥籠で囲う
    dou(m,mat=4,rows=3,off=0.020,trim=None); obi(m,1.0,.015,mat=4); W=lambda P:(lambda k:bone(chest=1)*k+bone(spine=1)*(1-k))(np.clip((P[:,1]-1.10)/.18,0,1)[:,None])
    R=lambda y:.225+.045*np.sin((y-1.02)/.46*PI)-.10*np.clip((y-1.38)/.12,0,1)**1.4
    for i in range(16):
        a=(i+.5)/16*2*PI
        if abs(np.sin(a))>.93: continue
        y=np.linspace(1.03,1.50 if abs(np.sin(a))<.75 else 1.36,10); r=R(y); m.tube(np.stack([np.sin(a)*r,y,np.cos(a)*r*.98-.005],-1),.0055,7,W,k=5)
    for y in (1.03,1.20,1.36): a=np.arange(34)/34*2*PI; m.tube(np.stack([np.sin(a)*R(y),0*a+y,np.cos(a)*R(y)*.98-.005],-1),.0075,7,W,k=6,closed=True)
    a=np.linspace(-.55,.55,9); m.tube(np.stack([np.sin(a)*.36,1.185+.0*a,.222-.10*a*a],-1),.007,3,W,k=5); tori(m,[.0,1.262,.218],W)
    d_(m,mat=7,rows=3,l=.18,w=1.0); kusazuri(m,6,mat=4,rows=2,l=.30,trim=3); k_(m,mat=7,rows=2); s_(m,mat=7); hachi(m,mat=7,brow=.10,off=.018); men(m,mat=4,kuchi=0,ki=0)
    for i in range(9): a=(i-4)*.20; m.tube(np.stack([np.sin(a)*np.array([.128,.150,.150,.130]),[1.805,1.74,1.67,1.605],np.cos(a)*np.array([.132,.160,.162,.140])+.012],-1),.0042,7,HEAD,k=5)
    a=np.linspace(-.9,.9,13); m.tube(np.stack([np.sin(a)*.120,0*a+1.605,np.cos(a)*.124+.012],-1),.006,7,HEAD,k=5)
def rousoku(m): # 燭持ち：頭と肩に蝋燭を立てる。垂れた蝋が襟になる
    def rou(p,h,r,W): tama(m,[p[0],p[1]+.004,p[2]],r*1.7,14,W); m.tube([[p[0],p[1]-.02,p[2]],[p[0],p[1]+h*.5,p[2]],[p[0]+.002,p[1]+h,p[2]]],[r*1.18,r,r*.96],14,W,k=9); t=p[1]+h; m.tube([[p[0],t+.000,p[2]],[p[0],t+.010,p[2]],[p[0]+.001,t+.022,p[2]],[p[0]+.003,t+.036,p[2]],[p[0]+.002,t+.052,p[2]],[p[0]+.006,t+.072,p[2]]],[.003,.0085,.0110,.0090,.0052,.0006],15,W,k=9); [m.tube([[p[0]+np.sin(q)*r,p[1]+h*.96,p[2]+np.cos(q)*r],[p[0]+np.sin(q)*r*1.1,p[1]+h*(.35+.3*(i%2)),p[2]+np.cos(q)*r*1.1]],[r*.28,r*.42],14,W,k=5) for i,q in enumerate((.6,2.7,4.6))]
    dou(m,mat=4,rows=3,off=0.024,trim=2); kegawa(m,mat=14,R=.028,drop=.09); obi(m,1.0,.013,mat=3); obi(m,.975,.010,mat=2); nuno(m,0,l=.64,w=.20,a0=0); nuno(m,0,l=.60,w=.16,a0=1.1); nuno(m,0,l=.60,w=.16,a0=-1.1); nuno(m,0,l=.62,w=.20,a0=PI); nuno(m,0,l=.58,w=.14,a0=2.1); nuno(m,0,l=.58,w=.14,a0=-2.1); k_(m,mat=4,rows=2); s_(m,mat=4,rows=3,knee=0); d_(m,mat=4,rows=2,l=.24,w=1.2,flare=.06); hachi(m,mat=4,brow=.12,low=-.06,off=.018,trim=2); men(m,mat=14,kuchi=0,ki=.5); kan(m,1.812,.166,.010,z=.012,tilt=.012)
    for i in range(7): a=(i-3)*.62; rou([np.sin(a)*.166,1.818+.012*np.cos(a),np.cos(a)*.166+.012],[.13,.09,.11,.16,.10,.12,.08][i],.0125,HEAD)
    for s,q in (('L',1),('R',-1)): [rou([q*x,y,z],h,.0155,SH(s)) for x,y,z,h in ((.175,1.505,.045,.10),(.205,1.500,-.035,.14),(.240,1.480,.020,.07))]
def kabutogani(m): # 兜蟹：大きな甲羅を頭から背へ。尾の棘が背中に垂れる
    dou(m,mat=1,rows=4,off=0.023,trim=None,step=.012); obi(m,1.0,.013,mat=4); d_(m,mat=1,rows=4,l=.24,w=1.2,off=.028,flare=.05,step=.012,trim=None); kusazuri(m,7,mat=1,rows=3,l=.27,step=.011,trim=None); k_(m,mat=1,rows=4,trim=None); s_(m,mat=1,rows=3,trim=None)
    n=56; k=11; a=np.arange(n)/n*2*PI; A,T_=np.meshgrid(a,np.linspace(0,1,k)); f=np.cos(A); R=(.255+.045*np.clip(f,0,1)-.030*np.clip(-f,0,1)**4)*np.sin(T_*PI/2*1.04)+.002; Y=1.920-.215*(1-np.cos(T_*PI/2*1.04))**.8-.055*np.clip(-f,0,1)*T_**2-.020*np.clip(f,0,1)*T_; dx=np.sin(A)*R; Y=Y+(1-T_**3)*(.016*np.exp(-(dx/.016)**2)*np.sin(np.clip(T_*1.15,0,1)*PI)**.5+.020*np.exp(-((np.abs(dx)-.115-.02*f*T_)/.020)**2)-.012*np.exp(-((np.abs(dx)-.060)/.030)**2)*T_)
    P=np.stack([np.sin(A)*R,Y,f*R*.95-.020],-1); U=np.stack([A*.2,T_*.98+.01],-1); am=lambda w,q:np.stack([np.full(A.shape,1),w+80*T_**4,T_*230,np.full(A.shape,q)],-1).reshape(-1,4); m.grid(P,U,am(60,2),HEAD,wrap=True); Q=P-[0,.012,0]; m.grid(Q,U,am(20,2),HEAD,.2+.2*T_,wrap=True,flip=True); m.tube(P[-1]-[0,.006,0],.010,1,HEAD,k=6,closed=True)
    for s in 'LR': m.tube([[q*(1 if s=='L' else -1),y,z] for q,y,z in ((.02,1.925,.10),(.075,1.915,.06),(.105,1.895,-.04),(.12,1.86,-.13))],[.006,.011,.010,.004],1,HEAD,k=6); tama(m,[(.112 if s=='L' else -.112),1.897,.045],.018,9,HEAD)
    [m.tube([[q*r*np.sin(w),1.735-.01*w,r*np.cos(w)*.95-.02],[q*(r+.045)*np.sin(w+.10),1.700,(r+.045)*np.cos(w+.10)*.95-.03]],[.014,.001],1,HEAD,k=6) for q in (1,-1) for w,r in ((1.75,.255),(2.05,.250),(2.35,.244),(2.65,.236))]
    men(m,mat=1,ki=1.4,ch=.9); m.tube([[0,1.34,-.165],[0,1.25,-.215],[.01,1.05,-.275],[.015,.80,-.315],[.01,.52,-.33]],[.026,.022,.016,.010,.002],1,bone(chest=.45,spine=.55),k=8)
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
    men(m,mat=4,kuchi=0,ki=.5); kasa(m,R=.21,h=.085,y=1.885)
def hasu(m): # 蓮守：大きな蓮の葉を笠に、肩にも二枚
    wv=lambda q:(lambda A,T_:(.030*np.sin(A*3+q)+.016*np.sin(A*7+q*2))*T_**2+.040*T_**3)
    dou(m,mat=6,rows=4,off=0.021,step=.012,trim=None); obi(m,1.0,.015); k_(m,mat=3,rows=5,trim=3); s_(m,mat=6,rows=4,trim=3,knee=0); [nuno(m,0,l=.46+.05*(i%2),w=.17,a0=i/7*2*PI,flare=.10) for i in range(7)]
    P=suri(m,[(.004,1.868),(.06,1.884),(.13,1.876),(.20,1.846),(.28,1.812),(.35,1.790),(.385,1.794)],4,HEAD,n=44,wav=wv(.4),tilt=.10,th=.007,am3=1)
    for i in range(0,44,4): m.tube(P[:,i][1:]+[0,.003,0],np.linspace(.0052,.0018,6),4,HEAD,k=5)
    men(m,mat=6,kuchi=0,ki=0); m.tube([[0,1.862,.012],[.01,1.925,-.005],[.045,1.975,-.03]],[.013,.010,.009],4,HEAD,k=7)
    for s in (-1,1): m.tube([[s*.115,1.80,.03],[s*.105,1.72,.055],[s*.070,1.635,.10],[0,1.60,.118]],.004,3,HEAD,k=5)
    for s,q in (('L',1),('R',-1)):
        n=26; k=6; A,T_=np.meshgrid(np.arange(n)/n*2*PI,np.linspace(0,1,k)); r=.165*T_+.002; x=np.sin(A)*r; z=np.cos(A)*r*1.1; P=np.stack([q*(.215+x),1.555-.62*(x+.05)-1.7*np.clip(x,0,1)**2-1.2*z*z+(.018*np.sin(A*3+q)+.008*np.sin(A*7))*T_**2,z-.01],-1); P=P if q>0 else P[:,::-1]; U=np.stack([A*.13,T_*.98+.01],-1); m.grid(P,U,np.stack([np.full(A.shape,4),60+100*T_**3,T_*240,np.ones(A.shape)],-1).reshape(-1,4),SH(s),wrap=True); m.grid(P-[0,.007,0],U,[4,20,0,1],SH(s),.3+.2*T_,wrap=True,flip=True); [m.tube(P[1:,i]+[0,.002,0],np.linspace(.004,.0014,k-1),4,SH(s),k=5) for i in range(0,n,4)]
    m.tube([[-.05,1.02,.17],[-.06,.93,.20],[-.055,.83,.215]],[.007,.006,.008],4,bone(hips=1)); suri(m,[(.030,.838),(.034,.826),(.028,.806),(.010,.780)],4,bone(hips=1),n=14,c=(-.055,.215),inn=False)
def warabocchi(m): # 雪囲い：頭から肩まで藁で包む。顔だけが開いている
    dou(m,mat=6,rows=4,off=0.030,step=.016,trim=None); obi(m,1.0,.018); obi(m,1.20,.013); kusazuri(m,6,mat=6,rows=2,l=.42,flare=.11,step=.020,trim=None,gapf=.0,off=.040); k_(m,mat=6,rows=3,off=.020,trim=3); s_(m,mat=6,rows=4,off=.026,trim=3,knee=0)
    def pos(U,V,of): a=PI+(U-.5)*2*(PI-.50+.42*np.clip((V-.55)/.3,0,1)); y=2.085-.70*V; r=.012+.165*np.clip(V/.42,0,1)**.62+.145*np.clip((V-.50)/.50,0,1)**1.25; return np.stack([np.sin(a)*r*1.10,y+.02*np.cos(a),np.cos(a)*r*.98-.004+.05*(1-V)**3*0],-1)+np.stack([np.sin(a),0*a,np.cos(a)],-1)*np.asarray(of)[...,None]
    W=lambda P:(lambda k:HEAD*k+bone(neck=.3,chest=.5,clavL=.1,clavR=.1)*(1-k))(np.clip((P[:,1]-1.50)/.12,0,1)[:,None])
    ita(m,pos,6,38,6,W,step=.020,per=3,trim=None,top=False,thick=.016); m.tube(pos(np.zeros(12)[:,None],np.linspace(.16,.80,12)[:,None],np.full((12,1),.012))[:,0],.011,3,W,k=6); m.tube(pos(np.ones(12)[:,None],np.linspace(.16,.80,12)[:,None],np.full((12,1),.012))[:,0],.011,3,W,k=6)
    u=np.linspace(0,1,26)[:,None]; m.tube(pos(u,np.full(u.shape,.60),np.full(u.shape,.026))[:,0],.012,3,W,k=6); m.tube([[0,2.06,0],[.01,2.14,-.01],[.05,2.19,-.03]],[.020,.014,.004],3,HEAD,k=7); men(m,mat=4)
def haguruma9(m): # 時計守：背と左肩に、止まった時計の歯車
    def gear(c,R,n,W,ax,th=.014,mat=2):
        ax=nz(np.array(ax,float)); u=nz(np.cross(ax,[.01,1,.02])); v=np.cross(ax,u); c=np.array(c,float); a=np.arange(n*2)/(n*2)*2*PI; ci=lambda r,o,a=a:c+(u*np.cos(a)[:,None]+v*np.sin(a)[:,None])*r+ax*o; ro=np.where(np.arange(n*2)%2==0,R,R*.88)[:,None]; a4=np.repeat(a,2)+np.tile([-.34,.34],n*2)*PI/n; r4=np.repeat(ro[:,0],2)[:,None]; g=lambda r,o:ci(r,o,a4)
        L=[g(R*.70,-th/2),g(R*.70,th/2),g(r4,th/2),g(r4,-th/2),g(R*.70,-th/2)]; U=np.stack([np.broadcast_to(a4*R,(5,len(a4))),np.broadcast_to(np.linspace(0,1,5)[:,None],(5,len(a4)))],-1); m.grid(np.stack(L),U,[mat,170,220,0],W,np.array([.5,.9,1,.8,.5])[:,None],wrap=True); b=np.arange(18)/18*2*PI; m.tube(ci(R*.17,0,b),R*.06+.004,mat,W,k=6,closed=True)
        for i in range(5): e=i/5*2*PI; q=u*np.cos(e)+v*np.sin(e); m.tube([c+q*R*.18,c+q*R*.74],[R*.05+.003]*2,mat,W,k=5)
    dou(m,mat=1,rows=2,off=0.022,step=.010); obi(m,1.0,.014,mat=4); d_(m,('R',),mat=1,rows=3,l=.21,w=1.1,off=.026); d_(m,('L',),mat=4,rows=2,l=.17); kusazuri(m,6,mat=4,rows=2,l=.33,trim=2); nuno(m,0,l=.50,w=.13,a0=PI); k_(m); s_(m); hachi(m,brow=.16,off=.018); men(m,mat=1,trim=2)
    m.tube([[.150,1.520,-.02],[.215,1.560,.015],[.262,1.522,.052]],[.020,.017,.015],7,SH('L'),k=7); m.tube([[.205,1.555,.005],[.214,1.638,.008]],.013,7,SH('L'),k=6); tama(m,[.285,1.532,.078],.024,7,SH('L')); gear([.265,1.520,.060],.125,14,SH('L'),[.62,.42,.66]); gear([.215,1.640,.010],.062,9,SH('L'),[.62,.42,.66],mat=7); gear([0,1.27,-.235],.205,20,bone(chest=.75,spine=.25),[0,.08,-1],th=.018); gear([-.155,1.43,-.225],.095,11,bone(chest=1),[0,.08,-1],mat=7); gear([0,1.785,.178],.036,8,HEAD,[0,.2,1],th=.008)
    a=np.arange(22)/22*2*PI; m.tube(np.stack([np.sin(a)*.062-.06,1.30+np.cos(a)*.062,.196+.0*a-.02*np.sin(a)**2],-1),.007,2,bone(chest=.8,spine=.2),k=6,closed=True); m.tube([[-.06,1.30,.200],[-.06,1.345,.198]],.004,2,bone(chest=.8,spine=.2),k=5); m.tube([[-.06,1.30,.200],[-.030,1.285,.200]],.004,2,bone(chest=.8,spine=.2),k=5)
# ---- 兵の装い：胴・肩・裾の影が、十八とも違う（docs/74）。体は soldier
def hana(m,mat=6,l=.17,n=16,r0=.20,y=1.50,fl=.20,W=None): # 肩を覆う短い蓑・肩掛け
    def pos(U,V,of): a=(U-.5)*2*PI; e=np.abs(np.sin(a)); r=.105+(r0-.02+.075*e)*np.clip(V*1.25,0,1)**.75+fl*.35*V; yy=y+.035-.03*V-l*(V**1.4)-.055*e*V; return np.stack([np.sin(a)*r,yy,np.cos(a)*r*.86-.012],-1)+np.stack([np.sin(a),0*a,np.cos(a)],-1)*np.asarray(of)[...,None]
    ita(m,pos,3,38,mat,W or (lambda P:(lambda k:bone(chest=1)*(1-k)+(bone(clavL=.6,armL=.4)*(P[:,:1]>0)+bone(clavR=.6,armR=.4)*(P[:,:1]<=0))*k)(np.clip((np.abs(P[:,:1])-.10)/.12,0,1)*.85)),step=.012,per=3,trim=None,top=False,wrap=True)
def maekake(m,mat=4,l=.62,w=.30,rows=9): nuno(m,0,mat=mat,l=l,w=w,a0=0,off=.030,rows=rows,flare=.07)
def h_shiokaki(m): men(m,mat=4,kuchi=0,ki=0,ch=.7); hana(m,6,l=.20); maekake(m,4,.60,.34); obi(m,1.0,.018); k_(m,mat=4,rows=5,trim=3); s_(m,mat=6,rows=3,off=.020,trim=3,knee=0)
def h_karamochi(m): men(m,mat=14,ki=.4); dou(m,mat=14,rows=3,off=.026,step=.016,trim=None); d_(m,mat=14,rows=3,l=.27,w=1.35,off=.034,flare=.08,step=.018,trim=None); kusazuri(m,5,mat=14,rows=2,l=.25,step=.014,flare=.08,trim=None); obi(m,1.0,.015); k_(m,mat=14,off=.014,trim=None)
def h_moriuchi(m): obi(m,1.0,.020); obi(m,.965,.016); a=np.linspace(-.6,2.5,20); [m.tube(np.stack([np.sin(a+o)*.225,1.21+.19*np.cos(a-.95+o),np.cos(a+o)*.198],-1),.013,3,bone(chest=.8,spine=.2),k=7) for o in (0,.10,.20,.30)]; d_(m,('R',),mat=12,rows=4,l=.20,w=1.2,off=.026,flare=.03,trim=None); k_(m,mat=4,rows=6,trim=3); kusazuri(m,4,mat=4,rows=1,l=.34,flare=.04,trim=3,gapf=.2,skip=(0,))
def h_ashigakure(m): hana(m,6,l=.30,fl=.34); kusazuri(m,9,mat=6,rows=2,l=.30,flare=.13,step=.018,trim=None,gapf=.0); s_(m,mat=6,rows=4,off=.024,trim=3,knee=0); k_(m,mat=6,rows=3,off=.018,trim=3)
def h_mizusao(m): dou(m,mat=10,rows=4,off=.028,step=.012,trim=None); kusazuri(m,5,mat=4,rows=1,l=.50,flare=.10,trim=3,gapf=.0,off=.036); hana(m,3,l=.13,fl=.10); obi(m,1.0,.020); s_(m,mat=4,rows=2,off=.022,trim=3,knee=0)
def h_hatamochi(m): dou(m,mat=1,rows=2,off=.022,step=.010); [nuno(m,0,l=.66,w=.24,a0=q,flare=.12) for q in (0,PI,1.05,-1.05,2.1,-2.1)]; obi(m,1.0,.012,mat=2); hana(m,5,l=.10,fl=.06); d_(m,mat=1,rows=2,l=.15,w=1.0)
def h_souken(m): men(m,mat=4,kuchi=0,ki=.4,trim=2); dou(m,mat=4,rows=6,off=.018,step=.006,trim=2); [obi(m,y,.010,mat=4) for y in (1.02,1.10,1.18)]; k_(m,mat=1,rows=3,off=.014); s_(m,mat=4,rows=5,trim=2,knee=0); nuno(m,0,l=.46,w=.10,a0=2.2); nuno(m,0,l=.46,w=.10,a0=-2.2); nuno(m,0,l=.30,w=.12,a0=0)
def h_roban(m): maekake(m,8,.66,.40); dou(m,mat=4,rows=2,off=.030,trim=1); d_(m,('R',),mat=1,rows=3,l=.30,w=1.45,off=.040,flare=.07,step=.018); obi(m,1.0,.024,mat=4); k_(m,mat=4,rows=2,off=.024,trim=1); s_(m,mat=1,off=.020)
def h_haimaki(m): # 灰よけの頭巾つき外套：腕に付いて開き、裾は裂けて不揃い
    hs=lambda x:np.modf(np.abs(np.sin(x*127.1)*43758.5))[0]
    def pos(U,V,of): a=PI+(U-.5)*2*(PI-.55+.36*np.clip((V-.5)/.3,0,1)); n=np.floor(U*40+.5); y=1.93-(.80+.10*np.abs(np.sin(a))*0+.13*hs(n)*np.clip((V-.8)/.2,0,1)+.12*np.cos(a)*np.clip((V-.5)/.5,0,1)*-1)*V; g=np.clip((V-.36)/.5,0,1); r=.020+.150*np.clip(V/.24,0,1)**.55+.125*np.clip((V-.30)/.45,0,1)**1.1+(.026*np.sin(a*9+1)+.014*np.sin(a*17))*g; return np.stack([np.sin(a)*r*1.20,y+.02*np.cos(a),np.cos(a)*r-.004],-1)+np.stack([np.sin(a),0*a,np.cos(a)],-1)*np.asarray(of)[...,None]
    def W(P): k=np.clip((P[:,1]-1.50)/.12,0,1)[:,None]; q=np.clip((P[:,1]-1.05)/.25,0,1)[:,None]; x=P[:,:1]; w=(np.clip((np.abs(x)-.09)/.13,0,1)*np.clip((1.46-P[:,1:2])/.10,0,1))*.72; b=bone(chest=.9,clavL=.05,clavR=.05)*q+bone(spine=.6,hips=.4)*(1-q); return bone(head=1)*k+(b*(1-w)+(bone(armL=1)*(x>0)+bone(armR=1)*(x<=0))*w)*(1-k)
    ita(m,pos,1,40,4,W,step=.0,per=16,trim=None,top=False,thick=.007); hana(m,4,l=.10,fl=.05,y=1.47); obi(m,1.0,.013); s_(m,mat=4,rows=4,trim=3,knee=0); kusazuri(m,4,mat=4,rows=1,l=.36,flare=.05,trim=3,gapf=.06)
def h_yakigama(m): men(m,mat=8,ki=1.3); dou(m,mat=8,rows=3,off=.024,step=.013,trim=None); d_(m,mat=8,rows=3,l=.22,w=1.15,off=.030,flare=.05); kusazuri(m,8,mat=4,rows=1,l=.44,flare=.10,trim=None,gapf=.16); k_(m,mat=8,off=.016); obi(m,1.0,.013,mat=7)
def h_kagite(m): men(m,mat=1,ki=1.2); dou(m,mat=12,rows=7,off=.022); d_(m,mat=12,rows=4,l=.22,w=1.2,off=.028,flare=.05); kusazuri(m,6,mat=12,rows=4,l=.32,flare=.05); obi(m,1.0,.016); s_(m,mat=12,rows=4,knee=0); k_(m,mat=4,rows=6,trim=3)
def h_ishikatsugi(m): hana(m,5,l=.12,fl=.10); [obi(m,y,.022) for y in (.985,1.045,1.105)]; kusazuri(m,5,mat=5,rows=1,l=.34,flare=.09,trim=None,gapf=.0,off=.04); [m.tube([[q*.10,1.50,.09],[q*.13,1.40,.165],[q*.09,1.22,.185],[q*.05,1.06,.185]],.017,3,bone(chest=.7,spine=.3),k=7) for q in (1,-1)]; k_(m,mat=5,off=.024,trim=3); s_(m,mat=5,off=.028,trim=3,knee=0)
def h_kagefumi(m): men(m,mat=4,kuchi=0,ki=.3); dou(m,mat=4,rows=5,off=.016,step=.005,trim=None); kegawa(m,mat=4,R=.032,drop=.06); nuno(m,0,l=.74,w=.10,a0=2.5,flare=.20,rows=9); nuno(m,0,l=.66,w=.10,a0=-2.6,flare=.24,rows=9); k_(m,mat=4,rows=7,trim=None); s_(m,mat=4,rows=7,trim=None,knee=0); obi(m,1.0,.011,mat=4)
def h_hyouzuchi(m): men(m,mat=5,kuchi=.6,ki=0); dou(m,mat=1,rows=2,off=.030,step=.014); kegawa(m,R=.080,drop=.16); d_(m,mat=1,rows=2,l=.24,w=1.4,off=.050,flare=.08,step=.020); kusazuri(m,5,mat=5,rows=1,l=.36,flare=.08,trim=None,gapf=.02,off=.042); obi(m,1.0,.022,mat=4); s_(m,mat=1,off=.022); k_(m,mat=5,off=.024,trim=3)
def h_tsuraraya(m): men(m,mat=14,ki=1.5); dou(m,mat=4,rows=8,off=.024,step=.012,trim=None); kusazuri(m,7,mat=4,rows=5,l=.34,flare=.06,step=.011,trim=None); d_(m,mat=4,rows=5,l=.24,w=1.1,off=.026,step=.012,trim=None); kegawa(m,R=.040,drop=.07); obi(m,1.0,.012); s_(m,mat=5,off=.020,trim=3,knee=0)
def h_yukikaki(m): hana(m,6,l=.26,fl=.26); kegawa(m,R=.050,drop=.06); kusazuri(m,4,mat=5,rows=1,l=.40,flare=.10,trim=None,gapf=.04,off=.044); s_(m,mat=6,rows=5,off=.034,trim=3,knee=0); k_(m,mat=5,off=.028,trim=3); obi(m,1.0,.020)
# ---- 固有の頭と肩（監査：装備画面の60画素で見分けがつく形を、一揃いに一つずつ）
CH=bone(chest=1); UP=lambda d:np.array([-d[1],d[0],0.])
def tsurara_(m): # 氷柱の冠
    for a in np.linspace(-1.45,1.45,9): L=.13+.15*np.cos(a*1.0)**2+.03*np.sin(a*9); d=nz(np.array([np.sin(a)*.50,1.,np.cos(a)*.34])); p=HC+np.array([np.sin(a)*.158,.055+.035*np.cos(a),np.cos(a)*.166]); m.tube([p-d*.02,p+d*L*.45,p+d*L],[.024,.016,.0012],14,HEAD,k=6)
def fujitsubo_(m):
    r=np.random.RandomState(7)
    for i in range(15): a=-.4-r.rand()*2.2; y=1.70+.07*r.rand(); q=.010+.010*r.rand(); c=HC*[0,0,1]+[0,y,0]; R=.163; p=c+np.array([np.sin(a)*R,0,np.cos(a)*R]); m.tube([p,p+np.array([np.sin(a),.25,np.cos(a)])*q*1.5],[q,q*.55],11,HEAD,k=6)
    for i in range(12): p=np.array([.175+.10*r.rand(),1.545-.10*r.rand(),-.06+.15*r.rand()]); q=.012+.012*r.rand(); m.tube([p,p+np.array([.5,.9,0])*q*1.4],[q,q*.5],11,SH('L'),k=6)
def _tasu(n,f): g=globals()[n]; globals()[n]=lambda m:(g(m),f(m))
def _nishi(m): # 引潮：左肩の巻き貝と、頭から垂れる海藻
    t=np.linspace(0,3.6,96); e=np.exp(-.50*t); a=2*PI*t; c=np.stack([.250+.100*(1-e)*2.2,1.640+np.cos(a)*.100*e,.035+np.sin(a)*.100*e],-1); m.tube(c,.080*e+.002,11,SH('L'),k=14)
    r=np.random.RandomState(3)
    for i in range(11): a=-2.5+5*i/10; L=.26+.20*r.rand(); p=np.array([np.sin(a)*.152,1.775,.012+np.cos(a)*.152]); q=np.linspace(0,1,7); w=.018*np.sin(q*9+i); m.tube(np.stack([p[0]*(1+.5*q)+w*np.cos(a),p[1]-L*q,p[2]*(1+.45*q)-w*np.sin(a)],-1),np.array([.010,.016,.013,.018,.013,.014,.002]),4,HEAD,k=5,flat=.35)
_tasu('hikishio',_nishi)
def _entotsu(m): # 炉守り：背の炉から立つ二本の煙突
    for x,y in ((-.105,2.02),(.115,1.90)): m.tube([[x,1.22,-.215],[x,1.60,-.225],[x,y,-.225]],[.044,.038,.036],8,CH,k=10); kan(m,y,.036,.010,mat=7,W=CH,z=-.225) if x==0 else m.tube(np.stack([x+np.sin(np.arange(12)/12*2*PI)*.040,0*np.arange(12)+y,-.225+np.cos(np.arange(12)/12*2*PI)*.040],-1),.009,7,CH,k=6,closed=True); tama(m,[x,y-.004,-.225],.033,15,CH)
    for y in (1.30,1.46): m.tube([[-.17,y,-.215],[0,y,-.262],[.18,y,-.215]],.014,7,CH,k=6)
_tasu('rofu',_entotsu)
def _kitsune(m): # 霜狼：鼻面と、肩へ回した尾
    m.tube([[0,1.672,.095],[0,1.660,.160],[0,1.648,.205],[0,1.645,.222]],[.060,.040,.024,.010],5,HEAD,k=9); tama(m,[0,1.660,.224],.013,9,HEAD); m.tube([[.06,1.22,-.20],[-.14,1.33,-.235],[-.275,1.50,-.16],[-.300,1.64,-.02],[-.235,1.70,.10]],[.030,.060,.075,.062,.004],5,CH,k=10)
_tasu('shimogitsune',_kitsune)
def _tsubasa(m): # 鴎羽：肩から扇に立つ風切り羽
    for s,q in (('L',1),('R',-1)):
        for i in range(8): e=.10+1.22*i/7; L=.36-.17*(i/7)**1.3; d=np.array([q*np.cos(e),np.sin(e),-.30-.10*i/7]); d=nz(d); p=np.array([q*(.200-.010*i),1.500+.006*i,-.045-.006*i]); t=np.linspace(0,1,5); m.tube(p+d*(L*t)[:,None]+np.stack([0*t,-.05*t*t*(1-i/9),0*t],-1),[.018,.040,.048,.036,.004],11 if i%2 else 14,SH(s),k=6,flat=.10,up=UP(d))
_tasu('kamome',_tsubasa)
def _nanacho(m): # 七挺櫓：背に負った七本の櫓が、頭の後ろに扇を開く
    for i in range(7): a=(i-3)*.335; d=nz(np.array([np.sin(a),np.cos(a),-.06])); p=np.array([np.sin(a)*.03,1.24,-.225-.012*(i%2)]); L=.80-.05*abs(i-3); m.tube([p-d*.10,p+d*L*.55,p+d*L*.66,p+d*L*.84,p+d*L],[.013,.013,.052,.062,.030],10,CH,k=7,flat=.24,up=UP(d))
    m.tube([[-.13,1.36,-.235],[0,1.40,-.262],[.13,1.36,-.235]],.013,3,CH,k=6); m.tube([[-.10,1.26,-.235],[0,1.28,-.262],[.10,1.26,-.235]],.013,3,CH,k=6)
_tasu('nanazao',_nanacho)
def _kuro(m): # 名乗らず：紋の無い黒い円の前立てと、角ばった大袖
    d_(m,mat=0,rows=6,l=.36,w=1.45,off=.036,flare=.09,up=.075,trim=2); shikoro(m,mat=0,rows=5,l=.15,fl=.11,trim=2); hachi(m,mat=7,brow=.17,ribs=8,off=.018); maedate(m,hinowa(.082),HC+[0,.165,.170],mat=9); m.tube(np.stack([np.sin(np.arange(24)/24*2*PI)*.085,HC[1]+.165+np.cos(np.arange(24)/24*2*PI)*.085,HC[2]+.170-.15*np.cos(np.arange(24)/24*2*PI)*.085],-1),.0065,2,HEAD,k=5,closed=True)
_tasu('mumei',_kuro)
def _akari(m): # 灯台守：兜の上に灯室
    y=1.868; [m.tube([[0,y+a,.0],[0,y+b_,.0]],[r,r],mt,HEAD,k=12) for a,b_,r,mt in ((-.03,.0,.062,2),(.0,.095,.036,15),(.095,.108,.060,2))]; m.tube([[0,y+.106,0],[0,y+.150,0],[0,y+.185,0]],[.056,.026,.002],2,HEAD,k=12)
    for i in range(6): a=i/6*2*PI; m.tube([[np.sin(a)*.050,y,np.cos(a)*.050],[np.sin(a)*.050,y+.098,np.cos(a)*.050]],.0055,2,HEAD,k=5)
_tasu('todai',_akari)
def _maki(m): # 葦編み：背の柴
    r=np.random.RandomState(5)
    for i in range(16): z=-.215-.05*r.rand(); o=(r.rand()-.5)*.20; a=.62+(r.rand()-.5)*.22; L=.62+.24*r.rand(); c=np.array([.02+o*.6,1.50-o*.6,z]); d=np.array([np.sin(a),np.cos(a),0]); m.tube([c-d*L*.5,c+[.006,-.008,0],c+d*L*.5],[.011+.006*r.rand(),.012,.005],10,CH,k=5)
    for k in (-.15,.15): c=np.array([.02+k*.58,1.50+k*.81,-.24]); a=np.arange(12)/12*2*PI; m.tube(c+np.stack([-np.cos(a)*.105*.81,np.cos(a)*.105*.58,np.sin(a)*.050],-1),.010,3,CH,k=6,closed=True)
_tasu('moraiki',_maki)
def _wa(m): # 時計守：頭の後ろに立つ大きな歯車
    c=np.array([0,1.80,-.150]); f=lambda R,a:c+np.array([np.sin(a)*R,np.cos(a)*R,0]); a=np.arange(30)/30*2*PI; m.tube(np.stack([f(.205,q) for q in a]),.017,2,HEAD,k=6,closed=True)
    for i in range(16): q=i/16*2*PI; m.tube([f(.205,q),f(.246,q)],[.016,.013],2,HEAD,k=4)
    for i in range(6): q=i/6*2*PI+.26; m.tube([f(.0,q),f(.20,q)],.010,2,HEAD,k=5)
_tasu('haguruma9',_wa)
def _kani(m): # 兜蟹：甲の目と、反り上がる剣尾
    for q in (1,-1): m.tube([[q*.105,1.845,.125],[q*.120,1.870,.150]],[.034,.022],9,HEAD,k=9); m.tube(np.stack([q*.108+np.cos(np.arange(12)/12*2*PI)*.036,1.850+np.sin(np.arange(12)/12*2*PI)*.030,.132+0*np.arange(12)],-1),.006,2,HEAD,k=5,closed=True)
    m.tube([[0,1.86,-.19],[0,1.92,-.31],[0,2.06,-.40],[0,2.24,-.43]],[.026,.020,.013,.002],1,HEAD,k=7)
_tasu('kabutogani',_kani)
def _ukidama(m): tama(m,[.245,1.585,.02],.066,14,SH('L')); tama(m,[.300,1.500,.075],.046,9,SH('L')); tama(m,[-.05,1.62,-.20],.060,14,CH)
_tasu('ami',_ukidama)
def _tori(m): # 籠番：頭を丸ごと入れた鳥籠
    R=lambda y:.182*np.sqrt(np.clip(1-(np.maximum(0,y-1.74)/.315)**2,0,1)); y=np.concatenate([np.linspace(1.565,1.74,4),1.74+.315*np.sin(np.linspace(.15,PI/2,8))])
    for i in range(14): a=(i+.5)/14*2*PI; m.tube(np.stack([np.sin(a)*R(y),y,np.cos(a)*R(y)+.010],-1),.0075,2,HEAD,k=5)
    for yy,q in ((1.565,.013),(1.74,.010),(1.93,.009)): kan(m,yy,R(np.array(yy))+.002,q,mat=2,z=.010)
    a=np.arange(14)/14*2*PI; m.tube(np.stack([np.sin(a)*.036,2.085+np.cos(a)*.036,0*a+.010],-1),.009,2,HEAD,k=6,closed=True)
_tasu('torikago',_tori)
HEI={k:v for k,v in list(globals().items()) if callable(v) and k.startswith('h_')}
SETS={k:v for k,v in list(globals().items()) if callable(v) and k in ("noubi","taruhi","enrai","hikishio","moraiki","konoe","rofu","kujira","shimogitsune","kamome","todai","ryuurin","nanazao","mumei","kaerazu","sabi","tsurigane","torikago","rousoku","kabutogani","ami","hasu","warabocchi","haguruma9")}
if __name__=='__main__':
    for k in (sys.argv[1:] or (HEI if MOTO=='soldier' else SETS)): m=Me(); {**SETS,**HEI}[k](m); m.out(k)
