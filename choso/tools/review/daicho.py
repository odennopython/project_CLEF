#!/usr/bin/env python3
"""ステージの台帳を組む：docs/stage/saiten_<便>.json（採点と欠陥）・sekai_<便>.json（世界の30地点）・bin<便>/（画）・hakari_<便>.json（物差し）・kara_<便>.txt（check_empty.py の出力）→ docs/stage/README.md と ①.md〜⑨.md・sekai.md
使い方：python tools/review/daicho.py   合格を書くのは審査役だけ。画の無い点と、測っていない数は「—」のままにする"""
import json,os,glob,re
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/stage/'); L=lambda f:json.load(open(H+f)) if os.path.exists(H+f) else None
B=sorted(int(re.search(r'_(\d+)\.json',f)[1]) for f in glob.glob(H+'saiten_*.json')); S={b:L(f'saiten_{b}.json') for b in B}; W={b:L(f'sekai_{b}.json') for b in B}; M={b:L(f'hakari_{b}.json') for b in B}; V=L('views.json'); C=[f'C{i}' for i in range(1,12)]
NM=dict(zip('①②③④⑤⑥⑦⑧⑨',['船の腹','砂の切り通し','浜と稜線','堰から村の口','狭い口と井戸の広場','父の庭','上の道・長の段・屋根','大石段と裂け目','聖堂の前庭と扉'])); Q=['','土地','生えている','主役','遠さ','光','素材','語り','行きたい','動き','見た事','20秒']
av=lambda d:(lambda v:sum(v)/len(v) if v else None)([x for x in d.values() if x is not None]); f1=lambda v:'—' if v is None else f'{v:.1f}'
def ok(d): v=[x for x in d.values() if x is not None]; return len(v)==len(C) and sum(v)/len(v)>=4 and min(v)>2
now=B[-1]; dft={}
for b in B:
    for d in S[b]['欠陥']: dft[d['番']]=d
op=lambda z=None:[d for d in dft.values() if d['状態']=='未解決' and (z is None or z in d['区間'])]
for z,n in NM.items():
    o=f'# {z} {n}\n\n'; ids=[v['id'] for v in V['画'] if v['id'][0]==z]
    o+='## 欠陥\n| 番 | 重さ | 所 | 何が | 画 | 状態 |\n|---|---|---|---|---|---|\n'+'\n'.join(f"| {d['番']} | {d['重']} | {d['所']} | {d['文']} | {d['画']} | {d['状態']} |" for d in dft.values() if z in d['区間'])+'\n\n'
    o+='## 採点（1＝作り直し、2＝目に付く欠陥、3＝市販の小品並み、4＝記憶に残る、5＝この一枚で遊びたくなる）\n| 印 | '+' | '.join(f'便{b}' for b in B)+' | 根拠（最新の便。どの画のどの辺りか） |\n|---|'+'---|'*len(B)+'---|\n'
    for i,c in enumerate(C,1): o+=f'| {c} {Q[i]} | '+' | '.join(str(S[b]['採点'].get(z,{}).get('点',{}).get(c) or '—') for b in B)+f" | {S[now]['採点'].get(z,{}).get('根拠',{}).get(c,'採点していない')} |\n"
    o+=f"| **平均** | "+' | '.join(f1(av(S[b]['採点'][z]['点'])) if z in S[b]['採点'] else '—' for b in B)+' | 合格は平均4.0以上、かつ2以下が無く、全部の印に点があること |\n\n'
    for b in B:
        q=(M[b] or {}).get(z)
        if q: o+=f"## 便{b} の物差し\n平ら{q.get('B1','—')}%（続き{q.get('平らの続き','—')}m）・見通し中央{q.get('見通し中央','—')}m・狭い⇔広い{q.get('B2','—')}m・何も無い最長{q.get('B4','—')}秒・別の行き方が足りない点{q.get('B5足りない','—')}%・同じ向きの最大{q.get('B6','—')}・足もと3層{q.get('B9','—')}%・浮き{q.get('A3浮き','—')}・埋まり{q.get('A3埋まり','—')}・主人公の見え{q.get('A4見え','—')}%\n\n一番悪い所：\n"+'\n'.join('- '+x for x in q.get('悪い所',[]))+'\n\n'
    o+='## 画（同じ場所・同じ向き）\n'
    for i in ids:
        v=next(v for v in V['画'] if v['id']==i); r=[b for b in B if os.path.exists(f'{H}bin{b}/{i}.jpg')]
        if r: o+=f"### {i} {v['name']}\n| "+' | '.join(f'便{b}' for b in r)+' |\n|'+'---|'*len(r)+'\n| '+' | '.join(f'![](bin{b}/{i}.jpg)' for b in r)+' |\n\n'
    open(H+z+'.md','w').write(o)
r=f"# ステージの台帳\n\n`docs/29-stage.md` の合否を、作った者とは別の審査役が付ける。最新は**便{now}**（{S[now]['版']}、{S[now]['時刻']}）。採点するのはオーナーではなく、点は直す順番を決めるための物。面白さの証明にはしない。\n\n"
s=op(); sn=[d for d in s if d['重']=='S']; r+=f"**いまの判定：{'公開しない' if sn else 'S の欠陥は無し'}**。未解決の欠陥は S {len(sn)}・A {sum(d['重']=='A' for d in s)}・B {sum(d['重']=='B' for d in s)}。合格した区間は {sum(ok(S[now]['採点'][z]['点']) for z in S[now]['採点'])}／9。\n\n"
r+='**この採点で測っていない事**：カルテの画では、敵は仕事を続けたまま襲って来ない（同じ画を撮るため）。**敵の手応え・戦いの難しさ・操作の感じは、この点に入っていない。**潮は引いた後（-0.55）だけで、満ち潮は別枠で見て、欠点だけを台帳に載せる。\n\n'
KO=L('koukai.json')
if KO: r+=f"**公開中の版**：{KO['版']}。分かっている重い欠点："+'／'.join(KO['知っている重い欠点'])+'\n\n'
r+='## 区間\n| 区間 | '+' | '.join(f'便{b} 平均' for b in B)+' | 一番低い印 | S | A | B | 判定 |\n|---|'+'---|'*len(B)+'---|---|---|---|---|\n'
for z,n in NM.items():
    d=S[now]['採点'].get(z,{}).get('点',{}); mn=min([x for x in d.values() if x is not None],default=None); k=op(z); r+=f"| [{z} {n}]({z}.md) | "+' | '.join(f1(av(S[b]['採点'][z]['点'])) if z in S[b]['採点'] else '—' for b in B)+f" | {'—' if mn is None else str(mn)+'：'+'・'.join(c+' '+Q[int(c[1:])] for c in d if d[c]==mn)} | {sum(x['重']=='S' for x in k)} | {sum(x['重']=='A' for x in k)} | {sum(x['重']=='B' for x in k)} | {'今回は撮れず' if not d else '合格' if ok(d) and not any(x['重']=='S' for x in k) else '不合格'} |\n"
r+='\n## S の欠陥\n'+('\n'.join(f"- {d['番']} {d['区間']} {d['所']}：{d['文']}（{d['画']}）" for d in sn) or '- 無し')+'\n\n'
if any(W.values()):
    r+='## 世界\n30地点の採点は [sekai.md](sekai.md)。\n\n| 地方 | '+' | '.join(f'便{b} C11 平均' for b in B if W[b])+' |\n|---|'+'---|'*sum(1 for b in B if W[b])+'\n'
    X=L('derarenai.json') or {}; bad=lambda b:set(X.get(str(b),[])); rows=[*dict(shio='白潟',ashi='葦の森',oto='王都',kuro='黒砂',sake='裂け目',shimo='霜の嶺',山='山の6点').items(),('','全部')]
    for k,n in rows:
        g=lambda b,ok:[q['点'] for i,q in W[b]['採点'].items() if i.startswith(k) and not(ok and i in bad(b))]; f=lambda v:f1(sum(v)/len(v)) if v else '—'; r+=f'| {n} | '+' | '.join(f"{f(g(b,0))}"+(f'（{len(g(b,0))}点）' if g(b,0) else '')+(f"（行ける所だけ {f(g(b,1))}、{len(g(b,1))}点）" if str(b) in X else '') for b in B if W[b])+' |\n'
    c=[b for b in B if W[b]]; same=[i for i in W[c[0]]['採点'] if all(i in W[b]['採点'] for b in c)]; r+=f'| **全部の便で撮れた同じ{len(same)}点** | '+' | '.join(f"**{f1(sum(W[b]['採点'][i]['点'] for i in same)/len(same)) if same else '—'}**" for b in c)+' |\n\n便どうしを比べる時は、最後の行だけを見る（ほかの行は、撮れた点が便で違う）。'+('' if all(str(b) in X for b in c) else '出入りできる所かどうかは、まだ確かめていない。') +'\n'
    wl=[b for b in B if W[b]][-1]; o='# 世界の30地点\n\nでたらめに選んで固定した所。地方ごとに4点と、山から6点。C11 は「ここから20秒以内に、何をしに行くか言えるか」（1＝何も無い、3＝一つ、5＝三つ言えて迷う）。\n\n| 地点 | '+' | '.join(f'便{b} C11' for b in B if W[b])+' | 根拠（最新） |\n|---|'+'---|'*sum(1 for b in B if W[b])+'---|\n'
    for v in V['世界']: i=v['id']; o+=f"| {i}{' ※出入りできない' if i in bad(wl) else ''} ({v['w'][0]:.0f}, {v['w'][1]:.0f}) | "+' | '.join(str(W[b]['採点'].get(i,{}).get('点','—')) for b in B if W[b])+f" | {W[wl]['採点'].get(i,{}).get('根拠','採点していない')}{'　**行きたい物**：'+('／'.join(W[wl]['採点'][i]['行きたい物']) or '無し') if '行きたい物' in W[wl]['採点'].get(i,{}) else ''} |\n"
    o+='\n'
    for v in V['世界']:
        i=v['id']; q=[b for b in B if os.path.exists(f'{H}bin{b}/{i}.jpg')]
        if q: o+=f'### {i}\n| '+' | '.join(f'便{b}' for b in q)+' |\n|'+'---|'*len(q)+'\n| '+' | '.join(f'![](bin{b}/{i}.jpg)' for b in q)+' |\n\n'
    open(H+'sekai.md','w').write(o)
for b in B:
    p=f'{H}kara_{b}.txt'
    if os.path.exists(p): r+=f'\n## 便{b} の空き（`tools/check_empty.py`）\n```\n{open(p).read().strip()}\n```\n'
if S[now].get('覚え'): r+='\n## 覚え\n'+'\n'.join('- '+x for x in S[now]['覚え'])+'\n'
open(H+'README.md','w').write(r); print(r[:2600])
