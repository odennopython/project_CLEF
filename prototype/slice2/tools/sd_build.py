# sd_build.py（音の担当 SD、docs/170 §6）：?mix=2 の新しい素材を作り、licenses.json と CREDITS.md に行を足す。
#   使い方：python3 -I tools/sd_build.py <素材の置き場>   （置き場の fs/<id>.mp3＝freesound の試聴 MP3、fs/<id>.json＝作品ページの記録。audio_build.py と同じ形）
#   加工の道具（読み・帯域・切り・輪・揃え・符号化）は audio_build.py の物をそのまま使う。素材は未信頼データ：ffmpeg で PCM へ読むだけ。
#   作る物：
#     amb/home_semi.mp3   ホームの蝉（赤坂・日枝神社の境内、freesound 79086、CC0）の 136 秒を輪に（等電力 3 秒）。RMS −20dBFS（他の床と同じ）
#     sfx/skid_a〜c.mp3   板の金具が路面・手すりを擦る短い音（freesound 655371・655376・348326、CC0）。着地と曲がりの火花（fx.skid）に合わせて鳴らす
import os, sys, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.abspath(sys.argv[1])
sys.argv = [sys.argv[0], RAW, '__none__']   # audio_build は argv[1] を素材の置き場、argv[2:] を「作る名」に読む（ここでは何も作らせない）
sys.path.insert(0, HERE)
import audio_build as AB
SR = AB.SR

def peaks(x, win=0.05, n=3, gap=1.0, skip=0.3):
    # 50ms の RMS の山を、gap 秒以上離して大きい順に n 個（頭 skip 秒は除く）
    w = int(win * SR); r = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, mode='same')); out = []
    r[:int(skip * SR)] = 0
    for _ in range(n):
        i = int(np.argmax(r)); out.append(i); r[max(0, i - int(gap * SR)):i + int(gap * SR)] = 0
    return sorted(out)

def sustained(x, L=0.4, win=0.05, skip=0.3):
    # 擦れ（続く音）の窓を選ぶ：0.4 秒の窓の中の 50ms の RMS の平均 ×（最小／最大）^0.7 が一番大きい所。打ち（カッ）が並んだ所は最小／最大が小さいので選ばれない
    w = int(win * SR); h = w // 2; r = np.array([np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, h)]); k = int(L / (h / SR))
    best, bi = -1, 0
    for i in range(int(skip * SR / h), len(r) - k):
        seg = r[i:i + k]; sc = seg.mean() * (seg.min() / (seg.max() + 1e-12)) ** 0.7
        if sc > best: best, bi = sc, i
    return bi * h, best

def skid():
    # 2026-12-14 作り直し（docs/170 §6.6）：前は山の 0.12 秒前から切っていて、頭に約 0.1 秒の無音・中身は金具が当たる打ちが 2〜3 回並んでいた（外れ）。
    #   今は「0.4 秒の間、続けて大きい所」を選び、窓の頭から切る（立ち上がり 5ms、終わり 0.2 秒で抜く）。400Hz〜7kHz
    for key, nm in (('fs:655371', 'a'), ('fs:655376', 'b'), ('fs:348326', 'c')):
        x = AB.filt(AB.src(key), hp=400, lp=7000); i, sc = sustained(x)
        w = int(0.05 * SR); rr = [np.sqrt((x[j:j + w] ** 2).mean()) for j in range(i, i + int(0.4 * SR), w // 2)]; m = max(rr); i += next(k for k, v in enumerate(rr) if v >= 0.6 * m) * (w // 2)   # 窓の頭を、0.6 倍まで大きくなった所へずらす（火花と同じ瞬間に山が来るように）
        y = AB.fade(x[i:i + int(0.42 * SR)].copy(), 0.005, 0.2)
        y = y * 10 ** ((AB.RMS_T - 20 * np.log10(AB.rms_max(y) + 1e-12)) / 20); y = AB.limit(y, -1.0)
        AB.enc(y, os.path.join(AB.OUT, 'sfx', 'skid_' + nm + '.mp3'), '96k')
        print('skid_' + nm, key, 'from %.2fs' % (i / SR))
        AB.rec('sfx/skid_' + nm + '.mp3', 'sfx', [key], '板の金具が擦れる音（%s）の、0.4 秒続けて大きい所（%.2f 秒から）を 0.42 秒（400Hz〜7kHz）。?mix=2 の着地・曲がりの火花（docs/170 §6.6）' % (key.split(':')[1], i / SR))

def home():
    AB.bed('home_semi', 'fs:79086', 1.0, 136.0, xf=3.0, hp=120, br='64k', how='ホームの蝉：赤坂・日枝神社の境内の蝉（79086）の 1 秒から 136 秒を等電力 3 秒で輪に（120Hz 高域通過）。?mix=2 のホームの床（docs/170 §6）')

def merge():
    # 既存の licenses.json（audio_build.py が書いた物）に、ここで作った行を足す（同じ file の行は差し替える）。CREDITS.md も同じ中身から作り直す
    p = os.path.join(AB.OUT, 'licenses.json'); doc = json.load(open(p))
    files = [f for f in doc['files'] if f['file'] not in {m['file'] for m in AB.MAN}]
    for m in AB.MAN:
        fp = os.path.join(AB.OUT, m['file']); srcs = [dict(AB.meta_of(k), key=k) for k in m['sources']]
        for s in srcs: s['note'] = 'freesound の試聴用 MP3（約 128kbps、元の WAV より質が落ちる版）から作った。元の WAV に替える時は同じ加工で作り直す'
        files.append({'file': m['file'], 'kind': m['kind'], 'bytes': os.path.getsize(fp), 'processing': m['processing'], 'sources': srcs, 'attribution_required': any(s['attribution_required'] for s in srcs)})
    doc['files'] = files
    seen = {(i['author'], i['title'], i['url']) for i in doc['items']}
    for f in files[-len(AB.MAN):]:
        for s in f['sources']:
            k = (s['author'], s['title'], s['url'])
            if k not in seen: seen.add(k); doc['items'].append({'title': s['title'], 'author': s['author'], 'license': s['license'], 'url': s['url'], 'source': s['source']})
    json.dump(doc, open(p, 'w'), ensure_ascii=False, indent=1)
    md = open(os.path.join(AB.OUT, 'CREDITS.md')).read().rstrip('\n').split('\n')
    add = ['', '## ?mix=2 で足した素材（tools/sd_build.py、docs/170 §6。CC0・表示は任意）', ''] + ['- %s — %s（%s）<%s>' % (s['title'], s['author'], s['source'], s['url']) for f in files[-len(AB.MAN):] for s in f['sources']]
    if '## ?mix=2 で足した素材' in '\n'.join(md): md = md[:next(i for i, l in enumerate(md) if l.startswith('## ?mix=2 で足した素材')) - 1]
    open(os.path.join(AB.OUT, 'CREDITS.md'), 'w').write('\n'.join(md + add) + '\n')
    print('merged', [m['file'] for m in AB.MAN])

if __name__ == '__main__':
    AB.ONLY = set()   # 作る（bed() の ONLY の判定を外す）
    skid(); home(); merge()
