"""game.js へ当てる行（D05・B66）：python3 game_b66.py <game.js>　game_b65.py の後に当てる"""
import sys,os
f=sys.argv[1]; s=open(f).read()
def r(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f'当たらない {s.count(a)}か所：{a[:120]}')
    s=s.replace(a,b)
r("  ok: w => !w || w.split('&').every(c => { const n = c[0] === '!', [k, id] = c.slice(n ? 1 : 0).split(':'); return n !== (k === 'laid' ? WHO.st(id) > 1 : k === 'known' ? WHO.st(id) > 0 : S.slain.includes(id)); }) };","  ok: w => ATO.ok(S, w) }; // 'laid:人' 'known:人' 'slain:主' 'rung:鐘'。! で逆、& でつなぐ")
r("|| !WHO.ok(d.when) ||","|| !WHO.ok(d.when) || AT?.gone(s, d, own) ||")
r("function wake(s, now) {","let AT = null; // 葬った後の変化（ato.js）。資料の ato を読んで、灯・煙・人・音・戸・霧を変える\nfunction wake(s, now) {")
if "const ctx = { opened:" not in s: r("const ctx = { WHO,","const ctx = { opened: g => { if (!S.open.includes(g.id)) S.open.push(g.id); save(); }, WHO,")
r("ATO.mukashi(S, W.sites); WHO.bloom(); ","ATO.mukashi(S, W.sites); WHO.bloom(); AT = new ATO.Ato({ S, save, vib, near, onScreen, unmake, ctx, A, get W() { return W; }, get P() { return P; }, get T() { return T; }, get R() { return R; }, get foes() { return foes; } }); ")
r("  if (mode === 'play') { makeOne(); ","  if (mode === 'play') { makeOne(); AT?.tick(dt); ")
r("window.__g = { ","window.__g = { get AT() { return AT; }, "+("" if " ctx, lost" in s else "ctx, "))
open(f+'.t','w').write(s); os.replace(f+'.t',f); print('当てた',f)
