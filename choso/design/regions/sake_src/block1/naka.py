"""村の中身（敵と拾い物）。体は今ある種類の仮。全員が敵。葬れる五人は hito.json"""
import json,os,math,land as L
HERE=L.HERE; HT=lambda x,z:float(L.HT(x,z)[0])
KIN=dict(makite='elite',tokite='axe',erite='netter',fudaban='knight',kaneban='ringer'); NA=dict(makite='ガンタ',tokite='ヨキ',erite='ハツ',fudaban='ロク',kaneban='モク')
# 組の者：(種類, x, z, 高さ None=地面, 組, 何をしながら襲うか)
MURE=[('spear',-1070,-733,75,'makite','三の岩棚で鉤を掛け替える'),('axe',-1080,-737.6,59,'makite','綱を打つ台から、張った綱を切って撥ねさせる'),('archer',-1008,-726,57.8,'makite','向かいの岩棚から、登る者へ矢'),('spear',-1066,-744,42.4,'makite','竈の灰を掻いて撒く'),('archer',-974,-739,40.8,'makite','壁を登る者へ桶の水を落とす'),
 ('axe',-1098,-788,None,'makite','荷車の輪止めを外して転がす'),('spear',-1034,-787,13.4,'erite','頭の家の戸口で竿を構える'),('netter',-1066,-802,8.8,'erite','干した網を投げる'),('axe',-1046,-815.6,3.8,'erite','路地の曲がりで板を振る'),('spear',-1034,-815.4,3.8,'erite','物干しの竿で突く'),('axe',-1064,-826,-1.4,'erite','湯釜の蓋を盾にする'),('archer',-1016,-832,None,'erite','船の甲板から選り屑を射る'),
 ('spear',-1074,-862,None,'erite','洗い台の前から動かない。近づくと桶ごと振る'),('axe',-993,-858,None,'tokite','ばらした肋材を担いで叩き付ける'),('axe',-1004,-946,None,'tokite','台船へ綱を回しながら、綱で足を払う'),('spear',-998,-968,None,'tokite','外板を剥ぐ鉄梃'),('diver',-1040,-978,None,'tokite','溜まりに沈んで待つ'),('diver',-968,-992,None,'tokite','溜まりに沈んで待つ'),
 ('spear',-1138,-824,None,'fudaban','切り通しの上から石を落とす'),('axe',-1120,-890,None,'fudaban','降り段の踊り場をふさぐ'),('spear',-1186,-868,None,'kaneban','墓を掘る鋤'),('axe',-1160,-988,None,'kaneban','撞木の替えを担ぐ'),('hound',-1150,-752,None,'fudaban','見張りの犬')]
TAKARA=['echo:260:巻き手の賃金','charm:逆さ結びの輪:手が滑っても、一度だけ壁に留まる','echo:420:届かなかった給金','echo:180:沢番の小銭','echo:210:鳥の巣の銀','charm:乾いた手袋:濡れた壁で滑らない','echo:300:落ちた者の財布','flask:岩の雫:回復の器が一つ増える','echo:520:縁まであと少しの包み','charm:石工の指輪:休み棚で息が早く戻る','weapon:巻き鉤:綱を掛けて引く。背の高い相手を崩す','echo:240:煤けた貝貨','lore:筋の奥の刻み:百年ぶんの、荷の数の刻み。最後の一本だけ、途中で終わる','echo:200:墓守の供え','echo:350:潮に磨かれた銀','charm:底の者の鈴:水が足もとへ来る前に鳴る','echo:160:縁の下の忘れ物']
def fill(V,sy):
    P=lambda x,z:dict(x=round(x-V['x'],2),z=round(z-V['z'],2)); H=json.load(open(HERE+'/hito.json'))['hito']; Y=lambda x,z,y:round((HT(x,z) if y is None else y)-sy,2)
    V['foes']=[dict(k=KIN[h['id']],**P(h['x'],h['z']),y=round(h['y']-sy,2),a=0,role=h['who'],who=dict(id='sake_'+h['id'],see=h['see'],who=h['who'],name=NA[h['id']])) for h in H]+[dict(k=k,**P(x,z),y=Y(x,z,y),a=0,role=t,kumi='sake_'+g) for k,x,z,y,g,t in MURE]
    V['items']=[]
    for i,((n,x,z,y),t) in enumerate(zip(L.NICHES,TAKARA)): q=t.split(':'); d=dict(id=f'sake_kudari_i{i}',**P(x+.35,z),y=round(y-sy,2),kind=q[0]); d.update(dict(value=int(q[1]),name=q[2],text='') if q[0]=='echo' else dict(name=q[1],text=q[2])); V['items'].append(d)
