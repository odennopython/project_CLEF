import sys,re
d=sys.argv[1]
def r(f,L):
    p=d+'/'+f; s=open(p,encoding='utf8').read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
p=d+'/engine.js'; s=open(p,encoding='utf8').read(); i=s.index("// 一度でも頁が消えた端末（SAVE）"); j=s.index("\n",s.index("export const LITE = ",i))
s=s[:i]+"""// 落ちにくい構えの段（頁が消えた数。index.html と game.js が数える）。一度落ちるごとに一段、落ちなくなる所まで軽くする。10分以上を三度もった時だけ、一段戻す
//  0 ふつう  1 質感の層 38→32、響きなし、細かさ .85 のまま  2 層 28、縁の標本 2、体の絵 1024²  3 層 24、細かさ .70、影の図 1024²、体の絵 512²
export const DAN = (() => { try { return Math.min(3, Math.max(+(localStorage.getItem('choso.fell2') ?? 0) || 0, +(/[?&]dan=(\\d)/.exec(location.search)?.[1] ?? 0), /[?&]lite/.test(location.search) ? 2 : /[?&]save/.test(location.search) ? 1 : 0)); } catch { return 0; } })(); globalThis.CHOSO_DAN = DAN;
export const SAVE = DAN > 0, LITE = DAN > 1, MIN = DAN > 2, SMAP = MIN ? 1024 : 2048;"""+s[j:]
open(p,'w',encoding='utf8').write(s)
r('engine.js',[
 ("&& !LS.see || SAVE ? 1 : 2","&& !LS.see || LITE ? 1 : 2"),
 ("cap: LITE ? 32 : SAVE ? 38 : 46","cap: [38, 32, 28, 24][DAN]"),
 ("this.scale = .85 /*","this.scale = MIN ? .70 : .85 /*"),
 ("sun.shadow.mapSize.set(2048, 2048);","sun.shadow.mapSize.set(SMAP, SMAP);"),
 ("sun.shadow.map = shadowRT(2048);","sun.shadow.map = shadowRT(SMAP);"),
])
s=open(p,encoding='utf8').read(); n=s.count("LITE ? 1024 : 0"); assert n>=2,n; s=s.replace("LITE ? 1024 : 0","MIN ? 512 : LITE ? 1024 : 0"); open(p,'w',encoding='utf8').write(s)
r('world.js',[("    const n = 2048, rt = shadowRT(n);","    const n = SMAP, rt = shadowRT(n);"),("import { THREE, shadowRT,","import { THREE, SMAP, shadowRT,")])
r('audio.js',[("  _room(k) { if (this.room === k || !this.c) return;","  _room(k) { if (this.room === k || !this.c) return; if (globalThis.CHOSO_DAN > 0) { this.room = k; return; } /* 落ちた事のある端末では、響きを持たない */")])
r('game.js',[
 ("SUN, LITE, SAVE }","SUN, LITE, SAVE, DAN }"),
 ("${LITE ? '　軽い設定' : SAVE ? '　置き場を節約中' : ''}","${DAN ? '　落ちにくい構え ' + DAN + '/3' : ''}"),
 ("setTimeout(() => { ls('choso.fell2', LITE ? 1 : null); ls('choso.fell', null); }, 600000);","setTimeout(() => { ls('choso.fell', null); if (!DAN) return ls('choso.fell2', null); const n = +(ls('choso.iki') ?? 0) + 1; if (n >= 3) { ls('choso.fell2', DAN > 1 ? DAN - 1 : null); ls('choso.iki', null); } else ls('choso.iki', n); }, 600000); if (was) { ls('choso.iki', null); const e = document.createElement('div'); e.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);font-size:12px;line-height:1.7;opacity:.85;letter-spacing:.04em;text-align:center;pointer-events:none;white-space:nowrap'; e.textContent = `前は「${was}」で落ちました。落ちにくい構え（${DAN}/3）で始めます`; $('title').append(e); ls('choso.was0', was); ls('choso.was', null); }"),
 ("${ls0('choso.was') ? '前は「' + ls0('choso.was') + '」で消えた　' : ''}","${ls0('choso.was0') ? '前は「' + ls0('choso.was0') + '」で落ちた　' : ''}"),
])
