"""武具・術・護符・防具・霊の下書き design/arsenal/src/*.tsv から design/arsenal/*.json を作り、検査する。ready は審査役だけが付ける（docs/17）。作り手が付けるのは state:"candidate"（形・動き・値・働きが揃った物）と "design"（まだ揃わない物）。
python tools/compile_arsenal.py [--check]"""
import json,re,sys,os,glob
H=os.path.dirname(os.path.abspath(__file__))+'/..'; S=H+'/design/arsenal/src/'; D=H+'/design/arsenal/'; G=H+'/game/assets/arsenal/'
RG=dict(shima='漂着の島',shio='白塩の原',ashi='葦の沈み森',oto='段々の王都',kuro='黒砂の炉浜',sake='大裂け目',shimo='霜鳴きの嶺'); SC={'力':'str','技':'dex','潮':'tide','鐘':'bell'}
def num(v):
    try: f=float(v); return int(f) if f==int(f) else f
    except ValueError: return v
def kv(t,first='k'):
    m=re.match(r'^([A-Za-z_]\w*)=(.*)$',t)
    if m: return m[1],num(m[2])
    m=re.match(r'^([A-Za-z_]+)(-?\d*\.?\d+)$',t)
    return (m[1],num(m[2])) if m else (first,t)
def shape(s):
    r={'parts':[]}
    for tk in s.split():
        if tk[0]=='@': k,v=kv(tk[1:]); r[k]=v; continue
        p,_,a=tk.partition(':'); d={'p':p}
        for q in filter(None,a.split(',')): k,v=kv(q,'out' if p=='blade' else 'k'); d['pw' if (p=='axe' and k=='p') else k]=v
        r['parts'].append(d)
    return r
def ops(s):
    """「@.4 ring r5 v8 st=salt:20; …」→ [{o,t,…}]"""
    r=[]
    for q in filter(None,(x.strip() for x in s.split(';'))):
        w=q.split(); t=0
        if w[0][0]=='@': t=float(w.pop(0)[1:])
        d={'o':w[0]}; 
        if t: d['t']=t
        for a in w[1:]: 
            k,v=kv(a,'v'); 
            if k=='st': n,_,x=str(v).partition(':'); v=[n,num(x or 10)]
            d[k]=v
        r.append(d)
    return r
def mods(s):
    """「atk.2?wet; roll/6> wave w2 …」→ [{k,v,if}|{on,cd,ops}]"""
    r=[]
    if s=='-': return r
    for q in filter(None,(x.strip() for x in s.split(';'))):
        if '>' in q: a,_,b=q.partition('>'); e,_,c=a.partition('/'); r.append(dict(on=e.strip(),**({'cd':num(c)} if c else {}),ops=ops(b)))
        else: a,_,c=q.partition('?'); k,v=kv(a); r.append(dict(k=k if k!='k' else v,v=v if k!='k' else 1,**({'if':c} if c else {})))
    return r
def rows(n):
    cur=None
    for l in open(S+n+'.tsv'):
        l=l.rstrip('\n')
        if not l: continue
        if l[0]=='#': cur=l[1:].strip(); continue
        yield cur,l.split('|')
# ---- 答え：この癖・技があると、今まで出来なかった何が出来るか。数字が増えるだけの物は空のまま（docs/22 §6-26） ----
TA=dict(quick='短い隙にも溜めを差し込める',salt='塩で固めて動きを止め、潮が来るまでその場に留められる',back='背に回る道筋が最短の攻めになる',ember='刺して離れ、火に任せて逃げ切れる',frost='凍らせてから砕き、隣の敵まで巻き込める',hush='鳴らすと周りの手が遅れ、囲みの中で息をつける',killhp=None,beatg='殴る拍を鐘詠に替え、歌い続ける戦い方が成り立つ',crit=None,dodge='最後の一振りの中に、相手の攻めを通り抜けさせる間がある',stam='当て続ける限り息が切れない',tideH='先に鐘で満たしてから挑む理由ができる',tideL='引き潮まで待って挑む理由ができる',gain=None,beat='拍で押せば、弱い武器でも硬い相手に勝てる',sneak='気づかれる前の一打で始めれば、戦いにせず終えられる',plus='続きが伸び、二つ目の隙まで使い切れる',even='使い慣れた基準。どの技とも喧嘩しない',splash='水たまりを選んで立てば、一振りが周りにも届く',metal='鎧と盾の正面から殴り勝てる',low='あえて傷を残して挑む賭けができる',ext='続けるほど遠くへ届き、逃げる相手に追い付ける',flip='戦いの途中で鐘を打つと、その瞬間に力が跳ねる',far=None,killecho='一人倒すたびに音が広がり、残りの足が止まる',full='傷を負わずに進む慎重さが、そのまま力になる',big=None,chainwave='締めの一振りが波になり、離れた相手まで押せる',echo='遅れて来るもう一太刀が、避けた相手を捕まえる',guardhold='溜めている間に受けられる。盾を持たずに待てる',armor='振り始めれば止まらず、相打ちで勝ちに行ける',ring='続きを振り切ると、囲みが一歩下がる',toll='小さな傷を貯めて、重い一打でまとめて取り立てられる',follow='振りながら距離が詰まり、下がる相手を逃がさない',stag=None,killstack='数の多い相手ほど、後になるほど楽になる',quake='空振りでも地面が揺れて足を止める',bellring='当てるたびに鳴り、盾の後ろの相手にも届く',run='走り込みの一打から戦いを始められる',wet='水の中を自分の土俵にできる',sand='振ると砂が立ち、目を潰して離れられる',spinx='押し続けると回り続け、囲みの中に留まれる',shieldbr='構えた相手の守りを剥がせる',bleedsaw='引く動きでもう一度裂ける。離れ際が攻めになる',rollx='前転からの一打が伸び、避けることが攻めになる',root='足を縫い止め、満ち潮や高い所へ先回りできる',pierce='一列に並ばせれば、一打で全員に届く',cover='溜めている間は矢を通さず、射手に歩いて近づける',thorn='打たれても相手が傷つく。待つことが攻めになる',riposte='受けた重さを返せる。強い相手ほど返しが重い',leech='引かずに斬り続けて傷を塞げる',reflect='矢と術を持ち主へ返せる',grudge='耐えてから一度に返す戦い方ができる',pull2='相手を手前へ動かせる。水や崖を背にして立てばよい',heart='自分の脈に合わせると、続けるほど重くなる',mana='殴って潮気を汲み、術を絶やさず戦える',multi='一度に何本も放ち、動く相手の先を塞げる',homing='物陰や頭上の相手へ、狙わずに届く',push='一突きで大きく下がらせ、水へ落とせる',punch='溜めた一打が石積みごと相手を飛ばす',fieldc='溜めると弧の中に渦が残り、二の手を打つ間ができる',stack='同じ相手に貼り付くほど重くなる',drawwave='抜いた線がそのまま飛び、届かない相手を斬れる',blood='命を払って、今すぐ終わらせる選び方ができる',soak='濡らして重くし、水の術と噛み合わせられる',sunshot='空へ射ると、少し遅れて広い所へ降る',**{'break':'踏ん張りを砕くのが早く、続きを仲間や地形に任せられる'})
OA=[('hover','水の上を渡り、岸の無い側から入れる'),('tide','鐘の無い所でも、自分の周りだけ満ち潮にできる'),('dry','鐘の無い所でも、自分の周りだけ引き潮にできる'),('reel','離れた相手を手前へ、または自分を相手の所へ運べる'),('root','足を縛り、離れるか地形を使う間を作れる'),('decoy','写しに気を取らせ、別の道を行ける'),('silent','足音を消して通り抜けられる'),('veil','姿を薄れさせ、囲みから抜けられる'),('summon','味方を立て、挟んで戦える'),('wall','矢と敵を遮り、狭い道を自分で作れる'),('trap','先に罠を置いて、呼び込んで戦える'),('link','一体を打つ傷を、並んだ全員に分けられる'),('slowall','周りの時を遅くし、間に合わない所へ間に合う'),('shield','一撃を無視して押し込める'),('parry','受けて返す読み合いができる'),('grudge','受けた傷を溜めて一度に返せる'),('pull','散った敵を一か所に集められる'),('push','囲みを押し退け、水や崖へ落とせる'),('dash','間合いを飛び越えられる'),('heal','杯を使わずに立て直せる'),('mark','印を付けて離れ、後から効かせられる'),('blind','目を潰し、背へ回れる'),('field','場所を占めて、相手に回り道をさせられる'),('orbit','近づく敵を自動で払い、手を別の事に使える'),('beam','離れたまま一列を薙げる'),('echo','同じ場所をもう一度打ち、避けた後を捕まえる'),('twin','影が同じ太刀を振り、半拍遅れて挟める'),('curse','守りを弱め、仲間や霊に任せられる'),('cleanse','身の異常を自分で払える'),('exec','弱った相手を早く送れる'),('from','頭上から落とし、盾や壁を越えられる'),('home','狙わずに物陰へ届く'),('wave','離れた列を足もとから崩せる'),('pillar','地面から突き上げ、壁の向こうへ届く'),('ring','全方位を一度に払える'),('burst','一点を重く打ち抜ける'),('arc','広い弧で並んだ敵を払える'),('bolt','離れた相手に手が届く'),('cutx','息を継がずに畳みかけられる'),('atk','命と引き換えに短い勝負を挑める'),('speed','逃げ足と追い足が変わる'),('haste','隙の短い相手にも手が届く'),('poise','打たれながら押し通せる'),('stamregen','休まず動き続けられる'),('next','次の一打にすべてを賭けられる'),('phantom','見切れない攻めを、数を決めてやり過ごせる')]
def answer_ops(o):
    s=set()
    for q in o:
        s.add(q['o']); s|={k for k in('hover','reel','root','blind','exec','home','from') if k in q}
        if q['o']=='buff': s.add(q.get('k'))
        if q.get('push'): s.add('push')
        if q.get('pull'): s.add('pull')
    return next(((k,t) for k,t in OA if k in s),(None,None))
def main():
    F=['id','name','grip','dmg','stam','poise','weight','crowd','range','rhythm','asks','strong','weak','rule']; cl={}
    for _,c in rows('classes'): d=dict(zip(F,c)); d.update({k:num(d[k]) for k in('dmg','stam','poise','weight','crowd')}); cl[d['id']]=d
    for _,c in rows('push'):
        i,l,f,h,di,w,ct,ro,snd,pit,a,b,e=c; cl[i]['push']=dict(light=num(l),finish=num(f),charge=num(h),dir=di,hold=num(w),control=ct,role=ro); cl[i]['sound']=dict(set=snd,pitch=num(pit)); cl[i]['haptic']=dict(swing=a,hit=b,after=e)
    def ev(t):
        r=[]
        for q in ([] if t=='-' else t.split()):
            h,_,at=q[1:].partition('@'); v=[float(x) for x in h.split(',')]; r.append(dict(t=float(at or 0),i=v[0],s=v[1],**({} if q[0]=='p' else dict(d=v[2]/1000,a=(v[3] if len(v)>3 else 0)/1000,r=0))))
        return r
    for l in open(D+'src/haptics.tsv'):
        if l[0]!='#' and l.strip(): i,a,b,e=l.strip().split('|'); cl[i]['haptic']['events']=dict(swing=ev(a),hit=ev(b),after=ev(e))
    old={x['id']:x for f in('weapons','skills','spells','charms','armor','spirits','classes') if os.path.exists(D+f+'.json') for x in json.load(open(D+f+'.json')).get('items',[]) if x.get('ready')}
    st=lambda i,ok: dict(ready=bool(old.get(i)),state='ready' if old.get(i) else 'candidate' if ok else 'design')
    tested=json.load(open(D+'tested.json')) if os.path.exists(D+'tested.json') else {}
    K=[]
    for _,(i,n,co,an,op,tx) in rows('skills'): o=ops(op); k,a=answer_ops(o); K.append(dict(id=i,name=n,cost=num(co),anim=an.split(','),ops=o,answer=a,answerKey=k,text=tx,**st(i,i in tested.get('skills',[]))))
    KA={k['id']:k for k in K}; W=[]
    mesh={c:json.load(open(G+c+'.json')) for c in cl if os.path.exists(G+c+'.json')}
    for f in('w1','w2','w3','w4','w5'):
        for cur,(i,n,t,sc,tr,sk,src,sh,tx) in rows(f):
            t=int(t); c=cl[cur]; k,_,v=tr.partition(':'); v=num(v); rg,_,wh=src.partition('/'); q=1+.045*(t-1); h=sum(ord(a)*(j+3) for j,a in enumerate(i)); a=(h%7-3)/100; p=c['push']
            m=mesh.get(cur,{}).get(i); an=[]
            if TA.get(k): an.append(dict(by='癖',k=k,text=TA[k]))
            if sk in KA and KA[sk]['answer'] and k!=KA[sk]['answerKey']: an.append(dict(by='技',k=KA[sk]['answerKey'],text=KA[sk]['answer']))
            pm={'push':1.8,'pull2':1.3,'punch':1.6,'follow':1.15,'quake':1.2,'ring':1.2}.get(k,1)*(1+(h%5-2)*.03)
            W.append(dict(id=i,name=n,**{'class':cur},tier=t,dmg=round(c['dmg']*q*(1+a),1),stam=round(c['stam']*(1+a*.9)*(1+.012*(t-1)),1),poise=round(c['poise']*q*(1-a*.8),1),reach=m['len'] if m else None,scale={SC[x]:round((1.0,.62,.42,.3)[j]*(.55+.09*t),2) for j,x in enumerate(sc)},trait=dict(k=k,v=v),push=dict(light=round(p['light']*pm,2),finish=round(p['finish']*pm,2),charge=round(p['charge']*pm,2),hold=round(p['hold']*q,1)),answers=an,skill=sk,region=rg,source=f'{RG[rg]}・{wh}',text=tx,shape=shape(sh),**st(i,bool(m) and i in tested.get('weapons',[]))))
    P=[]
    for sch,(i,n,t,co,ca,op,src,tx) in rows('spells'): rg,_,wh=src.partition('/'); o=ops(op); k,a=answer_ops(o); P.append(dict(id=i,name=n,school=sch,tier=int(t),cost=num(co),cast=ca,ops=o,answer=a,region=rg,source=f'{RG[rg]}・{wh}',text=tx,**st(i,i in tested.get('spells',[]))))
    CH=[]
    for _,(i,n,fx,src,tx) in rows('charms'): rg,_,wh=src.partition('/'); CH.append(dict(id=i,name=n,fx=mods(fx),region=rg,source=f'{RG[rg]}・{wh}',text=tx,**st(i,i in tested.get('charms',[]))))
    AR=[]; RS=dict(S='slash',B='blunt',P='pierce',T='tide',F='ember',C='frost',N='bell')
    for _,(i,n,w,rs,fx,lk,src,tx) in rows('armor'):
        rg,_,wh=src.partition('/'); w=int(w); z=lk.split(); L=dict(head=z[0],body=z[1],arms=z[2],legs=z[3],cloak=z[4]); L.update(dict(x.split('=',1) for x in z[5:])); base=.03+.021*w
        AR.append(dict(id=i,name=n,weight=w,defense={v:round(base*(1.35 if k in rs else .82),3) for k,v in RS.items()},poise=round(4+w*3.4),roll=round(1+max(0,w-4)*.05,2),noise=round(.2+.09*w,2),fx=mods(fx),look=L,region=rg,source=f'{RG[rg]}・{wh}',text=tx,**st(i,False)))
    SP=[]
    for _,(i,n,co,hp,dm,rl,fg,src,tx) in rows('spirits'): rg,_,wh=src.partition('/'); f=dict(kv(a) for a in fg.split()); SP.append(dict(id=i,name=n,cost=num(co),hp=num(hp),dmg=num(dm),role=rl,n=f.pop('n',1),body=f.pop('k','human'),weapon=f.pop('w',None),look=f.pop('look',None),region=rg,source=f'{RG[rg]}・{wh}',text=tx,**st(i,i in tested.get('spirits',[]))))
    CI=[dict(d,**st(i,i in mesh and i in tested.get('classes',[]))) for i,d in cl.items()]
    out=dict(classes=CI,weapons=W,skills=K,spells=P,charms=CH,armor=AR,spirits=SP)
    for k,v in out.items(): json.dump({'items':v},open(D+k+'.json','w'),ensure_ascii=False,indent=0)
    os.makedirs(G+'data',exist_ok=True)
    for k in('classes','weapons','skills','spells','charms','spirits'): json.dump({'items':[{a:b for a,b in x.items() if a not in('shape','source')} for x in out[k]]},open(G+f'data/{k}.json','w'),ensure_ascii=False,separators=(',',':'))
    # ---- 検査 ----
    bad=[]
    for k,v in out.items():
        for f in('id','name','text'):
            s=[x.get(f) for x in v if x.get(f)]; d={a for a in s if s.count(a)>1}; 
            if d: bad.append(f'{k}.{f} 重複 {d}')
    allt=[x['text'] for v in out.values() for x in v if x.get('text')]; d={a for a in allt if allt.count(a)>1}; 
    if d: bad.append(f'文の重複 {d}')
    names=[x['name'] for k in('weapons','skills','spells','charms','armor','spirits') for x in out[k]]; d={a for a in names if names.count(a)>1}
    if d: bad.append(f'種類をまたぐ名の重複 {d}')
    for w in W:
        if w['skill'] not in KA: bad.append(f"{w['id']} 技が無い {w['skill']}")
        if w['trait']['k'] not in TA: bad.append(f"{w['id']} 癖が未定義 {w['trait']['k']}")
    for c in cl:
        s=[(w['trait']['k']) for w in W if w['class']==c]; d={a for a in s if s.count(a)>1}
        if d: bad.append(f'{c} の中で癖が重なる {d}')
        q=[w for w in W if w['class']==c]
        if len({w['skill'] for w in q})<7: bad.append(f'{c} の技が偏る')
    for w in W:
        b=cl[w['class']]['dmg']; r=w['dmg']/b/(1+.045*(w['tier']-1))
        if not .96<=r<=1.04: bad.append(f"{w['id']} 段の曲線から外れる {r:.2f}")
    na=sum(bool(w['answers']) and any(a['by']=='癖' for a in w['answers']) for w in W)
    print({k:len(v) for k,v in out.items()}); print('候補',{k:sum(x['state']=='candidate' for x in v) for k,v in out.items()},'合格',{k:sum(x['ready'] for x in v) for k,v in out.items()}); print(f'武器のうち、癖が新しい答えを足す物 {na}/{len(W)}、答えの種類 {len({a["k"] for w in W for a in w["answers"]})}。増えない癖:',sorted({w['trait']['k'] for w in W if not TA.get(w['trait']['k'])}))
    print('\n'.join(['問題 '+str(len(bad))]+bad[:40])); return bool(bad)
if __name__=='__main__': sys.exit(main())
