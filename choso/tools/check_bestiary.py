"""図鑑と主の検査。 python tools/check_bestiary.py [--json 出力先] [--quiet]
 見るもの：数・重なり（敵＝体×役×問い、主＝体×問い×決め技）・公平さの数字・地方ごとの配り方・実装の有無。
 紙の上にしか無い物を「ある」と数えない。違反が一つでもあれば終了コード1。"""
import json, os, re, sys, glob, subprocess, collections
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = lambda *a: os.path.join(R, *a)
REG = ['shio', 'ashi', 'oto', 'kuro', 'sake', 'shimo']; NAME = dict(shio='白塩の原', ashi='葦の沈み森', oto='段々の王都', kuro='黒砂の炉浜', sake='大裂け目', shimo='霜鳴きの嶺')
KINDS, KREG, KNAT, BOSS, BUNI, BREG = 120, 18, 10, 166, 113, 28
BODY = {'humanoid', 'giant', 'quadruped', 'arthropod', 'serpent', 'winged', 'manyarm', 'blob', 'swarm', 'rooted', 'twin', 'rider'}
TYPES = {'strike', 'sweep', 'thrust', 'grab', 'shot', 'area', 'ring', 'bite', 'call'}
bad, warn = [], []; noaim = set()
def load(p):
    try: return json.load(open(p, encoding='utf-8'))
    except FileNotFoundError: return None
    except Exception as e: bad.append(('読めない', os.path.relpath(p, R), str(e)[:120])); return None
def norm(s): return re.sub(r'[\s、。？?！!「」・,.（）()]', '', str(s or ''))
def grams(s): s = norm(s); return {s[i:i + 2] for i in range(len(s) - 1)}
def like(a, b): a, b = grams(a), grams(b); return len(a & b) / max(1, len(a | b))
def get(d, *ks, default=None):
    for k in ks:
        if isinstance(d, dict) and d.get(k) not in (None, '', []): return d[k]
    return default
def timing(who, atks, boss=False):
    """初手の溜め・追尾の切れ目・判定の長さ・隙"""
    if not atks: bad.append(('技が無い', who, '')); return
    for a in atks:
        if not isinstance(a, dict): bad.append(('技の書式', who, str(a)[:60])); continue
        n = a.get('name', '?'); w, ai, ac, rc = (get(a, *k) for k in (('wind', 'windup', 'wind_up'), ('aim', 'track_gap', 'track'), ('act', 'active'), ('rec', 'recovery', 'opening'))); ch = a.get('chain') or a.get('follow'); call = a.get('type') == 'call'
        if boss and ai is None: noaim.add(who); ai = .20
        miss = [k for k, v in (('溜め', w), ('追尾の切れ目', ai), ('隙', rc)) if not isinstance(v, (int, float))]
        if miss: bad.append(('数字が無い', who, f"{n}: {'・'.join(miss)}")); continue
        if a.get('type') not in TYPES and not boss: warn.append(('技の種類が不明', who, f"{n}: {a.get('type')}"))
        if not ch and w < .80 - 1e-9: bad.append(('初手の溜め', who, f'{n} {w:.2f}s < 0.80s'))
        if ch and w < .50: bad.append(('続き技の溜め', who, f'{n} {w:.2f}s < 0.50s'))
        if w > 1.70 and not call: bad.append(('溜めが長すぎる', who, f'{n} {w:.2f}s > 1.70s'))
        if ai < .20 - 1e-9: bad.append(('追尾の切れ目', who, f'{n} {ai:.2f}s < 0.20s'))
        if isinstance(ac, (int, float)) and ac > .30 + 1e-9: bad.append(('判定が長い', who, f'{n} {ac:.2f}s > 0.30s'))
        big = (a.get('dmg') or 0) >= 36; need = (.9 if boss else .65) if not ch else .5
        if boss and big and not ch: need = 2.1
        elif big and not ch: need = max(need, 1.0)
        if rc < need - 1e-9: bad.append(('隙が短い', who, f'{n} {rc:.2f}s < {need:.2f}s'))
        if not a.get('tell') or not a.get('answer'): bad.append(('合図か答えが無い', who, n))
        if (a.get('dmg') or 0) > 60: bad.append(('一撃が重すぎる', who, f"{n} {a['dmg']}"))
# ---------- 実装されている種類（コードから数える） ----------
def implemented():
    have = {}; g = lambda f: open(P('game/js', f), encoding='utf-8').read() if os.path.exists(P('game/js', f)) else ''
    s = g('game.js'); m = re.search(r'const MK = \{(.*?)\};', s, re.S); [have.setdefault(k, 'game.js') for k in re.findall(r"(?:^|[,{\s])'?(\w+)'?\s*:", m.group(1) if m else '') if k in ('axe', 'spear', 'elite', 'boss_oldrek')]
    for k in ('axe', 'spear', 'elite', 'boss_oldrek'):
        if re.search(rf"\b{k}\b", s): have.setdefault(k, 'game.js')
    s = g('foes.js'); i = s.find('export const FOES'); [have.setdefault(k, 'foes.js') for k in re.findall(r'^  (\w+): \{\s*$', s[i:], re.M)]
    if 'export const HOUND' in g('quad.js'): have.setdefault('hound', 'quad.js')
    s = g('creatures.js') + g('creatures_jobs.js') + g('creatures_beasts.js'); i = s.find('FOES'); [have.setdefault(k, 'creatures.js') for k in re.findall(r'^\s*(?:FOES\.)?(\w+)(?:: \{| = \{)\s*make', s[i:], re.M)]; 
    for m in re.finditer(r"^\s*def\('(\w+)', \{(?:\s*asset: '?([\w]+)'?)?", s, re.M):  # 素材まで揃って初めて「ある」
        a = m.group(2) or 'c_' + m.group(1)
        if a == 'null' or all(os.path.exists(P('game/assets/chars', a + e)) and os.path.getsize(P('game/assets/chars', a + e)) > 0 for e in ('.bin', '.json', '_color.webp', '_normal.webp', '_orm.webp')): have.setdefault(m.group(1), 'creatures.js')
        else: warn.append(('コードはあるが素材がまだ', m.group(1), a))
    return have
have = implemented()
# ---------- 敵 ----------
B = load(P('design/bestiary.json')) or {'foes': []}; foes = B['foes']; ids = {f['id'] for f in foes}; files = {r: load(P('design/bosses', r + '.json')) for r in REG}
props = []
for r in REG:
    d = files[r]
    for f in ([dict(f, id=f.get('id') or f.get('k')) for f in get(d, 'native_foes', 'foes', 'natives', default=[]) if isinstance(f, dict)] if isinstance(d, dict) else []):
        if isinstance(f, dict) and f.get('id') and f['id'] not in ids and f['id'] not in set(B.get('merged', {})): props.append((r, f['id']))
c = collections.Counter(f['id'] for f in foes); [bad.append(('idが重なる', k, '')) for k, n in c.items() if n > 1]
key = {}
for f in foes:
    w = f"{f['id']}（{f['name']}）"
    for k in ('name', 'body', 'size', 'silhouette', 'role', 'asks', 'attacks', 'idle', 'relations', 'tide', 'sound', 'weak', 'drops'):
        if not f.get(k): bad.append(('欄が空', w, k))
    if f['body'] not in BODY: bad.append(('知らない体', w, f['body']))
    k = (f['body'], f['role'], norm(f['asks'])); 
    if k in key: bad.append(('同じ敵（体×役×問い）', w, key[k]))
    key[k] = w
    if not 2 <= len(f['attacks']) <= 4: bad.append(('技の数', w, f"{len(f['attacks'])}（2〜4）"))
    for q in f.get('relations', []):
        if q['to'] not in ids: bad.append(('関わる相手が居ない', w, q['to']))
    timing(w, f['attacks'])
    if f.get('state') in ('candidate', 'ready') and f['id'] not in have: bad.append(('実装済みと書いてあるがコードに無い', w, ''))
for i, a in enumerate(foes):
    for b in foes[i + 1:]:
        q = like(a['asks'], b['asks'])
        if q > .45: (bad if a['body'] == b['body'] or q > .7 else warn).append(('問いが似すぎ', f"{a['id']}・{b['id']}", f"{q:.2f} 「{a['asks']}」「{b['asks']}」"))
        if like(a['silhouette'], b['silhouette']) > .6: bad.append(('影の形が同じ', f"{a['id']}・{b['id']}", a['silhouette']))
UNIFORM = re.compile('騎士|司教|司祭|王の|王家|国王|女王|貴族|貴人|処刑|暗殺|刺客|兵士|溺れ兵|巨人|悪魔|竜|ドラゴン|ゾンビ|魔術|聖堂|グール|ゴーレム|勇者|剣聖|亡者|骸骨|ナイト|ロード')
for f in foes:
    m = UNIFORM.search(f['name'] + f['silhouette'] + f['idle'])
    if m: bad.append(('ジャンルの制服', f"{f['id']}（{f['name']}）", m.group()))
rows = []
for r in REG:
    k = [f for f in foes if r in f['regions']]; n = [f for f in k if f.get('native') == r]; hv = [f for f in k if f['id'] in have]
    if len(k) < KREG: bad.append(('地方の種類が足りない', NAME[r], f'{len(k)} < {KREG}'))
    if len(n) < KNAT: bad.append(('固有の種類が足りない', NAME[r], f'{len(n)} < {KNAT}'))
    rows.append([r, len(k), len(n), len(hv), len([f for f in n if f['id'] in have])])
if len(foes) < KINDS: bad.append(('敵の種類が足りない', '全域', f'{len(foes)} < {KINDS}'))
hum = sum(f['body'] == 'humanoid' for f in foes) / max(1, len(foes))
# ---------- 主 ----------
RV = load(P('design/bosses/_review.json')) or {}; CLS = RV.get('classes', {}); bos = []; brow = {}
for r in REG:
    d = files[r]; L = d if isinstance(d, list) else get(d, 'bosses', default=[]) if d else []
    if isinstance(L, dict): L = [dict(v, id=k) for k, v in L.items()]
    L = [b for b in L if isinstance(b, dict)]; brow[r] = L
    if d is None: bad.append(('主の設計がまだ無い', NAME[r], f'design/bosses/{r}.json'))
    elif len(L) < BREG: bad.append(('主が足りない', NAME[r], f'{len(L)} < {BREG}'))
    for b in L: bos.append((r, b))
SYN = dict(bird='winged', tree='rooted', crab='arthropod', mounted='rider', spider='arthropod', insect='arthropod', snake='serpent', many='manyarm', octopus='manyarm', slime='blob', other='other', hound='quadruped', beast='quadruped')
def body(b):
    for k in ('body', 'archetype', 'rig'):
        v = str(b.get(k) or '').strip().lower(); v = SYN.get(v, v)
        if v in BODY or v == 'other': return v
    return CLS.get(b.get('id'), {}).get('body', '')
def sig(b): s = get(b, 'signature', 'sig', 'signature_move', default=''); k = CLS.get(b.get('id'), {}); return (norm(get(s, 'verb', default='')), norm(get(s, 'name', default='')) + norm(get(s, 'desc', 'what', default=''))) if isinstance(s, dict) else (k.get('verb', ''), norm(s) or k.get('sig', ''))
def ask(b): return str(get(b, 'asks', 'question', 'ask', default=''))
def var(b): return bool(get(b, 'variant_of', 'variantOf', 'reuse')) or b.get('unique') is False
bk = {}
for r, b in bos:
    w = f"{r}/{b.get('id', '?')}（{b.get('name', '?')}）"
    for lab, v in (('体の型（_review.json の classes に無い）', body(b)), ('問い', ask(b)), ('決め技', sig(b)[1]), ('潮の規則', get(b, 'tide_rule', 'tide')), ('影の形', b.get('silhouette'))):
        if not v: bad.append(('主の欄が空', w, lab))
    mv = get(b, 'attacks', 'moves', default=[]); op = [get(m, 'opening', 'rec', default=0) for m in mv if isinstance(m, dict)]
    if op and max(op) < 2.1: bad.append(('大きな隙が無い主', w, f'最大 {max(op):.1f}s < 2.1s'))
    if len(mv) > 8: warn.append(('技が多い主', w, f'{len(mv)}'))
    m = UNIFORM.search(str(b.get('name', '')) + str(b.get('silhouette', '')))
    if m: bad.append(('ジャンルの制服（主）', w, m.group()))
    if b.get('id') in bk: bad.append(('主のidが重なる', w, bk[b['id']]))
    bk[b.get('id')] = w; timing(w, get(b, 'attacks', 'moves', default=[]), True)
for i, (r, a) in enumerate(bos):
    for s, b in bos[i + 1:]:
        if var(a) or var(b) or body(a) != body(b) or not body(a) or body(a) == 'other': continue
        q, g, v = like(ask(a), ask(b)), like(sig(a)[1], sig(b)[1]), sig(a)[0] == sig(b)[0] != ''; w = f"{r}/{a.get('id')} と {s}/{b.get('id')}"
        if norm(ask(a)) == norm(ask(b)) or q > .5 or (v and (q > .28 or g > .28)): bad.append(('着替えただけの同じ主', w, f'問い{q:.2f} 決め技{g:.2f} 動詞{"同じ" if v else "違う"}'))
        elif v: warn.append(('体と動詞が同じ主', w, f'問い{q:.2f}'))
uni = [b for _, b in bos if not var(b)]; bhave = [k for k in have if k.startswith('boss_')]; onpaper = [b for _, b in bos if b.get('id') not in have]
for lab, n, need in (('主の総数', len(bos), BOSS), ('固有の設計の主', len(uni), BUNI)):
    if n < need: bad.append((lab + 'が足りない', '全域', f'{n} < {need}'))
oth = [f"{r}/{b.get('id')}" for r, b in bos if body(b) == 'other']
if oth: bad.append(('体の型が other のまま', f'{len(oth)}体', '、'.join(oth)))
openfix = [c for c in RV.get('corrections', []) if c.get('state') == '未解決']
if openfix: bad.append(('審査の指示が未解決', f'{len(openfix)}件', 'design/bosses/_review.json'))
if noaim: bad.append(('追尾の終わり（判定の0.20秒以上前）が書かれていない主', f'{len(noaim)}体', '、'.join(sorted(x.split('（')[0] for x in noaim))[:400]))
bb_ = collections.Counter((r, body(b)) for r, b in bos if body(b))
for (r, k), n in bb_.items():
    if n > (8 if k == 'humanoid' else 6): bad.append(('同じ体の主が多すぎる', NAME[r], f'{k} {n}体'))
for r in REG:
    k = {body(b) for b in brow[r] if body(b)}
    if len(brow[r]) >= 10 and len(k) < 9: bad.append(('主の体の種類が少ない', NAME[r], f'{len(k)} < 9：' + '・'.join(sorted(k))))
# ---------- 動く動きの数字（コードの実測を図鑑と突き合わせる） ----------
JS = r"""
import { registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url'; const G = process.argv[2];
registerHooks({ resolve: (s, c, n) => s === 'three' ? { url: pathToFileURL(G + '/vendor/three.module.js').href, shortCircuit: true, format: 'module' } : n(s, c), load: (u, c, n) => u.endsWith('.js') && u.startsWith('file:') ? n(u, { ...c, format: 'module' }) : n(u, c) });
const m = await import(pathToFileURL(G + '/js/moves_creatures.js').href); const o = {}; for (const [k, C] of Object.entries(m.MC)) for (const [n, c] of Object.entries(C)) { const e = []; for (const h of [c.hit, c.hit2, c.hit3]) if (h) e.push([h[0], h[1], h[2] ?? 0]); for (const q of ['boom', 'ring', 'shoot', 'call']) if (c[q]) e.push([c[q][0], c[q][0], 0]); if (c.cast) e.push([c.cast[0] + c.cast[2], c.cast[0] + c.cast[2], 0]); e.sort((a, b) => a[0] - b[0]); for (let i = e.length - 1; i > 0; i--) if (e[i][0] <= e[i - 1][1] + .12) { e[i - 1] = [e[i - 1][0], Math.max(e[i - 1][1], e[i][1]), Math.max(e[i - 1][2], e[i][2])]; e.splice(i, 1); } if (e.length) (o[k] ??= {})[n] = { ev: e, track: c.track ?? null, track2: c.track2 ?? null, len: c.len, chain: c.chain ?? null, follow: !!c.follow, open: !!c.open, last: c.last ?? null, tell: c.cast?.[2] ?? null, hold: !!c.hold }; } console.log(JSON.stringify({ o, cc: Object.fromEntries(Object.entries(m.CC).map(([k, L]) => [k, L.map(x => [x.near, x.far, x.c, x.p ?? 0])])), names: Object.fromEntries(Object.entries(m.MC).map(([k, C]) => [k, Object.keys(C)])) }));
"""
meas = 0
if os.path.exists(P('game/js/moves_creatures.js')):
    try:
        import tempfile
        with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False) as t: t.write(JS)
        q = subprocess.run(['node', '--no-warnings', t.name, os.path.abspath(P('game'))], capture_output=True, text=True, timeout=60); os.unlink(t.name)
        if q.returncode: bad.append(('動きを読めない', 'moves_creatures.js', q.stderr.strip()[-200:]))
        else:
            js = json.loads(q.stdout)
            for k, L in js['cc'].items():  # 届く間合いに穴が無いか、名の無い技を呼んでいないか
                for a, b, c, p_ in L:
                    for n in c:
                        if n not in js['names'][k] and n not in ('sweep', 'rush'): bad.append(('無い技を呼ぶ', k, n))
                iv = sorted((a, b) for a, b, c, p_ in L); top = iv[0][1]
                for a, b in iv[1:]:
                    if a > top + .05: bad.append(('間合いの穴', k, f'{top:.1f}〜{a:.1f}m に技が無い'))
                    top = max(top, b)
            for k, C in js['o'].items():
                for n, c in C.items():
                    meas += 1; w = f'{k}.{n}'; e = c['ev']; s0 = e[0][0]
                    if not c['follow'] and s0 < .80 - 1e-6: bad.append(('動きの溜め', w, f'{s0:.2f}s'))
                    if c['follow'] and s0 < .50: bad.append(('続き技の溜め', w, f'{s0:.2f}s'))
                    if c['track'] is None: bad.append(('追尾の終わりが無い', w, ''))
                    elif s0 - c['track'] < .20 - 1e-6: bad.append(('動きの追尾の切れ目', w, f"{s0 - c['track']:.2f}s"))
                    for a in e:
                        if a[1] - a[0] > .36: bad.append(('判定が長い', w, f'{a[1] - a[0]:.2f}s'))
                    for a, b in zip(e, e[1:]):
                        if b[0] - a[1] < .50 - 1e-6: bad.append(('二つの判定が近い', w, f'{b[0] - a[1]:.2f}s'))
                    big = max(a[2] for a in e) >= 36; need = 1.0 if big else .65
                    if not c['chain'] and not c['hold'] and c['len'] - e[-1][1] < need - 1e-6: bad.append(('動きの隙', w, f"{c['len'] - e[-1][1]:.2f}s < {need}s"))
    except FileNotFoundError: warn.append(('node が無い', '動きの実測を飛ばした', ''))
# ---------- 報告 ----------
if '--quiet' not in sys.argv:
    print('== 敵 =='); print(f"紙の上 {len(foes)} 種（目標 {KINDS}）　コードにあるもの {len([f for f in foes if f['id'] in have])} 種　審査を通った ready {sum(f.get('state') == 'ready' for f in foes)} 種　人型の割合 {hum:.0%}")
    print('  地方      種類 固有 動く種類 動く固有'); [print(f'  {r:<9}{a:>4}{b:>5}{x:>8}{y:>8}') for r, a, b, x, y in rows]
    bc = collections.Counter(f['body'] for f in foes); bi = collections.Counter(f['body'] for f in foes if f['id'] in have); print('  体ごと（動く/紙）：' + '　'.join(f'{k} {bi[k]}/{n}' for k, n in bc.most_common()))
    print('== 主 =='); print(f'紙の上 {len(bos)} 体（目標 {BOSS}）　うち固有 {len(uni)}（目標 {BUNI}）'); print(f"**紙の上にしか無い主 {len(onpaper)} 体**　コードにある主 {len(bhave)} 体（{'・'.join(sorted(bhave)) or 'なし'}）"); [print(f'  {r:<9}{len(brow[r]):>4} / {BREG}') for r in REG]
    if props: print(f'図鑑にまだ入れていない地方班の提案 {len(props)} 種：' + ' '.join(f'{r}/{i}' for r, i in props[:40]))
    print(f'== 動きの実測 {meas} 技 =='); g = collections.defaultdict(list); [g[k].append((a, b)) for k, a, b in bad]; print(f'== 違反 {len(bad)} 件 ==')
    for k, L in sorted(g.items(), key=lambda x: -len(x[1])): print(f'[{k}] {len(L)}件'); [print('   ', a, b) for a, b in L[:12]]; (len(L) > 12) and print(f'    …ほか {len(L) - 12} 件')
    g = collections.Counter(k for k, _, _ in warn); print('注意 ' + '　'.join(f'{k} {n}' for k, n in g.items())); 
    if '--warn' in sys.argv: [print('   ', *w) for w in warn]
if '--json' in sys.argv: json.dump(dict(foes=len(foes), foes_impl=len([f for f in foes if f['id'] in have]), bosses=len(bos), unique=len(uni), bosses_paper_only=len(onpaper), bosses_impl=bhave, regions=rows, bad=bad, warn=warn), open(sys.argv[sys.argv.index('--json') + 1], 'w'), ensure_ascii=False, indent=1)
sys.exit(1 if bad else 0)
