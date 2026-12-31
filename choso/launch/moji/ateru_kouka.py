#!/usr/bin/env python3
"""品の効果（pick.json）を、計算（js/arms.js）に合わせた体言止めにする。使い方：python3 ateru_kouka.py <choso/dev> [--miru]
武器は性質（trait）の番号から文を起こすので、同じ効果は必ず同じ文になる。二度流しても壊れない。"""
import sys, json, pathlib
P = pathlib.Path(sys.argv[1]) / 'shisan/assets/arsenal/pick.json'; raw = P.read_text(); D = json.loads(raw); n = []
p = lambda v: f'{round(v * 100)}%'
BUN = {
 'ember': lambda v: '攻撃で敵が炎上', 'frost': lambda v: '攻撃を重ねると敵が凍結', 'salt': lambda v: '攻撃を重ねると敵が停止',
 'thorn': lambda v: f'被弾時、敵へダメージ反射|{p(v)}', 'flip': lambda v: f'鐘を鳴らした後、一定時間の威力|+{p(v * 2)}',
 'ext': lambda v: f'連撃の段ごとに威力上昇|+{p(v / 2)}', 'sand': lambda v: '攻撃時、確率で敵の目潰し|50%', 'splash': lambda v: '攻撃時、周囲へ水の衝撃',
 'pull2': lambda v: '連撃の最後と溜め攻撃で敵を引き寄せ', 'root': lambda v: '連撃の最後と溜め攻撃で敵を拘束',
 'echo': lambda v: f'攻撃に遅れて二撃目が発生|威力{p(v)}', 'leech': lambda v: f'攻撃命中時の体力回復|+{v}', 'run': lambda v: f'ダッシュ攻撃の威力|+{p(v)}',
 'follow': lambda v: '踏み込み距離|+35%', 'push': lambda v: '吹き飛ばし強化', 'punch': lambda v: '吹き飛ばし強化' }
# 握りから刃先までが、同じ種より目立って長い物（操作の部屋の実測）。効果の前に一行足す
NAGA = {'hobashira': '長い間合い|3.0m'}
for i, o in D['weapon'].items():
    if i in NAGA and not any(a['k'] == 'naga' for a in o['answers']): o['answers'].insert(0, {'by': '癖', 'k': 'naga', 'text': ''})
    if o['class'] == 'shield':  # 盾は守りの文が主。言い方だけ揃える
        T = {'与ダメージによる体力回復': '攻撃命中時の体力回復'}
        f = lambda a: T.get(a['text'], a['text'])
    elif o['class'] in ('bow', 'greatbow') and o['trait']['k'] == 'pierce': f = lambda a: '矢が敵を貫通'
    elif o['trait']['k'] == 'pierce': f = lambda a: '同時に当てた二体目以降への威力|+30%'
    else: f = lambda a, t=o['trait']: BUN[t['k']](t['v']) if t['k'] in BUN else a['text']
    for a in o['answers']:
        b = NAGA[i] if a['k'] == 'naga' else f(a)
        if a['text'] != b: n.append((o['name'], a['text'], b)); a['text'] = b
C = {'yaki_in': '攻撃で敵が炎上\n！被ダメージ|+8%', 'kooritsuita_namida': '攻撃を重ねると敵が凍結\n！スタミナ回復速度|-8%', 'chi_no_kane': '与えたダメージの5%の体力回復\n！最大体力|-10%',
 'hane_kazari': '回避の消費スタミナ|-35%\n！踏ん張り|-20', 'suisou': '致死ダメージを体力1で耐久|10秒に1度\n瀕死時の攻撃力|+30%', 'kabuto_no_o': '吹き飛ばし無効\n踏ん張り|+15'}
for i, b in C.items():
    o = D['charm'][i]
    if o['text'] != b: n.append((o['name'], o['text'], b)); o['text'] = b
for q in n: print('　'.join(q).replace('\n', ' ／ '))
print(len(n), '件')
if '--miru' not in sys.argv and n: P.write_text(json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ('\n' if raw.endswith('\n') else ''))
