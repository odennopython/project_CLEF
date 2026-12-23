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
def steel(p,bra=False):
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
    common(p); c=p.cfg; s,t=p.s+p.r[:,0]*2,p.t+p.r[:,1]*2; tint=f3(.070,.038,.021) if tint is None else tint
    d=smp('brown_leather','d',.34,s,t); d/=d.mean(0); e=smp('fabric_leather_02','d',.46,t,s,(.33,.1)); l=lum(e); l=l/l.mean(); hh=smp('brown_leather','h',.34,s,t)-.5; h2=smp('fabric_leather_02','h',.46,t,s,(.33,.1))-.5
    col=tint*(d*.5+.5)*np.clip(l,.4,2.2)[:,None]**.9*(1+.22*p.big+.12*p.fin)[:,None]; edge=sm(.06,.32,p.c2+.05*p.fin); col=mix(col,f3(.21,.135,.078),edge*.62*sm(-1.1,.8,p.fin)); cr=sm(.9,1.9,l)*.5; col=mix(col,f3(.17,.105,.062),cr*.5)
    rough=.50+.10*p.mid*.5+.10*p.gr*.4-.10*edge+.12*cr; col=mix(col,f3(.012,.009,.007),p.cav*.6); wet=p.low*c.get('wet',.6); col=col*(1-.45*wet)[:,None]; rough=rough-.18*wet
    mud=p.low*sm(-1.,2.0,p.fin+.4*p.gr+.9*p.cav+.5*p.mid)*.62; col=mix(col,f3(.066,.054,.040),mud); rough=mix(rough,.92,mud); sl=p.salt*c.get('saltk',.35)*.55; col=mix(col,f3(.30,.285,.255),sl); rough=mix(rough,.92,sl)
    return col,rough,0*rough,.0011*hh*.5+.0007*h2*.5+.00005*p.gr,1-.3*p.cav
def boot(p): return leather(p,f3(.052,.031,.019))
def sole(p): c,r,m,h,a=leather(p,f3(.045,.031,.021)); return mix(c,f3(.09,.075,.058),.4*sm(-.5,1,p.fin)),np.maximum(r,.75),m,h,a
def cloth(p,src,size,col0,fade,k=1.,fuzz=0.):
    common(p); c=p.cfg; s,t=p.s+p.r[:,0],p.t+p.r[:,1]; d=lum(smp(src,'d',size,s,t)); d=d/d.mean(); h=smp(src,'h',size,s,t); h=(h-h.mean())/(h.std()+1e-6)
    col=col0*np.clip(d,.25,2.2)[:,None]**.9*(1+.13*h)[:,None]
    w=sm(-.6,2.2,.8*p.big+.5*p.mid+.7*np.clip(p.n[:,1],0,1)+.2*p.fin); col=mix(col,fade*np.clip(d,.4,1.8)[:,None],w*.55); edge=sm(.05,.40,p.c2); col=mix(col,fade*1.25,edge*.45*sm(-.8,1,p.fin))
    col=col*(1-.20*sm(.2,1.5,-p.mid+.4*p.fin))[:,None]; col=mix(col,col*.34,p.cav*.85)
    hem=p.low; col=col*(1-.55*hem*c.get('wet',.6))[:,None]; g_=lum(col)[:,None]*f3(1.12,1.,.86); col=mix(col,g_,.18+.25*sm(-1,1.5,p.big+.4*p.mid)); mud=np.clip(hem*sm(-1.1,1.5,p.fin+.4*p.gr+.5*p.mid)*.85,0,1); col=mix(col,f3(.050,.041,.030),mud)
    sl=np.clip(p.line*1.0*sm(-1.2,.8,p.fin+.3*p.gr)+p.salt*.55,0,1)*c.get('saltk',.35)*1.35; col=mix(col,f3(.25,.232,.205),np.clip(sl,0,.7))
    rough=.93-.22*hem*c.get('wet',.6)+.03*h; return col,rough,0*rough,.00016*h*k+.00006*p.gr,1-.2*p.cav
def wool(p):
    """縮絨した毛織：細かな綾目と毛羽、擦れた所だけ粗い織りが出る"""
    c,r,m,h,a=cloth(p,'poly_wool_herringbone' if p.cfg.get('herring') else 'caban',.42,p.cfg.get('wool',f3(.185,.038,.030)),p.cfg.get('woolf',f3(.255,.092,.068)),1.); q=smp('hessian_230','h',.25,p.s+p.r[:,0],p.t+p.r[:,1]); q=(q-q.mean())/(q.std()+1e-6); k=.35+.65*sm(-.2,1.4,p.mid+.4*p.fin); return c*(1+.06*q*k)[:,None],r,m,h+.00008*q*k,a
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
def hair(p): common(p); s=nv(p.p,.03,1.,61,(1,.12,1)); return mix(f3(.035,.028,.020),f3(.10,.085,.065),sm(-.8,1.4,s)),.6+.1*s,0*s,.0002*s,1-.3*p.cav
def wood(p): return leather(p,f3(.09,.065,.04))
def eye(p): common(p); v=nv(p.p,.012,1.4,71); col=mix(f3(.16,.13,.09),f3(.045,.030,.022),sm(-.6,1.2,v)); return mix(col,f3(.012,.008,.006),p.cav*.7),.22+.08*np.abs(v),0*v,.00006*v,1-.2*p.cav
MAT={n:globals()[n] for n in MATS}
