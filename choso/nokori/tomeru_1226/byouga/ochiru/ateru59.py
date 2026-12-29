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
R('game.js',[("const g = window.__g = { GD9:","const g = window.__g = { equip9: i => EXT.arms?.equip(i), get arms9() { return EXT.arms; }, hurt9: (...a) => hurtMe(...a), yomu9: K => bodiesNear(0, 0, 0, K), GD9:")]) # 確かめる時の持ち替え
# 具足持ちを倒した時：着ていた具足を落とす。二度は出ない
R('kyouteki.js',[("import { Kakioki } from './kakioki.js';","import { Kakioki } from './kakioki.js'; import { GM } from './heishu.js';"),("if ((this.th = (this.th ?? 2) - dt) < 0) { this.th = 1.5;","if ((this.g8 = (this.g8 ?? 1) - dt) < 0) { this.g8 = .7; for (const f of ctx.foes) { const h = f.hei; if (!h?.na || !f.dead || f.g9) continue; f.g9 = 1; const G = Sv.gm ??= {}; if (G[f.kind]) continue; G[f.kind] = 1; for (const s of W.sites) if (s.foes?.some(d => d.k === f.kind)) s.foes = s.foes.filter(d => d.k !== f.kind); const p = f.pos.clone(), y = h.yo + '_y'; save(); this.c.ato(2.4, () => { this.c.kaku(p, this.c.AS?.yOwn?.includes(y) ? ['stone', 3, 2] : ['y', y], 'gm_' + f.kind); fuda({ t: 'oo', ic: 'feather', name: h.na, sub: `具足持ち　${Object.keys(G).length}／8` }); }); } } if ((this.th = (this.th ?? 2) - dt) < 0) { this.th = 1.5;"),("['四ツ銘', sl(/^boss_ya\\d$/), 4],","['四ツ銘', sl(/^boss_ya\\d$/), 4], ['具足持ち', Object.keys(Sv.gm ?? {}).length, 8],")])
# ---- 暮らしの跡：場面を、置き物の一覧へ差し込む（描く命令は増えない）
shutil.copy(N+'kurashi.js',B+'kurashi.js'); shutil.copy(N+'shiraberu_def.mjs',B+'shiraberu.js')
R('stream.js',[("import { ATARI } from './atari.js';","import { ATARI } from './atari.js';\nimport { kurashi } from './kurashi.js';"),
("const K = idx.kinds.indexOf('shrine'), L = K < 0 ? [] : idx.bells.filter(b => b.id.startsWith('kane_')), n = NT * NT;","const K = idx.kinds.indexOf('shrine'), L = K < 0 ? [] : idx.bells.filter(b => b.id.startsWith('kane_')).map(b => ({ k: K, x: b.x, y: b.y, z: b.z, a: b.a, s: 1 })), n = NT * NT; { const M9 = new Map(idx.kinds.map((q, i) => [q, i])); for (const [q, x, y, z, a, s, gx, gz] of kurashi()) if (M9.has(q) && Math.abs(x) < HALF && Math.abs(z) < HALF) { L.push({ k: M9.get(q), x, y, z, a, s, gx, gz }); const l = idx.kit[q]?.light; if (l && l.length === 3) { const c = Math.cos(a), n9 = Math.sin(a), w = /^(torch|firepan)/.test(q) ? [1, .52, .2, 11] : /post/.test(q) ? [1, .58, .28, 10] : /candle/.test(q) ? [.55, .30, .12, 4.5] : [.8, .46, .2, 7]; idx.lights.push([x + (l[0] * c + l[2] * n9) * s, y + l[1] * s, z + (-l[0] * n9 + l[2] * c) * s, ...w]); } } L.sort((a, b) => a.k - b.k); }"),
("dv.setUint16(p + 6, 8192, true); dv.setInt16(p + 10, Math.sin(b.a / 2) * 32767, true); dv.setInt16(p + 14, Math.cos(b.a / 2) * 32767, true);","dv.setUint16(p + 6, 8192 * b.s, true); { const sy = Math.sin(b.a / 2), cy = Math.cos(b.a / 2), l = Math.hypot(b.gz ?? 0, b.gx ?? 0), t = Math.atan(l) / 2, k = l > 1e-4 ? Math.sin(t) / l : 0, tx = (b.gz ?? 0) * -k, tz = (b.gx ?? 0) * k, tw = Math.cos(t); /* 傾き×向き */ dv.setInt16(p + 8, (tx * cy - tz * sy) * 32767, true); dv.setInt16(p + 10, tw * sy * 32767, true); dv.setInt16(p + 12, (tz * cy + tx * sy) * 32767, true); dv.setInt16(p + 14, tw * cy * 32767, true); }"),("dv.setUint16(p + 16, K, true);","dv.setUint16(p + 16, b.k, true);")])
R('kyouteki.js',[("['具足持ち', Object.keys(Sv.gm ?? {}).length, 8],","['具足持ち', Object.keys(Sv.gm ?? {}).length, 8], ['読んだ物', ...(this.kaki?.kazu ?? [0, 0])],")])
# ==== r63：作り込み監査（docs/74）で直した物 ====
shutil.copy(N+'fuyashi.js',B+'fuyashi.js')
R('game.js',[("W.kao9 = kaobure(W.sites);","fuyasu(W); W.kao9 = kaobure(W.sites);"),("import { kaeru, narabe8 } from './heishu.js';","import { kaeru, narabe8 } from './heishu.js'; import { fuyasu } from './fuyashi.js';"),
# 野の小さな場所は、118m まで近づいてから起こす（150m 先の人影は数画素。数を増やした分の重さを、ここで返す）
("- (s.r ?? 40) > 200) sleepSite(id);","- (s.r ?? 40) > (s.kind === 'fill' ? 160 : 200)) sleepSite(id);"),("if (!on && d < 150 && (force","if (!on && d < (s.kind === 'fill' ? 118 : 150) && (force"),
# 盾：防いだ瞬間の働き
("const d = new V3(P.pos.x - from.x, 0, P.pos.z - from.z).normalize(), at = P.body.mid.clone(); P.stm = Math.min(maxSt(), P.stm - u.stm);","const d = new V3(P.pos.x - from.x, 0, P.pos.z - from.z).normalize(), at = P.body.mid.clone(); P.stm = Math.min(maxSt(), P.stm - u.stm); if (u.k !== 'break') EXT.arms?.ukete?.(src, u.k);")])
R('uke.js',[("- P.face)) > MAE) return null;","- P.face)) > (P.tate ? 1.55 : MAE)) return null;"),("const s = dm * .9; if (P.stm - s <= 0)","const s = dm * .9 * (P.tate ? (P.tate > 1 ? .22 : .45) : 1); if (P.stm - s <= 0)"),("return { k: 'uke', dm: dm * .3, stm: s };","return { k: 'uke', dm: dm * (P.tate ? .06 : .3), stm: s };")])
R('arms.js',[("BANK ??= await loadBank(); cur = compile(w);","P().tate = w.class === 'shield' ? w.trait.k === 'guardhold' ? 2 : 1 : 0; BANK ??= await loadBank(); cur = compile(w);"),
("// 受けた時。{dm, ps, keep(怯まない), stop(無かったことにする)}","""/** 防いだ瞬間：盾の癖は、ここで働く（docs/74）。刃の癖のうち、反射・棘も防いだ時に返す */
export function ukete(src, how) {
  if (!W1) return; const w = W1.w, k = w.trait.k, x = w.trait.v, p = P(), T = w.class === 'shield', haji = how === 'haji' ? 1.5 : 1; if (!T && k !== 'reflect' && k !== 'thorn') return; const at = p.body.mid.clone(); base = w.dmg;
  if (k === 'reflect') { if (src) after(0, () => { base = w.dmg; hit(src, .8 * haji, 1, {}); }); C.spark(at, 16); } else if (k === 'thorn') { if (src) after(0, () => { base = w.dmg; hit(src, x * 1.6 * haji, .5, {}); }); }
  else if (k === 'ember' || k === 'frost' || k === 'salt') { if (src) status(src, k, 34 * haji); puff(at, k === 'salt' ? 'pearl' : k, 14, 2, .06, .5); }
  else if (k === 'splash') { C.splash(at, 22, 1.4); for (const f of near(3.4)) { shove(f, C.angTo(p, f), 1.5 * haji); status(f, 'soak', 40); after(.02, () => { base = w.dmg; hit(f, x, .8, {}); }); } }
  else if (k === 'bellring') { C.A.bell?.(.5); C.ring(p.pos.clone().setY(p.pos.y + .1), 5, 14, 0); for (const f of near(5)) { f.cd = (f.cd ?? 0) + .7 * haji; if (f !== src) after(.05, () => { base = w.dmg; hit(f, x, 1.4, {}); }); } }
  else if (k === 'hush') { if (src) src.cd = Math.max(src.cd ?? 0, 0) + 1.3 * haji; }
  else if (k === 'leech') heal(x * 1.5 * haji);
}
// 受けた時。{dm, ps, keep(怯まない), stop(無かったことにする)}"""),
# 水の衝撃：水の中に居る時だけ働いていた。文の通り、いつでも出す
("if (c.water && wet() || tr('splash') && wet()) after(c.hit[0]","if (c.water && wet() || tr('splash')) after(c.hit[0]")])
R('gear.js',[("const trait = w => w.answers?.find(a => a.by === '癖')?.text ?? '',","const trait = w => (w.answers ?? []).filter(a => a.by === '癖' || a.by === '種').map(a => a.text).filter(Boolean).join('\\n'),")])
# multi flail：分銅の追い打ち（文は「一度に複数回の命中」。弓だけに働き、分銅には無かった）。誤りが一度起きると癖が全部止まる作りも直す
R('arms.js',[("const h = P().hs; inFx++; let dm = base * d","const h = P().hs; let dm = base * d"),("C.hurtFoe(f, dm, 12 * ps, o.at ?? f.body.wp('chest', v()), (o.hv ?? d > 1.2) ? 1 : 0); P().hs = h; inFx--;","inFx++; try { C.hurtFoe(f, dm, 12 * ps, o.at ?? f.body.wp('chest', v()), (o.hv ?? d > 1.2) ? 1 : 0); } finally { inFx--; P().hs = h; }"),
("case 'hush': for (const g of near(5))","case 'multi': if (!STRC[w.class]) for (let i = 1; i < x; i++) after(.075 * i, () => { if (!f.dead) { base = w.dmg; hit(f, .24, .3, { hv: 0 }); } }); break; case 'hush': for (const g of near(5))")])
# 命中の位置に 'aim' などの語が渡ると、傷を描く所で誤りになっていた。投げた銛の追尾も作る
R('arms.js',[("12 * ps, o.at ?? f.body.wp('chest', v()), (o.hv ?? d > 1.2) ? 1 : 0); } finally","12 * ps, o.at?.isVector3 ? o.at : f.body.wp('chest', v()), (o.hv ?? d > 1.2) ? 1 : 0); } finally"),
("const a = o.p.clone(); o.d.y -= 5 * dt;","const a = o.p.clone(); if (tr('homing') && o.tgt && !o.tgt.dead) { const s = o.d.length(); o.d.lerp(o.tgt.body.wp('chest', v()).sub(o.p).normalize().multiplyScalar(s), 1 - Math.exp(-7 * dt)); } else o.d.y -= 5 * dt;")])
R('arms.js',[("OPS.bolt({ n: 9, from: 'sky', sc: 4, at: 'aim'","OPS.bolt({ n: 12, from: 'sky', sc: 2.4, at: 'aim'",2)]) # 矢の雨：散り過ぎて、九本のうち一本しか当たらなかった
# 具足の下：西洋兜と銀の腕を、頭巾と黒い肌着に替える。庇と肘の尖りも引っ込める（形は nana/yoroi.py の shita と同じ式）。人物だけに、陰の側の補助光
R('char.js',[("this.gai = { value: name === 'player'","this.sita = { value: new THREE.Vector4(0, 0, 0, 0) }; this.gai = { value: name === 'player'"),
("s.uniforms.uGai = me9 ? uGai : this.gai;","s.uniforms.uGai = me9 ? uGai : this.gai; s.uniforms.uSita = this.sita;"),
("'#include <common>\\nvarying vec3 vRP;').replace('#include <begin_vertex>', '#include <begin_vertex>\\n vRP=position;')","'#include <common>\\nvarying vec3 vRP; uniform vec4 uSita;').replace('#include <begin_vertex>', `#include <begin_vertex>\\n vRP=position; if(uSita.w>.5){ vec3 P9=position,c9=vec3(0.,1.700,.012),d9=P9-c9; float l9=length(d9); if(P9.y>1.575&&l9>.108) P9=c9+d9*((.108+(l9-.108)*.18)/l9); float s9=P9.x>0.?1.:-1.; vec3 A9=vec3(s9*.184,1.458,-.012),E9=vec3(s9*.383,1.221,-.018),H9=vec3(s9*.553,1.015,.004),u9=E9-A9,w9=H9-E9,qa=A9+u9*clamp(dot(P9-A9,u9)/dot(u9,u9),0.,1.),qb=E9+w9*clamp(dot(P9-E9,w9)/dot(w9,w9),0.,1.); float ra=length(P9-qa),rb=length(P9-qb),rr=min(ra,rb); vec3 q9=ra<rb?qa:qb; float k9=smoothstep(.21,.12,length(P9-E9)); if(rr>.050) P9=mix(P9,q9+(P9-q9)*((.050+(rr-.050)*.15)/rr),k9); transformed=P9; } if(uSita.w>.35&&uSita.w<.5){ vec3 d7=position-vec3(0.,1.700,.012); float l7=length(d7.xz); if(position.y>1.715&&l7>.112) transformed.xz=vec2(0.,.012)+d7.xz*((.112+(l7-.112)*.10)/l7); if(position.y>1.80) transformed.y=min(transformed.y,1.80+(position.y-1.80)*.35); } if(uSita.w>.1&&abs(position.x)<.36&&position.y<1.&&position.y>.24){ vec3 p8=transformed; float s8=p8.x>=0.?1.:-1.; vec3 a8=vec3(s8*.094,.952,.004),k8=vec3(s8*.114,.512,.012),f8=vec3(s8*.124,.09,-.016); bool th=p8.y>.512; vec3 u8=th?k8-a8:f8-k8,o8=th?a8:k8; float t8=clamp(dot(p8-o8,u8)/dot(u8,u8),0.,1.); vec3 q8=o8+u8*t8,d8=p8-q8; float r8=length(d8),m8=th?.082-.020*t8:.056; if(r8>m8) transformed=q8+d8*(1.+((m8+(r8-m8)*.14)/r8-1.)*smoothstep(1.,.90,p8.y)*smoothstep(.24,.36,p8.y)); }`)"),
("uniform vec3 uGai; varying vec3 vRP;'","uniform vec3 uGai; uniform vec4 uSita; varying vec3 vRP;'"),
("float mt=metalnessFactor, cl=","if(uSita.w>.1&&abs(vRP.x)<.045&&vRP.y<.86&&vRP.y>.34) discard; if(uSita.w>.5){ float L9=dot(diffuseColor.rgb,vec3(.3,.5,.2)), ka=smoothstep(1.57,1.60,vRP.y)*smoothstep(-.02,.05,vRP.z); diffuseColor.rgb=uSita.rgb*(.55+1.5*min(L9,.6))*mix(1.,.30,ka); metalnessFactor=0.; roughnessFactor=.92; } else { float L8=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)); diffuseColor.rgb+=vec3(.040,.036,.033)*(1.-smoothstep(.004,.075,L8)); } /* 黒い布が日陰で潰れないように、底を持ち上げる */\n      float mt=metalnessFactor, cl="),
("float cav=ambientOcclusion; ${LIT}`","float cav=ambientOcclusion; ${LIT} reflectedLight.indirectDiffuse*=1.5;`")])
R('yoroi.js',[("reflectedLight.indirectDiffuse*=vAo; reflectedLight.indirectSpecular","reflectedLight.indirectDiffuse*=vAo*1.5; reflectedLight.indirectSpecular"),
("B.root.add(M); M.bind(","if (B.sita && B.name === 'player') { const q9 = { ...T, ...IRO[id] }, d = q9.s ?? q9.d; B.sita.value.set(Math.max(.026, d[0] * .85 + .008), Math.max(.025, d[1] * .85 + .008), Math.max(.025, d[2] * .85 + .008), 1); } else if (B.sita) B.sita.value.w = B.kasa9 ? .4 : .25; B.root.add(M); M.bind("),
("const M = B.yo; if (!k) B.yoId = null;","const M = B.yo; if (!k) B.yoId = null; if (!k && B.sita) B.sita.value.w = 0;")])
# 監査の口：種ごとの手の一覧
R('creatures.js',[("export async function register(ctx, o = {}) {","export async function register(ctx, o = {}) { ctx.waza9 = CC;")])
R('foes.js',[("  C = ctx; heishu(","  C = ctx; ctx.waza8 = COMBOS; heishu(")])
# 監査で見つけた物（2）
R('ukemi.js',[("const o = f.body?.root; if (!o || !(dt > 0)) return;","const o = f.body?.root; if (!o || !(dt > 0)) return; if (!o.quaternion) { f.nk = null; return; } /* 馬に乗る者の体は、一つの向きを持たない */")])
R('game.js',[("if (EXT.gear?.motsu?.(f, d.k, key)) wield(f, d.k);","if (EXT.gear?.motsu?.(f, d.k, key) && GEAR[d.k]) wield(f, d.k);"),
("yomu9: K => bodiesNear(0, 0, 0, K),","yomu9: K => bodiesNear(0, 0, 0, K.map(k => STAND[k]?.k ?? k)), oku9: (k, x, z) => { const s = { id: 'kansa' + Math.random(), x, z, level: 1, foes: [{ k, x: 0, z: 0 }] }, L = []; live.set(s.id, L); W.sites.push(s); place(s, s.foes[0], 0, L); s.foes = []; return L[0]; },")])
R('game.js',[("KY = new Kyozou(W, R);","KY = new Kyozou(W, R); if (!globalThis.HITORI && !globalThis.KIBNAI) fuyasu(W);")])
R('arms.js',[("aM=mt; diffuseColor.rgb=col;","aM=min(mt,.88); col+=vec3(.032,.031,.032)*(1.-smoothstep(.006,.070,max(col.r,max(col.g,col.b)))); diffuseColor.rgb=col; /* 鉄の黒が逆光で切り絵にならないように */")])
# 火の粉と粒：目のすぐ前では薄く小さく（画の四割もある菱形が飛んでいた）
R('kemuri.js',[("w=max(w,px*.60); al*=clamp(aP.w/w,.35,1.);","w=max(w,px*.60); al*=clamp(aP.w/w,.35,1.); if(ty==6.){ al*=smoothstep(.6,2.6,-m.z); w=min(w,px*9.); }")])
R('terrain.js',[("float cv=abs(vn(vW.xz*.16)-.5)+abs(vn(vW.xz*.41)-.5)*.5; gE=vec3(3.4,.62,.08)*smoothstep(.10,.0,cv)*smoothstep(125.,40.,cr);",
"vec2 p9=vW.xz+(vec2(vn(vW.xz*.9),vn(vW.xz*.9+37.))-.5)*2.6+(vec2(vn(vW.xz*4.3),vn(vW.xz*4.3+11.))-.5)*.38; float f9=fwidth(p9.x)+fwidth(p9.y), w9=.016+f9*.055, l9=smoothstep(w9,.0,abs(vn(p9*.21)-.5)), m9=smoothstep(w9*1.5,.0,abs(vn(p9*.83+5.)-.5))*.75, k9=max(l9,m9*smoothstep(.10,.45,l9+vn(vW.xz*.13+3.)-.35))*smoothstep(.34,.60,vn(vW.xz*.10+19.))*(.55+.75*vn(vW.xz*7.))*smoothstep(125.,40.,cr); /* 粗い雑音の谷をそのまま光らせると菱形の斑点になる。ゆがめた細い線にし、縁は赤く、芯だけ明るく */ gE=mix(vec3(1.5,.10,.012),vec3(4.4,1.15,.18),smoothstep(.45,1.,k9))*k9;")])
R('arms.js',[("['brass', [.54, .37, .155], 1,","['brass', [.52, .320, .140], 1,"),("['brass', [.80, .555, .235], 1,","['brass', [.76, .500, .225], 1,"),("mix(vec3(1.55,1.18,.88),vec3(.92,.86,.82)","mix(vec3(1.22,1.02,.84),vec3(.92,.86,.82)"),
("col=mix(col,col*2.2+.05,ed*.4+we*.3);","col=mix(col,col*1.7+.03,ed*.4+we*.3);"),
("else if(id==6){ col=mix(col,vec3(.115,.075,.04),smoothstep(.5,1.05,cav+nz*.3));","else if(id==6){ float mz=vn(vec2(vOP.y*7.+vOP.x*3.,(vOP.x+vOP.z)*62.)); col*=mix(.58,1.06,smoothstep(.22,.62,mz)); /* 骨の縦の筋 */ col=mix(col,vec3(.115,.075,.04),smoothstep(.34,.92,cav+nz*.3));")])
R('game.js',[("if (f.who && !f.boss && !f.chief) { const L = clamp(Math.round(s?.level ?? 1), 1, 5)","if (!E && !st && /^(axe|spear|elite)$/.test(d.k)) { const c = { shio: [1.10, 1.02, .90], ashi: [1.02, .92, .62], oto: [1.30, .98, .70], kuro: [.92, .70, .60], sake: [.80, .92, 1.02], shimo: [1.22, 1.18, 1.20] }[s?.region]; if (c) for (const m of [f.body?.mat].flat()) m?.color?.multiply(new THREE.Color(...c)); } /* どの土地でも同じ緑青の兵だった：塩・泥・錆・煤・藍・霜で染め分ける */ if (f.who && !f.boss && !f.chief) { const L = clamp(Math.round(s?.level ?? 1), 1, 5)")])
