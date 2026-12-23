"""合格の台帳。ready:true を付けられるのは審査役だけ（docs/17）。
  python tools/review/ready.py            … 点検：台帳に無い ready:true、合格後に中身が変わった物を挙げる（あれば終了コード1）
  python tools/review/ready.py --pass 種類/名前 --evidence docs/review/….jpg --files game/assets/…,…   … 審査役だけが使う
      真似の関門（docs/17）： --borrow "なし"  または  --borrow "借りた形" --why "M7 切れる矢印" --alt "比べた別の形" --human docs/…（人の遊びの記録）
台帳は design/approved.json。合格はファイルの指紋に結び付き、一文字でも変われば無効になる。"""
import json, os, sys, glob, hashlib, time
R=os.path.abspath(os.path.dirname(__file__)+'/../..'); AP=R+'/design/approved.json'; A=json.load(open(AP)) if os.path.exists(AP) else {}
sha=lambda p: hashlib.sha1(open(R+'/'+p,'rb').read()).hexdigest()[:12] if os.path.exists(R+'/'+p) else None
arg=lambda k: sys.argv[sys.argv.index(k)+1] if k in sys.argv else None
if '--pass' in sys.argv:
    k,e,f=arg('--pass'),arg('--evidence'),(arg('--files') or '').split(',')
    if not e or not all(os.path.exists(R+'/'+q) for q in e.split(',')+f): sys.exit('証拠の絵と対象のファイルが要る（実在すること）')
    import re; b,w,al,hu=[arg(q) for q in('--borrow','--why','--alt','--human')]
    if not b: sys.exit('真似の関門：--borrow が要る。「この形を取り除いたら、M1〜M12 のどの連鎖の、どの矢印が切れるか」')
    if b!='なし':
        if not w or not re.match(r'M([1-9]|1[0-2])\b.{6,}',w): sys.exit('--why は「M番号＋切れる矢印」。番号だけは答えではない')
        if not al: sys.exit('--alt：潮・鐘・指・短い時間から作った別の形を、比べて名前で挙げる')
        if not hu or not os.path.exists(R+'/'+hu): sys.exit('--human：行動の印を人の遊びで見た記録（実在するファイル）が要る。無ければ未解決のまま')
    d=open(R+'/docs/18-defects.md').read(); name=k.split('/')[-1]; left=[l for l in d.split('\n') if l.startswith('|') and l.rstrip(' |').endswith('未解決') and f'`{name}`' in l]
    if left: sys.exit('未解決の欠陥が残っている：\n'+'\n'.join(left))
    A[k]=dict(at=time.strftime('%Y-%m-%d %H:%M'),evidence=e.split(','),files={q:sha(q) for q in f},borrow=b,why=w,alt=al,human=hu); json.dump(A,open(AP,'w'),ensure_ascii=False,indent=1); print('合格',k); sys.exit(0)
bad=[]
def look(o,where):
    if isinstance(o,dict):
        for k,v in o.items():
            if isinstance(v,dict) and v.get('ready') is True: claim(where,v.get('id') or v.get('name') or k)
            else: look(v,where)
        if o.get('ready') is True and (o.get('id') or o.get('name')): claim(where,o.get('id') or o.get('name'))
    elif isinstance(o,list): [look(v,where) for v in o]
seen=set()
def claim(where,name):
    k=f'{where}/{name}'
    if k in seen: return
    seen.add(k)
    if k not in A: bad.append(f'{k}：審査を通っていないのに ready:true')
for f in sorted(glob.glob(R+'/design/**/*.json',recursive=True)):
    if f==AP: continue
    try: look(json.load(open(f)),os.path.relpath(f,R+'/design')[:-5])
    except Exception as e: bad.append(f'{f}：読めない {e}')
for k,v in A.items():
    for q,h in v['files'].items():
        if sha(q)!=h: bad.append(f'{k}：合格の後に {q} が変わった。撮り直して審査し直す')
print('\n'.join(bad) or '食い違いなし'); print(f'合格 {len(A)}　主張 {len(seen)}　食い違い {len(bad)}'); sys.exit(1 if bad else 0)
