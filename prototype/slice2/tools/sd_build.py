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

def skid():
    # 擦れの山の 0.12 秒前から 0.55 秒。400Hz 高域通過（車輪の低い唸りを除き、金属の擦れを残す）・7kHz 低域通過。立ち上がり 8ms、終わり 0.3 秒で抜く
    picks = [('fs:655371', 0), ('fs:655376', 0), ('fs:348326', 0)]
    for (key, k), nm in zip(picks, 'abc'):
        x = AB.src(key); i = peaks(AB.filt(x, hp=400), n=3)[k]
        s = max(0, i - int(0.12 * SR)); y = AB.filt(x[s:s + int(0.55 * SR)], lp=7000, hp=400); y = AB.fade(y, 0.008, 0.3)
        y = y * 10 ** ((AB.RMS_T - 20 * np.log10(AB.rms_max(y) + 1e-12)) / 20); y = AB.limit(y, -1.0)
        AB.enc(y, os.path.join(AB.OUT, 'sfx', 'skid_' + nm + '.mp3'), '96k')
        AB.rec('sfx/skid_' + nm + '.mp3', 'sfx', [key], '板の金具が擦れる音（%s）の山の 0.12 秒前から 0.55 秒（400Hz〜7kHz）。?mix=2 の着地・曲がりの火花（docs/170 §6）' % key.split(':')[1])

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
