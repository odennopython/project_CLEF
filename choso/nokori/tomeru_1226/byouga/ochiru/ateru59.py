import sys, shutil
B=sys.argv[1]+'/'
exec(open('/tmp/claude-0/s/678062605581/scratchpad/omoi/ateru52.py',encoding='utf8').read().split('# ---- 描く細かさ')[0].split("B=sys.argv[1]+'/'")[1])
N='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
shutil.copy(N+'heishu.js',B+'heishu.js'); shutil.copy(N+'hako.js',B+'hako.js')
# ---- 土地ごとの兵
f=open(B+'foes.js',encoding='utf8').read(); a="export async function register(ctx) {\n  C = ctx;"; assert f.count(a)==1
f=f.replace(a,"import { install as heishu } from './heishu.js';\nexport async function register(ctx) {\n  C = ctx; heishu({ FOES, spawn, strap, child, rig, brain, load9: load, shot: addProjectile, get G() { return G; }, get MT() { return MT; } }, ctx);"); open(B+'foes.js','w',encoding='utf8').write(f)
R('sasurai.js',[("hammerer: 1 };","hammerer: 1, hs_shiokaki: 3, hs_karamochi: 2, hs_moriuchi: 2, hs_ashigakure: 3, hs_mizusao: 2, hs_minomusha: 1, hs_konoe: 3, hs_hatamochi: 1, hs_souken: 3, hs_roban: 1, hs_haimaki: 2, hs_yakigama: 2, hs_kagite: 2, hs_ishikatsugi: 1, hs_kagefumi: 3, hs_hyouzuchi: 1, hs_tsuraraya: 3, hs_yukikaki: 2 };")])
R('game.js',[("import { narabe6 } from './teoi.js';","import { narabe6 } from './teoi.js'; import { kaeru } from './heishu.js';"),("narabe6(W); }","narabe6(W); kaeru(W); }")])
# ---- 由来：残りの武器とお守りの全部に
import json
Y=json.load(open(N+'yurai2.json',encoding='utf8')); y=open(B+'yurai.js',encoding='utf8').read(); i=y.rindex('};'); y=y[:i]+'  '+', '.join(json.dumps(k)+': '+json.dumps(v,ensure_ascii=False) for k,v in Y.items())+',\n'+y[i:]; open(B+'yurai.js','w',encoding='utf8').write(y)
# ---- 読む物
shutil.copy(N+'kakioki.js',B+'kakioki.js')
R('kyouteki.js',[("import { Kaizu, Kanehata } from './hako.js';","import { Kaizu, Kanehata } from './hako.js'; import { Kakioki } from './kakioki.js';"),("this.hata = new Kanehata(c);","this.hata = new Kanehata(c); this.kaki = new Kakioki(c);"),("this.hata.tick(dt);","this.hata.tick(dt); this.kaki.tick(dt);")])
# ---- 拠点の働く構造物：吊り荷・鳴子・転がし丸太
shutil.copy(N+'tsuri.js',B+'mech/tsuri.js'); shutil.copy(N+'maruta_oku.js',B+'mech/maruta_oku.js')
R('mech.js',[("import { usu } from './mech/usu.js';","import { usu } from './mech/usu.js';\nimport { tsuri, naruko, maruta } from './mech/tsuri.js';"),("ferry: hand.ferry, rope:","tsuri, naruko, maruta, ferry: hand.ferry, rope:")])
R('game.js',[("import { kaeru } from './heishu.js';","import { kaeru, narabe8 } from './heishu.js'; import { narabe7 } from './mech/tsuri.js';"),("kaeru(W); }","kaeru(W); narabe8(W, S); narabe7(W); }")])
R('kyouteki.js',[(".filter(i => /_y$/.test(i)).length, 16]",".filter(i => /_y$/.test(i)).length, 24]")])
R('mech/base.js',[("const own = {}; const OWN = { plank: ITA,","const own = {}; const OWN = { nunoaka: () => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(.17, .014, .011), roughness: .95, side: THREE.DoubleSide }); return m; }, plank: ITA,")])
# 体の根が簡単な入れ物だけの敵（群れなど）を打つと、震えの所で止まっていた
R('game.js',[("o.position.z -= Math.sin(cam.yaw) * u; o.updateMatrixWorld(true); }","o.position.z -= Math.sin(cam.yaw) * u; o.updateMatrixWorld?.(true); }")])
R('game.js',[("const g = window.__g = { GD9:","const g = window.__g = { equip9: i => EXT.arms?.equip(i), GD9:")]) # 確かめる時の持ち替え
# 具足持ちを倒した時：着ていた具足を落とす。二度は出ない
R('kyouteki.js',[("import { Kakioki } from './kakioki.js';","import { Kakioki } from './kakioki.js'; import { GM } from './heishu.js';"),("if ((this.th = (this.th ?? 2) - dt) < 0) { this.th = 1.5;","if ((this.g8 = (this.g8 ?? 1) - dt) < 0) { this.g8 = .7; for (const f of ctx.foes) { const h = f.hei; if (!h?.na || !f.dead || f.g9) continue; f.g9 = 1; const G = Sv.gm ??= {}; if (G[f.kind]) continue; G[f.kind] = 1; for (const s of W.sites) if (s.foes?.some(d => d.k === f.kind)) s.foes = s.foes.filter(d => d.k !== f.kind); const p = f.pos.clone(), y = h.yo + '_y'; save(); this.c.ato(2.4, () => { this.c.kaku(p, this.c.AS?.yOwn?.includes(y) ? ['stone', 3, 2] : ['y', y], 'gm_' + f.kind); fuda({ t: 'oo', ic: 'feather', name: h.na, sub: `具足持ち　${Object.keys(G).length}／8` }); }); } } if ((this.th = (this.th ?? 2) - dt) < 0) { this.th = 1.5;"),("['四ツ銘', sl(/^boss_ya\\d$/), 4],","['四ツ銘', sl(/^boss_ya\\d$/), 4], ['具足持ち', Object.keys(Sv.gm ?? {}).length, 8],")])
# ---- 暮らしの跡：場面を、置き物の一覧へ差し込む（描く命令は増えない）
shutil.copy(N+'kurashi.js',B+'kurashi.js'); shutil.copy(N+'shiraberu_def.mjs',B+'shiraberu.js')
R('stream.js',[("import { ATARI } from './atari.js';","import { ATARI } from './atari.js';\nimport { kurashi } from './kurashi.js';"),
("const K = idx.kinds.indexOf('shrine'), L = K < 0 ? [] : idx.bells.filter(b => b.id.startsWith('kane_')), n = NT * NT;","const K = idx.kinds.indexOf('shrine'), L = K < 0 ? [] : idx.bells.filter(b => b.id.startsWith('kane_')).map(b => ({ k: K, x: b.x, y: b.y, z: b.z, a: b.a, s: 1 })), n = NT * NT; { const M9 = new Map(idx.kinds.map((q, i) => [q, i])); for (const [q, x, y, z, a, s] of kurashi()) if (M9.has(q) && Math.abs(x) < HALF && Math.abs(z) < HALF) { L.push({ k: M9.get(q), x, y, z, a, s }); const l = idx.kit[q]?.light; if (l && l.length === 3) { const c = Math.cos(a), n9 = Math.sin(a), w = /^(torch|firepan)/.test(q) ? [1, .52, .2, 11] : /post/.test(q) ? [1, .58, .28, 10] : /candle/.test(q) ? [.55, .30, .12, 4.5] : [.8, .46, .2, 7]; idx.lights.push([x + (l[0] * c + l[2] * n9) * s, y + l[1] * s, z + (-l[0] * n9 + l[2] * c) * s, ...w]); } } L.sort((a, b) => a.k - b.k); }"),
("dv.setUint16(p + 6, 8192, true); dv.setInt16(p + 10,","dv.setUint16(p + 6, 8192 * b.s, true); dv.setInt16(p + 10,"),("dv.setUint16(p + 16, K, true);","dv.setUint16(p + 16, b.k, true);")])
R('kyouteki.js',[("['具足持ち', Object.keys(Sv.gm ?? {}).length, 8],","['具足持ち', Object.keys(Sv.gm ?? {}).length, 8], ['読んだ物', ...(this.kaki?.kazu ?? [0, 0])],")])
