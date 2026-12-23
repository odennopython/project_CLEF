import json,collections
d=json.load(open('ashi.json')); b=json.load(open('/home/user/project_CLEF/choso/design/bosses/ashi.json')); S=d['sites']; M=json.load(open('measure.json')) if __import__('os').path.exists('measure.json') else {}
F=[f for s in S for f in s['foes'] if not f['k'].startswith('boss')]; bk=collections.Counter(s['kind'] for s in S); BS={x['id']:x for x in b['bosses']}
BN={f['id']:f['name'] for f in json.load(open('/home/user/project_CLEF/choso/design/bestiary.json'))['foes']}; BN.update({f['id']:f['name'] for f in b['native_foes']})
ORDER=['道と順','五つの山']; L=[]
A=L.append
A('# 葦の沈み森（ashi）：地方の設計書'); A('')
A('正は `design/regions/ashi.json`（配置）と `design/bosses/ashi.json`（主）。作り直しは `design/regions/ashi_src/`（文章 c1〜c5.txt、迷宮 dun.py、主 boss.txt、道 paths.py、組み立て build.py）。この文書の表は同じ元から書き出している。'); A('')
A('## 遊びの一文'); A(f"**{d['thesis']}**"); A('')
A('ここだけの決まり：'); [A(f'{i+1}. {r}') for i,r in enumerate(d['rules'])]; A('')
A('## 何があった土地か（遊び手には文章で説明しない）')
A('- この森の人々は、死者を水路へ流し、流れ着いた名を「聴き殿」で聴いて帳面につける仕事をしていた。渡し守、葦刈り、縄綯い、火番、関守、鳴き番は、みなその仕事の一部。')
A('- 水が高くなり、聴く声が増えすぎた。人々は少しずつ「聴かない」ための道具を作った。耳栓の蝋、舌の無い鈴、頭にかぶる壺、声を隠す蛙、布を巻いた鐘。敵の多くは、その道具を外せなくなった人。')
A('- 聴き殿の奥のオルスだけが、約束どおり今も名を聴いている。渡し守ヤソは、返すはずだった渡し賃を自分の目に置いた。')
A('- 三つの手掛かりは別々の場所にある：泥の板書き（`ashi_doro_no_itagaki`、引き潮だけ読める）、欠け鐘の内側の拳の跡（`ashi_oto_no_kakera` と `ashi_kanenuma`）、浜の櫛と結んだ髪（`ashi_kushi_no_hama`）。'); A('')
A('## 数'); A('| 項目 | 値 | 関門 |'); A('|---|---|---|')
for r in M.get('rows',[]): A('| '+' | '.join(r)+' |')
A(''); A('種類ごとの拠点：'+'、'.join(f'{k} {v}' for k,v in bk.most_common())); A('')
A('## 歩く順（迷わない一本と、外れ方）')
A('1. **南の入口**：街道 r3 が水の際を越えて入る。耳慣らしの石 → 鳴らずの根門で「鳴る床・鳴らない床」を失敗しても戻れる形で覚える。')
A('2. **葦分けの鐘**：一打で葦が伏せ、西の聴き殿・東の葦場・北の分かれ道が二呼吸だけ見える。ここが最初の選択。')
A('3. **中の水郷**：聴き殿（大迷宮）、三つ堰、葦人形の里が、街道から水路の堤で枝分かれする。')
A('4. **霧底の鐘から北東**へ抜けると裂け目の縁。霧の無い土地に出て、音の決まりが終わる。')
A('5. 西の丘（霧棚・骨笛の頂）、北の浦（綱場・関所・底歩きの桟道）、南の丘（焼き場・祠背の亀）、東の川向こう（鷺寄せ・声蔵・鐘沼）は、どの順でもよい。'); A('')
A('- 陸の堤（いつも通れる）と、浅瀬の道（引き潮だけ）を分けて彫った。浅瀬の道は地面なりで、満ちると切れる。'); A('- 街道 r3・r4・r6 につなぐ脇道は %d 本。'%len(d['paths'])); A('')
A('## 大きな拠点（一つずつ考えが違う）'); A('| 拠点 | 考え | 引き潮 | 満ち潮 | 間 | 部品 | 敵 |'); A('|---|---|---|---|---|---|---|')
for s in S:
    if s['kind'] in('legacy','dungeon'): A(f"| **{s['name']}** `{s['id']}` | {s['idea']} | {s['tide']['low']} | {s['tide']['high']} | {len(s.get('spaces',[]))} | {len(s['build'])} | {len([f for f in s['foes'] if not f['k'].startswith('boss')])} |")
A(''); A('## 主（%d体）'%len(BS)); A('| 主 | 場所 | 体 | 問い | 決め技 | 大きな隙 |'); A('|---|---|---|---|---|---|')
for s in S:
    for f in s['foes']:
        if f['k'] in BS: x=BS[f['k']]; A(f"| **{x['name']}** `{x['id']}` | {s['name']} | {x['body']} {x['size']}m | {x['asks']} | {x['signature']['name']}（{x['signature']['verb']}） | {x['window']} |")
A(''); A('戦わずに終えられる主：夜泣き石（鈴で眠らせる）、抱き木（動かずに抱かれる）、聴き女オルス（片耳を残して名を告げる）、ヤソ（落ちた銭を返す）、口縫いの門番（糸だけを切る）。'); A('')
A('## 名のある強敵'); A('| 名 | 種 | 場所 | 役 |'); A('|---|---|---|---|')
for s in S:
    for f in s['foes']:
        if f.get('named'): A(f"| {f['named']} | {BN.get(f['k'],f['k'])} | {s['name']} | {f['role']} |")
A(''); A('## 敵の種類（%d種・%d体）'%(len(set(f['k'] for f in F)),len(F))); A('、'.join(f'{BN.get(k,k)} {v}' for k,v in collections.Counter(f['k'] for f in F).most_common())); A('')
A('図鑑に無い固有種の提案（`design/bosses/ashi.json` の `native_foes`）：'+'、'.join(f"{f['name']} `{f['id']}`（{f['asks']}）" for f in b['native_foes'])); A('')
A('## 鐘'); A('| 鐘 | 考え | 飛べる |'); A('|---|---|---|')
for s in S:
    if s.get('bell'): A(f"| {s['bell']['name']} | {s['idea'] if s['kind']=='bell' else '御殿の中庭の休み場'} | {'○' if s['bell'].get('warp') else ''} |")
A(''); A('## 小さな拠点・中の拠点の一覧'); A('| 拠点 | 種類 | 引力 | 仕掛け |'); A('|---|---|---|---|')
for s in S:
    if s['kind'] not in('legacy','dungeon','boss','bell'): A(f"| {s['name']} `{s['id']}` | {s['kind']} | {s['hook']} | {s['idea']} |")
A(''); A(open('needs.md').read())
import os; os.makedirs('/home/user/project_CLEF/choso/docs/regions',exist_ok=True); open('/home/user/project_CLEF/choso/docs/regions/ashi.md','w').write('\n'.join(L)+'\n'); print(len('\n'.join(L)))
