"""6 見上げる物（形と置き場所）・7 眺めの設計・8 歩いた順。python figs2.py [fig6 fig7 fig8]"""
import math,json,sys,numpy as np,land as L,lm
from figs import *
import view as V
SI=json.load(open(L.HERE+'/sight.json'));LO=SI['見上げる物']
INFO=[('天水橋','長さ 310m・谷底から橋まで 24〜28m','西の台地の湧き水を、塩しか無い浜へ渡す','南の岩の先で、つなぎ目が二つ落ちた。水は止まらず、淵へ落ち続ける',0,(-990,1590)),
('潮見の大櫓','高さ 41m（頂は海から 74m）','潮の高さを、腕に吊った板で浜じゅうへ知らせる','南西へ傾き、鎖で引き止めてある。登っても誰もいない。板は、古澪の浮きにつながって動き続ける',.4,(-902,1471)),
('煙の背骨','高さ 34m（頂は海から 54m）','二つの釜の煙を、村の上まで持ち上げて捨てる','煤でなく塩が垂れて、白い牙が輪になって生えた。煙は片側の釜の分だけ',.4,(-960,1458)),
('塩の竪帆','高さ 44〜56m・五基','海の水を、低い溝から高い畑へ汲み上げる。竪の軸に帆が八枚。風の向きを選ばない','一基ずつ違う：全部の帆／四枚／一枚だけで回る／骨だけ／軸が折れて止まった',0,(-582,1229)),
('茨の壁','長さ 310m・高さ 32m','棘の枝を積んだ壁に塩水を伝わせ、風で濃くする','十五番目の間が焼け落ち、そこだけ人が通れる。枝は塩で石になった',0,(-485,1092)),
('船秤','高さ 79m・腕 104m','船を丸ごと吊り、積んだ塩を量って税を決めた','船が吊られたまま、腕が止まった。錘の塩が溶けた分だけ、船は毎年下がる',.35,(1000,1404)),
('溶ける白倉','一辺 116m・高さ 80m','王都へ納める塩を積み上げた山。削らずに足し続けた','雨の当たる南の面だけが溶け、幕になって垂れた。北の面は角が立ったまま',0,(-180,1560)),
('倒れ灯台','高さ 118m・頂は 27m 東へずれる','沈んだ港の灯。船を断崖のあいだへ通した','三つに折れ、折れた所を継いで建て直した跡が二つ。いまも傾きは続く',0,(760,1950)),
('崖に掛かった舟','長さ 84m・底は谷底から 30m','塩を運ぶ船だった。大潮の夜、谷の上まで上がった','二つの崖に挟まって橋になった。船腹の一枚が抜け、下から甲板の裏が見える',-.12,(-1190,1596))]
def wrap(t,f,w):
    o=[];c=''
    for ch in t:
        if f.getlength(c+ch)>w and ch not in'、。）':o.append(c);c=ch
        else:c+=ch
    return o+[c]
def fig6():
    W,Hh=2300,2230;im=Image.new('RGB',(W,Hh),(250,248,242));d=ImageDraw.Draw(im);d.rectangle([0,0,W,50],fill=(40,34,30));d.text((16,10),'6 見上げる物　白塩の原の九つ',font=font(28),fill=(255,250,240));d.text((470,18),'すべて同じ縮尺。左下の黒い点が人（1.75m）。形は寸法どおりの仮の箱で、本番の部品ではない',font=font(17),fill=(220,210,196));sc=2.15;ROWS=[[0,1,2],[3,4],[5,8],[7,6]];y=60
    HT=[236,236,250,320]
    for r,row in enumerate(ROWS):
        base=y+HT[r]-26;x=40;PW=[];
        for k in row:
            nm=INFO[k][0];az=INFO[k][4];v=next(q[1] for q in V.MESH if q[0]==nm);T=v.reshape(-1,3).astype(float);u=T[:,0]*.62-T[:,2]*.784 if nm=='天水橋' else T[:,0]*math.cos(az)-T[:,2]*math.sin(az);PW.append((u.max()-u.min())*sc)
        tw=int(min(620,(W-80-sum(PW))/len(row)-150))
        for k in row:
            nm,dim,use,br,az,_=INFO[k];v,c=next((q[1],q[2]) for q in V.MESH if q[0]==nm);T=v.reshape(-1,3,3).astype(float);ca,sa=math.cos(az),math.sin(az)
            if nm=='天水橋':u=np.r_[[0]];D0=np.array([[p[0],p[1]] for p in L.AQ]);U=T[...,0]*.62-T[...,2]*.784;Dp=T[...,0]*.784+T[...,2]*.62
            else:U=T[...,0]*ca-T[...,2]*sa;Dp=T[...,0]*sa+T[...,2]*ca
            u0,u1=U.min(),U.max();gyy=T[...,1].min() if nm!='崖に掛かった舟' else 1.;o=np.argsort(Dp.mean(1))
            for i in o:
                q=[(x+(U[i,j]-u0)*sc,base-(T[i,j,1]-gyy)*sc) for j in range(3)];col=tuple(int(min(1,max(0,a*(1.75 if nm=='溶ける白倉' else 1.25)))**.8*255) for a in c[i]);d.polygon(q,fill=col)
            w=(u1-u0)*sc;d.line([(x-10,base),(x+w+14,base)],fill=(90,76,60),width=2);d.rectangle([x-9,base-1.75*sc-1,x-6,base],fill=(10,10,10))
            if nm=='崖に掛かった舟':
                for sg in(-1,1):e=x+w/2+sg*w*.40;d.polygon([(e,base-34*sc),(e+sg*46,base-38*sc),(e+sg*60,base),(e+sg*10,base)],fill=(196,184,162))
            tx=x+w+30;yy=base-(HT[r]-50);d.text((tx,yy),nm,font=font(24),fill=(30,26,22));d.text((tx+font(24).getlength(nm)+12,yy+7),dim,font=font(15),fill=(120,60,40));yy+=34
            for lb_,t in(('使い道',use),('壊れ方',br),('見える所',f"街道と潮道の {LO[nm]['割合']*100:.0f}% から。いちばん遠くは {LO[nm]['いちばん遠い']}m 先")):
                d.text((tx,yy),lb_,font=font(15),fill=(150,40,20))
                for l in wrap(t,font(16),tw-66+80):d.text((tx+66,yy),l,font=font(16),fill=(40,34,30));yy+=21
                yy+=4
            x=tx+tw+110
        y+=HT[r]+24
    b=(-1700,860,1800,2300);s_=(W-20)/(b[2]-b[0]);xs=np.linspace(b[0],b[2],W-20);zs=np.arange(b[1],b[3],1/s_);A,B=np.meshgrid(xs,zs);g=map_coordinates(V.W2,[(B+2560)/2,(A+2560)/2],order=1);gz,gx=np.gradient(g,1/s_);sh=np.clip(1+(gx*lm.SUN[0]+gz*lm.SUN[2])*-1.0,.35,1.4)[...,None];C=np.stack([np.interp(g,[a for a,_ in RAMP],[c[k] for _,c in RAMP]) for k in range(3)],-1)*.75+60;m=Image.fromarray(np.clip(C*sh,0,255).astype('u1'));Y0=Hh-m.size[1]-14;dm=ImageDraw.Draw(m);p=lambda x,z:(10+(x-b[0])*s_,Y0+(z-b[1])*s_)
    for r in json.load(open(L.HERE+'/../../../world.json'))['roads']:dm.line([(p(*q)[0]-10,p(*q)[1]-Y0) for q in r['p']],fill=(150,84,30),width=3)
    im.paste(m,(10,Y0));d.rectangle([*p(-1150,1420),*p(-850,1750)],outline=(200,30,20),width=3)
    for i,q in enumerate(INFO):
        X_,Y_=p(*q[5]);d.ellipse([X_-8,Y_-8,X_+8,Y_+8],fill=(200,40,24),outline=(255,255,255));dy={1:-34,2:-58,0:14,8:10}.get(i,-12);dx={0:-60,8:-150,2:-60}.get(i,14);t=q[0];w=font(19).getlength(t);d.rectangle([X_+dx-4,Y_+dy-2,X_+dx+w+4,Y_+dy+23],fill=(255,252,244));d.text((X_+dx,Y_+dy),t,font=font(19),fill=(30,26,22))
    c=LO['道の一点から見える数'];t=f"赤い枠＝最初の区画。道の上の一点から見える数：中央 {c['中央']:.0f}つ、三つ以上見える所 {c['三つ以上の割合']*100:.0f}%、一つも見えない所 {c['一つも見えない割合']*100:.0f}%（40mごと。高い所だけの見通し）";d.rectangle([18,Y0+8,30+font(17).getlength(t),Y0+36],fill=(255,252,244));d.text((24,Y0+12),t,font=font(17),fill=(30,26,22));im.save(O+'6_見上げる物.png')
ST=[(60,'①誘い','岩の上に、櫓と細い煙。あそこに誰かいる'),(232,'②消える','岩の袖が二つとも隠す。行き先が無くなる'),(272,'③溜め','谷が狭まる。空は一割半。左に、橋の切れ端だけが見える（別の物）'),(316,'④開け','岩の角を出ると、28m の天水橋が頭の上を渡る。その背後から櫓が戻る'),(402,'⑤手渡し','塩門の鐘。目の高さに、浜で働く者の列'),(436,'⑥頭の上','崖の中腹に家の灯。どこから登るかは見えない'),(530,'⑦登り','登るにつれて、くぐった橋が目の高さまで降りてくる'),(592,'⑧溜め','岩の溝。空は細い一筋。壁の向こうで、水の落ちる音'),(618,'⑨開け','足もとに塩浜の全部。村では塀が隠していた。働く列が、ここからは模様に見える'),(690,'⑩遠く','櫓の足もと。帆の群れ。左に薄く、王都の山')]
CAM={60:(None,.06),232:(None,.12),272:(None,.12),316:(None,.17),402:(-2.55,.0),436:(None,.16),530:(None,.10),592:(None,.42),618:(-1.8,-.17),690:(2.25,.02)}
def at(D):
    P=np.array(L.MAINW,float);S_=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];q=lambda t:np.array([np.interp(t,S_,P[:,0]),np.interp(t,S_,P[:,1])]);a,b=q(D),q(min(D+9,S_[-1]));return a,math.atan2(b[0]-a[0],b[1]-a[1])
def fig7():
    global h
    R=SI['道'];b=(-1080,1430,-850,1912);sc=3.5;old=L.BX;xs=np.arange(b[0],b[2]+.01,.5);zs=np.arange(b[1],b[3]+.01,.5);A,B=np.meshgrid(xs,zs);g=map_coordinates(V.W2,[(B+2560)/2,(A+2560)/2],order=1);i0=int((b[0]-old[0])*2);n=int((old[3]-b[1])*2);k0=int((b[1]-old[1])*2);g[:n-8]=h[k0:k0+n-8,i0:i0+g.shape[1]];w2=np.zeros(g.shape,bool);w2[:n-8]=ins[k0:k0+n-8,i0:i0+g.shape[1]];L.BX=b
    m=Map(g,b,sc,tint=.5,water=lambda U,W,G:np.where(map_coordinates(w2.astype(float),[(W-b[1])*2,(U-b[0])*2],order=0)>.5,.45,-.55),cont=(0,5),pad=(10,60,1180,508),shade=.8);L.BX=old;m.b=b;title(m,'7 眺めの設計　曲げて、隠して、別の物を見せて、背後から主役を出す','島から来て、櫓の足もとまで。引き潮。①〜⑩は右の画と同じ所')
    m.line(L.AQ,(90,80,120,130),6);houses(m,130)
    for q in R:
        c=(40,90,150,255) if q['空']>.2 else((200,120,30,255) if q['空']>.15 else (170,30,20,255));X_=m.p(q['x'],q['z']);m.d.ellipse([X_[0]-5,X_[1]-5,X_[0]+5,X_[1]+5],fill=c)
    for x,zz,t,l in((-1070,1536,'引力A 塩門の鐘\n休む所・戻る所',(-982.5,1531)),(-1070,1612,'引力B 滝の真水\n癒しの水を満たす。\n引き潮のあいだだけ',(-990,1593)),(-1070,1450,'引力C 巻き上げ機\n鐘から上の段への近道。\n上から籠を下ろして開ける',(-972.8,1478.5)),(-912,1434,'引力D 潮見の大櫓\n原の地図。潮の板が読める',(-902,1471)),(-1070,1700,'岩の袖 二枚。\nこれが全部を隠す',(-940,1662))):m.text(x,zz,t,15,lead=l)
    I=[]
    off_={60:(-46,0),232:(18,0),272:(14,-6),316:(-46,8),402:(-44,-20),436:(0,16),530:(18,12),592:(20,-6),618:(-50,-14),690:(16,-22)}
    for D,t,cap in ST:
        p,y=at(D);X_=m.p(*p);cy,pit=CAM[D];yy=y if cy is None else cy
        for s_ in(-.62,.62):m.d.line([X_,(X_[0]+46*math.sin(yy+s_),X_[1]+46*math.cos(yy+s_))],fill=(30,26,22,200),width=2)
        dx,dy=off_[D];m.d.rectangle([X_[0]+dx-2,X_[1]+dy-13,X_[0]+dx+24,X_[1]+dy+13],fill=(40,34,30,255));m.d.text((X_[0]+dx+1,X_[1]+dy-11),t[0],font=font(22),fill=(255,244,220))
        im,dp=V.shot(*p,yy,pit=pit,wh=(576,324));I.append((im,D,t,cap,float((dp>1e8).mean())))
    x0=int(10+(b[2]-b[0])*sc)+16
    for k,(im,D,t,cap,sky) in enumerate(I):
        X_=x0+(k%2)*586;Y=60+(k//2)*372;m.im.paste(im,(X_,Y));m.d.rectangle([X_,Y+324,X_+576,Y+366],fill=(40,34,30));m.d.text((X_+8,Y+326),f'{t}　{D}m　空 {sky*100:.0f}%',font=font(16),fill=(255,214,150));m.d.text((X_+8,Y+345),cap,font=font(16),fill=(245,238,224))
    # 下：何がいつ見えるか
    Y=m.im.size[1]-318;x1=190;W=m.im.size[0]-x1-30;N=R[-1]['d']+8;X=lambda v:x1+v/N*W;names=list(k for k in R[0] if k not in('d','x','z','空','yaw','島の聖堂'));m.d.rectangle([0,Y-6,m.im.size[0],m.im.size[1]],fill=(250,248,242))
    m.d.text((14,Y),'何がいつ見えるか',font=font(18),fill=(30,26,22));m.d.text((200,Y+2),'濃い＝画面の中（正面 左右41度）　淡い＝見えるが横か後ろ　空白＝隠れている　赤い帯＝空15%以下（溜め）',font=font(15),fill=(90,80,70))
    for i,n in enumerate(names):
        yy=Y+30+i*22;m.d.text((14,yy),n,font=font(16),fill=(30,26,22));m.d.line([(x1,yy+18),(x1+W,yy+18)],fill=(210,204,190),width=1)
        for q in R:
            if q[n]:m.d.rectangle([X(q['d']),yy+3,X(q['d']+8),yy+16],fill=(150,60,30) if q[n]==2 else (226,196,170))
    yy=Y+30+len(names)*22;m.d.text((14,yy+6),'空の広さ',font=font(16),fill=(30,26,22))
    for q in R:m.d.rectangle([X(q['d']),yy+38-q['空']*70,X(q['d']+8),yy+38],fill=(190,40,30) if q['空']<=.15 else (110,150,180))
    for v in range(0,int(N),50):m.d.text((X(v)-10,yy+42),f'{v}m',font=font(14),fill=(60,60,60))
    for D,t,c in ST:m.d.line([(X(D),Y+26),(X(D),yy+40)],fill=(40,34,30,150),width=1);m.d.text((X(D)-9,Y+12),t[0],font=font(18),fill=(150,40,20))
    m.im.save(O+'7_眺めの設計.png')
def fig8():
    I=[];s,a,yw=V.path(L.MAINW,17)
    for k in range(len(s)):
        im,dp=V.shot(*a[k],yw[k],pit=.10,wh=(560,315));d=ImageDraw.Draw(im);t=f'{s[k]:.0f}m　小走りで {s[k]/4.25:.0f}秒';d.rectangle([0,0,16+font(17).getlength(t),25],fill=(40,34,30));d.text((8,3),t,font=font(17),fill=(255,240,210));I.append(im)
    V.sheet(I,5,O+'8_歩いた順.jpg')
if __name__=='__main__':
    for f in(sys.argv[1:] or ['fig6','fig7','fig8']):globals()[f]();print(f)
