#!/usr/bin/env python3
"""合格した名（docs/110 §5）を本体へ当てる。使い方：python3 namae.py <choso/dev> [--miru]
引用符で挟まれた名と、文の中の決まった呼び名だけを替える。番号（id）は変えない。二度流しても壊れない。世界の索引の名は js/yomeru.js が読んだ直後に替える。"""
import sys, json, re, pathlib
D = pathlib.Path(sys.argv[1]); miru = '--miru' in sys.argv; n = 0
NA = {'大書庫': '写しの間', '鐘守の砦': '撞き手の砦', '釣鐘守の具足': '撞き手の具足', '鐘守の六郎太': '撞き手の六郎太', '残り火運び': '朝待ちの提灯', '血煙': '煤の蚊柱', '王の帰還': '王が起きた',
 '司祭の黄衣': 'くちなしの法衣', '竜鱗の外套': '逆さ鱗の外套', '竜鱗の具足': '逆さ鱗の具足', '落ちた巨人兵': '落ちた鉄の人', '人攫いの網打ち': '生け捕りの網打ち', '黒淵の主': '鐘呑みの鰻', '火種の兄弟': '火打ちの兄弟',
 '影の谷': '日陰の谷', '影の境': '日の境', '白羽の大槍': '白羽の長槍', '門破りの大弓': '門破りの強弓', '神兵の弩': '神兵の石弓', '三つ穴の連弩': '三つ穴の石弓', '弩': '石弓'}
BUKI = {'錆びた直剣': '錆びた剣', '踊り子の曲刀': '幕間の反り刀', '残り火の刀': '炭入れの刀', '隕鉄のフレイル': '釘寄せの振り玉', '星見の長剣': '舵番の物差し', '砂蛇の曲刀': '砂蛇の反り刀', '真珠採りの曲刀': '真珠採りの反り刀', '珊瑚の曲刀': '珊瑚の反り刀',
 '氷河の大曲刀': '氷河の大反り', '逆波の大曲刀': '逆波の大反り', 'かまどの大曲刀': 'かまどの大反り', '尖塔の大槍': '尖塔の長槍', '衝角の大槍': '衝角の長槍', '軍旗の斧槍': '軍旗のなぎ槍', '長鎌の斧槍': '長鎌のなぎ槍', '大さそりの斧槍': '大さそりのなぎ槍', '風見の斧槍': '風見のなぎ槍',
 '火輪のフレイル': '火輪の振り玉', '三連のフレイル': '三連の振り玉', '日輪の大弓': '日輪の強弓', '攻城の大弓': '攻城の強弓', '氷柱の大弓': '氷柱の強弓', '鯨尾の大斧': '鯨尾のまさかり', '火山割りの大斧': '火山割りのまさかり', '鐘楼の大斧': '鐘楼のまさかり',
 '葬列の大剣': '葬列の剣', '岩床の大剣': '岩床の剣', '砕氷の大剣': '砕氷の剣', '岩塩の大槌': '岩塩の槌', '砲口の大槌': '砲口の槌', '月の大鎌': '月の鎌', '肋骨の大鎌': '肋骨の鎌', '霜月の大鎌': '霜月の鎌'}
SHU = {'sword': '一振り　剣', 'longsword': '一振り　長剣', 'greatsword': '一振り　両手剣', 'curved': '一振り　反り刀', 'greatcurved': '一振り　大反り', 'drawblade': '一振り　刀', 'spear': '一本　槍', 'greatspear': '一本　長槍', 'halberd': '一本　なぎ槍', 'oar': '一本　櫂', 'harpoon': '一本　銛',
 'axe': '一挺　手斧', 'greataxe': '一挺　まさかり', 'hammer': '一挺　小槌', 'greathammer': '一挺　大木槌', 'scythe': '一挺　草刈り鎌', 'bow': '一張り　弓', 'greatbow': '一張り　強弓（つよゆみ）', 'colossal': '一荷　担ぎ物', 'anchor': '一荷　錨', 'flail': '一荷　振り玉', 'shield': '一枚　盾'}
def kaku(p, s, t):
    if s != t and not miru: p.write_text(t)
for p in [*D.glob('js/**/*.js'), D / 'shisan/assets/tenkuu/machi.json', D / 'katachi/tenkuu/machi.mjs', *D.glob('dougu/te/*.js')]:
    s = t = p.read_text()
    if p.name == 'yomeru.js': continue
    for a, b in NA.items():
        for q in '\'"`':
            n += t.count(q + a + q); t = t.replace(q + a + q, q + b + q)
    for a, b in (('強靭度', '踏ん張り'), ('空から落ちた巨人兵\\n動く者あり', '空から落ちた鉄の人\\n動く者あり')): n += t.count(a); t = t.replace(a, b)
    if p.name == 'kami_mono.js': t = t.replace("name: '石弓', rule", "name: '一張り　石弓', rule").replace("name: '鎖', rule", "name: '一荷　鎖', rule")
    kaku(p, s, t)
P = D / 'shisan/assets/arsenal/pick.json'; s = P.read_text(); J = json.loads(s)
for o in J['weapon'].values():
    if o['name'] in BUKI: o['name'] = BUKI[o['name']]; n += 1
for k, v in SHU.items():
    if J['class'][k]['name'] != v: J['class'][k]['name'] = v; n += 1
t = json.dumps(J, ensure_ascii=False, separators=(',', ':')); n += t.count('強靭度'); t = t.replace('強靭度', '踏ん張り'); kaku(P, s, t + ('\n' if s.endswith('\n') else ''))
P = D / 'js/yomeru.js'; s = P.read_text()
if '遺灰蔵' not in s: kaku(P, s, s.replace("'硝子眼の窯': 'ガラスの目の窯'", "'硝子眼の窯': 'ガラスの目の窯', '遺灰蔵': '骨壺倉'")); n += 1
print('替えた', n)
