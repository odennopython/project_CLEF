#!/usr/bin/env python3
"""質感（速さ・臨場）のコマの一覧と、画から測る代理の指標（docs/121 §2）。tools/sk_rec.js の出力を読む。

  python3 tools/sk_cmp.py sheet <出力.png> <撮った場所> [<撮った場所2>] [--step 6] [--cols 10] [--w 195] [--from F] [--to F] [--label 前,後]
      1 つなら 1 段、2 つなら同じコマを上下に並べる（上＝1 つ目、下＝2 つ目）。札はコマ番号と流速・画角。
  python3 tools/sk_cmp.py flow <撮った場所> [...]
      画の端の流れの量：続く 2 コマの明るさの差の平均（0〜255）を、端（左右 22%）・中央（真ん中 40%）・下 1/3（路面）で出す。
      人物の動きも混ざるので、端と路面の値を主に見る。判定の補助であり、合格の条件ではない。
  python3 tools/sk_cmp.py pair <出力.mp4> <場所1> <場所2> [--fps 60] [--label 前,後]   左右に並べた動画（ffmpeg）。--fps 15 で 1/4 倍速
"""
import sys, os, json, glob, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont
import numpy as np


def frames(d):
    fs = sorted(glob.glob(os.path.join(d, 'f*.jpg')))
    return [(int(os.path.basename(f)[1:-4]), f) for f in fs]


def rows(d):
    p = os.path.join(d, 'rows.json')
    if not os.path.exists(p):
        return {}
    return {r['f']: r for r in json.load(open(p))['rows']}


def opt(args, name, default):
    if name in args:
        i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
    return default


def font(sz):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def sheet(out, dirs, step, cols, w, f0, f1, labels):
    sets = [dict(frames(d)) for d in dirs]; rws = [rows(d) for d in dirs]
    keys = [k for k in sorted(sets[0]) if (f0 is None or k >= f0) and (f1 is None or k <= f1)][::step]
    im0 = Image.open(sets[0][keys[0]]); h = round(w * im0.height / im0.width); n = len(dirs); pad = 14
    nr = (len(keys) + cols - 1) // cols; W = cols * w; H = nr * (n * (h + pad) + 6)
    S = Image.new('RGB', (W, H), (18, 18, 22)); D = ImageDraw.Draw(S); ft = font(11)
    for i, k in enumerate(keys):
        cx = (i % cols) * w; cy = (i // cols) * (n * (h + pad) + 6)
        for j in range(n):
            y = cy + j * (h + pad)
            if k in sets[j]:
                S.paste(Image.open(sets[j][k]).resize((w, h), Image.LANCZOS), (cx, y + pad))
            r = rws[j].get(k, {}); lab = (labels[j] + ' ' if labels else '') + f"f{k} v{r.get('v', 0):.1f} fov{r.get('fov', 0):.1f}"
            D.text((cx + 3, y + 1), lab, fill=(235, 235, 235) if j == 0 else (255, 214, 140), font=ft)
    S.save(out); print(out, S.size, len(keys), 'コマ')


def flow(dirs):
    for d in dirs:
        fr = frames(d); rw = rows(d); prev = None; E = []; C = []; G = []; pk = None
        for k, f in fr:
            a = np.asarray(Image.open(f).convert('L').resize((195, 422), Image.BILINEAR), dtype=np.float32)
            if prev is not None:
                df = np.abs(a - prev) / max(1, k - pk); wd = a.shape[1]; e = int(wd * 0.22)
                E.append(float(np.concatenate([df[:, :e].ravel(), df[:, -e:].ravel()]).mean())); C.append(float(df[:, int(wd * 0.3):int(wd * 0.7)].mean())); G.append(float(df[int(a.shape[0] * 0.67):, :].mean()))
            prev = a; pk = k
        q = lambda x, p: float(np.percentile(x, p)) if x else 0
        vs = [rw[k]['v'] for k, _ in fr if k in rw]; fv = [rw[k]['fov'] for k, _ in fr if k in rw]
        print(json.dumps({'dir': d, 'n': len(fr), '端の流れ(中央値,P90)': [round(q(E, 50), 2), round(q(E, 90), 2)], '中央(中央値)': round(q(C, 50), 2), '路面(中央値,P90)': [round(q(G, 50), 2), round(q(G, 90), 2)],
                          '流速(最小,中央,最大)': [min(vs), float(np.median(vs)), max(vs)] if vs else None, '画角(最小,中央,最大)': [min(fv), float(np.median(fv)), max(fv)] if fv else None}, ensure_ascii=False))


def pair(out, d1, d2, fps, labels):
    a = dict(frames(d1)); b = dict(frames(d2)); keys = sorted(set(a) & set(b)); tmp = tempfile.mkdtemp(); ft = font(16)
    for i, k in enumerate(keys):
        A = Image.open(a[k]); B = Image.open(b[k]); S = Image.new('RGB', (A.width + B.width + 4, A.height + 26), (18, 18, 22)); S.paste(A, (0, 26)); S.paste(B, (A.width + 4, 26)); D = ImageDraw.Draw(S)
        D.text((6, 4), f"{labels[0]}  f{k}", fill=(235, 235, 235), font=ft); D.text((A.width + 10, 4), f"{labels[1]}", fill=(255, 214, 140), font=ft)
        if S.width % 2: S = S.crop((0, 0, S.width - 1, S.height))
        if S.height % 2: S = S.crop((0, 0, S.width, S.height - 1))
        S.save(os.path.join(tmp, f'{i:05d}.png'))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', os.path.join(tmp, '%05d.png'), '-r', '60', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', out], check=True)
    print(out, len(keys), 'コマ', os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    a = sys.argv[1:]; mode = a.pop(0)
    step = int(opt(a, '--step', 6)); cols = int(opt(a, '--cols', 10)); w = int(opt(a, '--w', 195)); f0 = opt(a, '--from', None); f1 = opt(a, '--to', None); fps = int(opt(a, '--fps', 60)); lab = opt(a, '--label', None)
    labels = lab.split(',') if lab else None
    if mode == 'sheet':
        sheet(a[0], a[1:], step, cols, w, int(f0) if f0 else None, int(f1) if f1 else None, labels)
    elif mode == 'flow':
        flow(a)
    elif mode == 'pair':
        pair(a[0], a[1], a[2], fps, labels or ['off', 'on'])
