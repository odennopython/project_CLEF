#!/usr/bin/env python3
"""画面に出る知らせ（tip・oshie・hajimete）の番人。表 shirase.txt に無い字が本体に在れば不合格（docs/108 §18）。
変数で渡す知らせも見る：主の say、馬を呼べないわけ（NO_MOUNT）。ほかの変数を tip などへ渡す所は HEN に在る物だけを許す（増えたら、そこに出る字を人が見てから HEN に足す）。
使い方：python3 shirase_ok.py <choso/dev か js の在る所> [--kaku 表を書き直す（チーフだけ）]"""
import sys,glob,re,pathlib
D=sys.argv[1];T=pathlib.Path(__file__).parent/'shirase.txt';out={};hen=set()
# 変数を渡す所：[ファイル, 渡す物]。字は、say・NO_MOUNT はここで見る。ほかは書き置き・武器と技の名・復活地点・仕掛けの中継ぎ
HEN={('lords.js','o.say'),('game.js','mount.say'),('kakioki.js','q.t + add'),('game.js','s'),('game.js','t'),('game.js','...a'),('game.js','d.name + '),('gear.js','D.weapon[id].name'),('tenkuu/tenkuu.js','t'),('heishu.js','h.na'),('bouken.js','k'),('bouken.js','s'),('arms.js','s.name')}
for f in sorted(glob.glob(D+'/js/*.js')+glob.glob(D+'/js/*/*.js')):
    if re.search(r'hakaru|all\.js',f): continue
    s=open(f).read()
    for m in re.finditer(r"\b(?:tip|hajimete|oshie)\??\.?\(",s):
        seg=s[m.end():m.end()+260]
        v=re.match(r"[\w$.\[\]?+ ]+",seg); g=f.split('/js/')[-1]
        if v and not re.match(r"[^,]*['\"`]",seg.split(',')[0]) and (g,v[0]) not in HEN and not re.match(r'[^)]*\)\s*\{',seg): hen.add((g,v[0]))
        for q in re.finditer(r"(['\"`])((?:(?!\1).)*[ぁ-んァ-ヶ一-龠](?:(?!\1).)*)\1",seg):
            if q.start()>140: break
            out.setdefault(q[2],f.split('/js/')[-1])
            if '?' not in seg[:q.start()+6]: break
    for m in re.finditer(r"\bsay\s*:\s*(['\"])((?:(?!\1).)*[ぁ-んァ-ヶ一-龠](?:(?!\1).)*)\1",s): out.setdefault(m[2],f.split('/js/')[-1]+'（say）')
    for b in re.findall(r"NO_MOUNT\s*=\s*\{([^}]*)\}",s):
        for t in re.findall(r"'([^']*)'",b): out.setdefault(t,f.split('/js/')[-1]+'（NO_MOUNT）')
if '--kaku' in sys.argv: T.write_text('\n'.join(sorted(out))+'\n'); print('書いた',len(out)); sys.exit()
ok=set(T.read_text().split('\n'));ng=[(w,t) for t,w in out.items() if t not in ok]
for w,t in sorted(hen): print('× 中身の見えない知らせ',w,t)
for w,t in ng: print('× 表に無い知らせ',w,t)
print('知らせ','不合格' if ng or hen else '合格',len(out)); sys.exit(1 if ng or hen else 0)
