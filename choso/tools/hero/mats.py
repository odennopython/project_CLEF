"""質感。写真素材（Poly Haven, CC0）を、曲率・遮蔽・重力の筋・水線・塩で混ぜる。戻り値：色(線形), 粗さ, 金属, 微小な高さ(m), 遮蔽の係数"""
import tex; from tex import *
f3=lambda *a:np.array(a,np.float32)
def common(p):
    """汚れの下地：重力の筋・水線・塩"""
    if hasattr(p,'str'): return
    P=p.p; p.big=nv(P,.9,2.,3); p.mid=nv(P,.36,1.8,4); p.fin=nv(P,.21,1.55,5); p.gr=nv(P,.115,1.15,6)
    p.str=sm(.3,1.6,nv(P,.22,1.5,7,(1,.10,1))+.5*p.big)*sm(.75,.2,p.n[:,1]); y=P[:,1]; c=p.cfg; wl=c.get('water',.36)
    p.low=sm(wl+.18,wl-.12,y+.05*p.mid); p.line=np.exp(-((y-wl-.05*p.mid-.02*p.fin)/.030)**2)
    p.salt=np.clip(sm(.35,2.0,.8*p.mid+.55*p.fin+.5*p.n[:,1]+1.0*p.line+.35*p.gr-.35+c.get('salt',.0)),0,1)
    p.cav=np.clip(sm(-.02,-.55,p.c2)*.8+sm(.72,.30,p.ao)*.75,0,1)
def _scr():
    if tex._scr[0] is None: tex._scr[0]=scratches()
    return tex._scr[0]
def samp2(a,size,s,t,o=0.): n=a.shape[0]; return map_coordinates(a,[(t/size+o)*n%n,(s/size+o*1.7)*n%n],order=1,mode='wrap')
def steel2(p,bra=False):
    """遊ぶ距離（1画素が約7mm）で鉄に見える板金：磨かれた所・曇った膜・錆・黒い油を、数cmの大きさのはっきりした境で分ける。金属かどうかは0か1に寄せる（中間は石や樹脂に見える）"""
    common(p); p.cav=np.clip(sm(-.03,-.55,p.c2)*.85+sm(.34,.08,p.ao)*.7,0,1) # 腕や頭巾の陰は油汚れにしない。本当の隅だけ
    c=p.cfg; P=p.p; o=p.r[:,0]; s,t=p.s+o*3,p.t+p.r[:,1]*3; hm=nv(P,.095,2.6,8); hm2=nv(P,.050,2.4,9); pz=nv(P,.17,1.3,13); ro=smp('metal_plate_02','r',.75,s,t); a=lum(smp('metal_plate_02','d',.75,s,t))/.125
    edge=sm(.07,.32,p.c2+.05*p.fin); s1=np.clip(samp2(_scr(),.30,s,t)+.6*samp2(_scr(),.13,t,s,.37),0,1); s3=samp2(_scr(),.95,s,t,.21)*sm(-.2,.7,pz+.4*p.fin) # 数mm幅の、打たれた跡
    f0,ft,fp=(f3(.56,.375,.155),f3(.25,.155,.065),f3(.68,.49,.23)) if bra else (f3(.50,.485,.46),f3(.255,.243,.228),f3(.555,.54,.515))
    tar=sm(-.45,.80,.75*pz+.55*p.mid+.35*p.fin+.8*p.cav+.35*p.str-.9*edge+(p.r[:,2]-.5)*.7+(c.get('tarn',.75)-.75)); pol=np.clip(sm(.35,1.05,-.8*pz-.4*p.fin+.35*p.big+.5*hm)*.9+edge,0,1)*(1-.8*tar*(1-edge))
    col=mix(mix(f0,ft,tar),fp,pol)*(.80+.20*np.clip(a,.3,1.8))[:,None]; rough=mix(mix(.30+.10*np.clip(ro,0,1),.50+.06*p.gr*.5,tar),.17+.05*np.clip(ro,0,1),pol)
    col=mix(col,fp*1.05,np.clip(s1*.45+s3*.85,0,1)*(1-.5*tar)); rough=mix(rough,.24,s3*.7)+.05*s1
    k=c.get('rust',.4)*(.3 if bra else 1); rm=.60*p.mid+.45*p.fin+.30*p.gr+1.25*p.cav+1.0*p.str*sm(-.6,1.,p.mid)+.7*p.low+1.4*(k-.5)*2-.9*edge-.6*pol-.75+(p.r[:,2]-.5)*.6; r1=sm(.30,.75,rm); r2=sm(.95,1.5,rm)
    if bra: rc=mix(f3(.060,.105,.075),f3(.14,.25,.195),sm(-.5,1.2,p.gr+.5*p.fin))
    else: rc=.55*smp('rust_coarse_01','d',.55,s,t)*f3(.80,.60,.50)+.45*smp('rusty_metal_05','d',.42,t,s)*f3(.85,.52,.38); rc=mix(rc,f3(.120,.040,.014),r2*.45)*(.60+.40*sm(-1,1.4,p.gr))[:,None]
    col=mix(col,rc,r1*.92); rough=mix(rough,.86,r1); met=1-.97*r1; gr=sm(.35,.85,p.cav+.15*p.fin)*(1-r1*.6); col=mix(col,f3(.020,.017,.014),gr*.80); rough=mix(rough,.62,gr*.8); met=met*(1-.85*gr)
    sl=sm(.45,.95,p.salt+.25*p.fin*.5)*c.get('saltk',.35)*1.2*(1-.7*edge); col=mix(col,f3(.46,.445,.41),sl); rough=mix(rough,.92,sl); met=met*(1-sm(.1,.5,sl)*.95)
    fw=np.array([x.startswith(('sab','toe','grv')) for x in p.name.astype(str)],np.float32)[p.part]; md=fw*sm(.05,.75,sm(.30,.04,P[:,1])*.9+.30*p.fin+.25*p.gr+.7*p.cav); col=mix(col,f3(.078,.060,.042)*(1+.25*p.gr)[:,None],md*.88); rough=mix(rough,.90,md); met=met*(1-md*.95) # 足もと：乾いた泥が靴の鉄を覆う
    big=np.array([x.startswith(('breast','back','skull','visor','cop','cuis','grv','vam','lam','pol','fau','tas')) for x in p.name.astype(str)],np.float32)[p.part]; h=(.00085*hm+.00022*hm2)*big*(1-.5*bra)-.00010*s1-.00028*s3+r1*.00016*p.gr+r2*.00022*(1+p.gr)+.00002*p.gr
    return col,np.clip(rough,.13,1),met,h,1-.35*p.cav
def leather2(p,tint=None):
    """油を引いて使い込んだ革：張った所は艶、曲がる所は白く割れ、縫い目と下は黒い"""
    common(p); c=p.cfg; s,t=p.s+p.r[:,0]*2,p.t+p.r[:,1]*2; tint=f3(.112,.052,.024) if tint is None else tint; d=smp('brown_leather','d',.34,s,t); d/=d.mean(0); l=lum(smp('fabric_leather_02','d',.62,t,s,(.33,.1))); l=l/l.mean(); hh=smp('brown_leather','h',.34,s,t)-.5; h2=smp('fabric_leather_02','h',.62,t,s,(.33,.1))-.5
    edge=sm(.05,.28,p.c2+.05*p.fin); cr=sm(.85,1.5,l)*sm(-.5,.8,p.mid+.5*p.fin+.6*p.big); col=tint*(d*.5+.5)*np.clip(l,.5,1.8)[:,None]**.7*(1+.38*np.clip(p.mid,-1.5,1.5)*.7+.18*p.fin*.7)[:,None]
    col=mix(col,f3(.255,.150,.078),edge*.72*sm(-1.2,.6,p.fin)); col=mix(col,f3(.205,.130,.076),cr*.55); rough=.34+.12*sm(-.6,1.2,p.mid+.4*p.fin)+.05*p.gr*.5-.08*edge+.30*cr; col=mix(col,f3(.012,.008,.006),p.cav*.72); rough=mix(rough,.75,p.cav*.6)
    wet=p.low*c.get('wet',.6); col=col*(1-.45*wet)[:,None]; rough=rough-.12*wet; mud=sm(.25,.75,p.low*sm(-1.,1.6,p.fin+.4*p.gr+.9*p.cav+.6*p.mid)); col=mix(col,f3(.070,.056,.041),mud*.85); rough=mix(rough,.93,mud); sl=sm(.35,.9,p.salt)*c.get('saltk',.35)*.9; col=mix(col,f3(.31,.295,.265),sl); rough=mix(rough,.92,sl)
    return col,np.clip(rough,.2,1),0*rough,.0011*hh*.5+.0010*h2*.5+.00005*p.gr-.0003*cr,1-.3*p.cav
def norm1(x): return (x-x.mean())/(x.std()+1e-6)
def steel3(p,bra=False):
    """使い込んで手入れされた鉄：面は揃った灰色で、ゆるい曇りと槌の跡。錆は隅と鋲の際だけ。迷彩に見える斑を作らない"""
    common(p); c=p.cfg; P=p.p; o=p.r[:,0]; s,t=p.s+o*3,p.t+p.r[:,1]*3; p.cav=np.clip(sm(-.05,-.60,p.c2)*.8+sm(.30,.06,p.ao)*.7,0,1)
    a=lum(smp('metal_plate_02','d',.60,s,t)); a=np.clip(a/a.mean(),.5,1.6); ro=norm1(smp('metal_plate_02','r',.60,s,t)); hm=nv(P,.085,2.6,8); hm2=nv(P,.044,2.4,9); pz=nv(P,.42,2.2,13); f1=nv(P,.050,1.0,19); s1=np.clip(samp2(_scr(),.34,s,t)+.6*samp2(_scr(),.15,t,s,.37),0,1); s3=samp2(_scr(),1.1,s,t,.21)
    edge=sm(.10,.40,p.c2+.03*p.fin); f0,ft,fp=(f3(.52,.35,.150),f3(.20,.125,.055),f3(.66,.47,.22)) if bra else (f3(.345,.336,.322),f3(.150,.142,.132),f3(.52,.505,.48))
    tar=np.clip((p.r[:,3]-.5)*.30+.30*sm(-.9,1.6,pz+.35*p.mid)+.10*sm(-1,1.5,p.fin)+.55*p.cav+.22*p.str+(p.r[:,2]-.5)*.16,0,1)*(1-.8*edge)
    col=mix(f0,ft,tar)*(.72+.28*a)[:,None]*(1+.05*np.clip(p.gr,-1.5,1.5))[:,None]; col=mix(col,fp,edge*.75); col=mix(col,fp,np.clip(s1*.30+s3*.45,0,1)*(1-.5*tar)*.7)
    rough=.300+.050*np.clip(ro,-2,2)+.16*tar+.025*np.clip(p.fin,-1.5,1.5)-.07*edge+.06*s1-.04*s3; met=np.ones(len(P),np.float32)
    # 錆：隅・鋲の際・下へ流れる細い筋。粒は数mm
    k=(.35 if bra else 1)*c.get('rust3',1.); m=f1*.30+.35*p.gr+.35*p.mid+3.1*p.cav+.45*p.str+.5*p.low; r1=sm(1.75,2.5,m)*k*.9; r2=sm(1.2,2.2,m)*.35*k
    rc=mix(f3(.075,.115,.085),f3(.15,.25,.20),sm(-.5,1.2,p.gr)) if bra else (.6*smp('rust_coarse_01','d',.45,s,t)*f3(.80,.60,.50)+.4*smp('rusty_metal_05','d',.36,t,s)*f3(.80,.50,.36))*(.70+.30*sm(-1,1.4,p.gr))[:,None]
    col=mix(col,col*f3(.80,.62,.48),r2); rough=rough+.10*r2; col=mix(col,rc,r1*.88); rough=mix(rough,.84,r1); met=met*(1-.95*r1)
    gr=sm(.40,.90,p.cav+.10*p.fin)*(1-r1); col=mix(col,f3(.030,.025,.020),gr*.72); rough=mix(rough,.60,gr*.8); met=met*(1-.7*gr)
    fw=np.array([x.startswith(('sab','toe','grv')) for x in p.name.astype(str)],np.float32)[p.part]; md=fw*sm(.80,1.12,sm(.13,.01,P[:,1])*.62+.22*p.fin+.26*p.gr+.8*p.cav); su=np.array([x.startswith(('sab','toe','grv','pol')) for x in p.name.astype(str)],np.float32)[p.part]*sm(.52,.05,P[:,1]); col=col*(1-.46*su)[:,None]*(1+su[:,None]*(f3(1.03,1.,.95)-1)); rough=rough+.13*su; nd=np.array([x.startswith('gor') for x in p.name.astype(str)],np.float32)[p.part]; col=col*(1-.50*nd)[:,None]; rough=rough+.16*nd; # 足もとは土で曇り、喉の鉄は頭巾の陰で煤ける（日なたで白く飛ばない）
    col=mix(col,f3(.034,.027,.020)*(1+.25*p.gr)[:,None],md*.90); rough=mix(rough,.90,md); met=met*(1-md*.95)
    big=np.array([x.startswith(('breast','back','skull','visor','brow','cop','cuis','grv','vam','lam','pol','fau','tas','cuff','plack','rere')) for x in p.name.astype(str)],np.float32)[p.part]; h=(.00030*hm+.00012*hm2)*big*(1-.5*bra)-.00008*s1-.00022*s3+r1*.00014*p.gr+.00002*p.gr
    return col,np.clip(rough,.16,1),met,h,1-.30*p.cav
def leather3(p,tint=None):
    """油の染みた黒茶の革。角だけ擦れて明るい"""
    c,r,m,h,a=leather2(p,tint); g_=lum(c)[:,None]; c=mix(c,g_*f3(1.22,.98,.74),.35)*.50; e=sm(.12,.45,p.c2+.04*p.fin); return mix(c,f3(.150,.088,.048),e*.45),np.clip(r+.05,.32,1),m,h*1.15,a
def wool3(p):
    """厚い毛織の朱。三段：褪せ（日の当たる上の面と襞の山は、粉を吹いた煉瓦色へ）・汗染み（額の縁・首・帯の下が濃く、縁に塩の輪）・裾の泥（濡れて黒い段と、乾いて白茶けた泥の段）。境は形に沿わせ、斑には見せない"""
    common(p); c=p.cfg; P=p.p; s,t=p.s+p.r[:,0],p.t+p.r[:,1]; d=lum(smp('caban','d',.40,s,t)); d=np.clip(d/d.mean(),.4,1.8); h=norm1(smp('caban','h',.40,s,t)); q=norm1(smp('hessian_230','h',.22,s,t)); pz=nv(P,.30,2.2,13); n2=nv(P,.12,1.6,23); up=np.clip(p.n[:,1],0,1); y=P[:,1]
    col0=c.get('wool3',f3(.062,.0200,.0172)); col=col0*(d**.62)[:,None]*(1+.11*h+.07*q)[:,None]*(1+.13*np.clip(pz,-1.6,1.6)+.06*np.clip(p.gr,-1.6,1.6))[:,None]; g_=lum(col)[:,None]
    e=sm(.22,.80,p.c2+.06*p.fin); zu=sm(1.50,1.80,y)*.30+sm(1.36,1.48,y)*sm(1.62,1.50,y)*.22 # 一：褪せ。頭の頂と肩に濃く
    fa=np.clip(sm(-.05,.80,up+.22*pz+.10*p.fin)*(.55+zu)+e*.30,0,.88); col=mix(col,g_*f3(1.95,1.22,.98)*1.62,fa)
    cv=np.clip(sm(-.04,-.60,p.c2)*.7+sm(.55,.15,p.ao)*.6,0,1); col=col*(1-.55*cv)[:,None]
    r_=np.hypot(P[:,0],P[:,2]-.04); w=1.0*np.exp(-((y-1.735)/.055)**2)*sm(.02,.10,P[:,2])+.95*np.exp(-((y-1.525)/.060)**2)*sm(.165,.105,r_)+.85*np.exp(-((y-.965)/.045)**2)+.55*np.exp(-((y-1.30)/.09)**2)*sm(-.02,-.10,P[:,2]); w=w+.20*pz+.14*n2+.05*p.gr # 二：汗染み
    si=sm(.40,.80,w); wa=sm(.34,.48,w)*sm(.66,.50,w); col=mix(col,col*f3(.50,.46,.50),si*.85); col=mix(col,f3(.135,.105,.085)*(1+.25*h)[:,None],wa*.20)
    yy=y+.055*pz+.035*n2+.018*p.gr; wet=sm(.74,.60,yy); mud=sm(.55,.47,yy); kw=sm(.44,.36,yy) # 三：裾
    sp=sm(1.15,1.75,p.gr+.4*p.fin)*sm(.80,.50,y); col=mix(col,col*f3(.50,.50,.52),wet*.80); mc=mix(f3(.046,.036,.026),f3(.105,.084,.062),np.clip(sm(-.6,1.1,p.gr+.6*p.fin)*.55+kw*.35,0,1)); col=mix(col,mc*(1+.18*h)[:,None],np.clip(mud*.86+sp*.6,0,.9))
    return col,np.clip(.93+.03*h-.16*wet*(1-mud)-.08*si,.6,1),0*d,.00009*h+.00010*q+.00002*p.gr+.00022*mud*np.clip(p.gr,0,2),1-.25*cv
def mail3(p):
    c,r,m,h,a=mail(p); return np.clip(c*1.45,0,.6),np.clip(r-.03,.25,1),m,h*1.5,a
def quilt3(p):
    c,r,m,h,a=cloth(p,'rough_linen',.36,f3(.060,.052,.042),f3(.085,.075,.060),1.); return c,r,m,h,a
def steel(p,bra=False):
    if p.cfg.get('v3'): return steel3(p,bra)
    if p.cfg.get('v2'): return steel2(p,bra)
    common(p); c=p.cfg; o=p.r[:,0]; s,t=p.s+o*3,p.t+p.r[:,1]*3
    a=lum(smp('metal_plate_02','d',.75,s,t)); a/=.125; ro=smp('metal_plate_02','r',.75,s,t); b=lum(smp('rusty_metal_04','d',.62,t,s)); sc=samp2(_scr(),.30,s,t); sc2=samp2(_scr(),.13,t,s,.37)
    edge=sm(.10,.42,p.c2+.05*p.fin); 
    if bra: base=mix(f3(.50,.335,.145),f3(.30,.185,.08),sm(-.4,1.3,p.mid)); col=base*(.72+.3*a)[:,None]
    else: base=mix(f3(.40,.385,.37),f3(.20,.19,.185),sm(-.3,1.5,p.big+.5*p.mid+.35*p.fin)*c.get('tarn',.75)); col=base*(.62+.42*np.clip(a,.3,1.8))[:,None]
    rough=.30+.22*np.clip(ro,0,1)+.05*p.fin+.10*sm(-.3,1.5,p.big+.5*p.mid); rough=rough-.10*edge-.05*(sc>.1); col=mix(col,(f3(.60,.44,.22) if bra else f3(.56,.545,.525)),edge*.75); col=col*(1+.55*np.clip(sc+.6*sc2,0,1))[:,None]
    # 錆：くぼみ・縁の下・筋・下のほう
    k=c.get('rust',.4)*(.35 if bra else 1); rm=.65*p.mid+.45*p.fin+.30*p.gr+1.15*p.cav+.95*p.str*sm(-.6,1.,p.mid)+.8*p.low+1.3*(k-.5)*2-.55*edge-.65+(p.r[:,2]-.5)*.5
    r1=sm(.15,1.25,rm); r2=sm(.75,1.8,rm)
    if bra: rc=mix(f3(.075,.115,.085),f3(.16,.27,.215),sm(-.5,1.2,p.gr+.5*p.fin)); 
    else: rc=.62*smp('rust_coarse_01','d',.55,s,t)*f3(1.05,.92,.86)+.38*smp('rusty_metal_05','d',.42,t,s)*f3(1.1,.75,.60); rc=rc*(.62+.35*sm(-1,1.4,p.gr))[:,None]
    col=mix(col,rc,r1*.62+r2*.36); rough=mix(rough,.78+.08*p.gr*.5,r1*.75+r2*.25); met=1-.55*r1-.40*r2
    # くぼみの黒ずみ
    col=mix(col,f3(.030,.026,.022),p.cav*.62); rough=mix(rough,.8,p.cav*.6); met=met*(1-.45*p.cav)
    # 塩
    sl=p.salt*c.get('saltk',.35)*(1-.6*edge); col=mix(col,f3(.50,.485,.45),sl); rough=mix(rough,.9,sl); met=met*(1-sl*.9)
    h=-.00007*sc-.00005*sc2+r1*.00012*p.gr+r2*(.00016*p.gr+.0001)+.00003*p.gr
    return col,rough,met,h,1-.35*p.cav
def brass(p): return steel(p,True)
def leather(p,tint=None,boot=False):
    if p.cfg.get('v3'): return leather3(p,None if tint is None else tint*1.45)
    if p.cfg.get('v2'): return leather2(p,None if tint is None else tint*1.45)
    common(p); c=p.cfg; s,t=p.s+p.r[:,0]*2,p.t+p.r[:,1]*2; tint=f3(.070,.038,.021) if tint is None else tint
    d=smp('brown_leather','d',.34,s,t); d/=d.mean(0); e=smp('fabric_leather_02','d',.46,t,s,(.33,.1)); l=lum(e); l=l/l.mean(); hh=smp('brown_leather','h',.34,s,t)-.5; h2=smp('fabric_leather_02','h',.46,t,s,(.33,.1))-.5
    col=tint*(d*.5+.5)*np.clip(l,.4,2.2)[:,None]**.9*(1+.22*p.big+.12*p.fin)[:,None]; pk=c.get('pack'); edge=sm(.06,.32,p.c2+.05*p.fin); col=mix(col,f3(.120,.094,.068) if pk else f3(.21,.135,.078),edge*.62*sm(-1.1,.8,p.fin)); cr=sm(.9,1.9,l)*.5; col=mix(col,f3(.098,.076,.055) if pk else f3(.17,.105,.062),cr*.5); col=mix(col,lum(col)[:,None]*f3(1.18,1.,.78),.45) if pk else col
    rough=.50+(.16 if pk else 0.)+.10*p.mid*.5+.10*p.gr*.4-.10*edge+.12*cr; col=mix(col,f3(.012,.009,.007),p.cav*.6); wet=p.low*c.get('wet',.6); col=col*(1-.45*wet)[:,None]; rough=rough-.18*wet
    mud=p.low*sm(-1.,2.0,p.fin+.4*p.gr+.9*p.cav+.5*p.mid)*.62; col=mix(col,f3(.066,.054,.040),mud); rough=mix(rough,.92,mud); sl=p.salt*c.get('saltk',.35)*.55; col=mix(col,f3(.30,.285,.255),sl); rough=mix(rough,.92,sl)
    return col,rough,0*rough,.0011*hh*.5+.0007*h2*.5+.00005*p.gr,1-.3*p.cav
def boot(p): return leather(p,f3(.052,.031,.019))
def sole(p): c,r,m,h,a=leather(p,f3(.045,.031,.021)); return mix(c,f3(.09,.075,.058),.4*sm(-.5,1,p.fin)),np.maximum(r,.75),m,h,a
P_y=lambda p:p.p[:,1]
def cloth(p,src,size,col0,fade,k=1.,fuzz=0.):
    common(p); c=p.cfg; s,t=p.s+p.r[:,0],p.t+p.r[:,1]; d=lum(smp(src,'d',size,s,t)); d=d/d.mean(); h=smp(src,'h',size,s,t); h=(h-h.mean())/(h.std()+1e-6)
    if c.get('pack'): d=d**.35; h=h*.25; k=k*.25 # 織り目は共用の細かい目に任せる（粗い画像に織りを焼くと、粗い網に見える）
    col=col0*np.clip(d,.25,2.2)[:,None]**.9*(1+.13*h)[:,None]
    w=sm(-.6,2.2,.8*p.big+.5*p.mid+.7*np.clip(p.n[:,1],0,1)+.2*p.fin) if not c.get('v2') else sm(.15,1.2,1.05*p.n[:,1]+.16*p.big+.05*p.fin); # 主人公：色あせは日の当たる肩の上と縁だけ。谷と下は濃いまま
    col=mix(col,fade*np.clip(d,.4,1.8)[:,None],w*(.42 if c.get('v2') else .55)); edge=sm(.45,.95,p.c2) if c.get('v2') else sm(.05,.40,p.c2); col=mix(col,fade*1.25,edge*(.25 if c.get('v2') else .45)*sm(-.8,1,p.fin)) # 皺の山まで白くすると斑に見えるので、縁だけ
    col=col*(1-.20*sm(.2,1.5,-p.mid+.4*p.fin))[:,None]; col=mix(col,col*.34,p.cav*.85)
    hem=p.low; col=col*(1-.55*hem*c.get('wet',.6))[:,None]; g_=lum(col)[:,None]*f3(1.12,1.,.86); col=mix(col,g_,.18+.25*sm(-1,1.5,p.big+.4*p.mid)); mud=np.clip(hem*sm(-1.1,1.5,p.fin+.4*p.gr+.5*p.mid)*.85,0,1); col=mix(col,f3(.050,.041,.030),mud)
    sl=np.clip(p.line*1.0*sm(-1.2,.8,p.fin+.3*p.gr)+p.salt*(0. if c.get('v2') else .55)+(np.exp(-((P_y(p)-c.get('water',.36)-.13-.07*p.mid-.02*p.fin)/.014)**2)*.28*sm(-.2,1.2,p.mid) if c.get('v2') else 0.),0,1)*c.get('saltk',.35)*1.35; col=mix(col,f3(.25,.232,.205),np.clip(sl,0,.7))
    rough=.93-.22*hem*c.get('wet',.6)+.03*h; hh=.00016*h*k+.00006*p.gr
    if c.get('v2'): # 遊ぶ距離で布に見せる：日焼けと染みの斑、糸の太さの斑、頂の縫い合わせ、擦れて明るい縁
        P=p.p; pz=nv(P,.15,1.3,13); sb=nv(np.stack([s,t*.05,p.r[:,0]*3],-1).astype(np.float32),.05,.8,14)*.6+nv(np.stack([s*.05,t,p.r[:,1]*3],-1).astype(np.float32),.05,.8,15)*.6; l_=lum(col)[:,None]
        col=col*(1+.09*np.clip(pz,-1.6,1.6)+.13*np.clip(sb,-1.6,1.6))[:,None]; col=mix(col,l_*f3(2.0,1.42,1.16),sm(-.2,1.4,.9*p.n[:,1]+.08*pz+.05*p.fin)*.12*(1-p.cav)); col=mix(col,f3(.20,.150,.115),sm(.45,.95,p.c2)*sm(-1.,.5,p.fin)*.22)
        hd=np.char.startswith(p.name.astype(str),'hood')[p.part]; x=np.abs(P[:,0]+.0022*nv(P,.08,1.2,16)); sq=hd*(P[:,1]>1.50)*(P[:,2]<.075); gv=np.exp(-(x/.0030)**2)*sq; st=np.exp(-((x-.0080)/.0010)**2)*(np.mod((P[:,1]-P[:,2])/.0135,1)>.42)*sq; col=mix(col,f3(.018,.010,.008),gv*.75); col=mix(col,f3(.135,.088,.064),st*.60); hh=hh-.0014*gv+.0007*st+.0012*np.exp(-((x-.006)/.005)**2)*sq
        # 肩掛け：裾の折り返しと縫い目、肩の継ぎ目、肩の上の小さな擦れ。斑は作らず、線と細かな差で布に見せる
        S0,T0=p.s,p.t; rn=nv(P,.05,1.2,17); g_=lambda x,w_:np.exp(-(x/w_)**2); bd=hd*sm(.031,.028,T0); col=col*(1-.20*bd)[:,None]; gr2=hd*(g_(T0-.031,.0024)+np.minimum(1,g_(np.abs(S0-.25)+.004*0,.0030)+g_(np.abs(S0-.75),.0030))*(T0<.27)*(T0>.031)); st2=hd*(g_(T0-.0245,.0009)*(np.mod(S0/.013,1)>.42)+(g_(np.abs(S0-.25)-.0075,.0009)+g_(np.abs(S0-.75)-.0075,.0009))*(np.mod(T0/.013,1)>.42)*(T0<.27)*(T0>.034))
        col=mix(col,f3(.018,.010,.008),np.clip(gr2,0,1)*.70); col=mix(col,f3(.130,.085,.062),np.clip(st2,0,1)*.60); col=mix(col,f3(.185,.125,.095),hd*sm(.007,.001,T0+.002*rn)*.55); hh=hh-.0012*np.clip(gr2,0,1)+.0006*np.clip(st2,0,1)+.0006*bd
        col=col*(1+.085*np.clip(p.fin,-1.8,1.8)+.075*np.clip(p.gr,-1.8,1.8))[:,None]; col=mix(col,f3(.175,.112,.086),sm(.55,1.5,.8*p.fin+.6*p.gr)*sm(.35,.9,p.n[:,1])*.30)
        tl=np.exp(-((pz-.35)/.05)**2)*sm(-.3,.8,p.mid); col=mix(col,f3(.24,.215,.185),tl*.10*(1-p.cav))
    return col,rough,0*rough,hh,1-.2*p.cav
def wool(p):
    """縮絨した毛織：細かな綾目と毛羽、擦れた所だけ粗い織りが出る"""
    c,r,m,h,a=cloth(p,'poly_wool_herringbone' if p.cfg.get('herring') else 'caban',.42,p.cfg.get('wool',f3(.185,.038,.030)),p.cfg.get('woolf',f3(.255,.092,.068)),1.); q=smp('hessian_230','h',.25,p.s+p.r[:,0],p.t+p.r[:,1]); q=(q-q.mean())/(q.std()+1e-6); k=.35+.65*sm(-.2,1.4,p.mid+.4*p.fin); o_=p.cfg.get('oil'); r=r if o_ is None else np.clip(o_+.10*p.fin-.10*sm(.05,.4,p.c2)+.25*p.salt,.35,.95); return c*(1+.06*q*k)[:,None],r,m,h+.00008*q*k,a
def linen(p): return cloth(p,'hessian_230',.34,p.cfg.get('linen',f3(.18,.158,.118)),p.cfg.get('linenf',f3(.27,.245,.195)),1.3)
def quilt(p): return cloth(p,'rough_linen',.36,p.cfg.get('quilt',f3(.12,.10,.075)),f3(.20,.175,.135),1.)
def brocade(p):
    c,r,m,h,a=cloth(p,'rough_linen',.40,p.cfg.get('broc',f3(.040,.052,.054)),p.cfg.get('brocf',f3(.090,.105,.100)),.8); j=lum(smp('floral_jacquard','d',.62,p.s,p.t)); j=sm(.95,1.25,j/j.mean()); g_=j*sm(-1.2,.6,p.mid+.4*p.fin)*(1-.8*p.low); c=mix(c,f3(.30,.205,.085)*(.7+.5*sm(-1,1,p.gr))[:,None],g_*.75); return c,mix(r,.48,g_*.8),g_*.55,h+.00016*j,a
def mail(p):
    common(p); z,ao,W,Hh=ringtile(); s,t=p.s,p.t; ny,nx=z.shape; q=[(t/Hh)*ny%ny,(s/W)*nx%nx]; h=map_coordinates(z,q,order=1,mode='wrap'); a=map_coordinates(ao,q,order=1,mode='wrap'); top=sm(-.0012,.0016,h)
    rm=.6*p.mid+.4*p.fin+.8*p.low+.9*p.cav+(p.cfg.get('rust',.4)-.5)*2; r1=sm(-.1,1.3,rm); rc=smp('rust_coarse_01','d',.5,s,t)*f3(1.,.85,.75); col=mix(f3(.185,.175,.165)*(.45+.75*top)[:,None],rc*(.4+.8*top)[:,None],r1*.8); gap=sm(-.0009,-.0019,h); col=mix(col,f3(.008,.007,.006),gap); met=(1-.65*r1)*(1-gap); rough=mix(.34+.06*p.gr*.5,.75,r1); rough=mix(rough,.95,gap); sl=p.salt*p.cfg.get('saltk',.35)*.22*top; return mix(col,f3(.34,.32,.29),sl),rough,met*(1-sl),h*.62,np.clip(a,.12,1)
def skin(p):
    """干からびた肌：皺・染み・透ける骨の色・黒ずんだ窪み"""
    common(p); P=p.p; w=p.n; d=lum(tri('fabric_leather_02','d',.21,P,w)); d=d/d.mean(); hh=tri('leather_white','h',.10,P,w); hh=(hh-hh.mean())/(hh.std()+1e-6); h2=tri('fabric_leather_02','h',.21,P,w); h2=(h2-h2.mean())/(h2.std()+1e-6); cr=nv(P,.055,1.2,21,(1,2.6,1)); wr=-np.abs(cr)
    base=mix(f3(.215,.150,.098),f3(.125,.098,.070),sm(-.8,1.2,p.mid)); base=mix(base,f3(.115,.112,.090),sm(.2,1.7,p.big+.5*p.fin)*.65); col=base*np.clip(d,.45,1.9)[:,None]**.8
    bone=sm(.10,.55,p.c2)*.75; col=mix(col,f3(.36,.285,.195),bone*.65); vein=np.exp(-(np.abs(nv(P,.12,1.5,23))/.07))*sm(-.4,1,nv(P,.4,2.,24)); col=mix(col,f3(.055,.048,.052),vein*.42); spots=sm(1.1,1.9,p.gr+.5*p.fin); col=mix(col,f3(.045,.028,.020),spots*.6)
    col=mix(col,f3(.030,.019,.014),p.cav*.80); sl=p.salt*p.cfg.get('saltk',.4)*1.0; col=mix(col,f3(.50,.48,.44),np.clip(sl,0,.8)); rough=.56+.08*p.gr*.6-.12*bone+.2*sl+.12*p.cav; tip=np.array([nm.startswith('hand') for nm in p.name])[p.part]
    return col,rough,0*rough,.00011*wr+.00010*hh+.00012*h2+.00005*p.gr,1-.35*p.cav
def bone(p):
    common(p); P=p.p; col=mix(f3(.44,.375,.27),f3(.27,.205,.13),sm(-.6,1.4,p.mid+.5*p.fin)); cr=np.exp(-np.abs(nv(P,.10,1.6,31))/.05); col=mix(col,f3(.10,.07,.045),cr*.5); col=mix(col,f3(.045,.030,.020),p.cav*.85); return col,.58+.05*p.gr,0*p.mid,-.0002*cr+.00006*p.gr,1-.3*p.cav
def teeth(p): common(p); y=nv(p.p,.03,1.4,33); col=mix(f3(.40,.32,.19),f3(.20,.135,.07),sm(-.8,1.4,y)); col=mix(col,f3(.03,.018,.012),p.cav*.9); return col,.34+.06*y,0*y,.00004*p.gr,1-.3*p.cav
def barnacle(p):
    common(p); col=mix(f3(.62,.59,.53),f3(.40,.365,.345),sm(-.6,1.4,p.mid+.6*p.gr)); col=mix(col,f3(.20,.19,.125),sm(.4,1.8,p.fin+.4*p.big)*.55); col=mix(col,f3(.74,.71,.66),sm(.08,.45,p.c2)*.7); col=mix(col,f3(.028,.024,.020),np.clip(p.cav*.45+sm(-.18,-1.1,p.c2)*.6,0,1)); return col,.86-.05*p.gr*.5,0*p.mid,.00014*p.gr,1-.45*p.cav
def coral(p):
    common(p); P=p.p; tp=p.cfg.get('coraltip',(1.86,2.16)); y=sm(tp[0],tp[1],P[:,1]+.02*p.mid); col=mix(f3(.235,.135,.105),f3(.50,.375,.30),y); col=mix(col,f3(.60,.55,.47),sm(.10,.55,p.c2)*.75); col=mix(col,f3(.13,.125,.085),sm(.5,1.7,p.fin+.5*p.big)*.6*(1-y)); col=mix(col,f3(.05,.030,.024),p.cav*.8); v=nv(P,.020,.8,41); col=col*(1+.12*v)[:,None]; return col,.84+.04*v,0*y,.00022*np.abs(v),1-.35*p.cav
def rope(p): 
    c,r,m,h,a=cloth(p,'hessian_230',.20,f3(.165,.125,.075),f3(.25,.205,.14),1.2); return c,r,m,h,a
def weed(p):
    common(p); v=nv(p.p,.05,1.3,51); col=mix(f3(.030,.036,.014),f3(.070,.046,.018),sm(-.8,1.2,p.mid+.4*v)); col=mix(col,f3(.115,.095,.035),sm(.05,.3,p.c2)*.5); col=mix(col,f3(.30,.29,.25),p.salt*.35); return col,.30+.10*np.abs(v)+.4*p.salt*.4,0*v,.00008*v,1-.2*p.cav
def dark(p): n=len(p.s); return np.tile(f3(.0035,.0032,.003),(n,1)),np.full(n,.95,np.float32),np.zeros(n,np.float32),np.zeros(n,np.float32),np.full(n,.35,np.float32)
def hair(p):
    common(p); s=nv(p.p,.03,1.,61,(1,.12,1)); q=np.stack([p.s*1.,p.t*.035,p.r[:,0]*3],-1).astype(np.float32); a=nv(q,.022,.9,62); b=nv(q,.060,1.3,63) # 房の中の、一本ずつの筋
    lo_,hi_=(f3(.016,.0145,.0135),f3(.052,.046,.041)) if p.cfg.get('scalp') else (f3(.035,.028,.020),f3(.10,.085,.065)); return mix(mix(lo_,hi_,sm(-1.,1.7,.6*s+.7*a+.4*b)),f3(.21,.20,.19),p.cfg.get('grey',0.)*sm(.1,1.2,a+.7*b+.8*(p.r[:,1]-.5))),np.clip(.50+.10*a,.3,.8),0*s,.00030*a+.00022*b,1-.3*p.cav-.25*sm(.3,1.6,-a)
def wood(p):
    if not p.cfg.get('pack'): return leather(p,f3(.09,.065,.04))
    common(p); q=np.stack([p.s,p.t*.045,p.r[:,0]*3],-1).astype(np.float32); a=nv(q,.045,1.0,65); b=nv(q,.150,1.6,66); k=nv(q,.016,.7,67) # 潮風で灰色に痩せた古材：木目の硬い筋だけが残る
    col=mix(f3(.128,.112,.092),f3(.055,.046,.037),sm(-1.,1.6,.6*b+.5*a+.5*p.mid)); col=col*(1+.22*(p.r[:,1]-.5)+.10*k)[:,None]; col=mix(col,f3(.020,.017,.014),sm(1.0,1.8,-a+.4*k)*.75); col=mix(col,f3(.175,.162,.140),sm(.10,.45,p.c2)*.5); col=mix(col,f3(.050,.056,.038),sm(.4,1.6,p.big-.4*p.n[:,1])*.35); col=mix(col,f3(.020,.017,.014),p.cav*.55); wet=p.low*p.cfg.get('wet',.6); col=col*(1-.4*wet)[:,None]
    sl=p.salt*p.cfg.get('saltk',.4)*.9; col=mix(col,f3(.33,.315,.28),np.clip(sl,0,.6)); return col,.84-.22*wet+.05*k,0*a,.00045*a+.00020*k-.0006*sm(1.0,1.8,-a+.4*k),1-.35*p.cav
def eye(p): common(p); v=nv(p.p,.012,1.4,71); col=mix(f3(.16,.13,.09),f3(.045,.030,.022),sm(-.6,1.2,v)); return mix(col,f3(.012,.008,.006),p.cav*.7),.22+.08*np.abs(v),0*v,.00006*v,1-.2*p.cav
def flesh(p):
    """生きた人の肌：潮焼け、鼻と耳の赤み、目の下の隈、無精髭、割れた手。cfg['face']=(M,t) で下地の座標へ戻す"""
    common(p); P=p.p; w=p.n; hh=tri('leather_white','h',.075,P,w); hh=(hh-hh.mean())/(hh.std()+1e-6); d=lum(tri('fabric_leather_02','d',.16,P,w)); d=d/d.mean(); c=p.cfg; nm=p.name[p.part]
    pl=c.get('pale',0.); col=mix(f3(.225,.163,.130),f3(.148,.106,.086),sm(-.9,1.3,p.mid)*(1-.6*pl)); col=mix(col,f3(.262,.205,.178),.55*pl); col=mix(col,f3(.165,.143,.135),sm(.1,1.6,p.big+.4*p.fin)*.60); col=col*np.clip(d,.6,1.5)[:,None]**.45; rough=.68+.05*p.gr
    red=np.zeros(len(P),np.float32); fc=nm=='face'
    if 'face' in c:
        M_,t_=c['face']; q=((P-t_.astype(np.float32))@np.linalg.inv(M_).T.astype(np.float32)); x,y,z=q.T; ax=np.abs(x); e=lambda a,b,rx,ry:np.exp(-((ax-a)/rx)**2-((y-b)/ry)**2)*(z>.03)*fc
        red=(.85*e(0,1.538,.015,.012)+.18*e(.050,1.548,.016,.012)+.8*fc*sm(.072,.082,ax)*(y>1.52)*(z<.05)).astype(np.float32); bag=(e(.034,1.5545,.017,.0065)+.55*e(.020,1.575,.008,.010)).astype(np.float32); lip=(e(0,1.5035,.024,.0062)).astype(np.float32); lid=(e(.0335,1.5715,.0165,.0052)).astype(np.float32)
        col=mix(col,col*f3(.62,.50,.56),bag*.85); col=mix(col,f3(.205,.098,.085),lip*.75); col=mix(col,f3(.215,.095,.082),lid*.50); rough=rough-.12*lip-.25*(e(0,1.562,.0065,.026)+.65*e(0,1.625,.034,.018))
        n1=nv(P,.026,.7,81,(1,1,1)); n2=nv(P,.010,.5,82); br=sm(1.532,1.512,y)*sm(1.405,1.445,y)*sm(-.005,.03,z)*sm(.075,.055,ax)*fc*(1-.9*lip); st=np.clip(br*(.42+.5*sm(.2,1.3,n1+.8*n2)),0,1); col=mix(col,mix(f3(.075,.070,.066),f3(.33,.32,.30),sm(.5,1.4,n2)),st*c.get('stubble',.8)); 
        yb=1.594+.0040*c.get('worry',1.)*(1-np.clip((ax-.010)/.03,0,1)*2.4); bm=np.exp(-((y-yb)/.0040)**2)*sm(.006,.012,ax)*sm(.054,.042,ax)*(z>.05)*fc; col=mix(col,mix(f3(.040,.035,.030),f3(.22,.21,.20),sm(.6,1.6,n1)),np.clip(bm*(.85+.6*sm(-.5,1,nv(P,.014,.6,83,(1,2.4,1)))),0,.95)); sc=sm(1.60,1.635,y+np.maximum(0,-z)*.55)*fc; col=mix(col,col*f3(.72,.74,.78),sc*.5)
        if c.get('scalp'): hl=sm(-.004,.006,y-(1.632+.004*np.sin(x*190)-1.05*np.maximum(0,.062-z)+.25*np.maximum(0,ax-.030)))*sm(1.470,1.50,y)*fc*(1-sm(.076,.082,ax)*(np.abs(z-.0)<.04)*(y<1.60)); sg=nv(P,.020,1.,97,(1,.3,1)); col=mix(col,mix(f3(.018,.015,.012),f3(.050,.043,.036),sm(-.6,1.4,sg))*(1+c.get('grey',0.)*3.2*sm(.1,1.3,sg))[:,None],hl*.97); rough=mix(rough,.55,hl)
    
    if 'kn' in c: D_=cKDTree(np.array(c['kn'])).query(P,workers=3)[0].astype(np.float32); red=red+.60*np.exp(-(D_/.0125)**2)*(1-fc)
    col=mix(col,f3(.245,.108,.088),np.clip(red,0,1)*.58); spots=sm(1.2,2.0,p.gr+.6*p.fin); col=mix(col,f3(.105,.058,.038),spots*.5*(1-.9*pl)); vein=np.exp(-(np.abs(nv(P,.12,1.5,23))/.05))*(1-fc)*sm(-.4,1,nv(P,.4,2.,24)); col=mix(col,f3(.13,.125,.135),vein*.35)
    hr=nm=='handR'; ck=np.exp(-np.abs(nv(P,.050,1.3,91))/.055)*sm(-.5,.7,nv(P,.09,1.5,92))*hr; col=mix(col,f3(.150,.018,.014),np.clip(ck*1.1,0,.95)); rough=rough-.18*ck; kn=np.isin(nm,('handL','handR','footL','footR')); col=mix(col,f3(.060,.045,.034),kn*sm(-.2,1.6,p.fin+.5*p.gr+1.2*p.cav)*.55)
    if c.get('soot'): so=c['soot']*sm(-.3,1.3,.7*p.mid+.5*p.fin+.9*p.cav+.35*(1-fc)); col=mix(col,f3(.030,.026,.023),np.clip(so,0,.88)); rough=rough+.10*so # 炉の煤
    edge=sm(.12,.5,p.c2); col=mix(col,col*1.18,edge*.5); col=mix(col,f3(.060,.026,.020),p.cav*.60); sl=p.salt*c.get('saltk',.4)*(.10+.75*sm(.1,.9,p.cav)*sm(-.2,1.2,p.fin))*(1-.8*fc); col=mix(col,f3(.42,.40,.37),np.clip(sl,0,.5)); rough=rough+.2*sl
    return col,rough,0*rough,.00010*hh+.00004*p.gr-.00055*ck,1-.30*p.cav
def eyeball(p):
    common(p); P=p.p; E=np.array(p.cfg['eyes'],np.float32); fw=np.array(p.cfg['gaze'],np.float32); i=((P[:,None]-E[None])**2).sum(-1).argmin(1); d=P-E[i]; d/=np.linalg.norm(d,axis=1,keepdims=True); a=np.arccos(np.clip(d@fw,-1,1)); up=np.array([0,1,0],np.float32); r_=np.cross(up,fw); th=np.arctan2(d@up,d@r_)
    vn_=nv(P,.010,1.2,71); wh=mix(f3(.40,.335,.285),f3(.30,.155,.12),sm(.62,1.15,a)*(.55+.45*sm(-.3,1.,vn_))); wh=mix(wh,f3(.42,.07,.05),np.exp(-np.abs(nv(P,.013,1.2,72))/.10)*sm(.5,.9,a)*.65); rad=.5+.5*np.sin(th*46+3*vn_); ir=mix(f3(.060,.054,.044),f3(.130,.115,.088),rad*sm(.46,.22,a)); ir=mix(ir,f3(.020,.018,.016),sm(.40,.50,a)); ir=mix(ir,f3(.004,.004,.004),sm(.21,.17,a)); return mix(ir,wh,sm(.47,.53,a)),.10+0*a,0*a,0*a,1+0*a
def plates(P,N_,seed):
    """面の上に散らした種で割った板：板ごとの乱数、縁までの近さ、傾き"""
    r=np.random.default_rng(seed); s=P[r.choice(len(P),min(N_,len(P)),replace=False)]; D,I=cKDTree(s).query(P,k=2,workers=3); tl=r.normal(0,1,(len(s),3)).astype(np.float32); return r.uniform(0,1,len(s)).astype(np.float32)[I[:,0]],(D[:,1]-D[:,0]).astype(np.float32),((P-s[I[:,0]])*tl[I[:,0]]).sum(1).astype(np.float32)
def crust(p):
    """潮で固まった殻：塩の板が鱗のように重なり、割れ目に黒い湿りと錆が残る"""
    common(p); P=p.p; w=p.n; r1,e1,t1=plates(P,2600,3); r2,e2,t2=plates(P,24000,4); fine=nv(P,.030,.9,95); st=nv(P,.16,1.4,96,(1.6,.14,1.6)); l=lum(tri('leather_white','d',.12,P,w)); l=l/l.mean()
    col=mix(f3(.255,.240,.212),f3(.135,.122,.100),sm(-.9,1.3,.8*p.big+.5*p.mid+.7*st)); col=col*(.72+.42*r1+.20*r2)[:,None]*np.clip(l,.7,1.3)[:,None]; up=sm(.1,.9,w[:,1]); col=mix(col,f3(.40,.385,.355),up*sm(-.6,1.,p.fin)*.55); col=mix(col,f3(.44,.425,.395),sm(.10,.55,p.c2)*.55)
    c1=sm(.0032,.0004,e1); c2=sm(.0012,.0002,e2)*.6
    if p.cfg.get('scalp') and not p.cfg.get('net'): # 顔の幕：塩の下に、髪の筋がまだ見える
        vl=np.isin(p.name[p.part],('crust1','crust2','crust5')); hs=nv(P,.055,1.1,98,(1,.05,1)); col=mix(col,f3(.030,.026,.023),vl*np.clip(sm(-.15,1.1,hs+.5*p.cav-.5*sm(.05,.4,p.c2)),0,1)*.88)
    col=mix(col,f3(.045,.038,.029),np.clip(c1*.75+c2*.45,0,.85)); col=mix(col,f3(.155,.068,.030),sm(.6,1.7,st+.6*p.fin+.5*c1)*.50); col=mix(col,f3(.052,.056,.034),sm(.5,1.7,-p.mid+.6*st-.5*up)*.50); col=mix(col,f3(.040,.036,.029),p.cav*.55); wet=sm(.2,1.4,-p.mid+.4*p.big)
    nm=p.name[p.part]; inn=np.zeros(len(P),np.float32) # 殻の内側：割れて見えた時に空の光で青く浮かないよう、黒く湿らせる
    for k_,(A_,B_) in ({'crust':((0,0,-.01),(0,2,-.01))}|p.cfg.get('inner',{})).items():
        m_=np.char.startswith(nm.astype(str),k_)
        if m_.any(): A_,B_=np.array(A_,np.float32),np.array(B_,np.float32); e_=B_-A_; q_=P[m_]; c_=A_+np.clip((q_-A_)@e_/(e_@e_),0,1)[:,None]*e_; r_=q_-c_; r_/=np.linalg.norm(r_,axis=1,keepdims=True)+1e-6; inn[m_]=sm(-.15,-.60,(r_*w[m_]).sum(1))
    if p.cfg.get('pack'): col=mix(col,f3(.022,.020,.017),inn*.92); wet=wet*(1-inn); up=np.where(inn>.5,0,up)
    return col,.90-.30*wet*(1-up),0*fine,.0022*r1+.10*np.clip(t1,-.02,.02)+.0007*r2+.05*np.clip(t2,-.008,.008)+.00016*fine-.0009*c1,(1-.4*p.cav-.25*c1)*(1-(.75 if p.cfg.get('pack') else 0.)*inn)
MAT={n:globals()[n] for n in MATS}
for n_ in('wool','mail','quilt'): # 主人公の新しい質感は cfg の v3 で切り替える
    MAT[n_]=(lambda f,g:(lambda p:g(p) if p.cfg.get('v3') else f(p)))(globals()[n_],globals()[n_+'3'])
