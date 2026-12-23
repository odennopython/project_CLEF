import json,numpy as np,collections,sys,os
from scipy.ndimage import distance_transform_edt
C='/home/user/project_CLEF/choso'; R=json.load(open(C+'/design/regions/kuro.json')); S=R['sites']; d=np.load('k.npz'); h=d['h'][::2,::2]; r=d['reg'][::2,::2]; ox,oz=d['o']; g=np.hypot(*np.gradient(h,4)); W=(h>-1.15)&(g<1)&(r==3); A=W.sum()*16e-6
m=np.ones(W.shape,bool)
for s in S: m[int(round((s['z']-oz)/4)),int(round((s['x']-ox)/4))]=0
v=(distance_transform_edt(m)*4)[W]; F=[f for s in S for f in s['foes'] if not f['k'].startswith('boss')]; k=collections.Counter(s['kind'] for s in S); inr=sum(r[int((s['z']-oz)/4),int((s['x']-ox)/4)]==3 for s in S)
D={'vent':'三つ鳴ってから噴く孔。敵・自分・物を押す、持ち上げる','pour':'湯・砂・滓車・岩・灰の流し物','skin':'片方の潮でだけ歩ける皮、通り抜けられる硝子','act':'触って動かす物（する事と起きる事を一つずつ書いた）','dune':'一歩あるく砂丘','gust':'横風と、高さのある風の刃','basin':'湯と水の溜まり','chime':'潮だけ動かす小さな鐘','float':'鎖で止められる船','fuse':'導火線','plate':'踏み板','tilt':'傾く床','bolt':'雷','gas':'息の要る空気'}
mc=collections.Counter(q['type'] for s in S for q in s['mech']); mech=[(a,b,D[a]) for a,b in mc.most_common() if a in D]
au=json.load(open('au_sum.json')) if os.path.exists('au_sum.json') else {}
T=[('歩ける広さ','—','%.2f km²'%A),('拠点','120以上／40以上／km²','%d か所（地方の中 %d）、%.1f／km²'%(len(S),inr,inr/A)),('最寄りまで','中央55・95%%110・最大180m以下','中央 %.0f・95%% %.0f・最大 %.0f m'%(np.median(v),np.percentile(v,95),v.max())),('敵','260体以上・90／km²以上・18種以上','%d 体、%.0f／km²、%d 種'%(len(F),len(F)/A,len({f['k'] for f in F}))),('名のある強敵','9体以上','%d 体'%sum(1 for f in F if f.get('named'))),('主','28体以上','%d 体'%sum(1 for s in S for f in s['foes'] if f['k'].startswith('boss'))),('鐘','18〜22','%d'%k['bell']),('規模','大1・迷宮10〜12・中30・小60以上','大 %d・迷宮 %d・主の場 %d・中（見どころと野営）%d・小（人・眺め・発見）%d'%(k['legacy'],k['dungeon'],k['boss'],k['field']+k['camp'],k['npc']+k['vista']+k['secret'])),('両方の潮で役目が違う','60%以上','%.0f%%'%(100*np.mean([bool(s['tide']) for s in S]))),('置いた部品','—','拠点に %d、自然の散らしに %d'%(sum(len(s['build']) for s in S),len(R.get('scatter',[]))))]
if au: T+=[(a,b,c) for a,b,c in au['rows']]
json.dump(dict(foes=len(F),low=sum(f.get('tide')=='low' for f in F),high=sum(f.get('tide')=='high' for f in F),mech=mech,table='| 項目 | 条件 | 測った値 |\n|---|---|---|\n'+'\n'.join('| '+' | '.join(t)+' |' for t in T),defects=au.get('defects',[])),open('metrics.json','w'),ensure_ascii=False); print(json.load(open('metrics.json'))['table'])
