"""見上げる物の一覧・山の高さの写し替え・遠くからの見え方・歩いた順の眺め"""
import sys,os,json,math,numpy as np
from draw import *; from plan import _t
sys.path.insert(0,'/home/user/project_CLEF/choso/tools')
Z_=np.load('/home/user/project_CLEF/choso/build/world.npz'); h0=Z_['h'].astype('f4'); reg=Z_['reg']; M=h0.shape[0]; ST=5120/(M-1); ax=np.linspace(-2560,2560,M)
XG,ZG=np.meshgrid(ax,ax); ro=np.asarray(Image.fromarray((reg.argmax(-1)==2).astype('u1')*255).resize((M,M))).astype('f4')/255
rad=np.hypot((XG+60)/690,(ZG-150)/640); w=np.clip((1.12-rad)/.14,0,1)*ro
hc=h0.copy(); q_=(rad<1.)&(np.abs(XG+60)<640)&(ZG>-420)&(ZG<760); own_h=_t.at(XG[q_],ZG[q_]); u_=np.clip((.93-rad[q_])/.1,0,1); hc[q_]=own_h*u_+h0[q_]*(1-u_)   # 都の中は、彫り直しの前の段（都の軸に新しい岩を立てない）
LIFT=h0[int((20+2560)/ST),int((-60+2560)/ST)]>220      # 生成器がもう高くした後なら、そのまま使う
h1=(h0 if LIFT else h0*(1-w)+F(hc)*w).astype('f4')
def at(H_,x,z): 
    i=np.clip((np.asarray(z)+2560)/ST,0,M-1.01); j=np.clip((np.asarray(x)+2560)/ST,0,M-1.01); a=i.astype(int); b=j.astype(int); u=i-a; v=j-b; return (H_[a,b]*(1-v)+H_[a,b+1]*v)*(1-u)+(H_[a+1,b]*(1-v)+H_[a+1,b+1]*v)*u
TA=[('大鐘楼',-60,20,202,'潮を呼び、退かせる鐘を打つ','海側の一面だけ、下から上まで白く塩を吹く','まっすぐな一本'),
('樋の大橋',-58,564,38,'西の棚の水を東の棚へ渡す。長さ44m、二層の迫り','まん中の迫りが落ち、舟の板で樋だけつないである。満ちると、継ぎ目から一筋の滝が落ちる','横に寝た櫛'),
('首なが',-71,553,35,'水籠を吊る木の腕。反対側に錘の水桶','腕の先が谷へ 4m 下がったまま固まり、縄は三本のうち一本','首を垂れた鳥'),
('傾き樽',-157,634,46,'汲み場の広場の縁に立つ。町へ水圧をかける煉瓦の水塔。頂が樽の形','根が沈んで七度傾き、縁から水がいつも片側へ垂れて、その面だけ緑','首を曲げた壺'),
('布の煙突',-594,191,74,'染め釜の煙を抜く。輪に綱を掛け、布を傘の骨のように張って干した','上の三分の一が縦に割れ、割れ目から向こうの空が見える。綱が八本、布は二枚','割れた筒と、裾に広がる綱'),
('拍の双塔',28,330,62,'水で時を打つ対の塔。西が吸い、東が吐く','東の塔は中で樹が育って止まり、窓という窓から枝が出る。西だけが動き、拍が一つおきに欠ける','同じ二本の、片方だけ膨らむ'),
('傾いだ天秤',-316,331,58,'市の値を決める大天秤。柱58m、腕44m、皿は店ごと載る広さ','片方の皿が屋根を突き抜けて止まり、反対の皿は空中に。載ったままの露店が風で回る','T字の片側が高い'),
('さかさ塔',-132,500,52,'上へ沈むと信じた者の墓。上ほど太く、窓も扉も逆さに付く','細い根もとにひびが入り、町の者が石を積んで支え直した跡が五度分','太い方が上の漏斗'),
('潮槌の輪',572,232,66,'海が槌を持ち上げるための大輪。直径40m','羽根が四割落ち、満ちるたびに一回転に足りず、毎回同じ所で戻る','半分欠けた輪'),
('六段目の壁',-150,-190,88,'造りかけでやめた六段目の擁壁。長さ110m。何も支えていない','足場の丸太が残り、まん中に人の通れる裂け目。穴という穴に鳥が住む','空へ立てた一枚の板'),
('王妃の籠',72,-72,40,'鳥を飼った鉄の籠。中に小川と林','格子が内側から外へ曲がり、出た枝が籠の外にもう一つ籠を編んでいる','格子の丸屋根'),
('溜め割り',-166,506,50,'三段目の畑の溜めの岸に、一本だけ許された木','育ちすぎて石の岸を割り、根が 40m 先の崖まで這って樋道へ垂れる','傾いた大きな傘')]
VP=[('白塩の原の街道',-40,1060),('白塩の原の中ほど',250,1420),('門の外',-60,730),('井戸の辻',-60,618),('汲み場の広場',-141,637),('染め場の西門',-664,110),('東の潮門',663,150),('市の広場',-446,232),('刻の段の橋',88,284),('裂け目の縁',60,-560),('炉浜の入口',1100,250),('葦の森の丘',-1150,150),('供養の段の縁',-202,556),('北の墓の道',-152,-384),('頂の回廊',-30,110)]
# ---- 都の細かい地面（0.5m）に、区画の家と、ほかの街路の家と、見上げる物を箱で足す
CX,CZ,HF,GS=-60.,60.,760.,.5; n=int(2*HF/GS)+1; la=np.linspace(-HF,HF,n); LX,LZ=np.meshgrid(la+CX,la+CZ); L=at(h1,LX,LZ).astype('f4')
def stamp(x,z,hw,hl,a,top,rel=True,mx=True):
    r=math.hypot(hw,hl)+1; i0,i1=[int(np.clip((v-CZ+HF)/GS,0,n-1)) for v in(z-r,z+r)]; j0,j1=[int(np.clip((v-CX+HF)/GS,0,n-1)) for v in(x-r,x+r)]
    X=LX[i0:i1,j0:j1]-x; Z=LZ[i0:i1,j0:j1]-z; m=(np.abs(X*math.cos(a)-Z*math.sin(a))<hw)&(np.abs(X*math.sin(a)+Z*math.cos(a))<hl); s=L[i0:i1,j0:j1]; t=float(at(h1,x,z))+top if rel else top; s[m]=np.maximum(s[m],t) if mx else t
def build():
    B=json.load(open(OT+'/oto_base.json')); k=0
    for s in B['sites']:
        for b in s['build']:
            if 'house' not in b['m']: continue
            x,z=s['x']+b['x'],s['z']+b['z']
            if X0<x<X1 and Z0<z<Z1: continue
            hw={'cityhouse_a':5,'cityhouse_b':6.7,'cityhouse_c':5,'house':3.6}.get(b['m'],4)*b.get('s',1); stamp(x,z,hw,4.7*b.get('s',1),b.get('a',0),[15,18,12,21][k%4]); k+=1
    ii=((LZ-Z0)/G).astype(int); jj=((LX-X0)/G).astype(int); m=(LX>X0)&(LX<X1)&(LZ>Z0)&(LZ<Z1); TOP=H.copy()
    for i,p in enumerate(P):
        if p['row']!='岩倉': TOP[own==i]=topy(p)+(2 if p['rf']=='切' else .9 if p['fl'] else 2.6)
    for q,hh in WALLS: b,_,_=seg_d(XX,ZZ,q); TOP[b<.3]=np.maximum(TOP[b<.3],H[b<.3]+hh)
    L[m]=TOP[ii[m],jj[m]]
    for x in(-98.2,-86.3,-74.3,-45.7,-33.8): stamp(x,667.8,6,1.4,0,54.6,False)
    for x in(-65.4,-54.6): stamp(x,668.7,2.9,2.9,0,64.5,False)
    stamp(-60,668.7,5,2.9,0,63,False)
    stamp(-104,672,3.4,3.4,0,66,False); stamp(-14,674,3,3,0,60,False)
def talls():
    for t in TA:
        nme,x,z,ht=t[:4]; S=lambda dx,dz,hw,hl,tp,a=0: stamp(x+dx,z+dz,hw,hl,a,tp)
        if nme=='大鐘楼': S(0,0,21,21,70); S(0,0,13,13,162); S(0,0,8,8,183); S(0,0,3,3,202)
        elif nme=='樋の大橋': [stamp(x+a,z-a*.125,1.2,1.4,0,82.6,False) for a in(-21,-10.5,10.5,21)]
        elif nme=='首なが': S(0,0,1.3,1.3,33); S(5,3.4,5.4,.8,35,-.6)
        elif nme=='傾き樽': S(0,0,4,4,30); S(3,0,6,6,46)
        elif nme=='布の煙突': S(-1.6,0,2,3.6,74); S(2,0,1.6,3.6,52)
        elif nme=='拍の双塔': S(-10,0,3.6,3.6,62); S(11,0,4.4,4.4,40); S(12,0,7,7,58) if False else S(11,0,3.6,3.6,62)
        elif nme=='傾いだ天秤': S(0,0,1.8,1.8,58)
        elif nme=='さかさ塔': S(0,0,6,6,52)
        elif nme=='潮槌の輪': S(0,0,20,1.4,50)
        elif nme=='六段目の壁': S(-28,0,26,2.4,82); S(30,0,26,2.4,74)
        elif nme=='王妃の籠': S(0,0,13,13,30); S(0,0,8,8,40)
        elif nme=='溜め割り': S(0,0,1.8,1.8,30); S(3,1,9,8,50); S(1,0,13,6,40)
def lat(x,z): i=np.clip(((np.asarray(z)-CZ+HF)/GS),0,n-1).astype(int); j=np.clip(((np.asarray(x)-CX+HF)/GS),0,n-1).astype(int); return L[i,j]
def see(ex,ez,ey,t,local=True):
    """見える高さ(m)・頂の見上げる角・見えている部分の角"""
    x,z,ht=t[1:4]; g=float(at(h1,x,z)); 
    if t[0]=='樋の大橋': g=43.8
    d=math.hypot(x-ex,z-ez); rr=22 if t[0]=='大鐘楼' else 11 if t[0]=='傾き樽' else 9 if t[0] in('大鐘楼','樋の大橋','さかさ塔','溜め割り','王妃の籠') else 5; k=np.arange(1.,max(d-rr,1.5),.5 if d<900 else 2.); X=ex+(x-ex)*k/d; Z=ez+(z-ez)*k/d; ins=(np.abs(X-CX)<HF-1)&(np.abs(Z-CZ)<HF-1); hh=np.where(ins,lat(X,Z),at(h1,X,Z)); s=((hh-ey)/k).max(); low=ey+s*d; v=min(g+ht-low,ht); return v,math.degrees(math.atan2(g+ht-ey,d)),math.degrees(math.atan2(g+ht-ey,d))-math.degrees(math.atan2(max(low,g)-ey,d)),d
if __name__=='__main__':
    L0=L; build(); talls(); rows=[]
    for t in TA:
        g=float(at(h1,t[1],t[2])) if t[0]!='樋の大橋' else 43.8; v=[]
        for n_,x,z in VP:
            ey=float(at(h1,x,z))+1.7; a,up_,sz,d=see(x,z,ey,t)
            if a>6 and sz>.4 and d>25: v.append((n_,round(a),round(up_)))
        rows.append(dict(name=t[0],x=t[1],z=t[2],h=t[3],base=round(g),top=round(g+t[3]),use=t[4],ruin=t[5],shape=t[6],seen=v)); print(t[0],round(g),'→',round(g+t[3]),v)
    json.dump(rows,open(OUT+'/tall.json','w'),ensure_ascii=False,indent=1)
    W_,Hh=2000,1330; I=Image.new('RGB',(W_*SS,Hh*SS),(250,247,240)); D=ImageDraw.Draw(I); text(D,60*SS,14*SS,'都の姿 — 南から見た影（高さは横と同じ縮尺）',26)
    xs_=np.arange(-960,961,4.); sc=.98; zr=np.arange(-600,860,6.)
    def panel(y0,H_,hc_,title,tall,f):
        X=lambda x:(60+(x+960)*sc)*SS; Y=lambda y:(y0-y*sc)*SS; D.rectangle([X(-960),Y(490),X(960),Y(-12)],fill=(226,234,240))
        def layer(z0,z1,c): q=zr[(zr>=z0)&(zr<z1)]; v=np.array([at(H_,np.full(len(q),x),q).max() for x in xs_]); D.polygon([(X(-960),Y(-12))]+[(X(a),Y(b)) for a,b in zip(xs_,v)]+[(X(960),Y(-12))],fill=c)
        Ls=[(-600,60,(182,190,200)),(60,330,(158,166,176)),(330,560,(132,138,148)),(560,860,(104,108,116))]
        for z0,z1,c in Ls:
            layer(z0,z1,c)
            for t in tall:
                n_,x,z,ht=t[:4]
                if not z0<=z<z1: continue
                g=float(at(hc_,x,z)) if n_!='樋の大橋' else 43.8*(1 if f else 1); k=(54,46,58); L_=lambda *p:[(X(x+a),Y(g+b)) for a,b in p]; s_=ht/150
                if n_=='大鐘楼': D.polygon([(X(x+a*s_),Y(g+b*s_)) for a,b in((-17,0),(-15,52),(-10,60),(-9,120),(0,150),(9,120),(10,60),(15,52),(17,0))],fill=k)
                elif n_=='樋の大橋': D.rectangle([X(x-22),Y(g+38),X(x+22),Y(g+35)],fill=k); [D.rectangle([X(x+a-1.2),Y(g+36),X(x+a+1.2),Y(g)],fill=k) for a in(-21,-10,10,21)]
                elif n_=='首なが': D.line(L_((0,0),(1,33),(12,29)),fill=k,width=3*SS)
                elif n_=='傾き樽': D.polygon(L_((-5,0),(0,30),(-3,32),(1,46),(12,44),(11,30),(8,28),(5,0)),fill=k)
                elif n_=='布の煙突': D.polygon(L_((-4,0),(-3,74),(-.6,70),(.4,50),(1.4,62),(3,66),(4,0)),fill=k); [D.line(L_((0,56),(a,4)),fill=k,width=SS) for a in(-34,-22,22,34)]
                elif n_=='拍の双塔': D.rectangle([X(x-14),Y(g+62),X(x-7),Y(g)],fill=k); D.polygon(L_((6,0),(6,40),(2,46),(4,58),(10,64),(18,58),(20,46),(14,40),(14,0)),fill=k)
                elif n_=='傾いだ天秤': D.rectangle([X(x-2),Y(g+58),X(x+2),Y(g)],fill=k); D.line(L_((-22,66),(22,48)),fill=k,width=4*SS); D.line(L_((-22,66),(-22,44)),fill=k,width=SS); D.line(L_((22,48),(22,14)),fill=k,width=SS); D.rectangle([X(x-28),Y(g+44),X(x-16),Y(g+42)],fill=k); D.rectangle([X(x+16),Y(g+14),X(x+28),Y(g+12)],fill=k)
                elif n_=='さかさ塔': D.polygon(L_((-3,0),(-5,20),(-12,48),(-12,52),(12,52),(12,48),(5,20),(3,0)),fill=k)
                elif n_=='潮槌の輪': D.arc([X(x-20),Y(g+66),X(x+20),Y(g+26)],30,290,fill=k,width=4*SS); D.line(L_((-12,0),(0,46),(12,0)),fill=k,width=3*SS)
                elif n_=='六段目の壁': D.polygon(L_((-55,0),(-55,70),(-20,88),(-4,86),(-2,40),(3,40),(4,82),(40,76),(55,58),(55,0)),fill=k)
                elif n_=='王妃の籠': [D.arc([X(x-16*q),Y(g+40),X(x+16*q),Y(g-40)],180,360,fill=k,width=2*SS) for q in(1,.6,.2)]
                elif n_=='溜め割り': D.line(L_((0,0),(4,30)),fill=k,width=5*SS); D.ellipse([X(x-14),Y(g+50),X(x+20),Y(g+26)],fill=k)
        if f:
            for i,t in enumerate(sorted(tall,key=lambda t:t[1])):
                g=float(at(hc_,t[1],t[2])) if t[0]!='樋の大橋' else 43.8; yy=Y(g+t[3]+4); ty=Y(330+(i%4)*28) if t[0]!='大鐘楼' else Y(474); D.line([(X(t[1]),yy),(X(t[1]),ty)],fill=(150,60,50),width=SS); text(D,X(t[1]),ty,f'{t[0]} {t[3]}m',13,(120,30,20),'mb',(250,247,240))
        for y in range(0,500,100): D.line([(X(-960),Y(y)),(X(-945),Y(y))],fill=(60,60,60),width=SS); text(D,X(-965),Y(y),f'{y}',11,(60,60,60),'rm')
        text(D,X(-930),Y(470),title,17,(20,40,90)); D.line([(X(-960),Y(0)),(X(960),Y(0))],fill=(40,90,160),width=2*SS)
    panel(590,h0,h0,'いま：頂 159m・鐘楼 150m（先は 309m）',[('大鐘楼',-60,20,150)],False)
    panel(1180,h1,h1,'提案：頂 262m（1.65倍）・鐘楼 202m（先は 464m）。上へ行くほど一段を高くする',TA,True)
    text(D,60*SS,1220*SS,'色の濃い面ほど手前（南）。海（0m）から数えた高さ。左右 1920m。',13); text(D,60*SS,1246*SS,'上へ行くほど一段が高いので、門の露台から見ると、下の段の縁が上の段を隠さない（縁を見上げる角：三段目13度 → 四段目15度 → 五段目19度 → 頂20度 → 鐘楼の先32度）。',13); save(I,'8_sugata')
