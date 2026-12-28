# 最後の主（docs/56）
import sys,shutil,os; D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__))
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
shutil.copy(H+'/saigo.js',D+'/saigo.js')
R('lords.js',[("import { itsutsu } from './itsutsu.js';","import { itsutsu } from './itsutsu.js';\nimport { saigo } from './saigo.js';"),("  itsutsu({ E, lord, ctxA });","  saigo({ E, lord, ctxA }); // 最後の主\n  itsutsu({ E, lord, ctxA });")])
R('char.js',[("const me9 = name === 'player';","const me9 = name === 'player' && scale === 1;"),("uGai : { value: new THREE.Vector3(1, 1, 1) }","uGai : { value: name === 'player' ? new THREE.Vector3(.16, .55, .80) : new THREE.Vector3(1, 1, 1) }")])
R('foes.js',[("export const MASS = {","export const MASS = { boss_saigo: 1.5,")])
R('game.js',[
("import { BIDS as GOALS9 } from './owari.js';","import { BIDS as GOALS9, ready as ready9 } from './owari.js';"),
("function shioOk(s, d) {","function shioOk(s, d) { if (d.k === 'boss_saigo') return ready9(S); /* 六つの主を討った後だけ、大聖堂に立つ */"),
("if (!W.sites) legacy(W); ATO.mukashi","if (!W.sites) legacy(W); { const s = W.sites.find(s => s.id === 'shima_cathedral'); if (s && !s.foes.some(d => d.k === 'boss_saigo')) s.foes.push({ k: 'boss_saigo', x: 0, z: -18, a: 0 }); } ATO.mukashi"),
])
R('owari.js',[
("['六人の主は、もういない。',","['六人の主も、王も、もういない。',"),
("st = this.stage; if (!GD) return; let q = null;","st = this.stage; if (!GD) return; let q = null; if (!st && ready(this.S) && !this.S.slain.includes('boss_saigo')) { const s = W.sites.find(s => s.id === 'shima_cathedral'); q = s && { id: 'saigo', bid: 'boss_saigo', reg: '弔鐘の島', name: '弔われぬ王ドラウン', x: s.x, z: s.z - 18, y: s.y ?? W.raw(s.x, s.z - 18) }; } else"),
("    if (!st) { if (x.calm()","    if (!st && !S.slain.includes('boss_saigo')) { if (!this.o9 && x.calm() && x.T - (this.w0 ??= x.T) > 9) { this.o9 = 1; this.w0 = undefined; if (!S.saigo) { S.saigo = 1; x.save(); x.big('王の帰還', '大聖堂'); x.A.bell?.(1); } } this.goal(); return; }\n    if (!st) { if (x.calm()"),
])
