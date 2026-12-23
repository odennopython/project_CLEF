"""ashi.json から旧い区画1を外し、まわりの拠点と小径を寄せる（何度走らせても同じ結果）。外した物は ../old_block1.json へ残す"""
import json,sys,os,math
R=sys.argv[1]; F=R+'/design/regions/ashi.json'; D=json.load(open(F)); OLD=R+'/design/regions/ashi_src/old_block1.json'
CUT='toushin_batake mimi_narashi awase_kagami dote otoaratame higata minawa une kamo tomurai karigoya fuchi yana shiomachi'.split()
gone=[s for s in D['sites'] if s['id'][5:] in CUT or s['id']=='ashi_kuchi' and 'land' not in s]
if gone: json.dump(gone,open(OLD,'w'),ensure_ascii=False,indent=0)
D['sites']=[s for s in D['sites'] if s not in gone]
MOVE=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/moves.json'))
for m in MOVE:
    s=next(s for s in D['sites'] if s['id']=='ashi_'+m['id']); s['x'],s['z']=m['to']
if not any(s['id']=='ashi_kuchi' for s in D['sites']):
    D['sites'].append(dict(id='ashi_kuchi',name='葦の口',kind='npc',x=-1440.,z=1095.,r=60,level=2,land='ashi_kuchi',mod=['L9','L15','L21'],hook='岩と倉のすき間を抜けると、堀に口を開けた十二戸と、その先に高さ70mの岩',idea='葦が、刈り場から海まで一度も止まらずに流れる村。流れのどこか一つを止めると、死んだ者の仕事が一つ終わる',patterns=['LP-01','LP-09','LP-14'],avoids=['AP-05','AP-31'],tide=dict(low='堀の底が通りになり、床下から家へ入れる',high='堀は舟の道。橋と引き板だけが、東西をつなぐ'),landmark={'h':70,'from':280},est_min=20,required=True,build=[],foes=[],items=[],gates=[],lights=[],mech=[],
     bell=dict(id='ashi_kuchi',name='会い潮の大鐘',x=2.,z=11.,a=.4,warp=True),story='灯は十三。家は十二',beats=[dict(at='最初の30秒',sec=[0,30],see='葦垣の上に、岩と大樹の頭だけ',hear='堀の水音と、槌の音が一つ',feel='岩のすき間が狭まる',decide='閉じた大戸か、岩の割れ目か'),dict(at='山場',see='割れ目を抜けると、村と岩が一枚に',hear='自分の足音が消える',decide='灯・煙・鐘・大樹のどれへ')]))
P={q['id']:q for q in D['paths']}
P['ashi_a14'].update(p=[[-1590,958],[-1548,948],[-1500,938],[-1450,921],[-1412,900],[-1400,860],[-1424,752],[-1440,690]],sway=.3)
P['ashi_a17'].update(p=[[-1836,1390],[-1720,1430],[-1600,1420],[-1520,1370],[-1470,1290],[-1474,1262],[-1490,1243],[-1502,1228],[-1500,1212],[-1501,1194],[-1512,1181],[-1534,1176],[-1537,1150],[-1538,1110],[-1536,1080],[-1532,1048]],sway=.0)
P['ashi_a4'].update(p=[[-1636.5,1030.8],[-1690,1024],[-1735,1002],[-1800,1015],[-1900,1010],[-1980,1035],[-2050,1060]])   # 並んで走っていた二本を一本に
P['ashi_p_mimi'].update(p=[[-1562,994],[-1584,990],[-1605,1005],[-1627,1030],[-1636.5,1030.8]],sway=.2)
json.dump(D,open(F,'w'),ensure_ascii=False,indent=1); print('外した',len(gone),'残り',len(D['sites']))
