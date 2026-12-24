#!/usr/bin/env python3
"""仕掛けの場面（白塩・葦）。一つの場面＝遠くからの誘い・起きた事・手を動かす事・見返り・次への目線（docs/29）。<地方>_shikake_ume.json を書く。
  python tools/fill/shikake8.py <design/regions の道> <basho.json>       basho.mjs が本編の地形から探した場所を使う
・敵は増やさない：同じ土地の、混み合った場面（四人以上）から呼ぶ　・品は、品の多い場面から一つ移す（書き置きだけ、場面ごとに一つ新しい）
・仕掛けは、本編に在る種類（game/js/mech）だけ。使わずに登る・飛ぶ・戦うで抜けても良い形にする"""
import sys,os,json,glob,math,collections; import numpy as np
S=math.sin; C=math.cos; PI=math.pi
def main(D,B):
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
    for r in out:
        f=D+f'/{r}_shikake_ume.json'; json.dump(dict(id=r,fill=1,note='tools/fill/shikake8.py が書く。手で直さない',ground=[],sites=out[r]),open(f,'w'),ensure_ascii=False,separators=(',',':'))
    for f,j in J.items(): json.dump(j,open(D+'/'+f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(D+'/'+f+'.t',D+'/'+f)
    print('場面',{r:len(v) for r,v in out.items()},'呼んだ人',log)
if __name__=='__main__': main(*sys.argv[1:3])
