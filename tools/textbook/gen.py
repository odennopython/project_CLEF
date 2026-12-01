# -*- coding: utf-8 -*-
import json, re, html, sys
sys.path.insert(0,'.')
from content import *
S='/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad/tb/'
eps=json.load(open(S+'eps.json'))
E={e['n']:e for e in eps}
# 根拠の話を docs/67 から取る
src=open('/home/user/project_clef/docs/67-sakurai-sources.md').read()
EV={}
for m in re.finditer(r'### 原理(\d+)　(.+?)\n(.*?)(?=\n### )',src,re.S):
    n=int(m.group(1)); body=m.group(3)
    line=[l for l in body.split('\n') if l.startswith('- 根拠の話')][0]
    EV[n]=re.findall(r'\[([A-N]\d\d) ',line)
    assert P[n]['name']==m.group(2).strip(),(n,P[n]['name'],m.group(2))
assert len(EV)==38 and len(P)==38
cited={}
for n,cs in EV.items():
    for c in cs:
        assert E[c]['v'],c
        cited.setdefault(c,[]).append(n)
esc=html.escape
CATS=[("A","仕事の姿勢"),("B","ゲーム性"),("C","企画・ゲーム設計"),("D","仕様"),("E","チーム運営"),("F","グラフィック"),("G","モーション"),("H","エフェクト"),("I","サウンド"),("J","UI"),("K","プログラム・テクニカル"),("L","広報"),("M","雑談"),("N","企画コンセプト"),("S","スペシャルほか")]

def epchip(c, title=True):
    e=E[c]
    t=f' <span class="ep-t">{esc(e["jt"])}</span>' if title else ''
    v='<span class="v" title="書き起こしの本文で確認">✓</span>' if e['v'] else '<span class="u" title="AI 要約のみ">要</span>'
    return f'<a class="ep" href="{esc(e["ju"])}" target="_blank" rel="noopener"><b>{c}</b>{t}{v}</a>'
def inl(t):
    t=esc(t,quote=False)
    t=re.sub(r'\[\[([A-N]\d\d)\]\]',lambda m:f'<a class="epi" href="{esc(E[m.group(1)]["ju"])}" target="_blank" rel="noopener">{m.group(1)}</a>',t)
    t=re.sub(r'\(\((\d\d)\)\)',lambda m:f'<a class="pref" href="#p{m.group(1)}">原理{m.group(1)}</a>',t)
    t=re.sub(r'`([^`]+)`',r'<code>\1</code>',t)
    return t
def prefs(ns): return ' '.join(f'<a class="pnum" href="#p{n:02d}">{n:02d}</a>' for n in ns)

# ---- 図 ----
def track(max_, segs, frames):
    # segs: (start,end,cls)
    out=[f'<div class="tl-track" style="--n:{frames}">']
    for a,b,c in segs:
        out.append(f'<span class="seg {c}" style="left:{a/max_*100:.3f}%;width:{(b-a)/max_*100:.3f}%"></span>')
    out.append('</div>')
    return ''.join(out)
def axis(max_, ticks, unit):
    out=['<div class="tl-axis" aria-hidden="true">']
    for t in ticks:
        cls=' class="first"' if t==0 else (' class="last"' if t==max_ else '')
        out.append(f'<span{cls} style="left:{t/max_*100:.3f}%">{t}{unit if t==ticks[-1] else ""}</span>')
    out.append('</div>')
    return ''.join(out)
def key(items):
    return '<ul class="tl-key">'+''.join(f'<li><i class="sw {c}"></i>{inl(t)}</li>' for c,t in items)+'</ul>'

FIG={}
FIG['parry']=('<figure class="fig" id="fig-parry"><figcaption><b>図2</b>　弾いた直後の「二人の時間」。横軸は実時間、細い目盛は1フレーム（16.67ms）。数値は docs/70 と docs/01。</figcaption>'
 '<div class="tl">'
 '<div class="tl-row"><p class="tl-name">旧作『風の伝説』</p>'+track(700,[(0,135,'s-stop'),(135,555,'s-slow'),(555,700,'s-norm')],42)+
 key([('s-stop','止め 0.135 秒（4% まで落とす）'),('s-slow','0.32 倍速で 0.42 秒'),('s-norm','等速')])+'</div>'
 '<div class="tl-row"><p class="tl-name">新作『鈍』の実装（2026-12-01 の計測）</p>'+track(700,[(0,80,'s-stop'),(80,113.3,'s-fast'),(113.3,700,'s-norm')],42)+
 key([('s-stop','止め 0.08 秒（完全停止）'),('s-fast','1.3 倍速を 2 コマ'),('s-norm','等速。街の流れは 1.25〜1.3 倍')])+'</div>'
 '<div class="tl-row"><p class="tl-name">決定（docs/01、2026-12-01）</p>'+track(700,[(0,80,'s-stop'),(80,480,'s-slow'),(480,580,'s-back'),(580,700,'s-norm')],42)+
 key([('s-stop','止め 0.08 秒'),('s-slow','二人だけ 0.3〜0.35 倍速で 0.35〜0.4 秒（図は 0.4 秒）。街は流したまま'),('s-back','0.1 秒で戻す（docs/70 の案）'),('s-norm','等速')])+'</div>'
 +axis(700,[0,100,200,300,400,500,600,700],'ms')+'</div></figure>')
FIG['attack']=('<figure class="fig" id="fig-attack"><figcaption><b>図3</b>　攻撃の内訳の模式図。全体を60フレームとした場合。出典にあるのは「判定は最初の 1/4〜1/3 あたり」という割合と「構えは最初の1フレームで飛ぶ」だけで、ほかの位置は説明のための例。</figcaption>'
 '<div class="tl"><div class="tl-row">'+track(60,[(0,1,'s-fast'),(1,15,'s-stop'),(15,20,'s-hit'),(20,60,'s-slow')],60)+
 key([('s-fast','1フレーム目：構えのポーズへ飛ぶ'),('s-stop','構え（溜め）'),('s-hit','攻撃判定が出る帯（全体の 1/4〜1/3）。当たればここで止める'),('s-slow','フォロースルー（戻り）。途中にキャンセルできるフレームを置く')])+'</div>'
 +axis(60,[0,15,20,30,45,60],'f')+'</div></figure>')
conv=[("弾きの窓（前）","160ms","9.6"),("弾きの窓（後）","60ms","3.6"),("一拍の窓","±50ms","±3"),("弾きの止め","0.08 秒","4.8"),("斬りの発生","0.07 秒","4.2"),("打ち","0.12 秒","7.2"),("予兆の下限","0.35 秒","21"),("弾き後のスロー（決定）","0.35〜0.4 秒","21〜24"),("予兆（定速会）","0.9 秒","54"),("差（弾き）","1.2 秒","72"),("差（一拍）","1.5 秒","90"),("体幹崩しの猶予","2.8 秒","168")]
FIG['conv']=('<figure class="fig" id="fig-conv"><figcaption><b>表1</b>　鈍の主な時間を 60fps のフレームに直したもの。元の値は docs/70。フレームへの換算は本書の計算（値×60）。</figcaption>'
 '<div class="scroll"><table class="num"><thead><tr><th>何の時間か</th><th>文書の値</th><th>フレーム</th></tr></thead><tbody>'+
 ''.join(f'<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>' for a,b,c in conv)+'</tbody></table></div></figure>')

# ---- 原理 ----
def principle(n):
    p=P[n]; o=[]
    o.append(f'<article class="pr" id="p{n:02d}">')
    o.append(f'<header><p class="pr-no"><span>原理</span>{n:02d}</p><h3>{esc(p["name"])}</h3></header>')
    o.append(f'<p class="def"><span>{inl(p["d"])}</span></p>')
    o.append('<ul class="pts">'+''.join(f'<li>{inl(x)}</li>' for x in p['pts'])+'</ul>')
    if p['quote']:
        c,q=p['quote']
        o.append(f'<blockquote class="q"><p lang="en">“{esc(q)}”</p><footer>{epchip(c,False)} の公式英語字幕</footer></blockquote>')
    if p['nums']:
        o.append('<dl class="row nums"><dt>数値</dt><dd><ul>'+''.join(f'<li>{inl(t)} {epchip(c,False)}</li>' for t,c in p['nums'])+'</ul></dd></dl>')
    if p['fig']=='attack': o.append(FIG['attack'])
    if p['note']: o.append(f'<p class="note">{inl(p["note"])}</p>')
    o.append('<dl class="row ev"><dt>根拠の話</dt><dd>'+''.join(epchip(c) for c in EV[n])+'</dd></dl>')
    o.append('<dl class="row err"><dt>やりがちな間違い</dt><dd><ul>'+''.join(f'<li>{inl(x)}</li>' for x in p['err'])+'</ul></dd></dl>')
    o.append('<section class="nam"><h4><span>鈍</span>でどう使うか</h4><ul>'+''.join(f'<li>{inl(x)}</li>' for x in p['nam'])+'</ul>')
    if p['fig'] in('parry','conv'): o.append(FIG[p['fig']])
    o.append('</section></article>')
    return '\n'.join(o)

body=[]
toc=[]
toc.append('<li><a href="#intro">はじめに</a></li>')
for cid,no,name,lead,ns in CH:
    toc.append(f'<li><a href="#{cid}"><span class="tno">{no}</span>{name}</a><div class="tnums">{prefs(ns)}</div></li>')
    body.append(f'<section class="ch" id="{cid}"><header class="ch-h"><p class="ch-no">{no}</p><h2>{name}</h2><p class="ch-lead">{lead}</p><p class="ch-in">この章の原理　{prefs(ns)}</p></header>')
    for n in ns: body.append(principle(n))
    body.append('</section>')
toc+=['<li><a href="#apply">鈍の問題との対応</a></li>','<li><a href="#checklist">実践のチェックリスト</a></li>','<li><a href="#index">全261本の索引</a></li>','<li><a href="#glossary">用語集</a></li>']

# 対応表
ap=['<section class="ch" id="apply"><header class="ch-h"><p class="ch-no">当てはめ</p><h2>鈍の問題との対応</h2><p class="ch-lead">docs/70 が挙げた11の問題（P1〜P11、重い順）と、それに効く原理。問題の文は docs/70 の見出しを短くしたもの。対応づけは本書の判断。</p></header><ol class="prob">']
for k,t,ns in PROB:
    ap.append(f'<li><b class="pk">{k}</b><span class="pt">{esc(t)}</span><span class="pp">{prefs(ns)}</span></li>')
ap.append('</ol><p class="note">docs/70 の優先順（提案）：1 弾き・抜けの後のスロー（決定済み）、2 守りの成功で必ず差が開く、3 通らない斬りの画と音を分ける、4 予兆の印を技ごとに、5 「受け」、6 横スワイプの整理と台本と言葉、7 止める／抜けるの得を分ける。1〜3 は旧作で決めた事の移植、4〜7 は新作の設計判断を含む。</p></section>')

# チェックリスト
ck=['<section class="ch" id="checklist"><header class="ch-h"><p class="ch-no">実践</p><h2>実践のチェックリスト</h2><p class="ch-lead">段階ごとに、作り手が自分に問う質問。どれも「はい／いいえ」で答えられる形にしてある。「はい」と言えない項目が、次の作業になる。チェックはこの端末のブラウザにだけ保存される。</p><p class="ck-bar"><span id="ck-count" class="mono">0 / 0</span><button type="button" id="ck-reset">チェックを消す</button></p></header>']
tot=0
for gid,gname,qs in CHECK:
    ck.append(f'<section class="ckg" id="ck-{gid}"><h3>{gname}<span class="mono ckn">{len(qs)}問</span></h3><ul class="ck">')
    for i,(q,ns) in enumerate(qs):
        tot+=1; iid=f'ck-{gid}-{i+1:02d}'
        ck.append(f'<li><input type="checkbox" id="{iid}"><label for="{iid}">{inl(q)}</label><span class="ckp">{prefs(ns)}</span></li>')
    ck.append('</ul></section>')
ck.append('</section>')

# 索引
ix=['<section class="ch" id="index"><header class="ch-h"><p class="ch-no">索引</p><h2>全261本の索引</h2><p class="ch-lead">カテゴリは桜井氏自身の分類（A〜N とスペシャルほか）。番号は公式の再生リスト内の順。題のリンクは日本語版チャンネルの動画。要点は docs/67 の文（自分の言葉での要約）。<span class="v">✓</span> は公式英語字幕の書き起こしの本文を読んで確かめた話、<span class="u">要</span> はファンの AI 要約だけが根拠の話。右端の数字は、その話を根拠にしている原理。</p>'
 '<div class="ix-tools"><label for="ix-q">絞り込み</label><input type="search" id="ix-q" placeholder="例：ヒットストップ、D04、カメラ" autocomplete="off"><label class="ix-v"><input type="checkbox" id="ix-v">確認済みだけ</label><button type="button" id="ix-open">すべて開く</button><span id="ix-n" class="mono" aria-live="polite"></span></div></header>']
for c,cn in CATS:
    L=[e for e in eps if e['cat']==c]; v=sum(e['v'] for e in L)
    ix.append(f'<details class="cat" id="cat-{c.lower()}"><summary><b class="mono">{c if c!="S" else "—"}</b><span class="cn">{cn}</span><span class="cm mono">{len(L)}本・確認 {v}</span></summary><ol class="eps">')
    for e in L:
        code=e['n'] if c!='S' else e['n']
        ps=prefs(cited.get(e['n'],[]))
        mark='<span class="v" title="書き起こしの本文で確認">✓</span>' if e['v'] else '<span class="u" title="AI 要約のみ">要</span>'
        ix.append(f'<li data-v="{1 if e["v"] else 0}"><span class="ec mono">{esc(code)}</span><div class="eb"><a href="{esc(e["ju"])}" target="_blank" rel="noopener">{esc(e["jt"])}</a>{mark}<p>{esc(e["s"])}</p></div><span class="ecp">{ps}</span></li>')
    ix.append('</ol></details>')
ix.append('</section>')

gl=['<section class="ch" id="glossary"><header class="ch-h"><p class="ch-no">付録</p><h2>用語集</h2><p class="ch-lead">本書で使う言葉。説明は本書のもので、桜井氏による定義の引用ではない。（鈍）と付いた語は、このゲームの中の言葉。</p></header><dl class="gl">']
for t,d,ns in GLOSS:
    gl.append(f'<div><dt>{esc(t)}</dt><dd>{inl(d)} <span class="glp">{prefs(ns)}</span></dd></div>')
gl.append('</dl></section>')

nv=sum(e['v'] for e in eps)
tpl=open(S+'tpl.html').read()
out=(tpl.replace('%%TOC%%','\n'.join(toc)).replace('%%BODY%%','\n'.join(body+ap+ck+ix+gl))
 .replace('%%NV%%',str(nv)).replace('%%NU%%',str(len(eps)-nv)).replace('%%PCT%%',f'{nv/len(eps)*100:.0f}').replace('%%NQ%%',str(tot)))
assert '%%' not in out
open('/home/user/project_clef/docs/71-sakurai-textbook.html','w').write(out)
print(len(out.encode()),'bytes', tot,'questions', len(cited),'cited eps')
