# 兵の体を題名の後へ回す行を、今の本編の game.js に入れて stage へ置く
import sys
s=open('/home/user/project_CLEF/choso/game/js/game.js').read(); open('base/game.js','w').write(s)
def r(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
r("const late = { ok: 0, p: null, load() { return this.p ??= loadChar('boss').then(() => { this.ok = 1; }, e => { this.p = null; throw e; }); } };",
 "const lateOf = n => ({ ok: 0, load() { return loadChar(n).then(() => { this.ok = 1; }); } }), LATE = new Map([[mkBoss, lateOf('boss')], [mkSoldier, lateOf('soldier')]]); // 題名では待たず、要る時に読む体")
r("if (mk === mkBoss && !late.ok) { late.load()","const lt = LATE.get(mk); if (lt && !lt.ok) { lt.load()")
r("...['player', 'soldier'].map(c => loadChar(c).then(tick))","loadChar('player').then(tick)")
r("setTimeout(() => mount?.load?.()","LATE.get(mkSoldier).load().catch(e => console.warn('兵の体を後で読み直す', e.message)); setTimeout(() => mount?.load?.()")
open('stage/game.js','w').write(s)
