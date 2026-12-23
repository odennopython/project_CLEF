"""石灰岩の塔の「えぐれの帯・庇・洞口」三系統の組み方 → design/kit_requests/ashi_iwa.json。高さの場では作れない所だけを部品で足す"""
import json,math,numpy as np; from land import TW; import land as LD
from scipy.ndimage import map_coordinates as mc
F=np.load('full.npz')['H'].astype(float); G=lambda a,b:float(mc(F,[[(b-830)*2],[(a+1760)*2]],order=1,mode='nearest')[0]); T={t[0]:t for t in TW}
def foot(nm,deg,y):   # その向きで、面が高さ y を切る所
    t=T[nm]; a=math.radians(deg); r=np.arange(0,1.6*max(t[3],t[4]),.25); h=[G(t[1]+q*math.sin(a),t[2]+q*math.cos(a)) for q in r]; k=next((i for i,v in enumerate(h) if i>4 and v<y),len(h)-1); q=r[k]; return [round(t[1]+q*math.sin(a),1),round(y,1),round(t[2]+q*math.cos(a),1)]
J=dict(note='先に見せる案。部品は、走査した岩の肌（いまの scan:cliff / face）で作る。塔は高さの場なので、張り出しと穴だけがこの三系統。高さ0の線＝引き潮から0.55m上',
 keitou=[
 dict(id='iwa_eguri',name='えぐれの帯',why='満ち引きが、毎日同じ高さを削った。だから上端は必ず 2.6〜3.0m で水平にそろい、下は藤壺と藻、上は白い塩の線',
  sizes=[dict(id='s',l=4.5,h=1.7,depth=.9,curve='外へ反る R9'),dict(id='m',l=9,h=2.3,depth=1.7,curve='R16'),dict(id='l',l=17,h=3.0,depth=2.8,curve='R30。人が屈まず入れる'),dict(id='end',l=3,h=1.6,depth='0へ消える',curve='両端のなだらかな終わり')],
  kumi='大きい順に l→m→s→end。隣と 15% 重ね、継ぎ目に縦の割れ目か崩れ石を当てて消す。同じ寸法を二つ続けない。帯が切れる所（硬い層）を、周の2〜3割に残す',play='引き潮は人が下を歩ける。満ち潮は舟が入って隠れられる。奥に貝・舟の骸・死んだ者の寝床'),
 dict(id='iwa_hisashi',name='庇',why='軟らかい層が先に引っこみ、硬い層が残った。だから必ず層の継ぎ目（棚の上端）に、水平に出る。真下は乾いて、苔でなく灰と鳥の糞',
  sizes=[dict(id='s',w=3.2,out=1.1,t=.7,shape='割れ口が新しい'),dict(id='m',w=6.5,out=2.3,t=1.3,shape='端に氷柱のような石が三本'),dict(id='l',w=13,out=4.2,t=2.2,shape='真ん中が欠けて、空が見える'),dict(id='step',w=4,out=1.4,t=.6,shape='上が足場。登りの休む棚の下に付ける')],
  kumi='l は塔一つに一枚まで。m と s は、上下二層にずらして影を重ねる。真上から見て半分以上重なる組は作らない',play='登りの関：真っすぐ越えると力が倍減る。脇へ回れば減らないが、上から石を落とす敵に見える。下は雨と石を避ける休み場'),
 dict(id='iwa_horaguchi',name='洞口',why='水が抜けた穴。出口は必ず、層の継ぎ目と縦の割れ目の交わる所。床は水の側へ傾き、天井に流れの筋',
  sizes=[dict(id='hito',w=1.5,h=2.1,depth=4,shape='人が横向きで入る。縦に長い'),dict(id='kaze',w=2.6,h=2.3,depth='貫く 5〜9m',shape='風穴。向こうの空が見える'),dict(id='mizu',w=6,h=4.2,depth=9,shape='水が出る。床の半分が流れ'),dict(id='fuchi',w=14,h=8.5,depth=18,shape='湧き淵。舟が入る。天井の穴から光が一筋、水へ')],
  kumi='fuchi と mizu は一つずつしか作らない（名のある場所）。hito は三つ、傾きと欠け方を変える',play='fuchi は次の土地（根の下）への水の道。kaze は登りの近道。hito は、戦いから逃げこむと行き止まり')],
 oku=[dict(m='iwa_eguri',tou=n,kumi=k,at=[foot(n,d,1.4) for d in ds],why=w) for n,k,ds,w in(('耳立て岩',['l','m','end'],(168,185,205),'本川が当たる北の面。舟3の画で、頭上に被さる'),('向かい岩',['m','l','s','end'],(262,285,305,320),'流れが曲がって当たる西の面。いちばん深い'),('波食い岩',['l','m'],(70,100),'波が直に打つ東。引き潮だけ足がかりが出る'),('舫い岩',['m','s','m','end'],(20,110,200,280),'四方が潮。舟をつなぐ輪は、帯の奥にある'),('猪首岩',['m','end'],(70,95),'会い潮の側だけ'),('番所岩',['s'],(25,),'旧い澪筋の跡。いまは乾き、割れ目の道が通る'))]+
  [dict(m='iwa_hisashi',tou=n,kumi=k,at=[foot(n,d,y) for d,y in ds],why=w) for n,k,ds,w in(('耳立て岩',['l','step','m'],((20,30),(250,20),(5,52)),'墓の棚の上に l が一枚。灯を雨から守る'),('向かい岩',['m','step'],((250,33),(210,17)),'吊り橋の元柱の上'),('番所岩',['m','s'],((110,20),(60,13)),'割れ目の底の空を、三日月に細める'),('猪首岩',['l','step'],((140,46),(80,33)),'首のくびれ。賭けの越え'),('波食い岩',['m','m'],((330,30),(300,18)),'鳥の巣の屋根'),('屏風岩',['s','s','m'],((92,22),(100,14),(75,25)),'三枚とも向きが同じ＝層が傾く'))]+
  [dict(m='iwa_horaguchi',size='fuchi',at=[-1548,-1.8,990],why='湧き淵。段丘の崖の足もと'),dict(m='iwa_horaguchi',size='mizu',at=[-1467,4.4,1010.5],why='丘の泉'),dict(m='iwa_horaguchi',size='kaze',at=foot('猪首岩',100,47),why='首のくびれの風穴'),dict(m='iwa_horaguchi',size='hito',at=foot('耳立て岩',250,20),why='見張りの寝床'),dict(m='iwa_horaguchi',size='hito',at=foot('番所岩',300,7.5),why='割れ目の途中の行き止まり'),dict(m='iwa_horaguchi',size='hito',at=foot('屏風岩',88,4),why='段丘の縁。塩と葦を換えた無人の台の下')])
json.dump(J,open('ashi_iwa.json','w'),ensure_ascii=False,indent=1); print(len(J['oku']),'所', sum(len(o.get('kumi',[1])) for o in J['oku']),'個', [o['at'] for o in J['oku'][:3]])
