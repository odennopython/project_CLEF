import sys,re
d=sys.argv[1]; p=d+'/engine.js'; s=open(p,encoding='utf8').read()
a=s.index("  // 枚数と細かさの決め方：画を荒らして"); b=s.index("  // 目の慣れ：画面の明るさの平均")
s=s[:a]+r'''  // 枚数と細かさの決め方。ms は、描いた1枚あたりの間隔。45枚を並べて、六割の所を見る（平均だと、読み込みの引っかかり二つ三つで「足りない」と決めてしまう）
  //  1. 細かさ 1 で60枚に届くか → 2. 届かなければ .85（縁は mBig が立て直す。画素は 28% 減る）で60枚 → 3. それでも届かなければ .85 のまま30枚に整える → 4. 30枚も割る時だけ .70
  // 描く先の作り直しは1回で約150MB が入れ替わる。何度もやると、置き場の足りない端末で頁ごと落ちるので、下げるのは段ごとに一度きり。60枚を試し直す時は、細かさを変えない。細かさを戻すのは、60枚が10分続いた後に一度だけ
  // pref：0 自動、1 きれい（いつも30枚・細かさ1）、2 なめらか（60枚を保つ。.70 まで）
  adapt(ms) {
    const a = this.ad ??= { L: [], up: 0, bad: 0, ok: 0, n: 0 }; if (ms > 250) return; a.L.push(ms); if (a.L.length < 45) return; const m = a.L.sort((x, y) => x - y)[27]; a.L.length = 0; const P = this.pref ?? 0, now = performance.now();
    if (P !== a.P) { a.P = P; a.bad = a.up = a.n = 0; this.half = P === 1 ? 1 : 0; if (P === 1) this.setScale(1); } if (P === 1) return; /* 選び直した時 */
    const lim = this.half ? 36.5 : 19.5; if (!this.half) a.ok = m <= lim ? a.ok + 1 : 0; if (a.ok > 26) a.tr = 0;
    if (m > lim) { a.up = 0; if (++a.bad < 2) return; a.bad = 0; a.t = now;
      if (!this.half && this.scale > .86) this.setScale(.85, true); else if (!this.half && P !== 2) { this.half = 1; a.tr = Math.min(5, (a.tr ?? -1) + 1); a.w = 0; } else if (this.scale > .71) this.setScale(.70, true); else if (this.tier > 1) this.tier = 1; return; }
    a.bad = 0; if (++a.up < 8) return; a.up = 0; if (this.half) { if ((a.w = (a.w ?? 0) + 1) > 2 ** a.tr) { a.w = 0; a.ok = 0; this.half = 0; } return; } /* 重い場面を抜けたかもしれない：間をあけて、60枚を試す（しくじるたびに間を延ばす。約7分まで） */
    if (this.scale < 1 && P === 0 && !a.n && now - (a.t ?? 0) > 600000) { a.n = 1; this.setScale(1, true); } else if (this.tier < 2 && !a.no) { this.tier = 2; a.no = 1; }
  }
'''+s[b:]
# 落ちた事のある端末：一度目で、見た目の変わらない所だけ軽くする
def one(x,y):
    global s
    assert s.count(x)==1,(s.count(x),x[:60]); s=s.replace(x,y)
one("export const LITE = (() =>","// 一度でも頁が消えた端末（SAVE）：置き場だけを切り詰める（質感の層 46→38、変換は1本ずつ、細かさ .85 から）。二度続けば LITE\nexport const SAVE = (() => { try { return +(localStorage.getItem('choso.fell2') ?? 0) > 0 || /[?&](lite|save)/.test(location.search); } catch { return false; } })();\nexport const LITE = (() =>")
one("&& !LS.see || LITE ? 1 : 2","&& !LS.see || SAVE ? 1 : 2"); one("n >= (LITE ? 1 :","n >= (SAVE ? LITE ? 1 : 2 :"); one("cap: LITE ? 32 : 46","cap: LITE ? 32 : SAVE ? 38 : 46")
one("this.scale = 1; this.fx","this.scale = SAVE ? .85 : 1; this.fx")
open(p,'w',encoding='utf8').write(s)

def f2(f,x,y):
    q=d+'/'+f; t=open(q,encoding='utf8').read(); assert t.count(x)==1,(f,t.count(x),x[:60]); open(q,'w',encoding='utf8').write(t.replace(x,y))
f2('game.js',"${LITE ? '　軽い設定' : ''}${R.tier < 2","${LITE ? '　軽い設定' : SAVE ? '　置き場を節約中' : ''}${R.tier < 2")
f2('game.js',"SUN, LITE }","SUN, LITE, SAVE }")
f2('world.js',"this.kbL = R.scale < .9 || R.tier < 2 ? 1 : R.scale > .985 ? 0 : this.kbL","this.kbL = R.scale < .8 || R.tier < 2 ? 1 : R.scale > .84 ? 0 : this.kbL")
