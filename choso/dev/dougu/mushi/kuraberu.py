# 鳴った物を、知っている物の表と比べる（表の名が re: で始まる物は、式として全文に当てる）：kuraberu.py <shitteiru.json> <記録…>　（--oboeru を付けると、いま鳴った物を表に足す。足す前に 115-mushi.md へ番号を付ける）
import json, re, sys
a = [x for x in sys.argv[1:] if x != '--oboeru']; hyo, fs = a[0], a[1:]
try: S = json.load(open(hyo, encoding='utf8'))
except FileNotFoundError: S = {}
kagi = lambda s: re.sub(r'\s+', ' ', re.sub(r'-?[\d.]+', '#', s.split('　＠')[0]))[:150]
N, tomari = {}, []
for f in fs:
    t = open(f, encoding='utf8').read()
    if '終わり' not in t or '検査が止まった' in t: tomari.append(f)
    for l in t.splitlines():
        if l.startswith('■') and kagi(l) not in S and not any(k.startswith('re:') and re.search(k[3:], l) for k in S): N.setdefault(kagi(l), l)
if '--oboeru' in sys.argv:
    S.update({k: '' for k in N}); json.dump(S, open(hyo, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for l in N.values(): print(l[:300])
for f in tomari: print('時間の上限で切った（頁の落ちではない）' if '時間の上限' in open(f, encoding='utf8').read() else '途中で止まった', f)
print(f'新しい当たり {len(N)}　知っている物 {len(S)}　止まった記録 {len(tomari)}'); sys.exit(2 if tomari else 1 if N else 0)
