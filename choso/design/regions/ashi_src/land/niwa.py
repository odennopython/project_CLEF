"""niwa：この区画で、何がどこに・なぜ生えるか。full.npz（土地）→ niwa.npz（1m 格子の量と葦の区割り）＋ niwa.json（わけの付いた地図）。
草木は一本も置かない。tools/eco.py の六つの量（水W 塩S 土D 日L 風F 人H）へ足す値と、葦の齢だけを書く"""
import numpy as np,json,sys; import land as LD, outer as OU
from scipy.ndimage import gaussian_filter as gf,label,distance_transform_edt as edt
X,Z=OU.X,OU.Z; LD.x,LD.z=X,Z; L=LD.L; S=LD.S; D=.5; q=np.load('full.npz'); H=q['H'].astype(float); K=q['K']; hsh=OU.hsh; nA,nB,nC=OU.nA,OU.nB,OU.nC
gx,gz=np.gradient(H,D); sl=np.hypot(gx,gz); P=LD.P; k_=L([(-1399,1049),(-1411,1062),(-1423,1077),(-1433,1094),(-1442,1112),(-1451,1131),(-1460,1148),(-1467,1162),(-1473,1176)]); Ks,Ko=k_.s,k_.d
re=lambda l:L([tuple(p) for p in l.P],False)
RV,DK,AQ,CC,C2,BD,RL,WL=[re(getattr(LD,k)) for k in('R','DIKE','AQ','C','C2','BDL','RL','WL')]; ST=[re(l) for l in LD.STRIP]; CK=[re(l) for l in LD.CREEKL]; SM=[re(l) for l in OU.STR]; OLD=re(OU.OLD); r3=re(OU.RD['r3']); LD.x,LD.z=X,Z
SPR=[('湧き淵',-1541,990,16,1.,'台地の割れ目へ入った雨が、段丘の足もとで一度に出る。塩が一度も入らない'),('丘の泉',-1467,1014,7,.9,'耳立て岩の下の砂利を抜けて染みる。墓へ担ぐ前に、死者をここで洗った'),('田の頭の沢',-1556,864,9,.8,'鐘の丘の雪解けと雨。いまは地すべりの土で、半分しか下りない'),('東の沢の頭',-1478,838,8,.8,'同じ山の、日の当たらない側。細いが涸れない'),('馬の水場の沢',-1655,910,8,.7,'西の崖の下。獣が先に知っていた水'),('南の捨て田の沢',-1628,1258,8,.7,'南の山。段を捨てた後も、水だけは道を覚えている')]
def near(p,r): return np.exp(-np.hypot(X-p[0],Z-p[1])**2/(2*(r*.7)**2))
fresh=np.maximum.reduce([s[4]*near((s[1],s[2]),s[3]) for s in SPR]+[.85*np.exp(-np.maximum(m.r-1,0)/(5+.02*m.s)) for m in SM]+[.8*np.exp(-np.maximum(RV.r-RV.val(2),0)/9)*S(260,60,RV.s),.55*np.exp(-AQ.r/3)]); fresh*=S(-.3,.6,H+.9)
fan=(K==8)&(np.hypot(X+1490,Z-1042)<45); fresh=np.where(fan,np.maximum(fresh,.7),fresh)
tide=np.exp(-np.maximum(0,H-2.75+.3)/2.1)*(1-.75*np.clip(fresh,0,1)); seaD=np.clip(1-(-1300-X)/330,0,1); salt=np.clip(np.maximum(.30+.06*nA+.05*nB,tide*(.45+.5*seaD))*(1-.85*fresh)+.12*seaD,0,1)
wat=np.clip(.36+.5*S(4.2,1.5,H)+.55*fresh+.35*(K==3)+.25*(q['wet']>200)-.25*S(.3,1.,sl)-.18*S(8,20,H),0,1)
# 踏み跡：道、刈り手の往き来、獺の滑り、獣道
cut_c=np.array([-1512,1101]); TR=[('刈り頭の婆の往き来',[tuple(P(80.2,42)),(-1493,1100),(-1504,1099),(-1516,1101),(-1528,1099)],.45,1.,'毎日同じ足で同じ筋へ入り、同じ所で振り返る。踏み跡の終わりに、膝の窪みが一つ'),('刈り束を引いた跡',[(-1528,1096),(-1512,1097),(-1500,1101)],.8,.7,'束の尻が土を撫でた、浅い筋。真ん中だけ芽が無い'),('水番の見回り',[tuple(P(12.5,12)),(-1441,1036),(-1455,1025),(-1466,1016)],.4,.9,'桶を持つ側だけ、深い'),('水番の姉の登り',[(-1500,938),(-1508,922),(-1524,908),(-1538,888),(-1553,870)],.4,.8,'田の頭へ、一枚ずつ畦を踏んで登る。畦の角が全部丸い'),('獺の滑り',[(-1529,1000),(-1524,992)],.35,.8,'泥の岸を腹で滑った、つるつるの溝。葬られた人の近くには無い'),('獺の滑り（会い潮）',[(-1497,1176),(-1489,1181)],.35,.8,'魚の多い所だけ'),('鹿の道',[(-1640,1048),(-1622,1020),(-1600,1000),(-1583,975),(-1572,952),(-1560,930)],.3,.5,'馬の水場から田へ、人の道を避けて斜めに。曲がる所は、必ず風下'),('鷺の足跡',[(-1470,1168),(-1482,1160),(-1490,1148)],.2,.3,'引き潮の一刻だけ。次の潮で消える'),('橋直しの踏み跡',[(-1450,1004.5),(-1441,1003)],.35,1.,'板を担いで、橋まで十四歩。岩が窪んだ')]
trl=[(n_,L([tuple(map(float,p)) for p in p_]),w_,v_,t_) for n_,p_,w_,v_,t_ in TR]; LD.x,LD.z=X,Z
hum=np.where(K==1,1.,0)+np.where(K==2,.55,0); hum=np.maximum(hum,gf((K==1).astype(float),1.5)); 
for _,l,w_,v_,_t in trl: hum=np.maximum(hum,v_*S(w_*2.2,w_*.8,l.r+.12*nC))
hum=np.clip(hum,0,1)
# ---- 葦の生える所と、刈る順
nod=(K!=1)&(K!=2)&(K!=5)&(K!=6)&(K!=8)&(K!=10)&(K!=3)
reed=(H>1.5)&(H<2.72)&(sl<.55)&nod&(DK.r>1.7)&(hum<.6); oldr=(OLD.r<9.5)&(X<-1551)&(H>.55)&(H<2.9)&(sl<.7); reed|=oldr
bank=(H>1.35)&(H<=1.75)&(sl<1.2)&(K!=5)&(K!=1); reed|=bank&(gf(reed.astype(float),2)>.1)
box=(X>-1562)&(X<-1259)&(Z>958); wst=box&(X<-1476)&(Z<1172)&(Ko>38); est=(X>RV.P[:,0].min())&(X>-1412)&(Z<1130)&(RV.d<0)&box; nea=(X>-1430)&(Z<966)&(X<-1285)
pid=np.zeros(X.shape,int); idx=sum((l.d<0).astype(int) for l in ST[:12]) if ST[0].d[int((1100-830)*2),int((-1510+1760)*2)]<0 else sum((l.d>0).astype(int) for l in ST[:12])
pid=np.where(wst,1+idx,0)
def vor(cx,cz,an,base,sd):
    u=(X*np.cos(an)+Z*np.sin(an))/cx; v=(-X*np.sin(an)+Z*np.cos(an))/cz; iu,iv=np.floor(u),np.floor(v); b=np.full(X.shape,9.); o=np.zeros(X.shape)
    for a in(-1,0,1):
        for c in(-1,0,1): pu,pv=iu+a,iv+c; d=np.hypot(u-pu-.2-.6*hsh(pu,pv,sd),v-pv-.2-.6*hsh(pu,pv,sd+1)); m=d<b; b=np.where(m,d,b); o=np.where(m,np.floor(hsh(pu,pv,sd+2)*9973),o)
    return base+o
raw=np.where(est,vor(34,17,.35,20000,1),np.where(nea,vor(38,20,-.25,40000,4),np.where(oldr,60000+np.floor(OLD.s/27)*10+(OLD.d>0),np.where((pid==0)&reed,vor(30,30,0,80000,7),0))))
u_,inv=np.unique(raw,return_inverse=True); pid=np.where(pid>0,pid,np.where(raw>0,inv.reshape(raw.shape)+20,0)); pid=np.where(reed,pid,0)
# 齢 0 今年刈った／1 去年刈って伸びかけ／2 三年目、刈り頃／3 刈り手の居ない、倒れて重なる
WA={1:2,2:2,3:2,4:1,5:0,6:0,7:2,8:1,9:3,10:2,11:0,12:1,13:2}; OWN={1:'水番の姉妹',2:'竿編みの夫婦',3:'束ね手の寡婦',4:'船頭の兄弟',5:'刈り頭の婆',6:'刈り頭の婆',7:'網元の本家',8:'筵織りの姑と嫁',9:'鰻捕りの独り者',10:'浚え衆の親方',11:'次男の家',12:'産婆',13:'舟大工の爺'}
WY={5:'婆が、死んでからも毎日刈る。だから株はいつも白く新しい。沖の灯が、この切れ目から見える',6:'婆の孫三人の分。二人分まで刈ってあり、三人目の幅だけ残る',9:'独り者が死んでから、誰も刈らない。四年ぶん倒れて重なり、獺と水鶏の巣になった。生き物は、ここが一番多い',2:'道の両側を刈らずに残すのは、風よけの決まり',1:'泉に近く、塩が無い。茎が細く、筵に向く',3:'道の両側を刈らずに残すのは、風よけの決まり',11:'床が水に沈んでから、畳の代わりに毎年刈る',13:'舟の詰め物にする太い葦。三年待つ'}
age=np.full(X.shape,255); 
for a,b in WA.items(): age[pid==a]=b
o_=(pid>13); y=np.floor(hsh(pid,3,1)*100); age=np.where(o_&est,np.where(y<30,0,np.where(y<58,1,np.where(y<90,2,3))),age); age=np.where(o_&nea,np.where(y<12,0,np.where(y<30,1,np.where(y<62,2,3))),age); age=np.where(o_&~est&~nea,np.where(y<30,2,3),age); age=np.where(pid==0,255,age)
third=(pid==6)&(ST[5].r>ST[4].r)&(ST[5].r<2.9); age=np.where(third,2,age)
ht=np.select([age==0,age==1,age==2,age==3],[.24,1.65,3.05,3.5],0.)*(1+.09*nB+.05*nC)*np.where(age==0,1,np.clip(.55+.6*S(1.3,2.0,H),.5,1.1))*(1-.35*np.clip(salt-.45,0,1)*2*(age>0)); ht=np.where(pid==0,0,np.maximum(ht,0)); edge=edt(pid>0)*D; ht=ht*np.where(age>0,S(0,1.6,edge)*.35+.65,1); ht=ht*(1-.9*S(.35,.7,hum))
den=np.select([age==0,age==1,age==2,age==3],[.75,1.,.9,.62],0.)*(pid>0)*(1-S(.3,.6,hum))
WHO=[('刈り頭の婆',(pid>0)&(pid<14)|(wst&(H<3.2))),('水番の姉',(X>-1600)&(X<-1400)&(Z<968)&(H>2.)&(Z>835)),('橋直しの男',(H>12)&(X>-1500)&(X<-1360)&(Z<1030)&(Z>960)),('浚え衆の親方',(np.abs(Ko)<6.5)&(Ks>.5)|((np.hypot(X+1476,(Z-1187)*.8)<30)&(H<2.7))|(BD.r<3)),('束ね手の寡婦',(Ko<-3)&(Ko>-34)&(Ks>8)&(Ks<92)|est)]
who=np.zeros(X.shape,np.uint8)
for i,(n_,m) in enumerate(WHO): who[(who==0)&m]=i+1
if __name__=='__main__':
    e=slice(None,None,2); np.savez_compressed('niwa.npz',x0=np.float32(-1760),z0=np.float32(830),step=np.float32(1),plot=pid[e,e].astype('u2'),age=age[e,e].astype('u1'),reed_h=(np.clip(ht,0,5)*50)[e,e].astype('u1'),reed_d=(den*255)[e,e].astype('u1'),W=(wat*255)[e,e].astype('u1'),S=(salt*255)[e,e].astype('u1'),H=(hum*255)[e,e].astype('u1'),who=who[e,e])
    PL=[]
    for i in np.unique(pid[pid>0]):
        m=pid==i; a=m.sum()*.25
        if a<25: continue
        g=int(np.bincount(age[m].astype(int)).argmax()); PL.append(dict(id=int(i),x=round(float(X[m].mean()),1),z=round(float(Z[m].mean()),1),m2=int(a),age=g,h=round(float(np.median(ht[m])),2),salt=round(float(salt[m].mean()),2),**({'owner':OWN[i]} if i in OWN else {}),**({'why':WY[i]} if i in WY else {})))
    c=lambda l:[[round(float(a),1),round(float(b),1)] for a,b in l.P[::max(1,len(l.P)//14),:2]]
    fl=lambda n_,l,w,s,t:dict(id=n_,kind='flow',p=c(l),w=w,salt=s,why=t)
    J=dict(id='ashi_kuchi',v=1,note='世界座標(m)。草木は置かない。tools/eco.py の量 W水 S塩 D土 L日 F風 H人 へ重ねる値と、葦の齢だけを書く。格子は niwa.npz（1m、x0,z0 から +x,+z）。W,S,H は 0〜255＝0〜1 の置き換え値、reed_h は 50 で 1m、age は 0 今年刈った／1 去年刈った／2 三年目／3 刈り手が居ない／255 葦でない、plot は区割りの番号、who は「誰を葬ると変わるか」（buried の並びの 1 始まり）',
     springs=[dict(id=n_,x=a,z=b,r=r,W=round(.45*s,2),S=round(-.6*s,2),why=t) for n_,a,b,r,s,t in SPR],
     flows=[fl('本川',RV,'9→24','0→強',"湧き淵から海へ。向かい岩を過ぎると満ち潮が上がって来るので、岸の草がそこで入れ替わる：上は菖蒲と芹、下は塩に強い葦と厚岸草"),fl('田の頭の沢',SM[0],1,0,'段の縁ごとに小さな落ち。落ちの下だけ苔が厚い'),fl('東の沢',SM[1],1.2,0,'捨てられた段の間を抜ける。石垣の目地から羊歯'),fl('馬の水場の沢',SM[2],1.1,0,'西の野を横切り、三日月の淵へ'),fl('南の捨て田の沢',SM[3],1.1,0,'段が崩れた所で二つに割れ、湿った舌に芹が広がる'),fl('泉から汲み場への土手の溝',AQ,.6,0,'塩の無い水が、村へ入る唯一の筋。溝の両側40cmだけ、一年じゅう青い'),fl('大堀',k_,6.4,'潮','満ち引きで洗われ、杭の、引き潮の線から上だけに青海苔、満ち潮の線に藤壺'),fl('三日月の淵',OLD,14,'薄','川が曲がりを捨てた跡。泥が深く、蓮と蒲。村が一番早く芽吹く所')],
     plots=PL,cut_rule='一軒に一筋。毎年、堀に近い方から奥へ刈り、次の年は隣の筋を休ませる（三年で一巡）。刈る→株だけ25cm→翌年1.6m→三年目3m。道の両側（1〜3）は風よけに残す決まり。死んだ今も、刈り頭の婆だけがこの順を守り、他の筋は止まった年のまま',
     tracks=[dict(id=n_,p=c(l),w=w_*2,H=v_,why=t) for n_,l,w_,v_,t in trl],
     plants=[dict(k='葦',where='plots の中だけ',cond=dict(h=[1.5,2.7],S=[0,.8]),why='足もとが一日に一度濡れ、二度は沈まない高さ。塩が濃いほど低い'),dict(k='葦の芽（赤い槍）',where='age 0',cond=dict(age=0,S=[0,.45]),why='刈った株のそばから、最初に出る芽。婆の筋だけは、出た芽も刈られて無い'),dict(k='蒲・真菰',where='三日月の淵、裏堀の行き止まり',cond=dict(h=[.9,1.6],S=[0,.3]),why='流れが止まり、泥が柔らかい'),dict(k='蓮（枯れた茎と、三枚だけ若い葉）',where='三日月の淵の東の端',cond=dict(S=[0,.15]),why='塩が最初に抜けた淵。葉の向きが、水の来る方を教える'),dict(k='菖蒲・芹',where='湧き淵の岸、田の頭の沢の縁',cond=dict(W=[.75,1],S=[0,.15]),why='冷たい真水。芹の濃さで、水の量が分かる'),dict(k='苔（厚い）',where='落ちの下、番所岩の割れ目の北の壁、墓の棚の庇',cond=dict(W=[.6,1],L=[0,.4],S=[0,.3]),why='日が射さず、しぶきが届く。割れ目では、人の肩の高さだけ苔が擦れて無い'),dict(k='羊歯・雪の下',where='塔の北と東の壁の、層の継ぎ目',cond=dict(L=[0,.5],F=[0,.5]),why='石灰岩は層の間から水が染みる。だから緑は横一線に並ぶ'),dict(k='這う松と風草',where='塔の頭（25m より上）',cond=dict(F=[.6,1],D=[0,.4]),why='土が薄く、風が強い。木は全部、南東へ傾く。靄より上に出る、ただ一つの緑'),dict(k='厚岸草・浜の赤い草',where='東の葦原の崖の縁、貝の堤の裾',cond=dict(S=[.55,.9],h=[1.2,2.4]),why='塩で葦が負ける所を、赤い帯で縁取る。塩の濃さの線が、遠くから見える'),dict(k='藻と青海苔',where='杭と石積みの、引き潮から満ち潮のあいだ',cond=dict(h=[-.5,2.7]),why='潮の高さの物差し。家の杭で、いつもの潮が分かる'),dict(k='稲の野生え',where='扇の田の一番下と、段々の田の三枚',cond=dict(W=[.7,1],S=[0,.2],H=[0,.3]),why='植えた人が居なくなっても、こぼれた籾が毎年生える。列が崩れて、輪になる'),dict(k='大樹の若木',where='根守の大樹の東、根と根のあいだ',cond=dict(L=[.4,1],S=[0,.3]),why='生きている東の半分だけが実を落とす'),dict(k='畑の菜の花・大根の薹',where='屋敷の裏の上げ畑（C2 の畑だけ無い）',cond=dict(H=[.1,.5],D=[.6,1]),why='採る人が無く、花まで行った。黄色が、葬られていない家の数だけある')],
     animals=[dict(k='葦切',where='age 2 の筋。一筋に一羽',when='引き潮の朝夕',flee=9,why='背の高い葦の、水の上の茎に巣を掛ける。人が入ると黙る＝近くに誰か居ると分かる'),dict(k='鷺',where='大堀の底と会い潮の縁、七羽',when='引き潮だけ',flee=16,why='逃げ遅れた魚を待つ。満ち潮では塔の松に並ぶ（見上げると、潮の高さが分かる）'),dict(k='翡翠',where='泉の溝の杭',when='いつも',flee=7,why='真水にしか居ない小魚を採る。飛ぶ線が、そのまま真水の筋'),dict(k='岩燕',where='耳立て岩と向かい岩の庇、二百羽の輪',when='靄が晴れる時',flee=0,why='塔の間を吹き抜ける風で虫が集まる。輪の中心が、吊り橋'),dict(k='獺',where='三日月の淵、鰻捕りの筋',when='人の気配が無い時',flee=22,why='四年倒れた葦が、水の上に床を作った'),dict(k='鯔の群れ',where='大堀',when='満ち始め、潮と一緒に入る',flee=4,why='群れの先頭が、潮の先頭。堀の底に居る人へ、上がる水を先に知らせる'),dict(k='鮒・泥鰌',where='生け簀と、水の張った田',when='いつも',flee=3,why='生け簀は網元の物。田の泥鰌は、水番の姉の物'),dict(k='糸蜻蛉・蛍',where='湧き淵、葬った人の足もと',when='靄の濃い時は蛍',flee=1,why='塩が .2 を切った水でしか孵らない。灯の無い所の光は、全部これ'),dict(k='水鶏',where='age 3 の倒れた葦',when='いつも声だけ',flee=12,why='姿は見えない。戸を叩くように鳴く。産婆が、そのたび戸を開ける'),dict(k='蟹',where='東の葦原の崖、堀の壁の穴',when='引き潮',flee=3,why='人が歩くと、二歩先の穴から順に引っこむ。道の先に誰か居ると、もう引っこんでいる')],
     mist=dict(where='川・三日月の淵・段々の田の下三枚・会い潮。高さは水面から 9〜14m',star='塔の頭（耳立て66・向かい47・猪首58・沖の一つ岩52・南の屏風44・田守43・番所36）と、大樹の冠だけが出る',gap='番所岩の割れ目の中と、耳立て岩の南の棚は、岩が温かく靄が切れる'),
     buried=[dict(id=n_,who=i+1,m2=int(((who==i+1)).sum()*.25)) for i,(n_,_) in enumerate(WHO)])
    CH={'刈り頭の婆':['齢0の筋から、赤い芽が一斉に出る（最初に緑になる）','孫の筋の、残っていた三人目の幅が、風で初めて倒れて道になる','葦切が、婆の筋でも鳴き始める'],'水番の姉':['田の頭の土が抜け、上から三枚ずつ水が張って空が映る','沢の落ちの音が、村の橋まで届く','段の縁に芹、下の三枚に稲の列'],'橋直しの男':['落ちていた七枚が揃い、向かい岩の棚道へ走って渡れる','岩燕の輪が橋の下へ降りる','結び目の余りから、草の種が芽を吹く'],'浚え衆の親方':['堀の底が掘られなくなり、泥の棚に藻と小さい蟹','大堀の水が澄み、沈んだ鐘の字が読める','鯔が、会い潮より奥まで入る'],'束ね手の寡婦':['干し場の束が乾いて、金色に変わる','十把目を積んだ舟が、一艘だけ沖へ出る','東の葦原の、止まっていた筋がまた伸びる']}
    for b in J['buried']: b['changes']=CH[b['id']]
    json.dump(J,open('niwa.json','w'),ensure_ascii=False,indent=1); print('葦の区割り',len(PL),{a:int((age==a).sum()*.25) for a in range(4)},'塩の中央',np.median(salt[H>1.35]).round(2),{i+1:int((who==i+1).sum()*.25) for i in range(5)})
    from PIL import Image,ImageDraw,ImageFont; f=np.clip(.75-.4*gx-.4*gz*-1*-1,.35,1.2)[...,None]; C=np.full(X.shape+(3,),[92,88,76],float); C[K==6]=[176,170,156]; C[K==1]=[214,190,140]; C[K==2]=[170,150,118]; C[K==8]=[118,112,72]; C[H<1.35]=[52,70,84]; C[(q['wet']>210)&(K==8)]=[120,160,180]
    for a,cc in((0,(238,214,150)),(1,(150,186,84)),(2,(74,128,56)),(3,(120,96,58))): C[age==a]=cc
    g=np.clip(fresh*1.1,0,.75)[...,None]*((age==255)&(H>.2))[...,None]; C=C*(1-g)+np.array([70,190,200])*g; C=C*np.maximum(f,.5); C[(hum>.45)&(K!=1)&(K!=2)]=[240,90,60]; g=(salt>.6)&(H>1.2)&(age==255); C[g]=C[g]*.5+np.array([255,250,245])*.5
    im=Image.fromarray(np.clip(C,0,255).astype('u1')).resize((X.shape[1]*2,X.shape[0]*2),Image.LANCZOS); d=ImageDraw.Draw(im); FN=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',22); t=lambda x,z,s,c=(255,255,255):d.text(((x+1760)*4,(z-830)*4),s,font=FN,fill=c,anchor='mm',stroke_width=3,stroke_fill=(20,20,20))
    for s in SPR: t(s[1],s[2],'◎'+s[0],(150,245,255))
    for n_,l,*_ in trl: t(*l.at(l.len*.6)[0],n_,(255,190,160))
    for p in PL:
        if p['id']<14: t(p['x']-12,p['z'],f"{p['id']} {OWN[p['id']]}",(255,250,200))
    for i,s in enumerate(('■ 今年刈った（株だけ）','■ 去年刈った 1.6m','■ 三年目 3m','■ 刈り手が居ない（倒れて重なる）','■ 真水の筋','■ 踏み跡','■ 塩が濃い')): d.text((30,1500+i*30),s,font=FN,fill=[(238,214,150),(150,186,84),(110,180,80),(190,150,90),(90,220,230),(240,90,60),(255,250,245)][i],stroke_width=3,stroke_fill=(20,20,20))
    im.save('niwa.jpg',quality=86)
