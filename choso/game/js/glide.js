// 滑空：難破船の帆布と鯨の骨の凧。落ちている時に回避で広げ、もう一度で畳む。息（スタミナ）が続く間だけ飛べる（満タン100で約10秒）
// 高い所へ登った分だけ、遠くへ行ける。登る・飛ぶ・降りるが一つの輪になる
import { THREE } from './engine.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (k, dt) => 1 - Math.exp(-k * dt), V3 = THREE.Vector3;
export const G = { open: .25, cost0: 5, cost: 9.2, v: 8.2, fast: 10.6, slow: 5.4, sink: 1.55, turn: 1.55, min: 1.6 };
export class Glide {
  constructor(W, scene) { this.W = W; this.on = null; this.mesh = sail(); this.mesh.visible = false; scene.add(this.mesh); }
  can(P) { if (!this.on && !P.dead && !P.inAir && !P.swim && !(P.slv > 0) && P.stm > G.cost0 + 3 && (this.W.updraft?.(P.pos) ?? 0) > 0) return 'up'; return !this.on && (P.inAir || P.slv > 0) && !P.dead && P.stm > G.cost0 + 3 && (P.slv > 0 || P.pos.y - this.W.ground(P.pos.x, P.pos.z, P.pos.y) > G.min); }
  open(P, lift) { const hop = P.slv > 0 || lift; this.on = { t: 0, open: 0, bank: 0, pitch: 0, v: clamp((P.sp ?? 0) + 3, 4, 8), vy: hop ? 4.6 : Math.max(-3.2, Math.min(0, P.yv ?? 0) * .35) }; P.gl = this.on; P.stm -= G.cost0; P.slv = 0; P.yv = 0; P.inAir = 1; P.fy = undefined; }
  close(P) { if (!this.on) return; this.on = null; P.gl = null; P.yv = 0; P.fy = P.pos.y; P.glT = 0; }
  // 一コマ。返り値：'' 飛んでいる ／ 'land' 降りた ／ 'tired' 息切れ ／ 'wall' ぶつかった ／ 'wet' 水
  step(P, IN, d, dt, water) {
    const g = this.on, W = this.W, p = P.pos; g.t += dt; g.open = clamp(g.t / G.open, 0, 1);
    const fwd = d ? Math.cos(wrap(d.a - P.face)) * d.m : 0, sd = d ? clamp(wrap(d.a - P.face) / 1.1, -1, 1) * d.m : 0, up = W.updraft?.(p) ?? 0;
    g.bank += (sd - g.bank) * damp(4.5, dt); g.pitch += ((d ? clamp(fwd, -1, 1) : 0) - g.pitch) * damp(4, dt); P.face = wrap(P.face + g.bank * G.turn * dt * g.open);
    const vt = g.pitch > 0 ? G.v + (G.fast - G.v) * g.pitch : G.v + (G.v - G.slow) * g.pitch, sk = G.sink * (1 + Math.max(0, g.pitch) * .75 + Math.max(0, -g.pitch) * .35 + Math.abs(g.bank) * .45); g.v += (vt - g.v) * damp(1.6, dt); g.vy += ((up > 0 ? up : -sk) - g.vy) * damp(3.2 * g.open + .3, dt);
    P.stm -= G.cost * (up > 0 ? .25 : 1) * dt; P.stW = .5; g.up = up > 0; const x0 = p.x, z0 = p.z, s = Math.sin(P.face), c = Math.cos(P.face); W.move(p, s * g.v * dt, c * g.v * dt, P.r); p.y += g.vy * dt; const gone = ((p.x - x0) * s + (p.z - z0) * c) / dt; P.sp = g.v; P.vx = 0; P.vz = g.v;
    const gy = W.ground(p.x, p.z, p.y); if (p.y <= gy + .12 && g.vy > 0 && g.t < .6) p.y = Math.max(p.y, gy + .02); else if (p.y <= gy + .12) { p.y = gy; this.close(P); P.fy = undefined; P.inAir = 0; P.sp = Math.min(5, g.v * .6); return 'land'; } if (water !== undefined && p.y < water + .3) { this.close(P); P.fy = undefined; return 'wet'; }
    g.hit = g.t > .3 && gone < g.v * .35 ? (g.hit ?? 0) + dt : 0; if (g.hit > .12) { this.close(P); return 'wall'; } if (P.stm <= 0) { P.stm = -6; this.close(P); return 'tired'; } return '';
  }
  // 帆を手の上へ。畳む時は 0.18 秒で消える
  show(P, dt) {
    { // 剣：両手で棒を握る間は、左の腰に吊る（背を横切らせない）
      const w = P.body.weapon, G0 = this.hang, on = !!this.on && this.on.t > .10; if (on && w && !G0) { this.hang = { w, p: w.parent, x: w.position.clone(), q: w.quaternion.clone() }; P.body.b.hips.add(w); w.position.set(.215, .035, .045); w.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(.10, -.74, -.62).normalize()); }
      else if (!on && G0) { if (G0.w === w) { G0.p.add(w); w.position.copy(G0.x); w.quaternion.copy(G0.q); } else G0.w.parent?.remove(G0.w); this.hang = null; } }
    const m = this.mesh, g = this.on; this.k = clamp((this.k ?? 0) + (g ? dt / G.open : -dt / .18), 0, 1); if (!this.k) { m.visible = false; return; } if (g) this.last = { bank: g.bank, pitch: g.pitch }; const L = this.last ?? { bank: 0, pitch: 0 }, e = this.k * this.k * (3 - 2 * this.k);
    m.visible = true; m.position.set(P.pos.x, P.pos.y + 2.12, P.pos.z); m.rotation.set(-.16 + L.pitch * .16, P.face, 0, 'YXZ'); m.rotateZ(L.bank * -.42); m.scale.set(.12 + .88 * e, .5 + .5 * e, .4 + .6 * e); m.userData.t.value += dt;
  }
}
// 帆：海を飛ぶ鱝（エイ）の翼（オーナー、2026-12-27「現在のグライダーはダサいからもう少しデザインねって」。前は継ぎはぎの帆布の凧）
// 幅 5.4m。外套と同じ深紅が、先へ行くほど墨に沈む。骨の背と肋、肩に一筆の白い紋、縁に金の縫い、後ろへ長い尾。絵も形のファイルも持たず、ここで作る
const HOB = 2.7, RIB = 5; // 片翼の長さ、片側の肋の数
const wing = (s, t) => { const u = Math.abs(s), le = 1.02 - .10 * u - 1.30 * u ** 2.3, ch = 1.62 * (1 - u) ** .72 * (1 + .55 * u * (1 - u)) + .03, sc = 1 - .17 * Math.abs(Math.sin(Math.PI * RIB * 1.0 * u)) * (1 - u * .4) * (u > .02 ? 1 : 0); return [s * HOB * (1 - .04 * u), .50 + .50 * Math.sin(u * 2.05) - .46 * u * u + .42 * u ** 5 + (.17 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** .8 + .05 * Math.abs(Math.sin(Math.PI * RIB * u)) * Math.sin(Math.PI * t)) * (1 - u * .7) - .10 * t * t, le - ch * (t < 1 ? t * (1 - (1 - sc) * t ** 3) : sc)]; };
function hoGeo() {
  const P = [], N = [], K = [], M = [], U = [], I = [], V = (p, k, id, uv, n = [0, 1, 0]) => { P.push(...p); N.push(...n); K.push(...k); M.push(0, 0, 0, id); U.push(...uv); return P.length / 3 - 1; };
  const nx = 60, nz = 12; { const o = P.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const s = i / nx * 2 - 1, t = j / nz, e = .004, a = wing(s, t), b = wing(Math.min(1, s + e), t), b0 = wing(Math.max(-1, s - e), t), c = wing(s, Math.min(1, t + e)), c0 = wing(s, Math.max(0, t - e)), d = [0, 1, 2].map(q => b[q] - b0[q]), f = [0, 1, 2].map(q => c0[q] - c[q]); let n = [f[1] * d[2] - f[2] * d[1], f[2] * d[0] - f[0] * d[2], f[0] * d[1] - f[1] * d[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); const ribs = Math.abs(Math.sin(Math.PI * RIB * Math.abs(s))); V(a, [.55 + .45 * Math.min(1, ribs * 2.2 + .15), Math.abs(s), t, .5], 0, [a[0], a[2]], n); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = o + i * (nz + 1) + j, b = a + nz + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } }
  // 管：点の列に沿って。r は太さの列（始め, 終わり）
  const tube = (L, r0, r1, id, wv = null, m = 6) => { const n = L.length, o = P.length / 3; let len = 0; for (let i = 0; i < n; i++) { const p = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), x = new V3(0, 1, 0); if (Math.abs(d.y) > .9) x.set(1, 0, 0); const u = x.clone().cross(d).normalize(), v = d.clone().cross(u), k = i / (n - 1), r = r0 + (r1 - r0) * k; if (i) len += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); for (let q = 0; q <= m; q++) { const w = q / m * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), nn = [u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s]; V([p[0] + nn[0] * r, p[1] + nn[1] * r, p[2] + nn[2] * r], [.8 + .2 * nn[1], 0, wv ? k : 0, (o * .37) % 1], id, [q / m * .12, len], nn); } } for (let i = 0; i < n - 1; i++) for (let q = 0; q < m; q++) { const a = o + i * (m + 1) + q, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } };
  const on = (s, t, y = -.012) => { const p = wing(s, t); return [p[0], p[1] + y, p[2]]; }, R9 = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
  for (const g of [-1, 1]) { tube(R9(22, k => on(g * k * .995, 0, 0)), .030, .008, 1); for (let i = 1; i < RIB; i++) tube(R9(9, k => on(g * i / RIB, k * .99)), .016, .005, 1); // 前の縁と肋
    tube(R9(7, k => [g * (.17 + .10 * Math.sin(k * 2.4)), .56 + .02 * k - .10 * k * k, 1.00 + .46 * k]), .034, .006, 1); // 鱝の頭の鰭
    tube(R9(5, k => { const a = [g * .40, .01, .02], b = on(g * .30, .22); return a.map((v, q) => v + (b[q] - v) * k); }), .007, .007, 2); tube(R9(5, k => { const a = [g * .40, .01, -.02], b = on(g * .24, .72); return a.map((v, q) => v + (b[q] - v) * k); }), .007, .007, 2);
    tube(R9(16, k => { const p = wing(g * .2, 1); return [p[0] + g * .10 * k, p[1] - .05 * k, p[2] - 1.5 * k]; }), .014, .002, 4, 1, 4); }
  tube(R9(14, k => on(0, k * .995, .015)), .040, .026, 1); tube(R9(24, k => { const p = wing(0, 1); return [0, p[1] + .015 - .10 * k, p[2] - 2.7 * k]; }), .026, .003, 4, 1); // 背と尾
  tube(R9(9, k => [-.44 + .88 * k, .0 + .02 * Math.sin(Math.PI * k), 0]), .019, .019, 3, null, 8);
  const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s)); A('position', P, 3); A('normal', N, 3); A('uv', U, 2); A('tk', K, 4); A('nm', M, 4); g.setIndex(I); return g;
}
const CLOTH = `int id=int(vM+.5); float n1=vn(vQ*vec2(3.1,3.1)+3.)*.65+vn(vQ*vec2(9.,9.))*.35, n2=vn(vQ*47.)*.6+vn(vQ*113.)*.4; vec3 dt=texture2D(uDet,vQ*9.).rgb-.5; float hh=0., cl=(id==1?0.:1.), rg=.8, cav=vK.x, thru=0.; vec3 c;
  if(id==0){ float U=vK.y, V=vK.z, rb=abs(sin(3.14159*${RIB}.*U)), up=gl_FrontFacing?0.:1.; float sk=smoothstep(.02,.72,U+.18*(n1-.5)+.12*V); // 上は深紅から墨へ、下は少し明るい
    c=mix(mix(vec3(.088,.0105,.0105),vec3(.0105,.0078,.0090),sk),mix(vec3(.082,.013,.012),vec3(.020,.011,.012),sk),1.-up); float ve=smoothstep(.10,.0,abs(vn(vec2(U*7.+V*2.4,V*3.2-U*5.))-.5))*(.25+.75*V); c=mix(c,c*1.9+vec3(.012,.004,.003),ve*.55); // 血の管のような筋
    float cx=V-(.50+.38*U+.05*sin(U*9.)), hs=smoothstep(.02,.07,U)*smoothstep(.70,.42,U), br=vn(vec2(U*4.,V*46.))*.6+vn(vec2(U*9.,V*110.))*.4, w9=(.085+.05*sin(U*7.))*hs, st=smoothstep(w9,w9*.55,abs(cx)+(br-.5)*.055)*hs*up; c=mix(c,vec3(.255,.225,.180)*(.70+.40*n2),st*(.72+.28*smoothstep(.35,.6,br))); // 肩の一筆
    float hem=smoothstep(.968,.976,V)*step(U,.985); c=mix(c,vec3(.150,.098,.034)*(.5+.8*step(.45,fract(vQ.x*34.))),hem*.9); c*=(1.+dt.r*.45)*(.84+.32*n2)*mix(.62,1.,smoothstep(.0,.16,rb)); hh=dt.r*.0005+(n1-.5)*.010; rg=mix(.78,.52,hem); thru=.34*mix(.3,1.,smoothstep(.0,.2,rb))*(1.-st*.6); }
  else if(id==1){ float g=vn(vec2(vQ.x*60.,vQ.y*9.)+vK.w*40.); c=mix(vec3(.30,.262,.205),vec3(.155,.122,.085),smoothstep(.3,.8,n1+g*.3))*(.8+.35*g); rg=.42+.2*g; hh=.0004*g; }
  else if(id==2){ c=vec3(.055,.030,.024)*(.6+.8*n2); rg=.9; }
  else if(id==3){ float w=abs(fract(vQ.y*26.+vQ.x*8.)-.5)*2.; c=mix(vec3(.115,.020,.016),vec3(.035,.010,.009),smoothstep(.75,1.,w))*(.7+.6*n2); hh=.0016*(1.-w); rg=.62; }
  else { c=mix(vec3(.070,.011,.010),vec3(.010,.007,.008),smoothstep(.0,.8,vK.z))*(.8+.4*n2); rg=.7; }
  c*=mix(.38,1.,cav); diffuseColor.rgb=c;`;
let CH = {}, OWN = null; // char.js の共用の目と光の返し方を借りる（まだ無い版では、目だけ自分で読む）
const det = async () => { CH = await import('./char.js'); if (CH.loadDet) return CH.loadDet(); OWN = { value: await new THREE.TextureLoader().loadAsync('assets/chars/detail.webp').then(x => { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; return x; }) }; };
function skin(t, sd) { const { LIT = '', GLO = '#include <lights_physical_fragment>' } = CH, detTex = CH.loadDet ? CH.detTex : OWN;
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { gt: t, uDet: detTex, uSd: { value: sd } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tk,nm; uniform float gt; varying vec4 vK; varying vec2 vQ; varying float vM;').replace('#include <begin_vertex>', 'vec3 transformed=position; vK=tk; vQ=uv; vM=nm.w; if(nm.w<.5&&gt>=0.){ float r=abs(sin(tk.y*15.7)), w=tk.z*(.25+.75*r); transformed.y+=(sin(gt*13.+tk.z*7.+tk.y*9.)*.016+sin(gt*27.+tk.z*19.-tk.y*13.)*.006)*w; } float fl=sin(gt*2.1)*.045+sin(gt*3.4+1.)*.02; transformed.y+=fl*(nm.w<1.5?pow(abs(position.x)/2.7,1.8)*2.2:0.); if(nm.w>3.5){ float q=tk.z; transformed.y+=(sin(gt*5.2-q*7.)*.17+sin(gt*8.3-q*11.)*.05)*q; transformed.x+=(sin(gt*3.7-q*5.+position.x*4.)*.20)*q; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet; uniform float uSd; varying vec4 vK; varying vec2 vQ; varying float vM;').replace('#include <map_fragment>', CLOTH).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;').replace('#include <normal_fragment_maps>', '{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float de=dot(px,r1); normal=normalize(abs(de)*normal-sign(de)*(dFdx(hh)*r1+dFdy(hh)*r2)); }').replace('#include <lights_physical_fragment>', GLO)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=cav; { vec3 wn=inverseTransformDirection(normal,viewMatrix); float b=max(0.,-dot(wn,SUN)); if(thru>0.) reflectedLight.directDiffuse+=pow(diffuseColor.rgb,vec3(.8))*vec3(4.7,2.8,1.5)*sunVis(vFogW-wn*.05,-wn)*b*thru*.318; } ${LIT}`); }; return m;
}
function sail() {
  const g = new THREE.Group(), t = { value: 0 }; g.userData.t = t; g.userData.ready = det().then(() => { const m = new THREE.Mesh(hoGeo(), skin(t, 1)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.position.set(0, -.12, .06); m.rotation.x = .30; /* 前下がり：後ろの目から、上の面と紋が見える */ g.add(m); }).catch(e => { console.warn('帆の形なし', e.message); }); return g;
}
