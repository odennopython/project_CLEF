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
// 帆：assets/chars/tako.bin（開いた形と、畳んで背負う形）。画像は持たず、共用の細かい目と式だけで描く。形は tools/hero/tako.py
const CLOTH = `float n1=vn(vQ*vec2(7.,7.)+3.)*.65+vn(vQ*vec2(19.,19.))*.35, n2=vn(vQ*61.)*.6+vn(vQ*143.)*.4; int id=int(vM+.5); vec3 dt=texture2D(uDet,vQ*13.).rgb-.5; float hh=0., cl=0., rg=.8, cav=vK.x, thru=0.; vec3 c;
  if(id==0||id>=4){ float U=uSd>4.?.5:vK.y, V=vK.z, sw=abs(fract(V*3.+.12+U*.04)-.5)/3.*1.25, rb=min(min(abs(U-.34),abs(U-.67)),U)*1.3, st=smoothstep(.0042,.0018,abs(sw-.007))*step(.4,fract(vQ.x/.017)); float stain=exp(-((n1-.52)/.018)*((n1-.52)/.018))+.6*exp(-((n1-.38)/.012)*((n1-.38)/.012)); // 潮の輪染み
    c=id==0?mix(vec3(.300,.262,.196),vec3(.205,.176,.128),smoothstep(.30,.70,n1)):id==4?vec3(.100,.052,.036):vec3(.125,.118,.098); if(id==0){ c*=.93+.14*step(.5,fract(sin(floor(V*3.+.12+U*.04)*7.7+floor(uSd*.5))*43.7)); c=mix(c,vec3(.36,.33,.27),stain*.35); c*=mix(.55,1.,smoothstep(.0,.004,sw)); c=mix(c,vec3(.10,.075,.045),st*.8); c*=mix(.60,1.,smoothstep(.0,.055,rb)); c=mix(c,vec3(.085,.075,.045),smoothstep(.55,.8,vn(vQ*vec2(3.,9.)+9.))*.45*smoothstep(.5,1.,V)); hh+=st*.0012+.0016*smoothstep(.0,.006,sw); c*=mix(1.25,1.,smoothstep(.0,.02,1.-V)); }
    else hh+=.001; c*=(1.+dt.r*.55)*(.82+.36*n2); hh+=dt.r*.0004+(n1-.5)*.012; cl=1.; rg=.95; thru=id==0?.42*mix(.35,1.,smoothstep(.0,.03,rb))*mix(.55,1.,smoothstep(.0,.008,sw)):.10; }
  else if(id==1){ float g=vn(vec2(vQ.x*260.,vQ.y*7.)+vK.w*40.), ck=smoothstep(.10,.0,abs(vn(vec2(vQ.x*90.,vQ.y*4.)+vK.w*70.)-.5)); c=mix(vec3(.46,.395,.285),vec3(.27,.215,.140),n1)*(.75+.4*g); c=mix(c,vec3(.075,.052,.032),ck*.65); c=mix(c,vec3(.13,.125,.085),smoothstep(.55,.8,n2)*.4); rg=.52+.25*ck+.12*g; hh=-.0009*ck+.0003*g; }
  else if(id==2){ c=vec3(.200,.152,.092)*(.6+.8*n2)*(1.+dt.r*.8); hh=dt.r*.0006; cl=1.; rg=.95; }
  else { c=vec3(.095,.050,.026)*(.6+.8*n1)*(1.+dt.b*.5); rg=.42+.2*n2; hh=dt.b*.0003; }
  if(uSd>4.){ thru=0.; if(id==0) c*=vec3(.44,.39,.33); } c*=mix(.38,1.,cav); diffuseColor.rgb=c;`;
let CH = {}, OWN = null; // char.js の共用の目と光の返し方を借りる（まだ無い版では、目だけ自分で読む）
const det = async () => { CH = await import('./char.js'); if (CH.loadDet) return CH.loadDet(); OWN = { value: await new THREE.TextureLoader().loadAsync('assets/chars/detail.webp').then(x => { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; return x; }) }; };
function skin(t, sd) { const { LIT = '', GLO = '#include <lights_physical_fragment>' } = CH, detTex = CH.loadDet ? CH.detTex : OWN;
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { gt: t, uDet: detTex, uSd: { value: sd } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tk,nm; uniform float gt; varying vec4 vK; varying vec2 vQ; varying float vM;').replace('#include <begin_vertex>', 'vec3 transformed=position; vK=tk; vQ=uv; vM=nm.w; if(nm.w<.5&&gt>=0.||nm.w>3.5){ float r=abs(sin(tk.y*9.42)), w=tk.z*(.25+.75*r); transformed.y+=(sin(gt*15.+tk.z*7.+tk.y*9.)*.014+sin(gt*29.+tk.z*19.-tk.y*13.)*.006)*w; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet; uniform float uSd; varying vec4 vK; varying vec2 vQ; varying float vM;').replace('#include <map_fragment>', CLOTH).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;').replace('#include <normal_fragment_maps>', '{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float de=dot(px,r1); normal=normalize(abs(de)*normal-sign(de)*(dFdx(hh)*r1+dFdy(hh)*r2)); }').replace('#include <lights_physical_fragment>', GLO)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=cav; { vec3 wn=inverseTransformDirection(normal,viewMatrix); float b=max(0.,-dot(wn,SUN)); if(thru>0.) reflectedLight.directDiffuse+=pow(diffuseColor.rgb,vec3(.8))*vec3(4.7,2.8,1.5)*sunVis(vFogW-wn*.05,-wn)*b*thru*.318; } ${LIT}`); }; return m;
}
function sail() {
  const g = new THREE.Group(), t = { value: 0 }; g.userData.t = t; g.userData.ready = Promise.all([fetch('assets/chars/tako.json').then(r => r.json()), fetch('assets/chars/tako.bin').then(r => r.arrayBuffer()), det()]).then(([j, b]) => { const mk = (k, tt) => { const d = j[k], N = d.v, e = new THREE.BufferGeometry(); let o = d.o; const at = (T, n, s, nm, sc) => { const a = new THREE.BufferAttribute(new T(b, o, N * s), s, nm); o += N * s * T.BYTES_PER_ELEMENT; e.setAttribute(n, a); }; at(Float32Array, 'position', 3); at(Float32Array, 'uv', 2); const n8 = new Int8Array(b, o, N * 4); at(Int8Array, 'normal', 4, true); e.setAttribute('nm', new THREE.BufferAttribute(n8, 4)); at(Uint8Array, 'tk', 4, true); e.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, d.i), 1)); const m = new THREE.Mesh(e, skin(tt, k === 'open' ? 1 : 5)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
    const a = mk('open', t); a.position.set(0, -.12, .06); g.add(a); }).catch(e => { console.warn('帆の形なし', e.message); }); return g;
}
