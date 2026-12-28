# 寄り道の報酬・外套・地図の印（docs/56）
import sys,shutil,os; D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__))
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
for f in ('gaitou.js','yorimichi.js'): shutil.copy(H+'/'+f,D+'/'+f)
R('arms.js',[
("export function setCharms(L) { S.charms = L.slice(0, 4); mods = S.charms.flatMap(id => DATA.charm[id]?.fx ?? []);","export function setCharms(L) { S.charms = L.slice(0, 4); mods = [...S.charms.flatMap(id => DATA.charm[id]?.fx ?? []), ...(GAITOU[S.yo]?.fx ?? [])];"),
])
s=open(D+'/arms.js',encoding='utf8').read(); i=s.index('import '); s=s[:i]+"import { GAITOU } from './gaitou.js';\n"+s[i:]; open(D+'/arms.js','w',encoding='utf8').write(s)
s=open(D+'/gear.js',encoding='utf8').read(); i=s.index('import '); s=s[:i]+"import { GAITOU, MOTO, uGai } from './gaitou.js';\nimport * as THREE9 from 'three';\n"+s[i:]; open(D+'/gear.js','w',encoding='utf8').write(s)
R('gear.js',[
("export function wear(L) { A.setCharms(L); world(); }","""export function wear(L) { A.setCharms(L); world(); }
S.yOwn ??= ['hyouchaku_g']; S.yo ??= 'hyouchaku_g'; uGai.value ??= new THREE9.Vector3(1, 1, 1);
/** 外套を羽織る。色は、背の布・頭巾・翼に出る */
export function haoru(id) { if (!GAITOU[id]) return; S.yo = id; wear(S.charms); iro(); A.keepS(); }
export function iro() { const c = GAITOU[S.yo]?.c ?? MOTO, p = C?.P; uGai.value.set(c[0] / MOTO[0], c[1] / MOTO[1], c[2] / MOTO[2]); p?.cape?.m?.material?.color?.setRGB?.(...c); }"""),
("  const d = it.d, w = nakami(it); if (!w || !D.weapon) return false;","  const d = it.d, w = nakami(it); if (w?.[0] === 'f') { hide(it); d.kind = 'flask'; d.name = '回復薬'; return false; } /* 回復薬の素は、瓶の口（game.js）へ */ if (!w || !D.weapon) return false;"),
("  if (t === 'st' || t === 'hp') { if (S.sh[t]","  if (t === 'y') { if (S.yOwn.includes(id)) { dup = 1; t = 'zan'; id = K.zankyo(dn, 2); } else S.yOwn.push(id); }\n  if (t === 'st' || t === 'hp') { if (S.sh[t]"),
("const x = t === 'w' ? D.weapon[id] : t === 'c' ? D.charm[id] : null; show1(","const x = t === 'w' ? D.weapon[id] : t === 'c' ? D.charm[id] : null; if (t === 'y') { const g = GAITOU[id]; show1({ t, id, ic: 'cloth', name: g.name, sub: '外套', line: g.text.split('\\n').map(s => s.replace('！', '').replace('|', ' ')).join('　') }); } else show1("),
("if (o.t === 'w' || o.t === 'c') { off = { s: o.t === 'w' ? '装備する' : o.full ? '付け替える' : '身に着ける', f: () => { off = null; if (o.t === 'w') A.equip(o.id); else","if (o.t === 'w' || o.t === 'c' || o.t === 'y') { off = { s: o.t === 'c' && o.full ? '付け替え' : '装備', f: () => { off = null; if (o.t === 'w') A.equip(o.id); else if (o.t === 'y') haoru(o.id); else"),
("T('w', '武器'); T('c', 'お守り');","T('w', '武器'); T('y', '外套'); T('c', 'お守り');"),
("W = tab === 'w', own = W ? [...S.own].filter(i => D.weapon[i]).reverse() :","W = tab === 'w', Y9 = tab === 'y', own = W ? [...S.own].filter(i => D.weapon[i]).reverse() : Y9 ? [...S.yOwn].filter(i => GAITOU[i]).reverse() :"),
("sel ??= W ? S.hand : S.charms[0] ?? own[0];","sel ??= W ? S.hand : Y9 ? S.yo : S.charms[0] ?? own[0];"),
("const x = W ? D.weapon[i] : D.charm[i], b = el('button', (i === sel ? 'sel ' : '') + ((W ? i === S.hand : S.charms.includes(i)) ? 'use' : ''), L);","const x = W ? D.weapon[i] : Y9 ? GAITOU[i] : D.charm[i], b = el('button', (i === sel ? 'sel ' : '') + ((W ? i === S.hand : Y9 ? i === S.yo : S.charms.includes(i)) ? 'use' : ''), L);"),
("else b.innerHTML = glyph(x.ic); el('b', '', b, x.name","else { b.innerHTML = glyph(Y9 ? 'cloth' : x.ic); if (Y9) { const c = new THREE9.Color(...x.c.map(v => Math.min(1, v * 2.6))); b.querySelector('svg').style.fill = '#' + c.getHexString(); } } el('b', '', b, x.name"),
("if (sel && own.includes(sel)) W ? weapon(R, sel, draw) : charm(R, sel, draw); }; draw();","if (sel && own.includes(sel)) W ? weapon(R, sel, draw) : Y9 ? gaito(R, sel, draw) : charm(R, sel, draw); }; draw();"),
("function charm(R, i, draw) {","function gaito(R, i, draw) { const g = GAITOU[i], X = el('div', '', R), Y = el('div', '', R), h = el('h3', '', X, g.name); el('small', '', h, '外套'); el('h4', '', Y, '効果'); for (const t of g.text.split('\\n')) row(Y, t); const B = el('div', 'gb', R), a = el('button', '', B, i === S.yo ? '装備中' : '装備'); a.disabled = i === S.yo; a.onclick = () => { haoru(i); C.A.play?.('foley/cape', { self: 1, pri: 6 }); draw(1); }; }\nfunction charm(R, i, draw) {"),
("b = D.boss?.[f.bid] ?? (f.chief || f.boss ? ['stone', 2] : f.named ? ['stone', 1] : null),","b0 = D.boss?.[f.bid] ?? (f.chief || f.boss ? ['stone', 2] : f.named ? ['stone', 1] : null), b = b0?.[0] === 'stone' && (f.chief || f.boss) ? C.houbi?.(f) ?? b0 : b0, /* 小さな主も、必ず新しい物を持つ */"),
    ("t === 'w' ? GOLD : t === 'c' ? '#c9c4b4' : TIDE","t === 'w' ? GOLD : t === 'y' ? '#c98a72' : t === 'c' ? '#c9c4b4' : TIDE"),
("H = t === 'w' && !dup ? 11 : t === 'c' ? 5 : 3","H = t === 'w' && !dup ? 11 : t === 'c' || t === 'y' ? 6 : 3"),
])
s=open(D+'/gear.js',encoding='utf8').read(); a="const by = new Map(C.W.sites.map(s => [s.id, s]));"; assert s.count(a)==1; s=s.replace(a,"iro(); if (S.yo !== 'hyouchaku_g') wear(S.charms); "+a); open(D+'/gear.js','w',encoding='utf8').write(s)
R('glide.js',[("so=mix(so,vec3(.088,.070,.056)","so*=uGai; so=mix(so,vec3(.088,.070,.056)*mix(vec3(1.),uGai,.5)"),("uSd: { value: sd } }","uSd: { value: sd }, uGai }"),("uniform float uSd;","uniform float uSd; uniform vec3 uGai;")])
s=open(D+'/glide.js',encoding='utf8').read(); i=s.index('import '); s=s[:i]+"import { uGai } from './gaitou.js';\n"+s[i:]; open(D+'/glide.js','w',encoding='utf8').write(s)
R('char.js',[
("s.uniforms.uSoak = this.wet;","s.uniforms.uSoak = this.wet; s.uniforms.uGai = me9 ? uGai : { value: new THREE.Vector3(1, 1, 1) };"),
("uniform float uFlash,uDis,uFade,uSoak; varying vec3 vRP;'","uniform float uFlash,uDis,uFade,uSoak; uniform vec3 uGai; varying vec3 vRP;'"),
(".replace('#include <map_fragment>', `#include <map_fragment>\\n if(uFade<.995)",".replace('#include <map_fragment>', `#include <map_fragment>\\n if(uGai.x!=1.||uGai.y!=1.||uGai.z!=1.){ float rd=diffuseColor.r-max(diffuseColor.g,diffuseColor.b), k9=smoothstep(.26,.48,rd/(diffuseColor.r+.002)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.080,.036,.030)*uGai*(.35+2.6*diffuseColor.r),k9); } /* 赤い布（頭巾と腰布）だけを、外套の色に */\\n if(uFade<.995)"),
("    const m = this.mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: A.c,","    const me9 = n9 === 'player'; const m = this.mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: A.c,"),
])
s=open(D+'/char.js',encoding='utf8').read()
import re; m=re.search(r"export class Body \{\s*\n?\s*constructor\((\w+),",s); assert m,'Body'; s=s.replace("const me9 = n9 === 'player';","const me9 = %s === 'player';"%m[1]); i=s.index('import '); s=s[:i]+"import { uGai } from './gaitou.js';\n"+s[i:]; open(D+'/char.js','w',encoding='utf8').write(s)
R('audio.js',[("  win() {","  // 片付けた・見晴らした時の短い音：三つの鐘。k=1 は一つだけ\n  kachi(k) { const L = k ? [[880, 0, 1]] : [[587.3, 0, .8], [740, .13, .85], [1174.7, .27, 1]]; for (const [f, t, v] of L) { const [n, r] = kaneOf(f); if (!this.packs.kane?.u) { this._pack('kane'); return; } this.play(n, { self: 1, r, v, dB: -7, delay: t, pri: 8, j: 0, w: 1.4 }); } }\n  win() {")])
R('game.js',[
("if (!f.naoshi) gain(yo(f));","if (!f.naoshi) gain(yo(f)); YM?.taoshita(f);"),
("let KG = null;","let YM = null; /* 寄り道（yorimichi.js） */ let KG = null;"),
("if (EXT.arms) { const k = await get('./kagaku.js');","if (EXT.gear) { const y = await get('./yorimichi.js'); if (y) YM = new y.Yorimichi(Object.create(ctx, Object.getOwnPropertyDescriptors({ S, A, save, h9, ok: shioOk, chika: () => chika().L }))); } if (EXT.arms) { const k = await get('./kagaku.js');"),
("const ctx = { gain: n => gain(n),","const ctx = { houbi: f => YM?.nushi(f), gain: n => gain(n),"),
("if (mode === 'play') { ushio(dt); makeOne();","if (mode === 'play') { ushio(dt); YM?.tick(dt); makeOne();"),
("openMap({ W, P, S,","openMap({ W, P, S, shirusi: YM?.chizu() ?? [],"),
("window.__g = { get KG()","window.__g = { haoru: id => EXT.gear?.haoru(id), get YM() { return YM; }, get KG()"),
])
R('map.js',[("    for (const g of o.goals ?? []) { const u = X(g.x)","""    // 見つけた行き先：高台＝三角、人の集まる所＝菱、迷宮＝四角、主＝大きい菱。片付いた所は薄く
    for (const [s, sumi] of o.shirusi ?? []) { const u = X(s.x), v = Y(s.z); if (u < -9 || v < -9 || u > w + 9 || v > h + 9) continue; const k = s.kind, n = (k === 'dungeon' || k === 'legacy' ? 5 : k === 'boss' ? 6.5 : 4) * (z > .22 ? 1.25 : 1); x.beginPath(); if (k === 'vista') { x.moveTo(u, v - n * 1.2); x.lineTo(u + n, v + n * .8); x.lineTo(u - n, v + n * .8); } else if (k === 'dungeon' || k === 'legacy') x.rect(u - n * .85, v - n * .85, n * 1.7, n * 1.7); else { x.moveTo(u, v - n); x.lineTo(u + n * .72, v); x.lineTo(u, v + n); x.lineTo(u - n * .72, v); } x.closePath(); x.lineWidth = 2.6; x.strokeStyle = sumi ? '#080b0d60' : '#080b0dd0'; x.stroke(); x.fillStyle = sumi ? '#8b877b70' : k === 'boss' ? '#d0705a' : k === 'vista' ? '#9cc6c8' : '#e6d3a0'; x.fill(); }
    for (const g of o.goals ?? []) { const u = X(g.x)""")])
