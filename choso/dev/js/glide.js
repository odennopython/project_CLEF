// 滑空：外套が背で三角の翼になる。落ちている時に跳ぶ釦で広げ、もう一度で畳む。息（スタミナ）が続く間だけ飛べる（満タン100で約18秒）
// 高い所へ登った分だけ、遠くへ行ける。登る・飛ぶ・降りるが一つの輪になる
import { uGai } from './gaitou.js';
import { THREE } from './engine.js';
import { KATA, katamuki } from './anim/glide.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (k, dt) => 1 - Math.exp(-k * dt), V3 = THREE.Vector3;
export const G = { open: .25, cost0: 4, cost: 5.3, v: 8.2, fast: 10.6, slow: 5.4, sink: 1.55, turn: 2.0, min: 1.6 };
export class Glide {
  constructor(W, scene) { this.W = W; this.on = null; this.mesh = sail(); this.mesh.visible = false; scene.add(this.mesh); }
  can(P) { if (!this.on && !P.dead && !P.inAir && !P.swim && !(P.slv > 0) && P.stm > G.cost0 + 3 && (this.W.updraft?.(P.pos) ?? 0) > 0) return 'up'; return !this.on && (P.inAir || P.slv > 0) && !P.dead && P.stm > G.cost0 + 3 && (P.slv > 0 || P.pos.y - this.W.ground(P.pos.x, P.pos.z, P.pos.y) > G.min); }
  open(P, lift) { const hop = P.slv > 0 || lift; this.on = { t: 0, open: 0, bank: 0, pitch: 0, v: clamp((P.sp ?? 0) + 3, 4, 8), vy: hop ? 4.6 : Math.max(-3.2, Math.min(0, P.yv ?? 0) * .35) }; P.gl = this.on; P.stm -= G.cost0; P.slv = 0; P.yv = 0; P.inAir = 1; P.fy = undefined; }
  close(P) { if (!this.on) return; this.on = null; P.gl = null; P.yv = 0; P.fy = P.pos.y; P.glT = 0; }
  // 一コマ。返り値：'' 飛んでいる ／ 'land' 降りた ／ 'tired' 息切れ ／ 'wall' ぶつかった ／ 'wet' 水
  step(P, IN, d, dt, water) {
    const g = this.on, W = this.W, p = P.pos; g.t += dt; g.open = clamp(g.t / G.open, 0, 1);
    const fwd = d ? Math.cos(wrap(d.a - P.face)) * d.m : 0, sd = d ? clamp(wrap(d.a - P.face) / 1.1, -1, 1) * d.m : 0, up = W.updraft?.(p) ?? 0;
    g.bank += (sd - g.bank) * damp(4.5, dt); g.pitch += ((d ? clamp(fwd, -1, 1) : 0) - g.pitch) * damp(4, dt); P.face = wrap(P.face + g.bank * G.turn * (1 + .5 * Math.max(0, -fwd)) /* 引いた時の向き直りは速い */ * dt * g.open);
    const vt = g.pitch > 0 ? G.v + (G.fast - G.v) * g.pitch : G.v + (G.v - G.slow) * g.pitch, sk = G.sink * (1 + Math.max(0, g.pitch) * .75 + Math.max(0, -g.pitch) * .35 + Math.abs(g.bank) * .45); g.v += (vt - g.v) * damp(1.6, dt); g.vy += ((up > 0 ? up : -sk) - g.vy) * damp(3.2 * g.open + .3, dt);
    P.stm -= g.ten ? 0 : G.cost * (up > 0 ? .25 : 1) * dt * (this.kaze ?? 1); /* ten：空の大陸から落ちて来た時（tenkuu/kudari.js）は、降りるまで息を使わない */ P.stW = .5; g.up = up > 0; const x0 = p.x, z0 = p.z, s = Math.sin(P.face), c = Math.cos(P.face); W.move(p, s * g.v * dt, c * g.v * dt, P.r); p.y += g.vy * dt; const gone = ((p.x - x0) * s + (p.z - z0) * c) / dt; P.sp = g.v; P.vx = 0; P.vz = g.v;
    const gy = W.ground(p.x, p.z, p.y); if (p.y <= gy + .12 && g.vy > 0 && g.t < .6) p.y = Math.max(p.y, gy + .02); else if (p.y <= gy + .12) { p.y = gy; this.close(P); P.fy = undefined; P.inAir = 0; P.sp = Math.min(5, g.v * .6); return 'land'; } if (water !== undefined && p.y < water + .3) { this.close(P); P.fy = undefined; return 'wet'; }
    g.hit = g.t > .3 && gone < g.v * .35 ? (g.hit ?? 0) + dt : 0; if (g.hit > .12) { this.close(P); return 'wall'; } if (P.stm <= 0) { P.stm = -6; this.close(P); return 'tired'; } return '';
  }
  // 翼を背へ。外套は、翼が開いている間は消える（同じ布が形を変えたように見せる）。畳む時は 0.18 秒で戻る
  show(P, dt) {
    { // 剣：両手で棒を握る間は、左の腰に吊る（背を横切らせない）
      const w = P.body.weapon, G0 = this.hang, on = !!this.on && this.on.t > .10; if (on && w && !G0) { this.hang = { w, p: w.parent, x: w.position.clone(), q: w.quaternion.clone() }; P.body.b.hips.add(w); w.position.set(.215, .035, .045); w.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(.10, -.74, -.62).normalize()); }
      else if (!on && G0) { if (G0.w === w) { G0.p.add(w); const te = w.userData.te; w.position.copy(te?.[0] ?? G0.x); w.quaternion.copy(te?.[1] ?? G0.q); } else G0.w.parent?.remove(G0.w); this.hang = null; } }
    const m = this.mesh, g = this.on; this.k = clamp((this.k ?? 0) + (g ? dt / G.open : -dt / .18), 0, 1); const cp = P.cape?.m; if (cp && (this.k > .3) !== !!this.kie) { this.kie = this.k > .3; cp.visible = !this.kie; if (!this.kie) P.cape.first = true; } if (!this.k) { m.visible = false; return; } if (g) this.last = { bank: g.bank, pitch: g.pitch }; const L = this.last ?? { bank: 0, pitch: 0 }, e = this.k * this.k * (3 - 2 * this.k);
    m.visible = true; { const { rx, rz } = katamuki(L.bank, L.pitch, g ? P.glN ?? 0 : 0); m.position.set(P.pos.x + Math.sin(P.face) * KATA.z, P.pos.y + KATA.y, P.pos.z + Math.cos(P.face) * KATA.z); m.rotation.set(rx, P.face, rz, 'YXZ'); m.scale.set(.30 + .70 * e, .6 + .4 * e, .5 + .5 * e); } m.userData.t.value += dt;
  }
}
// 翼：外套そのもの（オーナー、2026-12-27「グライダーは怪盗キッドのような形態を想定しています」＝外套が背で三角の翼に変わる形。前は鱝の翼を棒でぶら下げていた）
// 首の付け根から放射状に骨が開き、布が張る。幅 5m、上は外套の裏地の骨色、下は表の深紅（外套を裏返して張る）、裾に細い金の縫い。絵も形のファイルも持たず、ここで作る
const RIB = 3, FAI = 1.152, NZ = .06; // 片側の骨の間の数、開く角（中心から前の縁まで 66度）、付け根の前後
const nagasa = u => (1.50 + 1.25 * u ** 1.3) * (1 - .12 * Math.abs(Math.sin(Math.PI * RIB * u)) ** .8); // 骨ごとの長さ。骨の間は、裾がえぐれる
const wing = (s, t) => { const u = Math.abs(s), f = s * FAI, L = nagasa(u) * t; return [Math.sin(f) * L, t * (.27 * Math.sin(Math.PI * u ** .9) + .13 * u) + .075 * Math.abs(Math.sin(Math.PI * RIB * u)) * Math.sin(Math.PI * Math.min(1, t * .92)) * (.3 + t) - .05 * t * t, NZ - Math.cos(f) * L]; };
function hoGeo() {
  const P = [], N = [], K = [], M = [], U = [], I = [], V = (p, k, id, uv, n = [0, 1, 0]) => { P.push(...p); N.push(...n); K.push(...k); M.push(0, 0, 0, id); U.push(...uv); return P.length / 3 - 1; };
  const nx = 60, nz = 12; { const o = P.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const s = i / nx * 2 - 1, t = j / nz, e = .004, a = wing(s, t), b = wing(Math.min(1, s + e), t), b0 = wing(Math.max(-1, s - e), t), c = wing(s, Math.min(1, t + e)), c0 = wing(s, Math.max(0, t - e)), d = [0, 1, 2].map(q => b[q] - b0[q]), f = [0, 1, 2].map(q => c0[q] - c[q]); let n = [f[1] * d[2] - f[2] * d[1], f[2] * d[0] - f[0] * d[2], f[0] * d[1] - f[1] * d[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => -q / l); /* 表は下向きの巻き。逆だと裏が日なたになる */ const ribs = Math.abs(Math.sin(Math.PI * RIB * Math.abs(s))); V(a, [.55 + .45 * Math.min(1, ribs * 2.2 + .15), Math.abs(s), t, .5], 0, [a[0], a[2]], n); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = o + i * (nz + 1) + j, b = a + nz + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } }
  // 管：点の列に沿って。r は太さの列（始め, 終わり）
  const tube = (L, r0, r1, id, wv = null, m = 6) => { const n = L.length, o = P.length / 3; let len = 0; for (let i = 0; i < n; i++) { const p = L[i], a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), x = new V3(0, 1, 0); if (Math.abs(d.y) > .9) x.set(1, 0, 0); const u = x.clone().cross(d).normalize(), v = d.clone().cross(u), k = i / (n - 1), r = r0 + (r1 - r0) * k; if (i) len += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); for (let q = 0; q <= m; q++) { const w = q / m * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), nn = [u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s]; V([p[0] + nn[0] * r, p[1] + nn[1] * r, p[2] + nn[2] * r], [.8 + .2 * nn[1], 0, wv ? k : 0, (o * .37) % 1], id, [q / m * .12, len], nn); } } for (let i = 0; i < n - 1; i++) for (let q = 0; q < m; q++) { const a = o + i * (m + 1) + q, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } };
  const on = (s, t, y = -.012) => { const p = wing(s, t); return [p[0], p[1] + y, p[2]]; }, R9 = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
  for (const g of [-1, 1]) { tube(R9(20, k => on(g, .02 + k * 1.02, 0)), .026, .009, 1); for (let i = 1; i < RIB; i++) tube(R9(12, k => on(g * i / RIB, .03 + k * .99)), .015, .005, 1); // 前の縁と、放射の骨
    tube(R9(5, k => [g * (.655 + .05 * k - .10), -.035, -.235 - .02 * k + .04]), .017, .017, 3, null, 8); } // 握りの巻き布
  tube(R9(12, k => on(0, .03 + k * .985, .012)), .024, .010, 1); tube(R9(9, k => { const a = (k - .5) * 2.5; return [Math.sin(a) * .17, .015, NZ + .02 + Math.cos(a) * .05 - .05]; }), .030, .030, 3, null, 8); // 背骨と、首の襟
  const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s)); A('position', P, 3); A('normal', N, 3); A('uv', U, 2); A('tk', K, 4); A('nm', M, 4); g.setIndex(I); return g;
}
const CLOTH = `int id=int(vM+.5); float n1=vn(vQ*vec2(3.1,3.1)+3.)*.65+vn(vQ*vec2(9.,9.))*.35, n2=vn(vQ*47.)*.6+vn(vQ*113.)*.4; vec3 dt=texture2D(uDet,vQ*9.).rgb-.5; float hh=0., cl=(id==1?0.:1.), rg=.8, cav=vK.x, thru=0.; vec3 c;
  if(id==0){ float U=vK.y, V=vK.z, rb=abs(sin(3.14159*${RIB}.*U)), up=gl_FrontFacing?0.:1.; float fo=.5+.5*sin(U*75.4+n1*2.2), hd=smoothstep(.05,.45,V)*(1.-smoothstep(.55,1.,V)*.5); // 襟から裾へ走る布の襞
    vec3 so=mix(vec3(.054,.032,.027),vec3(.035,.024,.021),smoothstep(.25,1.,V+.4*(n1-.5)))*(.78+.34*fo*hd), ur=vec3(.080,.064,.049)*(.76+.28*fo*hd)*mix(1.,.62,smoothstep(.45,1.,V+.3*(n1-.5))); so*=uGai; so=mix(so,vec3(.088,.070,.056)*mix(vec3(1.),uGai,.5),clamp(.50*smoothstep(.45,.0,V)+(n1-.5)*.7+.22*rb-.10,0.,.55)); /* 日に焼けた肩とひだの山 */ c=mix(ur,so,up); { vec2 a9=vec2(vQ.x-.92,vQ.y+1.18), b9=vec2(vQ.x+.55,vQ.y+1.62); a9=vec2(a9.x*.96-a9.y*.28,a9.x*.28+a9.y*.96); vec2 d9=min(vec2(.17,.13)-abs(a9),vec2(9.)), e9=vec2(.12,.16)-abs(b9); float k9=max(min(d9.x,d9.y),min(e9.x,e9.y)), on9=step(0.,k9); c=mix(c,mix(vec3(.070,.056,.040),vec3(.050,.032,.026),n2),on9*.85); c*=1.-.5*on9*smoothstep(.020,.004,abs(k9-.012))*step(.4,fract((vQ.x+vQ.y)*22.)); } /* 当て布と、粗い縫い目 */ { float s9=smoothstep(.10,.0,abs(V-.80-.10*(n1-.5)*2.)); c=mix(c,vec3(.200,.188,.165),s9*.22*n2*1.6); } /* 潮の跡 */
    if(V>.955+.045*vn(vec2(U*41.,3.))-.030*step(.72,vn(vec2(U*13.,7.)))&&U<.985) discard; /* 擦り切れた裾 */ float hem=smoothstep(.90,.97,V); c*=1.-.38*hem; c*=(1.+dt.r*.45)*(.86+.28*n2)*mix(.66,1.,smoothstep(.0,.14,rb)); hh=dt.r*.0005+(n1-.5)*.006+fo*hd*.0035; rg=.90; thru=.12*mix(.3,1.,smoothstep(.0,.2,rb)); }
  else if(id==1){ float g=vn(vec2(vQ.x*60.,vQ.y*9.)+vK.w*40.); c=mix(vec3(.105,.082,.060),vec3(.050,.038,.028),smoothstep(.3,.8,n1+g*.3))*(.75+.45*g); rg=.78+.15*g; /* 流木 */ hh=.0004*g; }
  else if(id==2){ c=vec3(.055,.030,.024)*(.6+.8*n2); rg=.9; }
  else if(id==3){ float w=abs(fract(vQ.y*26.+vQ.x*8.)-.5)*2.; c=mix(vec3(.105,.082,.052),vec3(.030,.022,.014),smoothstep(.75,1.,w))*(.7+.6*n2); /* 麻縄 */ hh=.0016*(1.-w); rg=.62; }
  else { c=mix(vec3(.070,.011,.010),vec3(.010,.007,.008),smoothstep(.0,.8,vK.z))*(.8+.4*n2); rg=.7; }
  c*=mix(.38,1.,cav); diffuseColor.rgb=c;`;
let CH = {}, OWN = null; // char.js の共用の目と光の返し方を借りる（まだ無い版では、目だけ自分で読む）
const det = async () => { CH = await import('./char.js'); if (CH.loadDet) return CH.loadDet(); OWN = { value: await new THREE.TextureLoader().loadAsync('assets/chars/detail.webp').then(x => { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; return x; }) }; };
function skin(t, sd) { const { LIT = '', GLO = '#include <lights_physical_fragment>' } = CH, detTex = CH.loadDet ? CH.detTex : OWN;
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { gt: t, uDet: detTex, uSd: { value: sd }, uGai });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tk,nm; uniform float gt; varying vec4 vK; varying vec2 vQ; varying float vM;').replace('#include <begin_vertex>', 'vec3 transformed=position; vK=tk; vQ=uv; vM=nm.w; if(nm.w<.5&&gt>=0.){ float r=abs(sin(tk.y*9.42)), w=tk.z*(.25+.75*r); transformed.y+=(sin(gt*13.+tk.z*7.+tk.y*9.)*.016+sin(gt*27.+tk.z*19.-tk.y*13.)*.006)*w; } float fl=sin(gt*2.1)*.045+sin(gt*3.4+1.)*.02; transformed.y+=fl*(nm.w<1.5?pow(abs(position.x)/2.5,1.8)*1.5:0.); if(nm.w>3.5){ float q=tk.z; transformed.y+=(sin(gt*5.2-q*7.)*.17+sin(gt*8.3-q*11.)*.05)*q; transformed.x+=(sin(gt*3.7-q*5.+position.x*4.)*.20)*q; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet; uniform float uSd; uniform vec3 uGai; varying vec4 vK; varying vec2 vQ; varying float vM;').replace('#include <map_fragment>', CLOTH).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;').replace('#include <normal_fragment_maps>', '{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float de=dot(px,r1); normal=normalize(abs(de)*normal-sign(de)*(dFdx(hh)*r1+dFdy(hh)*r2)); }').replace('#include <lights_physical_fragment>', GLO)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=cav; { vec3 wn=inverseTransformDirection(normal,viewMatrix); float b=max(0.,-dot(wn,SUN)); if(thru>0.) reflectedLight.directDiffuse+=pow(diffuseColor.rgb,vec3(.8))*hiFx()*sunVis(vFogW-wn*.05,-wn)*b*thru*.318; } ${LIT}`); }; return m;
}
function sail() {
  const g = new THREE.Group(), t = { value: 0 }; g.userData.t = t; g.userData.ready = det().then(() => { const m = new THREE.Mesh(hoGeo(), skin(t, 1)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }).catch(e => { console.warn('帆の形なし', e.message); }); return g;
}
