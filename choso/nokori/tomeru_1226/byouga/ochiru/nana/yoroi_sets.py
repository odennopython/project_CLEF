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
SETS={k:v for k,v in list(globals().items()) if callable(v) and k in ("noubi","taruhi","enrai","hikishio","moraiki","konoe","rofu","kujira","shimogitsune","kamome","todai","ryuurin","nanazao","mumei","kaerazu")}
if __name__=='__main__':
    for k in (sys.argv[1:] or SETS): m=Me(); SETS[k](m); m.out(k)
