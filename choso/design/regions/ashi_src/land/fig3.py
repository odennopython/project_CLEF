from fig0 import *; from matplotlib_free import inside
def QP(Q,u): c=np.r_[0,np.cumsum([np.hypot(q[0]-p[0],q[1]-p[1]) for p,q in zip(Q,Q[1:])])]; A=np.array(Q,float); return np.interp(u,c,A[:,0]),np.interp(u,c,A[:,1]),c[-1]
def bld(Q,m):
    o=[]; L_=QP(Q,0)[2]; t=np.linspace(0,1,m); xs,zs,_=QP(Q,t*L_)
    for q_ in BL:
        k=inside(np.array(rect(q_)),xs,zs)
        if k.any(): u=np.where(k)[0]; o.append((q_,t[u[0]]*L_,t[u[-1]]*L_))
    return o,L_
def section(fn,title,Q,vx,marks,u0=0,u1=None,px=None,notes=(),ymax=14.,ymin=-2.8,step=20,extra=None):
    m=6000; blds,Ln=bld(Q,m); u1=u1 or Ln; W=2280; kx=(W-160)/(u1-u0); ky=kx*vx; Hh=int((ymax-ymin)*ky)+250+34*len(notes); im=Image.new('RGB',(W,Hh),(250,248,242)); d=ImageDraw.Draw(im); X_=lambda u:90+(u-u0)*kx; Y_=lambda y:110+(ymax-y)*ky
    d.text((16,12),title,font=F(34),fill=(30,28,24)); u=np.linspace(u0,u1,W*1); xs,zs,_=QP(Q,u); g=hs(H,xs,zs); g0=hs(N,xs,zs)
    d.rectangle([X_(u0),Y_(HI),X_(u1),Y_(ymin)],fill=(214,230,236)); d.rectangle([X_(u0),Y_(LO),X_(u1),Y_(ymin)],fill=(120,166,190))
    for y in range(-2 if ymax<25 else 0,int(ymax)+1,2 if ymax<25 else 10): d.line([(X_(u0),Y_(y)),(X_(u1),Y_(y))],fill=(222,216,204)); d.text((X_(u0)-12,Y_(y)),str(y),font=F(18),fill=(90,84,74),anchor='rm')
    for i in range(len(u)-1): d.line([(X_(u[i]),Y_(g[i])),(X_(u[i]),Y_(ymin))],fill=(176,152,116),width=2)
    ln=lambda q,c,w: d.line([(X_(p),Y_(r)) for p,r in zip(u,q)],fill=c,width=w); 
    for i in range(0,len(u)-8,14): d.line([(X_(u[i]),Y_(g0[i])),(X_(u[i+7]),Y_(g0[i+7]))],fill=(40,110,60),width=3)
    ln(g,(70,48,26),5)
    for q_,p,r in blds:
        if r<u0 or p>u1: continue
        p,r=max(p,u0),min(r,u1); c=(150,96,66) if q_['kind']!='倉' else (120,112,80); f,e,t=q_['floor'],q_['eave'],q_['ridge']; mid=(p+r)/2; o_=.7 if r-p>4 else .4
        for v in np.arange(p+.2,r,max(1.6,(r-p)/5)): y=float(hs(H,*QP(Q,v)[:2])[0]); d.line([(X_(v),Y_(f)),(X_(v),Y_(y-1.0))],fill=(110,74,48),width=5)
        d.rectangle([X_(p),Y_(e),X_(r),Y_(f)],fill=(238,222,196),outline=c,width=4); d.line([(X_(p),Y_(f)),(X_(r),Y_(f))],fill=c,width=8); d.polygon([(X_(p-o_),Y_(e-.25)),(X_(mid),Y_(t)),(X_(r+o_),Y_(e-.25))],fill=(196,172,112),outline=c)
        s=q_['name'] if (r-p)*kx>90 else q_['id']; d.text((X_(mid),Y_((e+f)/2)),s[:max(2,int((r-p)*kx/19))],font=F(18),fill=(60,36,20),anchor='mm')
    d.line([(X_(u0),Y_(HI)),(X_(u1),Y_(HI))],fill=(40,96,150),width=3); d.text((X_(u1)-6,Y_(HI)-4),'満ち潮 2.75',font=F(18),fill=(30,80,140),anchor='rb'); d.line([(X_(u0),Y_(LO)),(X_(u1),Y_(LO))],fill=(30,70,120),width=2); d.text((X_(u1)-6,Y_(LO)-3),'引き潮 −0.55',font=F(18),fill=(20,60,110),anchor='rb')
    for v,y,t in marks:
        if not u0<=v<=u1: continue
        yg=float(hs(H,*QP(Q,v)[:2])[0]); t=t.replace('{h}',f'{yg:.1f}'); d.line([(X_(v),Y_(yg)),(X_(v),Y_(y))],fill=(150,40,30),width=2); bb=d.multiline_textbbox((X_(v),Y_(y)),t,font=F(18),anchor='md' if '\n' in t else 'mb',align='center') if '\n' not in t else d.multiline_textbbox((X_(v),Y_(y)-46),t,font=F(18),anchor='ma',align='center'); d.rectangle([bb[0]-4,bb[1]-2,bb[2]+4,bb[3]+2],fill=(255,253,246))
        d.multiline_text((X_(v),Y_(y)-(46 if '\n' in t else 0)),t,font=F(18),fill=(130,30,24),anchor='ma' if '\n' in t else 'mb',align='center')
    yb=Y_(ymin)+10
    for v in np.arange(np.ceil(u0/step)*step,u1+.01,step): d.line([(X_(v),yb-10),(X_(v),yb)],fill=(60,50,40),width=2); d.text((X_(v),yb+4),f'{v:.0f}m',font=F(18),fill=(60,50,40),anchor='ma')
    d.text((90,yb+34),f'緑の点線＝人が触る前の地面　茶の線＝いまの地面　縦は横の{vx:g}倍' if vx!=1 else '緑の点線＝人が触る前の地面　茶の線＝いまの地面　縦横同じ縮尺',font=F(20),fill=(90,84,74))
    for i,t in enumerate(notes): d.text((90,yb+72+i*34),'・'+t,font=F(21),fill=(40,36,30))
    extra and extra(d,X_,Y_)
    im.save(OUT+fn,quality=90); print(fn,im.size)
cA=QP(AL[:2],0)[2]+44; print('A の大堀',cA)
def man(d,X_,Y_,u,y,k=1.75): d.line([(X_(u),Y_(y)),(X_(u),Y_(y+k))],fill=(170,20,20),width=5)
def exB(d,X_,Y_):
    for p,q_ in((36,45),(45,38)): pass
    d.text((X_(33),Y_(27)),'吊り橋のたもと 25.5m（奥）',font=F(18),fill=(110,60,20),anchor='mm'); d.line([(X_(24),Y_(25.5)),(X_(42),Y_(25.5))],fill=(110,60,20),width=4); man(d,X_,Y_,46,11.5)
section('5_section_A.jpg','図5　断面A（屏風岩 → 葦原 → 裏堀 → 村 → 大堀 → 葦倉 → 岩の背 → 葦川）　縦横同じ縮尺。裏堀で折れる',AL,1,[(10,36,'屏風岩'),(36,14,'刈り場（葦） {h}'),(56,9,'澪筋 底{h}'),(cA-39.5,12,'裏堀 底{h}'),(cA-28,17,'上げ畑 {h}'),(cA-11.7,14,'裏の路地 {h}'),(cA,19,'大堀 底{h}'),(cA+6,24,'荷揚げ場 {h}'),(cA+26,16,'干し場の段 {h}'),(cA+38,29,'番所岩の北の肩 {h}'),(cA+70,8,'葦川 底{h}')],notes=['葦が生えるのは1.9〜2.4mの高さだけ。だから刈り場は湿地に、干し場は岩の背に、家はその間に決まる。','葦は左から右へ、持ち上げずに動く：刈り場 → 裏堀 → 入り堀 → 大堀 → 束ね場。坂を上がるのは、干す時の一度だけ。'],ymax=40,extra=lambda d,X_,Y_:man(d,X_,Y_,cA+5,3.25))
section('6_section_B.jpg','図6　断面B（葦川 → 耳立て岩 → 泉 → 田と畑 → 堀の口 → 入り江 → 畦畑）　縦横同じ縮尺',BB,1,[(6,16,'葦川 底{h}'),(30,74,'耳立て岩 頂69.9m'),(46,30,'墓の棚 {h}'),(54,20,'泉 底{h}'),(84,12,'田 {h}'),(120,16,'裏の畑 {h}'),(191,9,'大堀の口 底{h}'),(201,14,'砂の堤 {h}'),(228,9,'入り江 底{h}'),(276,14,'畦畑 {h}')],notes=['塔を落ちた雨は、水平の割れ目を伝って南の足もとへ出る。墓は泉より上だが、棚の水は東の角へ落とし、泉には入れない。','南へ行くほど塩が濃い。田（真水）→ 畑（雨水）→ 葦（潮）→ 泥（海）の順に、使い方が変わる。赤い縦線は人の背丈。'],ymax=78,extra=exB)
section('7_section_canal.jpg','図7　大堀と家の断面（B2 束ね手の寡婦の家。縦横同じ縮尺）',AM,1,[(60-39.5,5.4,'裏堀 底{h}'),(60-28,4.9,'上げ畑 {h}'),(60-11.7,9.6,'裏の路地\n{h}'),(60,9.6,'大堀 幅6.4\n底{h}'),(66,8.6,'荷揚げ場 {h}'),(81,12.6,'干し場の段\n{h}'),(90,14.0,'岩の背\n{h}')],u0=16,u1=98,notes=['引き潮：舟の人は堀の底を歩く。家の床下（奥行2.8m、高さ3m以上）が、舟の置き場で、雨宿りで、隠れ場所になる。','満ち潮：床下は、舟が荷を伏せて通れる1.35m。家の水口（図4の青）から、葦・水・死者を、直に舟へ渡す。','路地：軒と軒の間は1.1〜1.5m。空はその幅だけ見える。床下と路地と床上の三つの高さを、同じ人が一日に何度も行き来する。'],ymax=15,ymin=-1.6,step=5,extra=lambda d,X_,Y_:(man(d,X_,Y_,60.8,.25),man(d,X_,Y_,48.3,3.2),man(d,X_,Y_,67.5,3.25)))
