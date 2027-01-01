#!/usr/bin/env python3
"""画面に出る知らせ（tip・oshie・hajimete）の番人。表 shirase.txt に無い字が本体に在れば不合格（docs/108 §18）。
使い方：python3 shirase_ok.py <choso/dev か js の在る所> [--kaku 表を書き直す（チーフだけ）]"""
import sys,glob,re,pathlib
D=sys.argv[1];T=pathlib.Path(__file__).parent/'shirase.txt';out={}
for f in sorted(glob.glob(D+'/js/*.js')+glob.glob(D+'/js/*/*.js')):
    if re.search(r'hakaru|all\.js',f): continue
    s=open(f).read()
    for m in re.finditer(r"\b(?:tip|hajimete|oshie)\??\.?\(",s):
        seg=s[m.end():m.end()+260]
        for q in re.finditer(r"(['\"`])((?:(?!\1).)*[ぁ-んァ-ヶ一-龠](?:(?!\1).)*)\1",seg):
            if q.start()>140: break
            out.setdefault(q[2],f.split('/js/')[-1])
            if '?' not in seg[:q.start()+6]: break
if '--kaku' in sys.argv: T.write_text('\n'.join(sorted(out))+'\n'); print('書いた',len(out)); sys.exit()
ok=set(T.read_text().split('\n'));ng=[(w,t) for t,w in out.items() if t not in ok]
for w,t in ng: print('× 表に無い知らせ',w,t)
print('知らせ','不合格' if ng else '合格',len(out)); sys.exit(1 if ng else 0)
