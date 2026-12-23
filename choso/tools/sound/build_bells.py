"""世界の鐘に一つずつ声を与える。design/regions/*.json の鐘 → index.json の bells。
高さはその地方の旋法から、同じ地方で重ならないように選ぶ。主な鐘は手で決める（BIG）"""
import json, glob, os, hashlib
R = os.path.dirname(os.path.abspath(__file__)) + '/../..'
MODE = dict(shima=(50, [0, 2, 3, 5, 7, 8, 10]), shio=(57, [0, 2, 3, 5, 7, 9, 10]), ashi=(52, [0, 1, 3, 5, 7, 8, 10]), oto=(48, [0, 2, 3, 5, 7, 8, 11]), kuro=(55, [0, 1, 3, 4, 6, 7, 9, 10]), sake=(59, [0, 2, 4, 6, 7, 9, 10]), shimo=(57, [0, 3, 5, 7, 10]))
BIG = {'shima_0': dict(m=50, t=13, warp=.002, tierce=1.19, crack=0), 'shima_1': dict(m=57, t=11, warp=.004, crack=0)}  # 最初の鐘＝動機の主音 D、崖の鐘＝属音 A
VOICE = dict(humanoid='soldier', giant='giant', quadruped='hound', winged='hound', arthropod='diver', serpent='diver', blob='diver', swarm='diver', rooted='monk', twin='monk', rider='knight', manyarm='giant')
def foes():  # 図鑑の敵 → [声の組, 高さ]。専用の声ができるまでの借り物（docs/16 S16）
    p = R + '/design/bestiary.json'; L = json.load(open(p))['foes'] if os.path.exists(p) else []; mine = {'axe', 'spear', 'elite', 'knight', 'archer', 'monk', 'diver', 'giant', 'hound'}
    return {f['id']: [VOICE.get(f.get('body'), 'soldier'), round(min(1.5, max(.55, (1.8 / max(.3, float(f.get('size') or 1.8))) ** .45)), 2)] for f in L if f['id'] not in mine}
def run():
    out = {}
    for f in sorted(glob.glob(R + '/design/regions/*.json')):
        j = json.load(open(f)); rg = j.get('id', os.path.basename(f)[:-5]); root, sc = MODE.get(rg, MODE['shima']); used = []; B = [(s['bell'].get('id') or s['id'], s) for s in j['sites'] if s.get('bell')]
        for i, (k, s) in enumerate(B):
            h = int(hashlib.md5(k.encode()).hexdigest(), 16); C = [root - 12 + q + 12 * o for o in (0, 1) for q in sc]; C = [m for m in C if m not in used] or C; m = root - 12 if s.get('kind') == 'legacy' and root - 12 not in used else C[h % len(C)]; used.append(m)
            w = s.get('level', 1); nm = s['bell'].get('name', ''); out[k] = BIG.get(k) or dict(m=m, t=round(8 + (h >> 8) % 60 / 10 + (4 if s.get('kind') == 'legacy' else 0), 1), warp=round((h >> 16) % 12 / 1000, 4), tierce=[1.19, 1.2, 1.17, 1.25][(h >> 24) % 4], crack=int(any(c in nm for c in '底錆沈煤黙')))
    p = R + '/game/assets/audio/index.json'; J = json.load(open(p)); J['bells'] = out; J['foes'] = foes(); json.dump(J, open(p, 'w'), separators=(',', ':'), ensure_ascii=False); print(len(out), '個の鐘')
if __name__ == '__main__': run()
