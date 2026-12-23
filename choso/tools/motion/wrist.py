"""剣を持つ手首の無理を調べる：前腕まわりのねじれ（回内・回外）と、手首の曲がり。人の限りは ねじれ±90度ほど。焼く時に半分を前腕へ渡しているので、ここでは手だけの分を±60度で見る（肩の回旋で足せる分は別）、曲がり75度ほど"""
import json, sys; from clip import *
j = json.load(open(GAME + '/assets/anim/player.json')); d = np.fromfile(GAME + '/assets/anim/player.bin', '<i2'); ax = (J['handR'] - J['foreR']); ax /= np.linalg.norm(ax)
for n, c in j['clips'].items():
    if c.get('loop'): continue
    a = d[c['o'] // 2:c['o'] // 2 + c['n'] * 87].reshape(-1, 87)[:, BI['handR'] * 4:BI['handR'] * 4 + 4] / 32767.; a /= np.linalg.norm(a, axis=1)[:, None]; tw = np.degrees(2 * np.arctan2(a[:, :3] @ ax, a[:, 3])); tw = (tw + 180) % 360 - 180; b = R.from_quat(a); z = b.apply(ax); bend = np.degrees(np.arccos(np.clip(z @ ax, -1, 1))); w = np.where((np.abs(tw) > 60) | (bend > 80))[0]
    print(f'{n:7s} ねじれ {tw.min():5.0f}〜{tw.max():4.0f}  曲がり {bend.max():3.0f}', f'無理なコマ {len(w)}: {w[0]/c["fps"]:.2f}〜{w[-1]/c["fps"]:.2f}s' if len(w) else '')
