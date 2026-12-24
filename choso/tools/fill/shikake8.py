#!/usr/bin/env python3
"""仕掛けの場面（白塩・葦）。一つの場面＝遠くからの誘い・起きた事・手を動かす事・見返り・次への目線（docs/29）。<地方>_shikake_ume.json を書く。
  python tools/fill/shikake8.py <design/regions の道> <basho.json> [<basho16.json>]       basho.mjs が本編の地形から探した場所を使う
・敵は増やさない：同じ土地の、混み合った場面（四人以上）から呼ぶ　・品は、品の多い場面から一つ移す（書き置きだけ、場面ごとに一つ新しい）
・仕掛けは、本編に在る種類（game/js/mech）だけ。使わずに登る・飛ぶ・戦うで抜けても良い形にする"""
import sys,os,json,glob,math,collections; import numpy as np
S=math.sin; C=math.cos; PI=math.pi
def main(D,B,B2=None):
    B=json.load(open(B)); J={os.path.basename(f):json.load(open(f)) for f in sorted(glob.glob(D+'/*_ume.json')) if '_shikake_' not in f}; out={'shio':[],'ashi':[]}; log=[]
    pin=lambda s:(lambda t:t[:1]=='k' and t[1:].isdigit())(s['id'].rsplit('_',1)[-1]); SI=lambda r:[s for f,j in J.items() if f.startswith(r+'_') and '_michi_' not in f for s in j['sites'] if not pin(s)]
    P=np.array([(s['x']+e['x'],s['z']+e['z']) for j in J.values() for s in j['sites'] for e in s.get('foes') or []])
    def hito(r,k,X_,Z_,**o):      # 混んだ場面から一人呼ぶ
        c=[(int((np.hypot(P[:,0]-s['x'],P[:,1]-s['z'])<75).sum()),-math.hypot(s['x']-X_,s['z']-Z_),i,e,s) for s in SI(r) for i,e in enumerate(s.get('foes') or []) if e['k']==k and len(s['foes'])>=3 and not e.get('kaname') and not any(q in e for q in('y','perch','tide','name','who','named','room','path')) and not (isinstance(e.get('job'),dict) and e['job']['k'] in('march','haul')) and not any(q.get('kaname') for q in s['foes'])]
        n,_,i,e,s=max(c,key=lambda t:(t[0],t[1])); s['foes'].remove(e); log.append(f'{k}←{s["id"]}(周り{n}人)'); return dict(k=k,**o)
    def shina(r,X_,Z_,kind='weapon'):      # すぐ近く（45m以内）に別の品がある物から
        A=np.array([(s['x']+i['x'],s['z']+i['z']) for j in J.values() for s in j['sites'] for i in s.get('items') or []]); c=[(math.hypot(s['x']-X_,s['z']-Z_),s['id'],i,s) for s in SI(r) for i in s.get('items') or [] if i['kind'] in(kind,'weapon' if kind=='charm' else 'charm') and (np.hypot(A[:,0]-s['x']-i['x'],A[:,1]-s['z']-i['z'])<45).sum()>1]
        _,_,i,s=min(c,key=lambda t:(t[2]['kind']!=kind and 300)+t[0]); s['items'].remove(i); log.append(f"{i['name']}←{s['id']}"); return {k:v for k,v in i.items() if k not in('x','z','y')}
    def ba(key,x,z): return next(o for o in B[key] if o['x']==x and o['z']==z)
    def put(r,id,sc,o,x,z,rr,build,foes,items,mech,life=(),lights=(),nushi=(),gates=()): out[r].append(dict(gates=list(gates),id=id,kind='fill',sc=sc,x=x,z=z,r=rr,level=o['lv'],build=build,foes=foes,items=items,mech=mech,life=list(life),lights=list(lights),nushi=list(nushi)))
    b=lambda m,x,z,a=0.,s=1.,**k:dict(m=m,x=round(x,2),z=round(z,2),a=round(a%(2*PI),3),s=s,**k); it=lambda q,x,z:dict(q,x=round(x,2),z=round(z,2)); lore=lambda id,n,t,x,z:dict(id=id,kind='lore',name=n,x=round(x,2),z=round(z,2),text=t)
    # ---- 白塩3　塩車の坂
    o=ba('S3',110,1956); p=o['P']; x,z=o['x'],o['z']; e=p[-1]; q=lambda t:(t[0]-x,t[2]-z); d0=math.atan2(p[3][0]-x,p[3][2]-z); de=math.atan2(e[0]-p[-4][0],e[2]-p[-4][2]); L=lambda a,d,o_=(0,0):(o_[0]+S(a)*d,o_[1]+C(a)*d); ex,ez=q(e); path=[[round(v,2) for v in q(t)] for t in p[::4]]+[[round(ex,2),round(ez,2)]]
    bk=L(d0+PI,3.2); lv=L(d0+PI/2,2.2); m1=L(de+PI/2,3.6,(ex,ez)); m2=L(de-PI/2,3.6,(ex,ez)); pu=lambda back:(lambda i,t:(path[i][0]*(1-t)+path[i-1][0]*t,path[i][1]*(1-t)+path[i-1][1]*t))(*next((i,back/d if d else 0) if back<=d else (i-1,min(1.,(back-d)/max(.1,math.hypot(path[i-1][0]-path[i-2][0],path[i-1][1]-path[i-2][1])))) for i in(len(path)-1,) for d in(math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]),))); f1=pu(1.4); f2=pu(3.9); f3=pu(6.2); g=L(de,3.4,(ex,ez))
    put('shio','shikake_shio_kuruma','塩車の坂',o,x,z,40,[b('wind_mark',*bk,d0,1.25),b('sack_stack',*L(d0+PI/2,2.4,bk),d0),b('sack_salt_torn',*L(d0-PI/2,2.6),1.3),b('wedge',*L(d0,1.7,L(d0+PI/2,.9)),d0),b('salt_rakes',*L(d0-PI/2,3.2,bk),d0+.4),b('barricade',*m1,de+.25,1.),b('barricade',*m2,de-.2,1.),b('campfire',*g,0),b('stool_pair',*L(de+PI/2,1.9,g),de),b('sack_stack',*L(de-PI/2,5.4,(ex,ez)),de)],
        [hito('shio','axe',x,z,x=round(f1[0],2),z=round(f1[1],2),a=round((de+PI)%(2*PI),2),role='坂の下の関。塩を担いで来る者から、担ぎ賃と同じだけ取る'),hito('shio','spear',x,z,x=round(f2[0],2),z=round(f2[1],2),a=round((de+PI+.3)%(2*PI),2),role='関の列の二番目。坂の上の車を、もう誰も見ていない'),hito('shio','resident',x,z,x=round(f3[0],2),z=round(f3[1],2),a=round((de+.2)%(2*PI),2),role='荷の数を付ける番。背を坂へ向けている')],
        [it(shina('shio',x,z),*L(de+PI/2,1.4,L(de,1.6,(ex,ez)))),lore('shikake_shio_kuruma_l','車止めの札','「車止めを抜くな。下に人が居る」　下に、の所だけ削って直してある',*L(d0+PI/2,3.4))],
        [dict(type='pour',id='shikake_shio_kuruma_m1',x=0,z=0,p=path,payload='cart',lever=[round(v,2) for v in lv],sec=1.5,shots=1)],[dict(k='smoke',x=round(g[0],2),z=round(g[1],2),h=9,s=.95)],nushi=['wind_mark','barricade'])
    # ---- 白塩4　塩に座った船：潮で浮いて、岩の棚の横へ着く
    o=ba('S4',-970,1596); x,z=o['x'],o['z']; a=math.atan2(o['A'][0]-x,o['A'][1]-z)+PI/2; r1=L(a+PI/2,0); rk=L(a-PI/2+PI,-6.4)      # 船は a の向き。岩は道と反対の側
    away=math.atan2(o['A'][0]-x,o['A'][1]-z)+PI; rk=L(away,6.6); lo=L(away+PI,3.2,L(a,1.5)); hi=L(away,1.5)
    put('shio','shikake_shio_fune','塩に座った船',o,x,z,16,[b('cliff_a',*rk,a+PI/2+PI/2,.92,sink=.35),b('mast_fallen',*L(a,5.2,lo),a+.5,1.),b('salt_cones',*L(a+PI,4.6,lo),.6),b('rope_coil',*L(away+PI,2.6,lo),0),b('wind_mark_b',*L(a+PI,6.,rk),a,1.3)],
        [hito('shio','resident',x,z,x=round(L(a,7.,lo)[0],2),z=round(L(a,7.,lo)[1],2),a=round((away+PI)%(2*PI),2),role='舳先の鐘の番。鳴らしてはいけない訳を、忘れている')],
        [it(shina('shio',x,z,'charm'),3.4,.1),lore('shikake_shio_fune_l','船長の最後の帳面','「水はまた来る。来たら棚へ寄せろ。棚に置いた物は、まだ誰にも見つかっていない」',*L(away+PI,4.4,lo))],
        [dict(type='float',id='shikake_shio_fune_m1',x=0,z=0,a=round(a%(2*PI),3),m='hulk',s=1.35,low=[round(v,2) for v in lo],high=[round(v,2) for v in hi]),dict(type='chime',id='shikake_shio_fune_m2',x=round(L(a,5.4,L(away+PI,2.2,lo))[0],2),z=round(L(a,5.4,L(away+PI,2.2,lo))[1],2),a=round(a%(2*PI),3))],[dict(k='gull',x=round(rk[0],2),z=round(rk[1],2),n=6,fly=1,R=9,up=9)],nushi=['cliff_a'])
    # ---- 白塩7　塩湯の息：噴き上がりに乗って、塩の台の上へ
    o=ba('S7',362,1182); x,z,a,dd,h=o['x'],o['z'],o['a'],o['dd'],o['h']; tp=L(a,dd+2.4)
    put('shio','shikake_shio_iki','塩湯の息',o,x,z,14,[b('salt_cones',*L(a+1.9,3.2),.4,1.1),b('salt_cones',*L(a-1.7,3.4),2.4,.9),b('salt_crust',*L(a+PI,2.8),1.),b('bones',*L(a+2.6,3.8),.9),b('clothes_small',*L(a+2.9,3.2),.2),b('wind_mark',*L(a+.5,2.2,tp),a,1.2),b('offering_grave',*L(a-.6,1.4,tp),a+PI)],
        [hito('shio','resident',x,z,x=round(L(a-1.1,5.2)[0],2),z=round(L(a-1.1,5.2)[1],2),a=round((a+PI)%(2*PI),2),role='湯の縁に服を干している。数を数えながら、一度も乗らない')],
        [it(shina('shio',x,z,'weapon'),*tp),lore('shikake_shio_iki_l','数え歌','「三つ鳴ったら縁に立て。六つまで待つ者は、煮える」',*L(a+PI,3.9))],
        [dict(type='vent',id='shikake_shio_iki_m1',x=0,z=0,r=1.7,dir=[round(S(a),3),round(C(a),3)],push=round((dd+1.4)/(math.sqrt(2*(h+2.4)/20)+math.sqrt(2*2.2/20)),2),up=round(h+2.4,1),period=6,phase=0,dur=1.4,warn=1.3,on='both')],[dict(k='steam',x=0,z=0,s=1.4)],nushi=['wind_mark','salt_cones'])
    # ---- 白塩12　歩く塩の丘：頂に乗って潮を動かすと、丘ごと崖の棚まで運ばれる
    o=ba('S12',1271,1713); x,z,a=o['x'],o['z'],o['a']; g=o['to']; hi=L(a,g[4]+7-1.6); top=L(a,g[4]+9.); bell=L(a+PI/2,9.5)
    put('shio','shikake_shio_oka','歩く塩の丘',o,x,z,34,[b('wind_mark_c',*L(a+PI/2,2.2,top),a,1.3),b('trunk',*L(a,1.2,top),a+PI),b('hata_bashira',*L(a+PI,3.,bell),a,1.),b('shoe_one',*L(a+PI,2.2,bell),.4),b('salt_rakes',*L(a+PI/2,2.6,bell),a)],
        [hito('shio','spear',x,z,x=round(L(a-PI/2,3.,top)[0],2),z=round(L(a-PI/2,3.,top)[1],2),a=round((a+PI)%(2*PI),2),role='崖の棚の番。下から来る者しか見ていない'),hito('shio','resident',x,z,x=round(L(a+PI,4.2,bell)[0],2),z=round(L(a+PI,4.2,bell)[1],2),a=round((a+.6)%(2*PI),2),role='丘が動いた跡を、熊手で消している')],
        [it(shina('shio',x,z,'charm'),*L(a,2.4,top)),lore('shikake_shio_oka_l','杭の刻み','杭に、丘の居た日が刻んである。引いた日はこちら、満ちた日は崖。例外は無い',*L(a+PI,1.6,bell))],
        [dict(type='dune',id='shikake_shio_oka_m1',x=0,z=0,a=round((a-PI/2)%(2*PI),3),w=6.2,l=7.,low=[0,0],high=[round(v,2) for v in hi],mat='salt'),dict(type='chime',id='shikake_shio_oka_m2',x=round(bell[0],2),z=round(bell[1],2),a=round(a%(2*PI),3))],nushi=['wind_mark_c','hata_bashira'])
    # ---- 葦1　沈んだ舟：潮で浮いて、水路の真ん中の木へ渡す
    o=ba('A1',-1321,660); x,z,a=o['x'],o['z'],o['a']; side=L(a+PI,o['v'][0]-4.); bk=L(a+PI,o['v'][0]+1.5); isl=(0.,0.)
    put('ashi','shikake_ashi_fune','沈んだ舟',o,x,z,18,[b('tree_c',*L(a,1.9),a+.6,1.,sink=.25),b('lantern_string',*L(a+PI/2,2.5,bk),a),b('net_rack',*L(a-PI/2,4.5,bk),a+.3),b('creels',*L(a-PI/2,2.6,bk),1.),b('kiwa_kui_a_ashi',*L(a+PI/2,1.6,side),a)],
        [hito('ashi','resident',x,z,x=round(L(a-PI/2,3.2,L(a+PI,1.5,bk))[0],2),z=round(L(a-PI/2,3.2,L(a+PI,1.5,bk))[1],2),a=round(a%(2*PI),2),role='舟の持ち主。舟が沈んだ事を、水のせいにしている'),hito('ashi','spear',x,z,x=round(L(a,o['u'][0]+2.)[0],2),z=round(L(a,o['u'][0]+2.)[1],2),a=round((a+PI)%(2*PI),2),role='向こう岸の見張り')],
        [it(shina('ashi',x,z,'weapon'),*L(a,1.9)),lore('shikake_ashi_fune_l','渡し守の約束','「水の低い間は、わしが渡す。高い間は、舟が勝手に渡す」',*L(a+PI/2,1.4,bk))],
        [dict(type='float',id='shikake_ashi_fune_m1',x=0,z=0,a=round((a)%(2*PI),3),m='hulk',s=1.1,low=[round(v,2) for v in side],high=[round(v,2) for v in L(a+PI,3.2)]),dict(type='chime',id='shikake_ashi_fune_m2',x=round(L(a-PI/2,1.4,bk)[0],2),z=round(L(a-PI/2,1.4,bk)[1],2),a=round(a%(2*PI),3))],[dict(k='firefly',x=0,z=0)],nushi=['tree_c'])
    # ---- 葦5　唸る綱：綱を斬ると、同じ綱の先の物が動く
    o=ba('A5',-1654,957); x,z=o['x'],o['z']; a=math.atan2(o['A'][0]-x,o['A'][1]-z); t=a+PI/2; ori=L(t+PI,13.2); mon=L(t,2.1,ori)      # 網の檻：中の品は見えるが、戸は外から開かない。戸の綱を斬るか、網を登って中へ入る
    put('ashi','shikake_ashi_tsuna','唸る綱',o,x,z,15,[b('rope_reel',*L(t,8.2),a,1.1),b('rope_ring',*L(a,3.4,L(t+PI,8.2)),a),b('net_wall',*L(t+PI,2.1,ori),t),b('net_wall',*L(a,2.1,ori),t+PI/2),b('net_wall',*L(a+PI,2.1,ori),t+PI/2),b('stool_pair',*L(t+PI,1.1,ori),t),b('straw_rope_big',*L(a+PI,9.5),t,1.),b('crates',*L(a+PI,7.2,L(t,2.)),.5),b('stool_pair',*L(a+PI,5.8),a)],
        [hito('ashi','axe',x,z,x=0,z=0,a=round((a+PI)%(2*PI),2),role='吊った荷の真下で、綱の唸りを子守歌にしている'),hito('ashi','resident',x,z,x=0,z=1.5,a=round((a+PI-.5)%(2*PI),2),role='綱の張り具合を、指で弾いて確かめる番'),hito('ashi','spear',x,z,x=round(L(a+PI,8.)[0],2),z=round(L(a+PI,8.)[1],2),a=round(a%(2*PI),2),role='綱の列の奥の番')],
        [it(shina('ashi',x,z,'charm'),*ori),lore('shikake_ashi_tsuna_l','綱張りの覚え','「低く唸るのは、重い物を持つ綱。斬るなら、下に誰も居ない時に」　最後の行に、違う字で「居る時に」',*L(a,8.6))],
        [dict(type='rope',id='shikake_ashi_tsuna_m1',x=0,z=0,a=round(a%(2*PI),3),rect=[5.6,7.6])],nushi=['rope_reel','straw_rope_big'],gates=[dict(id='shikake_ashi_tsuna_g1',x=round(mon[0],2),z=round(mon[1],2),a=round(t%(2*PI),3),w=4.,open='inside')])
    # ---- 葦11　動かない鷺
    o=ba('A11',-1177,831); x,z=o['x'],o['z']; a=math.atan2(o['A'][0]-x,o['A'][1]-z)
    put('ashi','shikake_ashi_sagi','動かない鷺',o,x,z,15,[b('reedhut',*L(a+PI+.5,12.5),a,.95),b('tools_carp',*L(a+PI+.2,10.4),.8),b('chopping_block',*L(a+PI+.1,9.6),.3),b('firewood',*L(a+PI+.35,9.4),1.2),b('reed_sheaves',*L(a+PI-.2,11.),.5)],
        [hito('ashi','resident',x,z,x=round(L(a+PI+.15,10.6)[0],2),z=round(L(a+PI+.15,10.6)[1],2),a=round((a+PI)%(2*PI),2),role='囮を彫る者。鷺に背を向け、首の数だけ数えている')],
        [it(shina('ashi',x,z,'weapon'),*L(a+PI+.45,9.8)),lore('shikake_ashi_sagi_l','囮彫りの教え','「十二羽のうち、彫ったのは十一羽。見分けたければ、止まって五つ数えよ。息をする物は、五つまで待てない」',*L(a,11.6))],
        [dict(type='decoy',id='shikake_ashi_sagi_m1',x=0,z=0,r=8.5)],nushi=['reedhut'])
    # ---- 葦12　蛙の黙る輪
    o=ba('A5',-1348,282); x,z=o['x'],o['z']; a=math.atan2(o['A'][0]-x,o['A'][1]-z); w=[L(a+PI/2,8.),L(a+PI,2.),L(a-PI/2,8.),L(a+PI,5.)]
    put('ashi','shikake_ashi_kaeru','蛙の黙る輪',o,x,z,18,[b('bell_swamp',*L(a+PI,11.),a,1.1),b('reed_sheaves',*L(a+PI/2,10.5),.4),b('reed_sheaves',*L(a-PI/2,10.2),2.),b('reed_doll',*L(a+2.4,9.5),a),b('reed_doll',*L(a-2.3,9.8),a+.3),b('candles',*L(a+PI,9.2),0)],
        [hito('ashi','spear',x,z,x=round(w[0][0],2),z=round(w[0][1],2),a=round((a-PI/2)%(2*PI),2),job=dict(k='patrol',path=[[round(u,2),round(v,2),1] for u,v in w]),role='葦の中を、灯を持たずに歩く番。蛙だけが、居る所を知っている'),hito('ashi','resident',x,z,x=round(L(a+PI,9.8)[0],2),z=round(L(a+PI,9.8)[1],2),a=round(a%(2*PI),2),role='鐘の番。蛙が鳴く間は、安心して眠る')],
        [it(shina('ashi',x,z,'charm'),*L(a+PI,10.2,L(a+PI/2,1.6))),lore('shikake_ashi_kaeru_l','蛙番の札','「鳴いている間は、誰も居ない。黙った所に、居る」',*L(a,10.8))],
        [dict(type='silence',id='shikake_ashi_kaeru_m1',x=0,z=0,r=5.4)],[dict(k='firefly',x=0,z=0)],nushi=['bell_swamp'])
    if B2: juroku(json.load(open(B2)),out,L,b,it,lore,put,hito,shina)
    for r in out:
        f=D+f'/{r}_shikake_ume.json'; json.dump(dict(id=r,fill=1,note='tools/fill/shikake8.py が書く。手で直さない',ground=[],sites=out[r]),open(f,'w'),ensure_ascii=False,separators=(',',':'))
    for f,j in J.items(): json.dump(j,open(D+'/'+f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(D+'/'+f+'.t',D+'/'+f)
    print('場面',{r:len(v) for r,v in out.items()},'呼んだ人',log)
def juroku(B,out,L,b,it,lore,put,hito,shina):
    """残り16の場面（白塩1・2・5・6・8〜11、葦2〜4・6〜10）。場所は、基準に合う所から、道からよく見えて、ほかの場面と140m以上離れた所を自動で選ぶ"""
    used=[(s['x'],s['z']) for r in out for s in out[r]]
    def ba(key,ok=lambda o:True,e0=28):
        c=[o for o in B.get(key,[]) if o['empty']>=e0 and ok(o) and all(math.hypot(o['x']-a,o['z']-z)>=140 for a,z in used)]
        if not c: print('場所が無い',key); return None
        o=max(c,key=lambda o:(min(o['see'],30),o['empty'])); used.append((o['x'],o['z'])); return o
    AN=lambda o:math.atan2(o['A'][0]-o['x'],o['A'][1]-o['z']); xz=lambda p:dict(x=round(p[0],2),z=round(p[1],2)); ang=lambda a:round(a%(2*PI),2); H=lambda r,k,o,p,a,role,**q:hito(r,k,o['x'],o['z'],**xz(p),a=ang(a),role=role,**q); M=lambda n_,i_,t_,p_,**q:dict(type=t_,id=f'shikake_{n_}_m{i_}',**xz(p_),**q); W35=lambda c,a,ks,h=1.5,m='v_ishi_35':[b(m,*L(a+k*PI/2,h,c),a+k*PI/2) for k in ks]
    # ---- 白塩1　塩蓋の樽塔：塩の蓋で塞がれた石の樽。出る道は二つ（内から開く戸・内の壁を登る）
    o=ba('SF')
    if o: a=AN(o); n='shio_taru'; put('shio','shikake_'+n,'塩蓋の樽塔',o,o['x'],o['z'],12,W35((0,0),a,(1,2,3))+[b('crates',*L(a+PI*.75,3.2),.3),b('salt_cones',*L(a+PI/2,3.8),1.),b('salt_rakes',*L(a-PI/2,3.4),a),b('wind_mark',*L(a+PI,4.2),a,1.25),b('candles',*L(a+PI,.7),0)],[H('shio','resident',o,L(a-.8,5.4),a+PI,'蓋を塗り直す者。中から聞こえる音を、塩の鳴る音だと言い張る')],[it(shina('shio',o['x'],o['z'],'charm'),0,0),lore('shikake_'+n+'_l','塗り番の札','「蓋は厚く。重い物を落とせば割れるが、落とす者は居ない」',*L(a-PI/2,4.6))],[M(n,1,'skin',(0,0),a=ang(a),y=3.55,rect=[1.7,1.7],mat='salt',breaks='heavy',on='both')],nushi=['v_ishi_35','wind_mark'],gates=[dict(id='shikake_'+n+'_g1',**xz(L(a,1.5)),a=ang(a),w=3.,open='inside')])
    # ---- 白塩2　乾いた塩田：樋の口を開けると、塩水が田を走る
    o=ba('S3',lambda o:8<o['drop']<13)
    if o: x,z=o['x'],o['z']; p=o['P']; path=[[round(t[0]-x,2),round(t[2]-z,2)] for t in p[::4]]; e=(p[-1][0]-x,p[-1][2]-z); path+=[[round(e[0],2),round(e[1],2)]] if path[-1]!=[round(e[0],2),round(e[1],2)] else []; d0=math.atan2(path[1][0],path[1][1]); de=math.atan2(e[0]-path[-2][0],e[1]-path[-2][1]); n='shio_enden'; m0=lambda t:(path[-2][0]*(1-t)+e[0]*t,path[-2][1]*(1-t)+e[1]*t); put('shio','shikake_'+n,'乾いた塩田',o,x,z,40,[b('waterwheel',*L(d0+PI,2.6),d0+PI/2),b('oke_3',*L(d0+PI/2,2.),0),b('salt_rakes',*L(de+PI/2,3.2,e),de),b('salt_loaves',*L(de-PI/2,3.4,e),de),b('brine_yoke',*L(de,2.6,e),.4),b('wind_mark',*L(d0+PI*.8,4.4),d0,1.2)],[H('shio','resident',o,m0(.15),de+PI,'干上がった田の底を掻く。水の事は、もう話さない'),H('shio','resident',o,m0(.55),de+PI*.8,'二枚目の田の者。樋の方を見ない約束をしている'),H('shio','spear',o,m0(.95),de+.3,'掻いた塩の数を取る番')],[it(shina('shio',x,z),*L(de,3.4,e)),lore('shikake_'+n+'_l','樋守の書き置き','「水はある。流せと言われていないだけだ」',*L(d0-PI/2,2.4))],[M(n,1,'pour',(0,0),p=path,payload='water',lever=[round(v,2) for v in L(d0+PI/2,2.4)],sec=3,effect='幅5')],nushi=['waterwheel'])
    # ---- 白塩5　引き潮の白い道：引いた時だけ、塩の橋が現れる
    o=ba('S5',lambda o:o['u']+o['v']>=10,20)
    if o: a=o['a']; n='shio_michi'; c=L(a,(o['u']-o['v'])/2); l=(o['u']+o['v'])/2+.8; near=L(a+PI,o['v']+2.6); far=L(a,o['u']+3.2); put('shio','shikake_'+n,'引き潮の白い道',o,o['x'],o['z'],20,[b('wind_mark_b',*L(a,2.4,far),a,1.3),b('chain_post',*L(a+PI/2,2.2,L(a+PI,o['v']+.6)),a),b('chain_post',*L(a-PI/2,2.2,L(a,o['u']+.6)),a),b('salt_cones',*L(a-PI/2,2.6,near),.5),b('trunk',*L(a+PI/2,1.3,far),a)],[H('shio','spear',o,L(a-PI/2,2.4,far),a+PI,'道の向こうの番。潮の高い間は眠っている')],[it(shina('shio',o['x'],o['z'],'charm'),*far),lore('shikake_'+n+'_l','道の決まり','「白い間に渡れ。鐘を鳴らす者が、白くする者だ」',*L(a+PI,1.6,near))],[M(n,1,'skin',c,a=ang(a),y=.12,abs=True,rect=[1.5,round(l,2)],mat='salt',on='low'),M(n,2,'chime',near,a=ang(a))],nushi=['wind_mark_b'])
    # ---- 白塩6　吊り塩の櫓
    o=ba('SF')
    if o: a=AN(o); n='shio_tsuri'; put('shio','shikake_'+n,'吊り塩の櫓',o,o['x'],o['z'],14,[b('gantry',0,0,a+PI/2,1.),b('campfire',*L(a,.9),0),b('stool_pair',*L(a+2.,1.9),a),b('sack_stack',*L(a+PI,4.4),.2),b('rope_reel',*L(a+PI/2,5.),a)],[H('shio','axe',o,L(a+.8,1.5),a+PI,'吊った塩の真下で暖を取る。落ちた事は、まだ一度も無い'),H('shio','resident',o,L(a+3.,1.4),a,'火に塩をくべている'),H('shio','spear',o,L(a-1.4,1.6),a+1.,'塩の目方を、綱の軋みで量る')],[it(shina('shio',o['x'],o['z']),*L(a+PI,2.6)),lore('shikake_'+n+'_l','綱番の札','「放す時は、下に声を掛ける事」　その下に、誰も掛けなかった日の日付',*L(a+PI/2,6.4))],[M(n,1,'drop',L(a,.6),r=1.9,y=6.2,wake='lever',a=ang(a),dmg=46,mat='salt')],[dict(k='smoke',**xz(L(a,.9)),h=9,s=.95)],nushi=['gantry'])
    # ---- 白塩8　塩掻きの輪罠
    o=ba('SF')
    if o: a=AN(o); n='shio_wana'; t=L(a,1.); put('shio','shikake_'+n,'塩掻きの輪罠',o,o['x'],o['z'],13,[b('hata_bashira',*L(a+PI,5.5),a),b('bones',*L(a+PI/2,2.4,t),.6),b('helmet',*L(a-PI/2,2.1,t),1.),b('salt_crust',*L(a+PI,1.8),.3),b('barricade',*L(a+PI*.75,6.2),a+.5),b('barricade',*L(a-PI*.75,6.2),a-.5)],[H('shio','axe',o,L(a+PI,4.2),a,'輪の向こうで待つ。輪の事は、教えてやらない'),H('shio','spear',o,L(a+PI+.3,6.),a,'掛かった者の荷を数える番')],[it(shina('shio',o['x'],o['z']),*L(a+PI,7.2)),lore('shikake_'+n+'_l','骸の足首の札','「まっすぐ来る者から掛かる」',*L(a+PI/2,3.2,t))],[M(n,1,'snare',t,r=1.5,up=5)],nushi=['hata_bashira'])
    # ---- 白塩9　帆の台：地面に張った帆が、風の来るたびに膨らみ、乗った者を塀の上へ運ぶ（塩の秤は、皿に乗ったまま石を足せず成り立たなかったので替えた）
    o=ba('SF')
    if o: a=AN(o); n='shio_ho'; w=L(a+PI,8.); put('shio','shikake_'+n,'帆の台',o,o['x'],o['z'],15,[b('v_ishi_35',*w,a),b('v_ishi_35',*L(a+PI/2,3.,w),a),b('v_ishi_35',*L(a-PI/2,3.,w),a),b('mast_fallen',*L(a+PI/2,5.4),a+.3),b('rope_reel',*L(a-PI/2,4.6),a),b('canvas_heap',*L(a-1.,4.4),.8),b('hata_bashira',*L(a+PI/2,4.8,w),a)],[H('shio','resident',o,L(a-PI/2,6.2),a+PI/2,'帆の縁を縫う者。膨らむ間だけ、手を止める'),H('shio','axe',o,L(a+PI,10.6),a+PI,'塀の裏の番。上から来る者は、数に入れていない')],[it(shina('shio',o['x'],o['z'],'charm'),*L(a+PI,8.25)),lore('shikake_'+n+'_l','帆縫いの数え方','「八つ数えると、風が来る。七つで乗れ」',*L(a+PI/2,3.6))],[M(n,1,'lift',L(a+PI,5.75),a=ang(a),r=2.5,up=3.35,by='wind',period=8)],nushi=['v_ishi_35','mast_fallen'])
    # ---- 白塩10　眠る番所：離れた鈴で、番を呼び出す
    o=ba('SF')
    if o: a=AN(o); n='shio_suzu'; hut=L(a+PI,4.); put('shio','shikake_'+n,'眠る番所',o,o['x'],o['z'],18,[b('tent',*hut,a,1.1),b('lantern_post',*L(a+PI/2,3.6,hut),a,1.1),b('barricade',*L(a,3.4,hut),a+.15),b('bedroll',*L(a-PI/2,3.2,hut),.4),b('crates',*L(a+PI,3.6,hut),.7)],[H('shio','spear',o,L(a+.5,2.6,hut),a,'立ったまま眠る番。鈴の音にだけ起きる'),H('shio','resident',o,L(a-.9,3.4,hut),a+.4,'交代の来ない夜番')],[it(shina('shio',o['x'],o['z']),*L(a+PI,2.2,hut)),lore('shikake_'+n+'_l','申し送り','「鈴が鳴れば見に行け。鳴らしたのが誰でも、だ」',*L(a+PI,4.8,hut))],[M(n,1,'chime',L(a+PI/2,14.),a=ang(a),r=9,note='叩くと鳴る物。鳴った場所へ敵の耳が向く')],nushi=['tent'])
    # ---- 白塩11　塩むろの踏み板
    o=ba('SF')
    if o: a=AN(o); n='shio_ita'; v=L(a+PI,5.6); put('shio','shikake_'+n,'塩むろの踏み板',o,o['x'],o['z'],14,[b('smokehut',*L(a+PI,10.4),a,1.1),b('salt_cones',*L(a+PI/2,2.6,v),.3),b('salt_cones',*L(a-PI/2,2.7,v),1.6,.9),b('salt_loaves',*L(a-PI/2,3.4),.6),b('stool_pair',*L(a+PI/2,2.4,L(a+PI,8.)),a)],[H('shio','axe',o,L(a+.4,.5,v),a,'割れ目の上に立つのが癖の番'),H('shio','resident',o,L(a+PI,8.6),a+PI,'むろの火の番')],[it(shina('shio',o['x'],o['z'],'charm'),*L(a+PI,12.8)),lore('shikake_'+n+'_l','むろの覚え書き','「板を踏むと、息が出る。踏む前に、割れ目の上を見る事」',*L(a-PI/2,2.6))],[M(n,1,'plate',(0,0),opens='vent',need_low=1,need_high=1,on='both'),M(n,2,'vent',v,r=1.9,dir=[round(S(a+PI),3),round(C(a+PI),3)],push=3,up=4.5,period=60,phase=30,dur=1.3,warn=1.,on='both')],[dict(k='steam',**xz(v),s=1.2)],nushi=['smokehut'])
    # ---- 葦2　水門の番：引き潮に上がる門の下をくぐる
    o=ba('A5',lambda o:o['y']<9)
    if o: a=AN(o); n='ashi_suimon'; c=L(a+PI,3.); put('ashi','shikake_'+n,'水門の番',o,o['x'],o['z'],15,[b('v_ishi_35',*L(a+PI/2,2.5,c),a),b('v_ishi_35',*L(a-PI/2,2.5,c),a),b('v_ishi_35',*L(a+PI/2,5.5,c),a),b('v_ishi_35',*L(a-PI/2,5.5,c),a),b('lantern_post',*L(a+PI,3.4,L(a+PI/2,3.4,c)),a,1.1),b('mill_gears',*L(a+PI/2,1.9,L(a+PI,1.5,c)),a),b('net_rack',*L(a+PI,5.2,L(a-PI/2,3.,c)),a+.4)],[H('ashi','spear',o,L(a+PI,2.6,c),a+PI,'門の裏の番。門は水の方からしか開かないと信じている'),H('ashi','resident',o,L(a+PI,5.4,c),a+PI*.7,'歯車に油を差す者')],[it(shina('ashi',o['x'],o['z']),*L(a+PI,6.4,c)),lore('shikake_'+n+'_l','水門の札','「引けば上がる。満ちれば下りる。人の都合では動かない」',*L(a+PI/2,1.9,L(a,1.6,c)))],[M(n,1,'sluice',c,a=ang(a),w=1.05,l=.25,h=3.6,y_low=3.3,y_high=-.2),M(n,2,'chime',L(a-PI/2,6.8,L(a,3.,c)),a=ang(a))],nushi=['v_ishi_35','mill_gears'])
    # ---- 葦3　葦焼き場：竈の口で風を返す
    o=ba('A5',lambda o:o['y']<14)
    if o: a=AN(o); n='ashi_yaki'; put('ashi','shikake_'+n,'葦焼き場',o,o['x'],o['z'],18,[b('reed_sheaves',*L(a+PI/2,10.5),.3),b('reed_sheaves',*L(a+PI/2+.3,10.8),2.),b('hay',*L(a-PI/2,10.4),.8),b('oke_3',*L(a-PI/2-.2,11.4),0),b('reedhut',*L(a+PI,13.2),a,.9)],[H('ashi','axe',o,L(a+PI,2.5),a,'焼け残りの葦に伏せ、火の無い方を見張る'),H('ashi','resident',o,L(a+PI,10.8),a,'火の番。風の向きを、指で確かめている')],[it(shina('ashi',o['x'],o['z'],'charm'),*L(a+PI,5.6)),lore('shikake_'+n+'_l','火入れの日取り','「一筋ずつ焼く。八つ数えて、次の筋」',*L(a+PI+.4,11.2))],[M(n,1,'fire',(0,0),a=ang(a),rect=[7.5,7.])],nushi=['reedhut','reed_sheaves'])
    # ---- 葦4　満ちる蔵：潮で水が入り、塀の上の品まで浮く
    o=ba('A5',lambda o:o['y']<2.6,20)
    if o: a=AN(o); n='ashi_kura'; hf=3.; W=[b('v_ishi_35',*L(a+k*PI/2+PI/2,s_*1.5,L(a+k*PI/2,hf)),a+k*PI/2) for k in range(4) for s_ in(-1,1) if not(k==0 and s_==1)]; put('ashi','shikake_'+n,'満ちる蔵',o,o['x'],o['z'],13,W+[b('v_ishi_2',*L(a+PI/2,1.5,L(a,hf)),a),b('barrel_burst',*L(a+PI,1.6),.4),b('oke_broken',*L(a+PI/2,1.2),1.),b('tile_roof_sunk',*L(a+PI,8.2),a,.8),b('net_rack',*L(a-PI/2,6.4),a)],[H('ashi','resident',o,L(a+PI+.9,6.6),a+PI,'蔵の番。水の入る刻だけ、外に出る')],[it(shina('ashi',o['x'],o['z'],'charm'),*L(a+PI,hf-.25,L(a+PI/2,1.5))),lore('shikake_'+n+'_l','蔵の中の爪痕','高さの違う線が三本。一番上の線の横に「ここまで来れば、出られる」',*L(a+PI/2,2.2))],[M(n,1,'floodroom',(0,0),a=ang(a),w=2.7,l=2.7,y_low=-1.,y_high=2.7),M(n,2,'chime',L(a+PI/2,6.6),a=ang(a))],nushi=['v_ishi_35','tile_roof_sunk'])
    # ---- 葦6　泡の筋：満ち潮の水の底に、息の継げる所
    o=ba('A6',e0=10)
    if o: a=AN(o); n='ashi_awa'; put('ashi','shikake_'+n,'泡の筋',o,o['x'],o['z'],16,[b('stilt_hut',*L(a,9.),a),b('eel_trap',*L(a+1.8,2.4),.5),b('coffin_open',*L(a+PI,2.2),a),b('candles',*L(a+PI/2,1.8),0)],[],[it(shina('ashi',o['x'],o['z'],'charm'),0,0),lore('shikake_'+n+'_l','底の名札','「息は、ここに溜めてある。使ったら、次の人の分を残す事」',*L(a+PI/2,1.4))],[M(n,1,'airpocket',(0,0),r=4.2)],nushi=['stilt_hut'])
    # ---- 葦7　寝る藻：引き潮に寝た藻の下を通る
    o=ba('A7',e0=10)
    if o: a=AN(o); n='ashi_mo'; put('ashi','shikake_'+n,'寝る藻',o,o['x'],o['z'],16,[b('stilt_hut',*L(a+PI,10.),a,1.05),b('net_mend',*L(a+PI/2,2.6,L(a+PI,8.)),a),b('uki',*L(a+PI/2,4.),0),b('kiwa_kui_a_ashi',*L(a-PI/2,5.),a)],[H('ashi','spear',o,L(a+PI,7.4),a,'台の下の番。水の上だけを見ている')],[it(shina('ashi',o['x'],o['z']),*L(a+PI,10.)),lore('shikake_'+n+'_l','藻刈りの歌','「立てば壁、寝れば布団、下を通るは魚と盗人」',*L(a,5.))],[M(n,1,'kelp',(0,0),a=ang(a),rect=[4.5,6.5],low='lie',high='stand',h=4.2)],nushi=['stilt_hut'])
    # ---- 葦8　光る供え物：網の真ん中に、一つだけ光る品
    o=ba('A5',lambda o:o['y']<3.5)
    if o: a=AN(o); n='ashi_ami'; put('ashi','shikake_'+n,'光る供え物',o,o['x'],o['z'],12,[b('offering_grave',*L(a+PI,2.6),a),b('reed_doll',*L(a+PI*.8,3.2),a),b('reed_doll',*L(a-PI*.8,3.2),a),b('net_wall',*L(a+PI,6.8),a),b('rope_rack',*L(a+PI/2,5.4),a+.6)],[H('ashi','axe',o,L(a+PI,8.2),a+PI,'網の後ろの番。掛かった音がするまで、振り向かない'),H('ashi','resident',o,L(a+PI+.4,9.4),a+PI,'網を編む者')],[it(shina('ashi',o['x'],o['z'],'charm'),0,0),lore('shikake_'+n+'_l','網打ちの心得','「欲しい物ほど、真ん中へ置け」',*L(a+PI/2,6.6))],[M(n,1,'snare',(0,0),r=1.8,use='供え物を取ると網が閉じる。敵も捕まる')],nushi=['offering_grave','reed_doll'])
    # ---- 葦9　板の道
    o=ba('A5',lambda o:o['y']<5)
    if o: a=AN(o); n='ashi_ita'; put('ashi','shikake_'+n,'板の道',o,o['x'],o['z'],16,[b('boardwalk',*L(a,4.2),a,.8),b('boardwalk',*L(a+PI,4.2,L(a+PI/2,1.6)),a+.25,.8),b('cart',*L(a-PI/2,3.6),a+1.1),b('shoe_one',*L(a,8.8),a+PI),b('kiwa_kui_a_ashi',*L(a+PI/2,6.8),a),b('lantern_post',*L(a+PI,10.4),a,1.1)],[H('ashi','axe',o,L(a+PI,9.8),a,'向こうで待つ。追う時は、板の事を忘れる'),H('ashi','spear',o,L(a+PI+.2,11.2),a,'灯の下の番')],[it(shina('ashi',o['x'],o['z']),*L(a-PI/2,2.6)),lore('shikake_'+n+'_l','泥の底の荷札','「急ぐ荷は、板を外れるな」',*L(a,9.6))],[M(n,1,'mire',(0,0),a=ang(a),rect=[6.,7.],rate=.35)],nushi=['cart','boardwalk'])
    # ---- 葦10　簾の輿：見張りの前を、担がれて抜ける（行き先は、東へ26m・南へ18m と決まっている）
    o=ba('A5',lambda o:o['y']<9)
    if o: n='ashi_koshi2'; e=(26.,18.); g=math.atan2(*e); mid=(13.,9.); put('ashi','shikake_'+n,'簾の輿',o,o['x'],o['z'],30,[b('bier',*L(g+PI,3.4),g+PI/2),b('candles',*L(g+PI/2,2.2),0),b('prayer_strips',*L(g-PI/2,2.4),g),b('barricade',*L(g+PI/2,3.,mid),g+PI/2),b('barricade',*L(g-PI/2,3.,mid),g+PI/2),b('lantern_post',*L(g+PI/2,4.6,mid),g,1.1),b('trunk',*L(g,2.4,e),g)],[H('ashi','spear',o,L(g+PI/2,2.2,mid),g+PI,'関の番。簾の中は改めない決まり'),H('ashi','axe',o,L(g-PI/2,2.4,mid),g+PI,'関の番。葬列には頭を下げる')],[it(shina('ashi',o['x'],o['z']),*L(g,3.4,e)),lore('shikake_'+n+'_l','輿の内側の書き付け','「揺れても、声を出すな。出した者から、降ろされた」',*L(g+PI,2.2))],[M(n,1,'ride',(0,0),r=7.7,note='運ばれる乗り物')],nushi=['bier','barricade'])
if __name__=='__main__': main(*sys.argv[1:4])
