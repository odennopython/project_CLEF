# 争い・顔ぶれ・画の締まり（docs/57）
import sys,shutil,os; D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__))
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
shutil.copy(H+'/arasoi.js',D+'/arasoi.js')
R('game.js',[
("import { sasurai, SZ, kumi } from './sasurai.js';","import { sasurai, SZ, kumi } from './sasurai.js';\nimport { Arasoi, kaobure } from './arasoi.js';"),
("let OW = null; // 終わり","let AR = null, KW = null; // 争い（arasoi.js）。KW：いま動かしている頭が狙うのは、遊び手でなく別の敵（P は差し替わっている）\nfunction kawari(f, dt) { const me = P, sh = shake; KW = { me, f, d: near(f, me) }; P = f.teki8; f.aggro = 1; A.kiku9 = f.pos; try { f.ext ? f.ext.ai(f, dt, ctx) : soldier(f, dt); } catch (e) { f.teki8 = null; if (!AR.ng) { AR.ng = 1; console.error('争いの頭', f.kind, e); } } finally { P = me; f.aggro = 0; A.kiku9 = null; if (shake > sh) shake = Math.max(sh, shake * clamp(1.1 - KW.d / 16, 0, 1)); KW = null; } }\nlet OW = null; // 終わり"),
("f.ext ? f.ext.ai(f, d8, ctx) : f.boss ? bossAI(f, d8) : soldier(f, d8);","AR?.teki(f) ? kawari(f, d8) : f.ext ? f.ext.ai(f, d8, ctx) : f.boss ? bossAI(f, d8) : soldier(f, d8);"),
("function hurtMe(dm, ps, from, big_) {\n","function hurtMe(dm, ps, from, big_) {\n  if (KW) return AR.utsu(P, dm, ps, from, KW.me);\n"),
("const onScreen = f => { const v","const onScreen = f => { if (KW) return true; const v"),
("const vib = n => { try {","const vib = n => { if (KW) return; try {"),
("if (!f.naoshi) gain(yo(f));","if (!f.naoshi) gain(f.hoka ? Math.round(yo(f) * .35) : yo(f)); /* ほかの敵に倒された者の名残は、三割五分だけ拾える */"),
("try { sasurai(dt, SC); }","if (mode === 'play') AR?.tick(dt); try { sasurai(dt, SC); }"),
("if (!W.sites) legacy(W);","AR = new Arasoi(Object.create(SC, Object.getOwnPropertyDescriptors({ A, ichor, killFoe: f => killFoe(f), karui: () => DAN < 2 && mode === 'play' && !boss && !arena && !P.dead, nokosu: id => SZ.L.push({ id, tk: Infinity }) }))); SC.tsui = (...a) => AR.tsui(...a); if (!W.sites) legacy(W); else if (!globalThis.HITORI) W.kao9 = kaobure(W.sites);"),
("window.__g = { haoru","window.__g = { get AR() { return AR; }, haoru"),
])
R('sasurai.js',[("SZ.L.push({ id, tk: T + 6 });","SZ.L.push({ id, tk: T + 6 }); if (!kuru && random() < .3) C.tsui?.(s, k, L);")])
R('audio.js',[
("const hap = (n, k) => Audio.haptics && hap_(n, k);","let KIKU = 0; const hap = (n, k) => !KIKU && Audio.haptics && hap_(n, k);"),
("  play(n, o = {}) {\n","  set kiku9(p) { this.kp9 = p; KIKU = p ? 1 : 0; } get kiku9() { return this.kp9; } // 敵どうしの争いの音は、争っている所から鳴る\n  play(n, o = {}) {\n    if (this.kp9 && !o.p) o = { ...o, p: this.kp9 };\n"),
("  dip(db = -4, hold = .25, rel = .5) { if (!this.c) return;","  dip(db = -4, hold = .25, rel = .5) { if (!this.c || this.kp9) return;"),
])
# 画の締まり：明暗と色の差を広げ、周りの暗さを弱め、光のにじみを少し足す
R('engine.js',[
("c=max(mix(vec3(l),c,1.12),0.);","c=max(mix(vec3(l),c,1.24-.10*smoothstep(.5,.9,l)),0.);"),
("c=mix(c,c*c*(3.-2.*c),.22);","c=mix(c,c*c*(3.-2.*c),.38);"),
("c+=g*mix(.03,.06,air)+r*.014*ray","c+=g*mix(.035,.085,air)+r*.020*ray"),
("dot(q9,q9)*.44","dot(q9,q9)*.30"),
])
