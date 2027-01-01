# 音の名の突き合わせ：python3 oto.py <js の夾> <assets/audio/index.json>　コードに字で書いた音の名が、音の表に在るか。組み立てて作る名（`impact/${…}`）は見られない
import re, sys, json, pathlib
J, I = sys.argv[1:3]; c = json.load(open(I, encoding='utf8')); c = set(c.get('clips', c)); kumi = {k.split('/')[0] for k in c if '/' in k}
src = {p: p.read_text(encoding='utf8') for p in pathlib.Path(J).rglob('*.js')}; au = src[pathlib.Path(J) / 'audio.js']
kae = dict(re.findall(r"'([\w/]+)': '([\w/]+)'", re.search(r'KAWARI = \{(.*?)\}', au).group(1))); m = re.search(r'TOORU = /(.*?)/[;,]', au.replace('\\/', '\0')); toru = re.compile(m.group(1).replace('\0', '/')) if m else None
nai, tome = {}, {}
for p, s in src.items():
    for i, l in enumerate(s.split('\n'), 1):
        for n in re.findall(r"'((?:%s)/\w+)'" % '|'.join(sorted(kumi)), l):
            k = kae.get(n, n)
            if toru and not toru.search(k): tome.setdefault(n, []).append(f'{p.name}:{i}')
            elif k not in c: nai.setdefault(n, []).append(f'{p.name}:{i}')
for n, w in sorted(nai.items()): print(f'■ 表に無い音　{n}　{" ".join(sorted(set(w))[:5])}')
print(f'終わり 表 {len(c)}　表に無い {len(nai)}　音の門（docs/58）が通さない名 {len(tome)}')
