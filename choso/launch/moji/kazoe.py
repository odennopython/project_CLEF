#!/usr/bin/env python3
"""画面に出る文だけを一つの表にし、くさい形を数える。使い方：python3 kazoe.py <nuku.mjs が書いた zen.json> [表の出力.tsv]"""
import json, re, sys, collections
Z = json.load(open(sys.argv[1])); ja = re.compile('[ぁ-んァ-ヶ一-龥]')
# 出ない物：確認用・作る者の覚え・敵の仕事の札・触覚の表・記録や誤りの文
NAI = re.compile(r'hakaru|no_bamen|yubi|worker|/engine|/world\.js|stream|/net\.js|geo-|/rigs|chikei|/ishi|tairiku|/terrain|/audio|/sora|aizu|/haiza|/props|kihon|/movie/(eiga|hon_owari|hon_tk|dougu)')
def shu(o):
    f, v, x = o['f'], o['v'], o['ctx']
    if NAI.search(f): return
    if 'index.json' in f:
        k = re.sub(r'\d+', '#', x)
        return {'/bells/#/name': '鐘の名', '/sites/#/name': '地名', '/regions/#/name': '地名', '/sites/#/boss/name': '主の名', '/sites/#/mech/#/s': '触る札', '/sites/#/mech/#/do': '触る札', '/sites/#/items/#/name': '品の名', '/sites/#/npc/name': '人の名'}.get(k)
    if 'pick.json' in f:
        if re.search(r'/(haptic|push)/', x) or x.endswith('/by'): return
        return '品の名' if x.endswith('/name') else '品の効果'
    if len(v) > 110 or re.search(r'float|vec[234]|gl_|=>|/\*|;\s*$|</', v): return
    if re.search(r'が無い|を読めない|が読めない|作れない|でない$|変わった|知らない|足りない$|消えた（|動かない', v) and not re.search(r'[。、]', v): return
    for p, k in (('kakioki', '書き置き'), ('yurai', '由来'), ('shiraberu', '調べる'), ('stand.js', '主の名'), ('fuyashi', None), ('no_na', '地名'), ('mech/', '触る札'), ('mech.js', None)):
        if p in f: 
            if p == 'no_na' and not re.search(r'[の]', v): return
            if p == 'mech/' and re.search(r'[（(／]|m$|[a-z]{3}', v): return
            return k
    if re.search(r'tenkuu/(kami_mono|no_buki)', f): return '由来' if '。' in v else '品の効果' if '|' in v else '品の名'
    if 'gaitou' in f: return '品の効果' if '|' in v or '特性' in v else '品の名'
    if f.endswith('tenkuu/teki.js') and re.search('[、。\n]|ない|から', v): return '石碑'
    return '知らせ・釦・設定'
KATA = [
 ('打ち消しで結ぶ', lambda v: re.search(r'(ない|無い|いない|居ない|なかった|ぬ|ず)。?$', v) and re.search('[。、]', v)),
 ('「〜でない・〜ではなく」の種明かし', lambda v: re.search(r'(では?ない|では?なく|じゃない)', v)),
 ('「だけ」「片方」で含みを持たせる', lambda v: re.search(r'だけ|片方|一つだけ', v)),
 ('まだ・もう・今も', lambda v: re.search(r'まだ|もう[^ー一]|今も|いまも|そのまま', v)),
 ('残る・跡・途中・止まっている', lambda v: re.search(r'残(る|って|した|り)|跡|止まって|のまま|途中', v)),
 ('短く切った二つ目の文が落ち', lambda v: (q := [t for t in re.split('[。\n]', v) if t]) and len(q) > 1 and len(q[-1]) <= 11),
 ('数の合わなさ・一つ多い少ない', lambda v: re.search(r'合わない|一つ(足りない|多い|少ない|低い|減)|人数|数より', v)),
 ('命令や格言の口ぶり', lambda v: re.search(r'(者から|だけの者|者は.*(ない|多い)|葬れ|還る|待て$|急げ$)', v)),
 ('古めの打ち消しの名（〜ぬ・〜なき・〜ずの）', lambda v: len(v) < 16 and re.search(r'(らぬ|れぬ|かぬ|ぬ[一-龥]|なき|ずの|らず|ざる)', v)),
]
R = []; mi = set()
for o in Z:
    v = o['v'].strip('　 ')
    if not ja.search(v): continue
    k = shu(o)
    if k and (o['f'], v) not in mi: mi.add((o['f'], v)); R.append((k, o['f'], o['l'], v, [n for n, t in KATA if t(v)]))
C = collections.Counter(r[0] for r in R); print('画面に出る言葉', len(R), '種', dict(C))
bun = [r for r in R if r[0] in ('由来', '書き置き', '調べる', '石碑') or '。' in r[3]]; print('文', len(bun), ' 字数の平均', round(sum(len(r[3]) for r in bun) / len(bun), 1), ' 26字を越える', sum(len(r[3]) > 26 for r in bun))
for n, _ in KATA: print(f'{sum(n in r[4] for r in R):5} {n}　', {k: sum(n in r[4] and r[0] == k for r in R) for k in ('由来', '書き置き', '調べる', '石碑', '主の名')})
print('どれか一つ', sum(bool(r[4]) for r in bun), '/', len(bun), '　二つ以上', sum(len(r[4]) > 1 for r in bun))
if len(sys.argv) > 2:
    with open(sys.argv[2], 'w') as w:
        w.write('種類\t出どころ\t行\t文\tくさい形\n')
        for r in sorted(R, key=lambda r: (r[0], r[1], r[2])): w.write('\t'.join([r[0], r[1], str(r[2]), r[3].replace('\n', '⏎'), '／'.join(r[4])]) + '\n')
