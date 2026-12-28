# 奇物（kibutsu.js）と鐘の追加をつなぐ
import sys,shutil
D=sys.argv[1]; K='/tmp/claude-0/s/678062605581/scratchpad/omoi/kib/'
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
for f in ('kibutsu.js','kib_oku.js'): shutil.copy(K+f,D+'/'+f)
R('terrain.js',[("import { kasane } from './kyozou.js';","import { kasane } from './kyozou.js';\nimport { kasane2 } from './kibutsu.js';"),
("return this.zou ? kasane(this.zou, x, z, y) : y; }","const h = this.zou ? kasane(this.zou, x, z, y) : y; return this.kib ? kasane2(this.kib, x, z, h) : h; }")])
R('yorimichi.js',[("'boss', 'vista']), MIH","'boss', 'vista', 'kibutsu']), MIH"),
("  get S() {","  get CHI() { return CHI; }\n  get S() {"),
("  erabu(s, kind) {\n","  // 近くに見えている別の品と、同じ物は選ばない（yaku：所 → 選んだ物）\n  erabu(s, kind) { const Y = this.yaku ??= new Map(); Y.delete(s.id); const g = this.erabu9(s, kind, new Set(Y.values())); if (g[0] === 'w' || g[0] === 'y' || g[0] === 'c') { Y.set(s.id, g[1]); if (Y.size > 60) Y.delete(Y.keys().next().value); } return g; }\n  erabu9(s, kind, yk) {\n"),
("nai = i => !own.has(i) && !fell.has(i)","nai = i => !own.has(i) && !fell.has(i) && !yk.has(i)"),
(": [['c', .10], ['w', .16],",": kind === 'takami' ? [['w', .30], ['y', .44], ['c', .60], ['f', .72], ['hp', .80], ['st', .88], ['stone', 1]] : kind === 'kibutsu' ? [['w', .16], ['y', .24], ['c', .36], ['f', .50], ['hp', .57], ['st', .64], ['stone', 1]] : [['c', .10], ['w', .16],"),
("this.sumi(s) || s.boss","this.sumi(s) || s.kt && this.S.got.includes(s.id + '_m') || s.boss"),
])
R('kagaku.js',[("Math.max(this.un?.(p) ?? 0, this.nobori(p))","Math.max(this.un?.(p) ?? 0, this.nobori(p), this.c.kib9?.(p) ?? 0)")])
R('map.js',[("x.closePath(); x.lineWidth = 2.6;","if (k === 'kibutsu') { x.beginPath(); x.arc(u, v, n * .62, 0, 7); } x.closePath(); x.lineWidth = 2.6;")])
R('game.js',[("import { Kyozou, narabe } from './kyozou.js';","import { Kyozou, narabe } from './kyozou.js';\nimport { Kibutsu, narabe2 } from './kibutsu.js';"),
("KY = new Kyozou(W, R);","if (!globalThis.KIBNAI) narabe2(W); KY = new Kyozou(W, R);"),
("let KY = null;","let KB = null; /* 奇物 */ let KY = null;"),
("chika: () => chika().L })));","chika: () => chika().L }))); if (W.t && W.sites?.some(s => s.kind === 'kibutsu')) KB = new Kibutsu({ ctx, W, R, P, A, S, cam, save, h9, vib, tip: (...a) => tip(...a), YM: () => YM, FX: () => FX, shizuka: () => mode === 'play' && !boss && !arena && calmNow() && !P.dead, yobi: () => { CK.n = -1; }, watasu: (x, z, a, y0) => { if (mode !== 'play' || P.dead) return; mode = 'wait'; lock = null; if (mount?.riding) mount.toggle(); maku.mitsu(.26); setTimeout(async () => { clearFoes(); P.pos.set(x, W.ground(x, z, y0 + 2), z); try { await W.ready?.(x, z); } catch (e) { console.warn('扉', e.message); } P.pos.y = W.ground(x, z, y0 + 2); P.face = a; cam.yaw = a; cam.f = null; P.c = null; P.cn = ''; P.inAir = 0; P.fy = undefined; P.cape.first = true; P.okT = T + 1; mode = 'play'; area = ''; CK.n = -1; save(); maku.hiku(.8); }, 300); } });"),
("if (mode === 'play') KG?.tick(dt, T);","if (mode === 'play') { KG?.tick(dt, T); KB?.tick(dt, T); }"),
("煙の上でジャンプ　上昇","ここでジャンプ　上昇"),
("{ A, FX, S, itami, hap })));","{ A, FX, S, itami, hap, kib9: p => KB?.updraft(p) ?? 0 })));"),
("get KY() { return KY; },","get KY() { return KY; }, get KB() { return KB; },"),
])
R('gear.js',[("function gauge8() { let e","function gauge8() { return; /* 必殺の技を無くしたので、その溜まりの棒も出さない */ let e")])
# 草木は、掌や面の上には生えない（縁で宙に浮く）
import re
p=D+'/flora.js'; s=open(p,encoding='utf8').read(); n=len(re.findall(r'\b(W|r)\.raw\(',s)); s=re.sub(r'\b(W|r)\.raw\(',r'\1.rawK(',s); assert n>10; open(p,'w',encoding='utf8').write(s)
R('world.js',[("tk = k; tm = Q0.mx[k] + 4; }","tk = k; tm = Q0.mx[k] + 4; const q9 = (z + 2560 >> 7) * 40 + (x + 2560 >> 7); if (T.kib?.m[q9] || T.zou?.m[q9]) tm += 55; /* 石像と掌の分 */ }"),
("  raw(x, z) { return this.t.raw(x, z); }","  raw(x, z) { return this.t.raw(x, z); }\n  rawK(x, z) { const t = this.t, k = t.kib; if (!k) return t.raw(x, z); t.kib = null; const y = t.raw(x, z); t.kib = k; return y; } // 奇物を除いた地面")])
R('map.js',[("raf = 0; LB = [];","raf = 0; LB = [[w - 95, h - 24, 70], [w - 95, h - 42, 70]]; /* 戻る の所 */")])
