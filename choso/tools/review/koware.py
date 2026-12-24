#!/usr/bin/env python3
"""画の壊れを探す：濃い紫（読めない塊の色）・真っ黒と真っ白のベタの面・市松。公開の前に必ず回す（docs/stage/実機に出る画.md §9）
使い方：python tools/review/koware.py han <撮った置き場…>   撮るのは jikki.cjs --shu 壊。一つでも在れば不合格（終わりの番号 1）。並べた画 並べた画_N.jpg も作る。★数が合格でも、並べた画は必ず目で見る
        python tools/review/koware.py miru <画…>            画だけを調べる（空の形が無いので、白いベタは参考）
        python tools/review/koware.py tameshi <画…>         わざと壊した画で、見つけられるか"""
import sys,os,json,glob
for k in ("OMP_NUM_THREADS","OPENBLAS_NUM_THREADS"): os.environ.setdefault(k,"1")
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as N
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from jikki import amime
MURA,BETA,ICHI,AMI=.01,.25,.30,5.   # 不合格になる広さ（画面の%）：紫の一続きの塊／黒・白の一続きの面／市松の一続きの面／網点（4×4 の点の模様）の合わせた広さ
rd=lambda f:np.asarray(Image.open(f).convert('RGB')).astype(np.int16)
def ookii(M,least=0):
    """一続きの塊のうち一番大きい物の広さ（画面の%）と場所（画の左上から%）"""
    l,n=N.label(M)
    if not n: return 0.,None
    a=np.bincount(l.ravel())[1:]; i=int(a.argmax()); y,x=N.center_of_mass(l==i+1); return round(100*float(a[i])/M.size,3),[round(100*x/M.shape[1]),round(100*y/M.shape[0])]
def murasaki(a):
    """赤と青がどちらも緑よりずっと強い色。霞や光が乗って薄まった物も拾うため、差と、差の割合の両方で見る"""
    r,g,b=a[...,0],a[...,1],a[...,2]; lo=np.minimum(r,b); d=lo-g; return N.binary_opening((d>32)&(d>.30*lo)&(np.abs(r-b)<.55*np.maximum(r,b)),iterations=1)
def beta(a,sky=None):
    """ベタ：5×5画素の中の明るさの幅がほとんど無い（画の最後に掛ける粒 ±1.3段は許す）、真っ黒か真っ白の面。白は空を除く。何も描かれない黒も、最後の色の調えで明るさ 8〜11 に上がるので、14 までを黒とみなす（暗がりの木目は、ならすと 9×9 の中で2段より動くので除ける。正しい画33枚では最大 0.15%、床の抜けた zip は 3.8%）"""
    y=(a*np.array([.299,.587,.114])).sum(2); fl=N.maximum_filter(y,5)-N.minimum_filter(y,5)<4.5; g=N.gaussian_filter(y,1.5); k=fl&(y<14)&(N.maximum_filter(g,9)-N.minimum_filter(g,9)<2.); s=fl&(y>245)
    if sky is not None: s&=~sky
    q=np.ones((max(3,round(a.shape[1]/155)),)*2,bool); return N.binary_opening(k,q),N.binary_opening(s,q)   # 陰の中の木目は穴だらけになるので、幅 1/155 の升が丸ごと入る面だけを数える
def ichimatsu(a):
    """市松：隣と一つおきに明暗が入れ替わる面（升目が 1〜4画素）。縦横どちらにも交互で、升目の中は平らな所だけ"""
    y=(a*np.array([.299,.587,.114])).sum(2).astype(np.float32); O=np.zeros(y.shape,bool)
    for p in(1,2,3,4):
        z=N.uniform_filter(y,p) if p>1 else y; h=lambda v,ax:np.roll(v,p,ax); c=z-.5*(h(z,0)+np.roll(z,-p,0)); e=z-.5*(h(z,1)+np.roll(z,-p,1)); g=z-.25*(np.roll(h(z,0),p,1)+np.roll(h(z,0),-p,1)+np.roll(np.roll(z,-p,0),p,1)+np.roll(np.roll(z,-p,0),-p,1))
        m=(np.abs(c)>8)&(np.abs(e)>8)&(c*e>0)&(np.abs(g)<.35*np.minimum(np.abs(c),np.abs(e))); w=8*p+1; O|=N.uniform_filter(m.astype(np.float32),w)>(.60 if p==1 else .18)
    return O
def shiraberu(a,sky=None):
    k,s=beta(a,sky); o={}; v=round(amime((a*np.array([.299,.587,.114])).sum(2).astype(np.float32),1.),2); o['網点']=v
    if 2<=v<AMI: o['注意']=f'網点 {v}%'
    if v>=AMI: o['壊れ']=[['網点',v,[0,0]]]
    for n,M,t in(('紫',murasaki(a),MURA),('黒ベタ',k,BETA),('白ベタ',s,BETA),('市松',ichimatsu(a),ICHI)):
        v,at=ookii(M); o[n]=v
        if v>=t: o.setdefault('壊れ',[]).append([n,v,at])
    return o
def han(D):
    bad=[]; n=0; ana=[]; nai=[]
    for d in D:
        L=json.load(open(d+'/壊れの記録.json')); F=[]; pf=d+'/予定.json'; Y=json.load(open(pf)) if os.path.exists(pf) else None
        if not Y: nai.append(d+'：予定の控えが無い（前の道具で撮った物。撮る時の記録で、場所がそろっているかを確かめる）')
        else: nai+=[f'{p} {t}秒' for p in Y['場所'] for t in Y['秒'] if sum(m['場面']==p and m['秒']==t for m in L)<Y['向き']]
        for m in L:
            a=rd(f"{d}/{m['画']}"); s=np.array([c=='1' for c in m['空']]).reshape(m['空の大きさ'][::-1]) if m['空'] else np.zeros((2,2),bool); sky=N.binary_dilation(np.asarray(Image.fromarray((s*255).astype(np.uint8)).resize(a.shape[1::-1],Image.BILINEAR))>60,iterations=6); o=shiraberu(a,sky); n+=1; F.append((m,o))
            if '壊れ' in o: bad.append((d,m,o)); print('壊れ',m['場面'],f"{m['秒']}秒",m['向き'],'、'.join(f'{k} {v}%（左から{p[0]}% 上から{p[1]}%）' for k,v,p in o['壊れ']),m['画'],flush=True)
        for m,o in F:
            if '注意' in o: ana.append(f"{m['場面']} {m['秒']}秒 {m['向き']}：{o['注意']} {m['画']}")
        for m in L:
            if m['向き']=='前' and m.get('穴'): ana.append(f"{m['場面']} {m['秒']}秒：{'、'.join(m['穴'][:6])}")
        for q in range(0,len(F),20):
            I=Image.new('RGB',(4*430,5*202))
            for i,(m,o) in enumerate(F[q:q+20]):
                im=Image.open(f"{d}/{m['画']}").convert('RGB').resize((426,197)); g=ImageDraw.Draw(im); g.text((4,4),f"{m['番']} {m['秒']}s",fill=(255,255,0)); 
                if '壊れ' in o: g.rectangle((0,0,425,196),outline=(255,0,0),width=4)
                I.paste(im,((i%4)*430,(i//4)*202))
            I.save(f'{d}/並べた画_{q//20}.jpg',quality=88)
    try:
        import kireme
        for d in D: print(f'\n目で見る所（切れ目・宙・遅れ。不合格にはしない） {d}'); kireme.miru(d)
    except ImportError as e: print('★切れ目・宙・遅れは調べていない：',e)
    if ana: print('\n注意（不合格にはしない）：網点に近い模様、または、貼っていない細かい段が読まれうる状態'); print('\n'.join(ana))
    if nai: print('\n撮れていない：'+'、'.join(nai))
    print(f'\n{n}枚のうち、壊れた画 {len(bad)}枚 → {"不合格：公開しない" if bad else "まだ合格と言えない（撮れていない所が在る）" if nai or not n else "壊れは見つからない（並べた画を目で見て決める）"}'); return 1 if bad or nai or not n else 0
def tameshi(F):
    for f in F:
        a=rd(f); h,w=a.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; box=(abs(yy-h*.5)<h*.05)&(abs(xx-w*.3)<w*.035); r=np.random.default_rng(1); out=[]
        def t(n,b): o=shiraberu(b); out.append(f"{n}→{'、'.join(f'{k}{v}' for k,v,_ in o.get('壊れ',[])) or '無し'}")
        t('そのまま',a); b=a.copy(); b[box]=(200,20,210); t('紫',b); b=a.copy(); b[box]=(b[box]*.45+np.array([200,20,210])*.55).astype(int); t('霞んだ紫',b); g=r.integers(-1,2,(h,w,1))
        b=a.copy(); b[box]=np.clip(g+1,0,255)[box]; t('黒',b); b=a.copy(); b[box]=np.clip(254+g,0,255)[box]; t('白',b)
        for p in(1,2,4): b=a.copy(); c=((yy//p+xx//p)%2==0)&box; b[c]=(b[c]*.4).astype(int); t(f'市松{p}',b)
        B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]); b=a.copy(); c=(B[yy%4,xx%4]<8)&(xx<w*.2); b[c]=(b[c]*.4).astype(int); t('網点',b)
        print(os.path.basename(f),' ｜ '.join(out),flush=True)
if __name__=='__main__':
    a=sys.argv
    if a[1]=='han': sys.exit(han(a[2:]))
    if a[1]=='tameshi': tameshi(a[2:])
    else:
        for f in a[2:]: print(f.split('/')[-1],shiraberu(rd(f)),flush=True)
