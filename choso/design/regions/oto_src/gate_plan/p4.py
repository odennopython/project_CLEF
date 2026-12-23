from draw import *
def street_layer(I):
    a=np.asarray(I).copy(); m=np.zeros((150*S*SS,150*S*SS),bool); r=up(RD.astype(int))>.5; k=np.array([{'通り':0,'路地':1,'段':2}[q[3]] for q in R]+[0]); kk=up(np.where(sq>=0,0,k[road]))
    y0,x0=MT*SS,ML*SS; sub=a[y0:y0+150*S*SS,x0:x0+150*S*SS]
    for i,c in((0,(250,246,232)),(1,(240,234,216)),(2,(232,222,200))): sub[r&(kk==i)]=c
    e=r&~(np.roll(r,2,0)&np.roll(r,-2,0)&np.roll(r,2,1)&np.roll(r,-2,1)); sub[e]=(120,100,80); return Image.fromarray(a)
if __name__=='__main__':
    I=canvas(); I.paste(terrain(H),(ML*SS,MT*SS)); I=street_layer(I); 
    yl=yards(); ul=up(yl); e=(ul!=np.roll(ul,1,0))|(ul!=np.roll(ul,1,1)); e&=(ul>=0); a=np.asarray(I).copy(); q=a[MT*SS:MT*SS+150*S*SS,ML*SS:ML*SS+150*S*SS]; w_=(ul>=0); q[w_]=(q[w_]*.7+np.array([190,200,150])*.3).astype('u1'); e=e|np.roll(e,1,0)|np.roll(e,1,1)|np.roll(e,2,0); q[e]=(110,90,60); I=Image.fromarray(a)
    D=frame(I,'段4 区割り・三案目 — 三〜七階の家、擁壁に付く階段街、隣の段へ渡る橋','色が濃いほど高い家　数字＝階数と「一階の床→天辺」の高さ(m)　赤＝表の戸口　太線＝隣と一枚を分け合う石の壁　青緑＝頭の上を渡る橋'); lots(D); wall_gate(D); newer(D)
    for q,h in WALLS: D.line([px(*a) for a in q],fill=(110,70,50) if h>1.5 else (150,120,90),width=int((4 if h>1.5 else 2)*SS))
    for n,q in GARD: D.line([px(*a) for a in q+[q[0]]],fill=(60,100,40),width=2*SS); c=np.array(q).mean(0); text(D,*px(*c),n,11,(40,90,30),'mm')
    for n,q,w,k in R:
        L=length(q)
        if k=='段':
            for s_ in np.arange(.6,L,.9): c=along(q,s_)[:2]; t=along(q,min(s_+.2,L))[:2]-along(q,max(s_-.2,0))[:2]; t/=np.hypot(*t)+1e-9; nn=np.array([-t[1],t[0]])*w/2; D.line([px(*(c-nn)),px(*(c+nn))],fill=(150,130,105),width=SS)
        c=along(q,L*.5); text(D,*px(c[0],c[1]),n,10,(20,60,120),'mm')
    for n,q,y in A: c=np.array(q).mean(0); text(D,*px(*c),n,15,(20,60,120),'mm')
    bridges(D)
    note(D,['高さの決まり',None]+[(FLC[k],f'{k}階') for k in(1,2,3,4,5,6,7)]+[None,'下の段の屋根が、上の段の庭になる。',None,'谷の家（床43m・六階）の屋上は62m。二段目の道と同じ高さで、井戸の無い家が屋上で水を受け、菜を育てた。',None,'裏小路の家（床64m・三階）の屋上は73m。その上を棚の小路が通る。棚の家（三階）の屋上は樋道とつながる。',None,'汲み坂の南の家は、道から上に四〜七階、石垣の中へ下に四〜五階。塀の内の溝から見ると高さ29〜39mの一枚の壁になる。',None,'橋（青緑）は七本。どれも別の用で架けた。']+[f'・{n}（{y:.0f}m）：{u}' for n,a,b,y,w,u in BR])
    save(I,'4_kuwari')
