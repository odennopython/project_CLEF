from p4 import *
def ghost(D):
    for p in P: q=[px(*a) for a in p['poly']]; D.line(q+[q[0]],fill=(150,130,110),width=SS)
def land():
    I=canvas(); I.paste(terrain(LAND),(ML*SS,MT*SS)); D=frame(I,'段1 土地・二案目 — 家を建てる前の岩と土','等高線 2m（太い線 10m）　黒ずみ＝崖。硬い石灰岩と軟らかい泥の層が交互に重なり、硬い層の上が棚になる'); wall_gate(D)
    for P_,c,n in((UW,(120,20,20),''),(UE,(120,20,20),''),(WE,(20,70,120),''),(EE,(20,70,120),'')): dash(D,seps(P_),c,2)
    for x,z,s in((-118,563,'三段目 86〜90m：畑と墓'),(-60,548,'張り出し 89m'),(-122,588.6,'樋の棚 82m'),(-116,594.8,'岩窟の棚 74m'),(-128,622,'二段目 62〜64m'),(-60,612,'沢の底 42〜44m'),(-10,590,'二段目・東 62〜66m'),(-10,640,'東の下り 43〜59m'),(-126,681,'岩の瘤 62m（塀より高い。物見の台）'),(-126,659.4,'古い枝沢（今は溝）'),(-30,681,'門前の台 42m')): text(D,*px(x,z),s,13,(40,20,10),'mm',(250,247,240))
    for g_ in GUL: dash(D,seps(g_),(40,110,190),2,5,5)
    for x,z in SEEP: a=px(x,z); D.ellipse([a[0]-6*SS,a[1]-6*SS,a[0]+6*SS,a[1]+6*SS],fill=(60,130,200),outline=(255,255,255),width=SS)
    y=note(D,['なぜこの形か',None,'1. 三段目から落ちた沢が、ここで石灰岩を切った。門はその沢の口に建つ。だから門の内は谷底で、両側が壁になる。',None,'2. 岩は「硬い9〜16m・軟らかい3m」の繰り返し。軟らかい層が先に崩れ、上の硬い岩が棚として残った。棚は 62・74・82・86m。大きな段の間は20〜24mで、途中の棚が一度だけ足場をくれる。',None,'3. 水は軟らかい層の上で止まって滲み出る（青い点）。だから飲み水の場所は最初から決まっていて、道はそこへ向かう。',None,'4. 東の壁は日が当たらず、棚が細い。人は西に厚く住み、東は斜面を畑と物干しに使う。',None,'5. 谷の奥は滝が削った半円の壁。水籠はその滝の跡を使って吊った。',None,'赤い破線＝三段目の縁（滝の線）','青い破線＝沢が削った壁の根。細い点線＝湧き水が削った枝沢。西の一本が「汲み段」に、東の一本が「樽転がし段」に、中の一本が「石切り段」になった',None,'直した所：今の地形は谷も段も「一枚の平らな面と、一枚の切り立った面」だけ。段と段の間は8〜22mしか無かった。棚・湧き水・沢の曲がりを足し、段の間を20m以上へ積み直した。',None,'岩の層（下から）']+[((206,196,176) if t=='硬' else (150,130,105),f'{a:g}〜{b:g}m {t}い層') for a,b,t in BEDS[::-1]])
    save(I,'1_tochi')
def water():
    I=canvas(); I.paste(terrain(H,2),(ML*SS,MT*SS)); a=Image.blend(I,Image.new('RGB',I.size,(250,247,240)),.35); I=street_layer(a); D=frame(I,'段2 水 — 潮槌が揚げた水が、上から順に使われて門の下へ抜ける','青＝満ち潮だけ流れる　緑＝いつも流れる　灰＝雨の時だけ　矢印＝流れる向き　数字＝水の底の高さ(m)'); ghost(D); wall_gate(D)
    D.ellipse([*px(-124,545),*px(-112,557)],fill=(90,150,205),outline=(30,70,120),width=2*SS); text(D,*px(-118,551),'溜め 88m',13,(255,255,255),'mm')
    CC=dict(満=(30,100,190),常=(20,140,90),雨=(130,130,130)); W_={'溝':4,'樋':6,'落':3,'暗':4}
    for k,n,q,t in WAT:
        pt=[px(x,z) for x,z,_ in q]; c=CC[t]
        if k in('落','暗'): dash(D,pt,c,W_[k])
        else: D.line(pt,fill=c,width=W_[k]*SS)
        for i in range(0,len(pt)-1,max(1,len(pt)//3)):
            a_,b_=pt[i],pt[i+1]; m=((a_[0]+b_[0])/2,(a_[1]+b_[1])/2); L=math.dist(a_,b_)
            if L>30*SS: arrow(D,(m[0]-(b_[0]-a_[0])/L*8*SS,m[1]-(b_[1]-a_[1])/L*8*SS),(m[0]+(b_[0]-a_[0])/L*8*SS,m[1]+(b_[1]-a_[1])/L*8*SS),c,3,11)
        for x,z,y in(q[0],q[-1]): text(D,px(x,z)[0]+6*SS,px(x,z)[1]-12*SS,f'{y:.1f}',10,(20,50,110),box=(250,247,240))
        m=q[len(q)//2]; text(D,px(m[0],m[1])[0]+8*SS,px(m[0],m[1])[1]+4*SS,n,10,(20,40,80),box=(250,247,240))
    for x,z,n in USE: a=px(x,z); D.rectangle([a[0]-7*SS,a[1]-7*SS,a[0]+7*SS,a[1]+7*SS],fill=(250,210,60),outline=(90,60,0),width=SS); text(D,a[0]+11*SS,a[1]-8*SS,n,13,(120,40,0),box=(255,250,225))
    for x,z,n in WELL: a=px(x,z); D.ellipse([a[0]-9*SS,a[1]-9*SS,a[0]+9*SS,a[1]+9*SS],fill=(20,60,120),outline=(255,255,255),width=2*SS); text(D,a[0]-12*SS,a[1]+10*SS,n,12,(20,40,100),'ra',(250,247,240))
    for x,z in SEEP: a=px(x,z); D.ellipse([a[0]-4*SS,a[1]-4*SS,a[0]+4*SS,a[1]+4*SS],fill=(20,140,90))
    note(D,['水の決まり',None,'満ち：潮槌が水を三段目の溜めへ押し上げる。溜めが溢れると一の落としから樋道へ、そこで東西に分かれる。',None,'西の水は使う順が町の掟。豆腐と飲み水 → 噴水 → 野菜と器 → 洗濯 → 桶の水張り → 塀の内の溝。上の口で足を洗った者は、町を追われた。',None,'東の水は籠の錘に落ち、籠を引き上げる。落ちた水が谷の大通りの真ん中を流れ、門の下から出る。満ちた谷底は足首まで（0.3m）。',None,'引き：溜めは空。残るのは湧き水が一本と、井戸が二つ。人は東の湧き水へ列を作る。だから道は東へも太い。',None,'雨と洗い水は、必ず低い方の溝へ入る。行き止まりの窪みは無い（全部の筋を高さで確かめた）。',None,'濡れる線：谷底の家は床から0.3mまで黒く、塀の内の溝は1.1mまで。井戸の水面は引きで36m、満ちで39m。'])
    save(I,'2_mizu')
def flow_check():
    bad=[]
    for k,n,q,t in WAT:
        y=[a[2] for a in q]
        if any(b>a+1e-6 for a,b in zip(y[:-1],y[1:])): bad.append((n,y))
    ends=[(n,q[-1]) for k,n,q,t in WAT]; un=[]
    for n,e in ends:
        if n=='門の下の口': continue
        if not any(m!=n and min(math.hypot(e[0]-a[0],e[1]-a[1]) for a in q)<2.2 and any(math.hypot(e[0]-a[0],e[1]-a[1])<2.2 and a[2]<=e[2]+.06 for a in q) for _,m,q,_ in WAT): un.append((n,e))
    return bad,un
# ---- 段3 道
from scipy.sparse import csr_matrix; from scipy.sparse.csgraph import dijkstra
def graph():
    g=RD[::2,::2]; h=H[::2,::2]; n=g.shape[0]; id_=np.arange(n*n).reshape(n,n); r=[];c=[];d=[]
    for dz,dx in((0,1),(1,0),(1,1),(1,-1)):
        a=(slice(0,n-dz),slice(max(0,-dx),n-max(0,dx))); b=(slice(dz,n),slice(max(0,dx),n-max(0,-dx))); L=.5*math.hypot(dz,dx); dh=np.abs(h[a]-h[b]); ok=g[a]&g[b]&(dh<L*1.2+.25); r.append(id_[a][ok]); c.append(id_[b][ok]); d.append((L*(1+3*dh/L))[ok])
    return csr_matrix((np.concatenate(d),(np.concatenate(r),np.concatenate(c))),shape=(n*n,)*2),g,n
M_,g_,n_=graph(); gi=np.argwhere(g_)
def cell(x,z): p=np.array([(z-Z0)/.5,(x-X0)/.5]); d=np.hypot(*(gi-p).T); i=d.argmin(); return gi[i][0]*n_+gi[i][1],d[i]*.5
def door(p): f=np.array(p['front']); return f.mean(0)
def routes():
    B={p['name']:p for p in P}; T=[]; homes=[p for p in P if p['row'] not in('岩倉',) and p['name'] not in('洗い屋根','樽寄せ場','共同竈')]
    pt=dict(gate=(-60,680),kago=(-60,574),tsuji=(-61,618),mizu=(-141,636),mizu2=(-141.4,611),arai=(-141,645),waki=(-14.4,560),mon=(-60,663),ue=(-20.5,600))
    pt['kama']=tuple(door(B['共同竈']))
    dn=lambda n:tuple(door(B[n]))
    for p in homes:
        d=tuple(door(p)); xw=d[0]<-62
        if d[1]>670: T.append((d,pt['mon'],3)); continue
        T+=[(d,pt['mizu'] if xw else pt['waki'],3),(d,pt['kama'] if xw else dn('味噌の家'),2),(d,pt['arai'] if xw else pt['waki'],1),(d,pt['tsuji'],2),(d,pt['gate'],1)]
    for n in('水担ぎ・兄','水担ぎ・弟','水担ぎ・叔父','水担ぎ・婆'): T+=[(dn(n),pt['mizu'],12),(pt['mizu'],pt['gate'],12),(pt['mizu'],pt['tsuji'],10)]
    T+=[(pt['gate'],pt['kago'],40),(pt['gate'],dn('荷改め所'),30),(dn('荷改め所'),dn('樽寄せ場'),16),(dn('荷改め所'),dn('桶の仕事場'),14),(dn('桶の仕事場'),dn('樽屋'),10),(pt['gate'],dn('待合宿'),18),(dn('送り支度'),pt['gate'],8),(pt['tsuji'],pt['mizu'],25),(pt['tsuji'],pt['ue'],14),(dn('樋守り'),pt['kago'],4),(dn('番屋'),(-96,661),12),(dn('門の組頭'),(-10,660),12),(pt['mizu'],(-149,612),10),(pt['tsuji'],(-1,614),24),(pt['mizu'],(-149.5,637),30),((-1,598.5),pt['waki'],8),((-149,664),pt['mon'],6)]
    W=np.zeros(n_*n_); far=[]; by={}
    for a,b,w in T: by.setdefault(cell(*a)[0],[]).append((cell(*b)[0],w))
    ks=list(by); ds,pr=dijkstra(M_,directed=False,indices=ks,return_predecessors=True)
    for i,k in enumerate(ks):
        for t,w in by[k]:
            if not np.isfinite(ds[i,t]): far.append((k,t)); continue
            j=t
            while j!=k and j>=0: W[j]+=w; j=pr[i,j]
            W[k]+=w
    return W.reshape(n_,n_),far
def roadmap():
    W,far=routes(); from scipy.ndimage import gaussian_filter
    w=gaussian_filter(W,.9); wear=np.sqrt(w/ w.max()); I=canvas(); I.paste(terrain(H,2),(ML*SS,MT*SS)); I=Image.blend(I,Image.new('RGB',I.size,(250,247,240)),.4); I=street_layer(I); a=np.asarray(I).copy(); q=a[MT*SS:MT*SS+150*S*SS,ML*SS:ML*SS+150*S*SS]; u=np.asarray(Image.fromarray(wear.astype('f4')).resize((150*S*SS,)*2,Image.BICUBIC)).clip(0,1); u=np.where(up(RD.astype(int))>.5,u,0); al=np.clip(u*1.5,0,.92)[...,None]; col=np.stack([np.interp(u,[0,.3,.6,1],[250,240,205,120]),np.interp(u,[0,.3,.6,1],[230,170,80,20]),np.interp(u,[0,.3,.6,1],[180,90,40,30])],-1); q[:]=(q*(1-al)+col*al).astype('u1'); I=Image.fromarray(a)
    D=frame(I,'段3 道 — 毎日の足が、道の幅と石の減りを決めた','赤が濃いほど、人が多く歩いた（下の仕事の表から、家ごとの行き来を数えて最短の道に足した）。濃い所は敷石が中央で最大9cmへこむ'); ghost(D); wall_gate(D); bridges(D)
    for p in P: f=door(p); c=px(*f); D.ellipse([c[0]-3*SS,c[1]-3*SS,c[0]+3*SS,c[1]+3*SS],fill=(30,60,140))
    for n,q,w_,k in R: L=length(q); c=along(q,L*.5); y=[a[2] for a in q]; text(D,*px(c[0],c[1]),f"{n} {w_:.1f}m"+(f" 段{round(abs(y[-1]-y[0])/.18)}" if k=='段' else ''),10,(20,40,90),'mm',(255,253,245))
    for n,q,y in A: c=np.array(q).mean(0); text(D,*px(*c),n,15,(20,40,90),'mm',(255,253,245))
    note(D,['道の決まり',None,'三つの用だけで、道の九割ができた。水へ行く、火へ行く（共同竈）、門へ行く。',None,'大門通り 5.2m：荷車が一台止まっても、もう一台が抜けられる幅。両側は四〜七階。奥の通りで 4.2m に絞る。荷車はここから先へ入れない。',None,'大門通りが曲がる理由：沢の流れの跡。門から籠前は一度も見通せない。角を二つ曲がって初めて、上から下がる鎖が見える。',None,'汲み坂：桶を担いだ者がすれ違える 4.2m。段の部分は両端が低く減り、真ん中の一筋だけ角が残る（上り下りで左右に分かれた）。',None,'路地 1.6〜2.6m：濡れた布と天秤棒が擦れて、壁の腰の高さが光る。',None,'近道：石切り段を降りれば、番屋の前を通らずに塀の内へ出られる。水担ぎの家だけがここに並ぶのは、そのため。',None,'青い点＝戸口。全部の戸口が道か広場に面する。'])
    save(I,'3_michi'); return W,far
if __name__=='__main__':
    land(); water(); print('流れの逆らい',flow_check()); W,far=roadmap(); print('行けない組',len(far)); print('道から遠い戸口',[(p['name'],round(cell(*door(p))[1],1)) for p in P if cell(*door(p))[1]>1.6])
