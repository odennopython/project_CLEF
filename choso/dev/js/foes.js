// 敵の班：騎士・射手・潮の僧・潜り・背負い・白塩の灯守。register(ctx) で素材を読み、FOES[種類].make / ai を使う
//  それぞれの問い … 騎士「正面は通らない。いつ、どこから斬る？」 射手「射線と間をどう詰める？」 僧「立ち止まらずに近づけるか？」
//                    潜り「足元の泡に気づくか？」 背負い「外で待つか、懐へ潜るか？」 灯守「光から隠れ、潮を抜けられるか？」
import { tsugi, tsugiKime } from './tsugi.js'; import { uteru } from './yasashisa.js';
import { hirameki, haTuke } from './ha.js'; import { tomaru } from './todoku.js'; import { kuchi } from './sukashi.js';
import { aru, kigae, junbi as yomu9 } from './tenkuu/kami_kata.js';
import { nawa, ou, sagasu, ikiV, yurusu } from './oikake.js';
import { inazuma } from './mei.js';
import { THREE, loadTex, triMat } from './engine.js';
import { aizu, sugu, fxKata, aizuFx } from './aizu.js';
import { loadChar, HAVE } from './char.js';
import { kiseru6 } from './yoroi.js';
import { install as life } from './jobs.js';
import { plant } from './feet.js';
import { sugata } from './uke.js';
import { MF, STF, COMBOS, FROZEN, FLIGHT, WASH } from './moves_foes.js';
import * as HIGH from './high.js';
import { rules, intoView } from './rule.js';
import * as MURE from './mure.js';
import { HOLD } from './moves_life.js';
import { install as lords } from './lords.js';
import { install as oldrek } from './oldrek.js';
import * as NUSHI from './nushi.js';
import { install as halvan } from './halvan.js';
import { install as roku } from './roku.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, UP = new V3(0, 1, 0), v = () => new V3();
let G = null, MT = null, C = null, shots = [], pillars = [], beams = [], blocks = null;

// ---------- 準備 ----------
const NZ = 'float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }';
// 武器の質感。画像を使わず、頂点の法線と陰(nao)と雑音だけで錆・木目・銅を作る
const AR = { metal: ['mix(vec3(.17,.165,.155),vec3(.30,.29,.27),q)', '.80', '.55', '.62'], steel: ['mix(vec3(.34,.335,.32),vec3(.50,.49,.47),q)', '.92', '.30', '.30'], brass: ['mix(vec3(.30,.19,.075),vec3(.52,.36,.16),q)', '.90', '.34', '.25'], salt: ['mix(vec3(.46,.46,.45),vec3(.80,.79,.76),q)', '0.', '.42', '0.'], wood: ['mix(vec3(.050,.034,.022),vec3(.215,.150,.095),g)', '0.', '.86', '0.'] };
function arMat(k) {
  const [col, met, rough, rust] = AR[k], wood = k === 'wood', m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nao; varying float vA; varying vec3 vO;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(nao.xyz); vA=max(nao.w,0.); vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vA; varying vec3 vO; float gH; ${NZ}`)
      .replace('#include <map_fragment>', `float an=vO.x*1.3+vO.z; float q=n2(vec2(an*38.,vO.y*30.))*.6+n2(vec2(an*120.,vO.y*110.))*.4; float g=n2(vec2(an*70.,vO.y*3.))*.55+n2(vec2(an*190.+q,vO.y*9.))*.45; float ru=smoothstep(.95-${rust},1.05-${rust}*.6,n2(vec2(an*9.,vO.y*8.))*.55+q*.45+(1.-vA)*.35)*step(.01,${rust}); vec3 cc=${col}; cc=mix(cc,mix(vec3(.05,.022,.012),vec3(.19,.085,.036),q),ru*.9); gH=${wood ? 'g' : 'q*.6+ru*.5'}; float sl=smoothstep(.62,.8,n2(vec2(an*16.+3.,vO.y*13.)))*smoothstep(.55,1.,vA)*.22; cc=mix(cc,vec3(.42,.42,.40),sl); diffuseColor.rgb=cc*mix(.35,1.,vA);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(mix(${rough},.92,max(ru,sl))+(q-.5)*.22,.08,1.);`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=${met}*(1.-ru*.85)*(1.-sl);`)
      .replace('#include <normal_fragment_maps>', `{ vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), r1=cross(dy,normal), r2=cross(normal,dx); float de=dot(dx,r1); vec2 dh=vec2(dFdx(gH),dFdy(gH))*${wood ? '.0045' : '.0022'}; vec3 gr=sign(de)*(dh.x*r1+dh.y*r2); normal=normalize(abs(de)*normal-gr); }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vA; reflectedLight.indirectSpecular*=vA*vA;');
  }; return kuchi(m, 'arm_' + k); // 濃さの口（sukashi.js）
}
// 体と持ち物は、要る拠点の手前で一種ずつ読む（game.js の wake が ready/load を見る）
let props = null;
// 人を閉じ込めた氷：読んだ時に一度だけ形を変える。膨らませてから平らな面で断ち割り、根元の丸い塊は尖った破片にする（前は、先の丸い柱と根元の丸石で、嫌な形に見えた）。三角の数は同じ
const koori = g => {
  const p = g.attributes.position, U = g.attributes.uv, cut = (x, y, z, L) => { for (let r = 0; r < 3; r++) for (const c of L) { const o = x * c[0] + y * c[1] + z * c[2] - c[3]; if (o > 0) { x -= c[0] * o; y -= c[1] * o; z -= c[2] * o; } } return [x, y, z]; };
  const men = (x, y, z, px, py, pz) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, (x * px + y * py + z * pz) / l]; }, SO = [[.25, .46, .16], [1.15, .50, .24], [2.05, .47, .14], [3.0, .45, .22], [4.1, .52, .18], [5.25, .50, .26]].map(([a, r, t]) => men(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t), Math.sin(a) * r, .95, Math.cos(a) * r)), B = [...SO, men(.62, .78, .12, .24, 1.88, 0), men(-.90, .42, .10, -.34, 1.95, 0), men(.05, .62, .78, 0, 1.92, .27), men(-.10, .50, -.86, 0, 2.0, -.30)];
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (i < 917) { [x, y, z] = cut(x * 1.75, y * 1.28, z * 1.9, B); U.setXY(i, .3726 + (U.getX(i) - .566) * .05, .1538 + (U.getY(i) - .474) * .05); /* 絵は、乳白の斑の少ない澄んだ所だけを読む（中の人を読めるように） */ } else { const k = i < 1087 ? [.27, .24, .62] : i < 1271 ? [-.30, .10, .95] : i < 1438 ? [.05, -.33, .48] : [-.12, .33, .40], h = k[2], u = Math.max(0, Math.min(1, (y + .05) / .25)), q = 1.25 * (1 - u * .96); x = k[0] * 1.35 + (x - k[0]) * q + k[0] * u * h * .9; z = k[1] * 1.35 + (z - k[1]) * q * .8 + k[1] * u * h * .9; y = -.05 + u * h; }
    p.setXYZ(i, x, y, z); }
  const I = g.index.array, q = g.toNonIndexed(), P = q.attributes.position, M = q.attributes.normal; for (let t = 0; t < I.length; t += 3) if (I[t] < 917) { let m = -1e9, n = B[0]; for (const c of B) { let o = -3 * c[3]; for (let e = 0; e < 3; e++) o += P.getX(t + e) * c[0] + P.getY(t + e) * c[1] + P.getZ(t + e) * c[2]; if (o > m) { m = o; n = c; } } for (let e = 0; e < 3; e++) M.setXYZ(t + e, n[0], n[1], n[2]); } /* 面ごとに平らな向き：境で向きが混ざると、白い稲妻のような筋が走る */ return q; };
const loadProps = () => props ??= Promise.all([fetch('assets/foeprops.json').then(r => r.json()), fetch('assets/foeprops.bin').then(r => r.arrayBuffer()), ...['color', 'orm', 'normal'].map((k, i) => loadTex(`assets/foeprops_${k}.webp`, 'cln'[i]))]).then(([j, b, c, r, n]) => {
  for (const k in j) { const e = j[k]; let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, e.o, e.v * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b, e.o + e.v * 12, e.v * 2), 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, e.o + e.v * 20, e.v * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, e.o + e.v * 24, e.i), 1)); if (k === 'iceblock') g = koori(g); g.computeBoundingSphere(); G[k] = g; }
  G.shaft = G.arrow.clone().translate(0, .36, 0); for (const [n, l] of [['wedgeknife', .14], ['gutknife', .2], ['spade', .6], ['saw', .2], ['hook', .6], ['shaft', .72]]) haTuke(G[n], l); /* 刃の在る物だけ（ha.js） */ G.none = new THREE.BufferGeometry(); G.none.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); MT.prop = new THREE.MeshStandardMaterial({ map: c, roughnessMap: r, metalnessMap: r, aoMap: r, normalMap: n, roughness: 1, metalness: 1, side: THREE.DoubleSide }); kuchi(MT.prop, 'dougu'); MT.saltbit = triMat('salt', 2.6, { tint: [.62, .61, .58], bump: 1.25 }); /* 塩の欠片は、塩柱と同じ材。石の形に、その材の要る向きと遮りを足す */ if (G.rock && !G.rock.attributes.nao) { const N = G.rock.attributes.normal, a = new Float32Array(N.count * 4); for (let i = 0; i < N.count; i++) a.set([N.getX(i), N.getY(i), N.getZ(i), .9], i * 4); G.rock.setAttribute('nao', new THREE.BufferAttribute(a, 4)); } MT.ice = new THREE.MeshStandardMaterial({ map: c, roughnessMap: r, normalMap: n, roughness: 1, metalness: 0, transparent: true, opacity: .80 }); HAVE.add('props');
}).catch(e => { props = null; throw e; });
// 踏み込みを止めるすき間：当たりは見える形で決まる（fureta.js）ので、組み付き・押し・体当たりは体が触れる所まで、ほかの技は、得物の先がまだ届いていない間だけ、もう少し寄る
const tomari = (f, c, P) => { if (f.boss) return c?.yose ?? .9; /* yose：腕の短い主の技は、もっと寄る */ const b = f.body; if (c?.dir === 'b' || c?.grab) return .06; return c?.hit && b?.tip && f.t > c.hit[0] - .3 && Math.hypot(b.tip.x - P.pos.x, b.tip.z - P.pos.z) > .5 ? .16 : .45; };
export const load = k => Promise.all([loadProps(), HAVE.has(k) ? 0 : loadChar(k).then(() => HAVE.add(k))]);
import { install as heishu } from './heishu.js'; import { kosei, koseiStep, jinV } from './kosei.js'; import { install as kami } from './tenkuu/kami.js';
export async function register(ctx) {
  C = ctx; fxKata(fxMat); ctx.waza8 = COMBOS; heishu({ FOES, spawn, strap, child, rig, brain, HAVE, load9: load, shot: addProjectile, get G() { return G; }, get MT() { return MT; } }, ctx); Object.assign(ctx.M, kosei() ?? {}); kami({ hito: HITO, SHOOT, FOES, spawn, strap, child, rig, brain, run, space, finish, act, gate, FACE, gy, HAVE, load9: load, shot: addProjectile, pillars: () => pillars, fx: (g, frag, uni, add) => new THREE.Mesh(G[g], fxMat(frag === 'col' ? COL : frag, uni, add)), get G() { return G; }, get MT() { return MT; } }, ctx); Object.assign(ctx.M, MF); Object.assign(ctx.ST, STF); ctx.push ??= push; ctx.bodyForces ??= bodyForces; ctx.high ??= (f, dt) => HIGH.high(f, dt, ctx); ctx.hearHigh ??= f => HIGH.hear(f, ctx);
  MURE.setup({ glow: () => glowTex(), finish, stand: f => HOLD[f.grip_] ?? f.st, get G() { return G; }, get MT() { return MT; }, gy, wood: () => MT.wood ??= arMat('wood') }); HIGH.setup({ shot: o => addProjectile(o), stone: k => { const m = new THREE.Mesh(G.rock, MT.prop); m.scale.setScalar(k); m.castShadow = true; C.R.scene.add(m); return m; } });
  MT = { string: new THREE.MeshBasicMaterial({ color: 0x8d8674 }), core: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6, 2.6), fog: false }), salt: arMat('salt') };
  G = {};
  G.disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2); G.col = (() => { const P = [], U = [], I = []; for (const [a, b] of [[.80, 1], [.46, .62], [.16, .28]]) { const g = new THREE.CylinderGeometry(a, b, 1, 24, 1, true).translate(0, .5, 0), o = P.length / 3; P.push(...g.attributes.position.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + o); g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; })(); /* 光の筋：三重の筒 */ G.bit = new THREE.BoxGeometry(1, 1, 1, 2, 3, 2).toNonIndexed(); { const p = G.bit.attributes.position, jt = (x, y, z, k) => Math.sin(x * 41.3 + y * 17.7 + z * 29.1 + k) * .07; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 - (y + .5) * .42; p.setXYZ(i, x * w + jt(x, y, z, 1) + (y > .4 ? x * .1 : 0), y + .3 + jt(x, y, z, 3) + (y > .4 ? (x + z * .6) * .32 : 0), z * w + jt(x, y, z, 5)); } G.bit.computeVertexNormals(); const nn = G.bit.attributes.normal, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) a.set([nn.getX(i), nn.getY(i), nn.getZ(i), Math.min(1, .35 + Math.max(0, p.getY(i)) * .9)], i * 4); G.bit.setAttribute('nao', new THREE.BufferAttribute(a, 4)); }
  blocks = new THREE.InstancedMesh(G.bit, MT.salt, 240); blocks.setColorAt(0, new THREE.Color(1, 1, 1)); blocks.count = 0; blocks.frustumCulled = false; blocks.castShadow = blocks.receiveShadow = true; ctx.R.scene.add(blocks);
}
const FXV = 'varying vec3 p,wv; varying vec2 u; void main(){ p=position; u=uv; wv=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FB = 'float fb(vec2 p){ return n2(vec2(p.x*.80-p.y*.60,p.x*.60+p.y*.80))*.55+n2(vec2(p.x*1.39+p.y*1.63+3.7,p.y*1.39-p.x*1.63+1.9))*.45; } float yu(float g){ return .5*sin(3.*g+1.3)+.3*sin(7.*g-2.1)+.2*sin(13.*g+.7); }'; // fb：向きを変えて重ねたむら（升目を見せない） yu：縁のゆらぎ
const fxMat = (frag, uni, add = 1) => sugu(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: { value: 0 }, a: { value: 1 }, t: C.R.time, c: { value: new THREE.Color(1, 1, 1) }, ...uni }, vertexShader: FXV, fragmentShader: `varying vec3 p,wv; varying vec2 u; uniform float k,a,t; uniform vec3 c; ${NZ} ${FB} ${frag}` }));
// 予告の床：線の輪や目盛りでなく、地面そのものに起こる事で見せる（docs/120 の問い「世界の中で、それは何か」、docs/119 §25）。塗りで描くので、白い塩の上でも暗い床でも読める。sty 0=水 1=地 2=火 3=灯
//   広さ：初めから、当たる広さいっぱいに床が変わる（濡れ・うっすらした割れ・焦げ・光の網）。縁は、跳ねた灰や土の屑が寄って低く立ち、日の側が明るく影の側が暗い。線は引かない
//   時：変わり目が中から外へにじみ、縁まで届いた時に来る。水＝薄い水が震える、地＝割れ目が伸びる、火＝焼けた鉄の滴と火の筋が増える、灯＝水底の光の網が集まる
const DISC = `uniform float sty; float tri(float x){ return abs(fract(x)-.5)*4.-1.; }
vec2 ware(float r,float g,float N,float s,float w0,float r0){ float u=(g/6.28318+.5)*N, j0=floor(u), b=9., l=0.; for(int i=0;i<4;i++){ float j=j0+float(i)-1., q=mod(j,N), h=h2(vec2(q*.37+s,q*.11+s*.7)), D=(u-(j+(h-.5)*.9+(.26*tri(r*(1.7+1.3*h)+h*7.)+.10*tri(r*(5.1+2.*h)+h*31.))*smoothstep(0.,.3,r)))*6.28318*r/N, L=min(k*1.08,1.)*(.62+.5*h2(vec2(q*.71+s,3.1))), w=w0*(1.-.55*r)*smoothstep(L,L-.22,r)*smoothstep(r0-.02,r0+.05,r)*(.6+.8*n2(vec2(r*9.+q*3.,q*1.7))), e=w<.0012?9.:abs(D)-w; if(e<b){ b=e; l=sign(D); } } return vec2(b,l); }
void main(){ float r=length(p.xz)+1e-4; if(r>1.) discard; vec2 d=p.xz/r; float r0=r, g=atan(p.x,p.z), n=fb(p.xz*4.+vec2(1.,0.))*.6+fb(p.xz*11.+vec2(0.,4.))*.4, E=.90+.16*(fb(d*3.1+vec2(4.,7.))-.5)+.13*(fb(p.xz*9.)-.5), su=1.-smoothstep(E-.06,E+.03,r), ap=smoothstep(0.,.16,k), o=smoothstep(1.,.97,r), al; vec3 q;
 float kz=fb(p.xz*23.+vec2(5.,2.)), fu=exp(-pow((r-E+.02)/.085,2.))*smoothstep(.46,.62,kz*.6+.4*fb(p.xz*7.+vec2(3.,8.)))*ap, ma=clamp(.55+.55*dot(d,vec2(.6,.8))+.8*(kz-.5),.12,1.); vec3 tu=vec3(.095,.082,.068)*ma; /* 縁に寄った屑と、その陰日向 */
 float hm=smoothstep(k+.16,k-.22,r+(n-.5)*.34); /* 中から外へにじむ変わり目 */
 if(sty<.5){ float w=mix(5.,8.,k), h=abs(fb(p.xz*w+vec2(t*.9,-t*.6))-fb(p.xz*w+vec2(7.-t*.7,3.+t*.8))), am=pow(smoothstep(.13,0.,h),1.5)*(.25+.75*hm)*(.45+.55*k), lo=smoothstep(.10,.30,h);
  q=mix(vec3(.022,.034,.037)*(1.-.45*lo),c*.34,clamp(am,0.,1.)); q=mix(q,c*.20,fu*(1.-su)); al=max(su*ap*(.34+.26*hm),max(am*su*.75,fu*.45)); }
 else if(sty<1.5){ vec2 a1=ware(r,g,9.,1.7,.030,0.), a2=ware(r,g,19.,4.3,.017,.38), b=a1.x<a2.x?a1:a2; float ck=smoothstep(.006,-.004,b.x), li=smoothstep(.030,.004,b.x)*smoothstep(0.,.4,b.y*(d.y*.6-d.x*.8)+.2)*.9*(1.-ck);
  q=mix(vec3(.024,.020,.017),vec3(.66,.59,.48),clamp(li,0.,1.)); q=mix(q*vec3(1.,1.,1.)*(1.-.62*li),tu,fu*(1.-ck)); al=max(ck*.96,max(li*.70,max(fu*.75,su*ap*(.16+.18*hm)))); }
 else if(sty<2.5){ float si=.55+.45*sin(t*5.+n*40.), h=abs(fb(p.xz*6.3+vec2(2.,9.))-fb(p.xz*6.3+vec2(8.,1.))), su9=pow(smoothstep(.085,0.,h),1.6)*hm*k, si9=smoothstep(.80-.24*k*(.35+.65*hm),.90-.22*k*(.35+.65*hm),fb(p.xz*27.+vec2(3.,0.)))*(.35+.65*hm), hi=min(1.3,(su9*1.15+si9*.85)*si*su);
  q=mix(vec3(.018,.013,.011)*(1.+2.5*n),tu,fu)+c*1.35*hi+vec3(1.2,.9,.3)*max(0.,hi-.7); al=max(su*ap*(.50+.30*hm),max(fu*.70,min(1.,hi*1.2))); }
 else { float w=mix(5.5,9.5,k), am=pow(smoothstep(.11,0.,abs(fb(p.xz*w+vec2(t*.5,-t*.3))-fb(p.xz*w+vec2(9.-t*.4,5.+t*.45)))),1.4), hi=clamp(am*su*(.22+.78*hm)*(.45+.65*k),0.,1.); q=c*(.05+1.15*hi); al=max(hi*.90,(1.-smoothstep(E-.30,E,r))*ap*(.07+.10*hm)); }
 gl_FragColor=vec4(q,clamp(al,0.,1.)*o*a); }`;
const COL = 'void main(){ float y=u.y, r=length(p.xz)+1e-4, sh=r>.70?1.3:r>.37?5.1:9.7; vec2 q=p.xz/r, V=normalize(cameraPosition.xz-wv.xz+1e-4); float f=pow(abs(dot(q,V)),1.2), z=y/(.30+.70*smoothstep(.30,.72,fb(q*3.1+vec2(sh,2.)))), n=fb(q*9.+vec2(sh,t*.35+y*.25))*.62+fb(q*23.+vec2(sh*2.,-t*.5))*.38, h=.50+.30*z, s=smoothstep(h,h+.20,n), b=smoothstep(.2,.8,fb(q*2.6+vec2(9.+sh,0.))), i=max(0.,1.-z), e=pow(i,1.6)*smoothstep(0.,.05,y)*f; gl_FragColor=vec4(c*(s*(.10+.34*b)+.035*i*i),clamp(e*a,0.,1.)); }';
// 波：根もとが後ろへ引き、頭が前へ巻く。青黒い腹に縦の筋が立ち昇り、頭と裾に泡
const WALL = 'uniform vec4 gp; uniform float L; void main(){ float x=(u.x-.5)*L; float o=min(smoothstep(gp.y-.5,gp.y+.5,abs(x-gp.x)),smoothstep(gp.w-.5,gp.w+.5,abs(x-gp.z)))*smoothstep(L*.5,L*.5-.55-.35*n2(vec2(u.y*3.,t*2.)),abs(x)); float s=n2(vec2(x*3.1,u.y*1.4-t*2.6)), f=n2(vec2(x*7.,u.y*6.-t*5.))*.6+n2(vec2(x*19.,u.y*14.-t*9.))*.4; float y=u.y; vec3 deep=mix(vec3(.012,.022,.024),vec3(.050,.082,.082),smoothstep(.1,.8,y+.35*(s-.5))); deep+=vec3(.040,.058,.056)*smoothstep(.55,.95,s)*(1.-y*.4); float foam=smoothstep(.60,.88,y+.45*(f-.5))+smoothstep(.16,.0,y-.16*f)*.8; vec3 q=mix(deep,vec3(.44,.48,.47)*(.62+.5*f),clamp(foam,0.,1.)); float top=smoothstep(1.02,.80,y+.34*(1.-f)); gl_FragColor=vec4(q,a*o*top*mix(.90,1.,clamp(foam,0.,1.))); }';
const waveG = w => { const n = Math.max(16, Math.round(w * 5)), g = new THREE.PlaneGeometry(w * 2, 1, n, 12).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.sin(x * 1.9 + w) * .5 + Math.sin(x * 4.7 + 2) * .3, e = Math.min(1, (w - Math.abs(x)) / .9); p.setXYZ(i, x, y * (.55 + .45 * Math.sqrt(Math.max(0, e))) * (1 + .10 * r), -.75 + .55 * y + 1.35 * y * y * y * y + .28 * r * y - (1 - Math.max(0, e)) * .8); } return g; };
const BEAM = 'uniform float kb; void main(){ float s=u.y; float w=abs(u.x*2.-1.); float n=.75+.25*n2(vec2(s*30.-t*1.5,w*3.)); float e=pow(max(0.,1.-w),mix(1.1,1.6,kb)); gl_FragColor=vec4(c*e*n*(1.-s*.82)*a*kb,1.); }'; /* kb：一本目は、空気の中の帯（engine.js の tgOb）が主役なので、板は芯だけに弱める。二本目は板のまま */
aizuFx(DISC, WALL, COL, BEAM); aizu(() => MT.prop && [new THREE.Mesh(G.arrow, sugu(MT.prop)), new THREE.Mesh(G.rock, MT.prop)], () => MT.core && [sugu(MT.core), sugu(MT.string)]);

// 火の予告が来た瞬間：炎の塊が不揃いに立ち、煤がかぶる。水は後の C.splash が受け持つ
const hifuki = o => { if (o.kind !== 'fire') return 1; const X = C.FX, r = o.r, rn = (a, b) => a + Math.random() * (b - a); for (let i = 0; i < 9; i++) { const a = i * 2.4 + rn(-.3, .3), q = Math.sqrt(i / 9) * r * .78, w = r * rn(.50, .80) * (1.2 - q / r * .5); if (i < 4) X.put(0, { x: o.p.x + rn(-.3, .3) * r, y: o.p.y + r * .9, z: o.p.z + rn(-.3, .3) * r }, { x: 0, y: rn(1.4, 2.4), z: 0 }, r * rn(.40, .62), [.052, .044, .038], .42, rn(1.1, 1.7), { d: 1.3, gw: r * .9, ro: rn(0, 6), rs: rn(-.6, .6), wi: .5, tu: .6 }); X.put(1, { x: o.p.x + Math.sin(a) * q, y: o.p.y + w * .55, z: o.p.z + Math.cos(a) * q }, { x: Math.sin(a) * .5, y: rn(1.2, 3.0), z: Math.cos(a) * .5 }, w, [1.6, 1.35, 1.1], 1, rn(.42, .85), { fps: 30, d: 1.5, gw: w * .7 }); } X.burst(o.p, 22, 4.2, [5, 1.7, .45, .9], .02, .8, { g: -4 }); return 1; };
// ---------- 飛ぶ物・噴き上がる物 ----------
//  arrow{p,v,dm,ps}  rock{p,to,t}  zone{p,r,tell,dm,ps,kind}  spike{p,r,tell,dm,ps,stand}  front{p,dir,w,len,sp,tell,dm,ps,gaps}
/** 崩れた・倒れた主か。自分が放った火の輪・波・杭・矢は、そこで消える（当たりも切る）。技の後に自分から休む隙では消さない（その技の一部なので） */
export const kuzure9 = f => f.dead || !!f.c && (f.cn === f.clips?.stag || f.cn === 'b_stag' || f.cn === 'ur_down');
export function addProjectile(o) {
  o.nushi9 ??= C.ima9;
  const S = C.R.scene; o.t = 0; o.p = o.p.clone();
  if (o.k === 'arrow') { o.m = new THREE.Mesh(G.arrow, MT.prop); o.m.scale.setScalar(1.15); o.m.castShadow = true; }
  else if (o.k === 'stone') { o.m = new THREE.Mesh(G.rock, MT.prop); o.m.scale.setScalar(o.s ?? .4); o.m.castShadow = true; o.w = [C.rnd(-9, 9), C.rnd(-9, 9)]; }
  else if (o.k === 'rock') { o.m = new THREE.Mesh(G.rock, MT.prop); o.m.scale.setScalar(o.s ?? 1.7); o.m.castShadow = true; o.p0 = o.p.clone(); }
  else if (o.k === 'zone') { ground(o.p); o.m = new THREE.Mesh(G.disc, fxMat(DISC, { sty: { value: o.kind === 'light' || o.kind === 'rai' ? 3 : o.kind === 'fire' ? 2 : o.kind === 'rock' ? 1 : 0 }, c: { value: new THREE.Color(...(o.kind === 'light' ? [2.0, 1.25, .45] : o.kind === 'fire' ? [2.4, .62, .10] : o.kind === 'oto' ? [2.5, 1.8, .9] /* 手の落ちる所。足音の水の輪より大きく明るく、色も分ける */ : o.kind === 'rai' ? [.42, .52, .95] : [.62, .74, .76])) } }, 0)); { const q = (o.r + .15) / .92; o.m.scale.set(q, 1, q); } /* 床の変わる広さを、当たる広さ（半径 + 人の体の .14m）に合わせる。前は輪の外で当たった（docs/112 十三人目） */ lay(o.m, o.p); o.m.rotateY(Math.random() * 6.283); }
  else if (o.k === 'spike') { ground(o.p); o.m = new THREE.Mesh(G.disc, fxMat(DISC, { sty: { value: 1 } }, 0)); { const q = (o.r + .15) / .92; o.m.scale.set(q, 1, q); } lay(o.m, o.p); o.seed = Math.random() * 99; }
  else if (o.k === 'front') { const g = waveG(o.w); o.gaps ??= [[1e4, 0], [1e4, 0]]; o.m = new THREE.Mesh(g, fxMat(WALL, { gp: { value: new THREE.Vector4(...o.gaps[0], ...o.gaps[1]) }, L: { value: o.w * 2 } }, 0)); o.m.rotation.y = o.dir; o.m.scale.y = .05; o.own = g; }
  o.m.renderOrder = o.k === 'arrow' || o.k === 'rock' || o.k === 'stone' ? 0 : 8; if (o.k !== 'zone' && o.k !== 'spike') o.m.position.copy(o.p); S.add(o.m); shots.push(o); return o;
}
const gy = (x, z, y = 1e4) => C.W.ground(x, z, y);
const ground = p => (p.y = gy(p.x, p.z, p.y + 1.5), p);
function lay(m, p) { m.position.copy(p); m.position.y += .07; const n = C.W.normal?.(p.x, p.z, v()); if (n && n.y > .5 && Math.abs((C.W.raw?.(p.x, p.z) ?? p.y) - p.y) < .3) m.quaternion.setFromUnitVectors(UP, n); }
function drop(o) { C.R.scene.remove(o.m); if (o.m.material.isShaderMaterial) o.m.material.dispose(); o.own?.dispose(); if (o.col) { C.R.scene.remove(o.col); o.col.material.dispose(); } }
const hitP = (o, big) => { if (o.grp?.n) return 0; const k9 = C.ima9; C.ima9 = o.nushi9 ?? k9; /* 一打の上限（game.js の kagiri）が、放った者を知る */ const r = C.hurtMe(o.mu9 ? o.dm * .5 ** Math.min(o.mu9.n, 2) : o.dm, o.ps, o.from ?? o.p, big); if (r && o.mu9) o.mu9.n++; C.ima9 = k9; if (r && o.grp) o.grp.n = 1; if (r) HIGH.knock(C.P, o.ps); return r; };
// 矢や石が、壁の向こうの体に当たらないか：この一コマの始まりから触れた所まで、そこから体の真ん中まで
const todoku = (a, x, y, z) => { const W = C.W, p = new V3(x, y, z); return !W.hasamu || W.hasamu(a, p) === 1 && W.hasamu(p, new V3(C.P.pos.x, y, C.P.pos.z)) === 1; };
function stepShot(o, dt) {
  const P = C.P, t0 = o.t; o.t += dt;
  if (o.nushi9 && o.keshi9 === undefined && (o.nushi9.boss || o.nushi9.dead) && kuzure9(o.nushi9)) { if (o.k === 'arrow' || o.k === 'stone') o.done = 1; else if (o.k === 'front' ? !o.done : (o.k === 'zone' || o.k === 'spike') && t0 < o.tell) o.keshi9 = .25; }
  if (o.keshi9 !== undefined) { o.keshi9 -= dt; const U = o.m.material.uniforms; if (U?.a) U.a.value *= Math.max(0, 1 - dt * 12); return o.keshi9 > 0; }
  if (o.k === 'arrow') {
    if (o.stuck) return o.t < o.stuck; const a = o.p.clone(); o.v.y -= 5 * dt; o.p.addScaledVector(o.v, dt); const L = a.distanceTo(o.p); o.m.position.copy(o.p); o.m.quaternion.setFromUnitVectors(UP, v().copy(o.v).normalize());
    if (!o.done) { const N = Math.max(1, Math.ceil(L / .2)); for (let i = 0; i <= N; i++) { const x = a.x + (o.p.x - a.x) * i / N, y = a.y + (o.p.y - a.y) * i / N, z = a.z + (o.p.z - a.z) * i / N; if (y > P.pos.y + .1 && y < P.pos.y + P.h && Math.hypot(x - P.pos.x, z - P.pos.z) < P.r + .08 && todoku(a, x, y, z)) { o.done = 1; o.from = v().copy(P.pos).addScaledVector(o.v, -1); if (hitP(o, 0)) { o.ate?.(); return false; } break; } } }
    if (o.p.y < gy(o.p.x, o.p.z, o.p.y + .4) + .02 || (C.W.ray && L > .01 && C.W.ray(a, o.p, .02) < .9)) { o.stuck = o.t + 5; o.p.addScaledVector(o.v, -.004); o.m.position.copy(o.p); C.spark?.(o.p, 4); } return o.t < 4;
  }
  if (o.k === 'stone') { // 投げた石。当たっても外れても、重さどおりに落ちて転がって残る
    if (o.rest) return o.t < o.rest; const a = o.p.clone(); o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const L = a.distanceTo(o.p), N = Math.max(1, Math.ceil(L / .12)), rr = .05 + .10 * (o.s ?? .4); o.m.rotation.x += o.w[0] * dt; o.m.rotation.z += o.w[1] * dt;
    if (!o.done) for (let i = 0; i <= N; i++) { const x = a.x + (o.p.x - a.x) * i / N, y = a.y + (o.p.y - a.y) * i / N, z = a.z + (o.p.z - a.z) * i / N; if (y > P.pos.y + .05 && y < P.pos.y + P.h + rr && Math.hypot(x - P.pos.x, z - P.pos.z) < P.r + rr && todoku(a, x, y, z)) { o.from = v().copy(P.pos).addScaledVector(o.v, -1); o.done = 1; if (hitP(o, 0)) { o.p.set(x, y, z); o.v.multiplyScalar(-.15); C.A.play?.('impact/wood_hammer', { p: o.p.clone(), dB: -6, r: 1.3 }); } break; } }
    const g = gy(o.p.x, o.p.z, o.p.y + .3) + rr * .7; if (o.p.y < g) { o.p.y = g; if (o.v.y < -1.2) { C.dust(o.p, 4, .35); C.A.play?.('step/gravel', { p: o.p.clone(), dB: -3, r: .9 }); } o.done = 1; o.v.y *= -.30; o.v.x *= .5; o.v.z *= .5; if (Math.hypot(o.v.x, o.v.y, o.v.z) < .5) o.rest = o.t + 12; } else if (C.W.ray && L > .01 && C.W.ray(a, o.p, .02) < .9) { o.p.copy(a); o.v.multiplyScalar(-.25); o.done = 1; C.dust(o.p, 5, .3); C.A.play?.('step/gravel', { p: o.p.clone(), dB: 0, r: 1.1 }); }
    o.m.position.copy(o.p); return o.t < 9;
  }
  if (o.k === 'rock') { const u = o.t / o.T; if (u >= 1) return false; o.m.position.lerpVectors(o.p0, o.to, u); o.m.position.y += o.H * 4 * u * (1 - u); o.m.rotation.x += 5 * dt; o.m.rotation.z += 3 * dt; return true; }
  if (o.k === 'zone' || o.k === 'spike') {
    const U = o.m.material.uniforms, d = Math.hypot(P.pos.x - o.p.x, P.pos.z - o.p.z); U.k.value = Math.min(1, o.t / o.tell); U.a.value = o.t < o.tell ? Math.min(1, .35 + o.t * 3) : Math.max(0, 1 - (o.t - o.tell) * 3);
    if (o.t < o.tell && Math.random() < dt * 14) C.FX.add({ x: o.p.x + C.rnd(-1, 1) * o.r * .7, y: o.p.y + .1, z: o.p.z + C.rnd(-1, 1) * o.r * .7 }, { x: 0, y: C.rnd(.8, 2.2), z: 0 }, o.kind === 'light' ? [3, 2, .9, .8] : o.kind === 'fire' ? [3, .8, .15, .8] : o.kind === 'rai' ? [3, 3.6, 6, .9] : [.6, .68, .7, .5], .05, .6, -3);
    if (t0 < o.tell && o.t >= o.tell && o.kara) return o.t < o.tell + .3; if (t0 < o.tell && o.t >= o.tell && o.kind === 'rai') { inazuma(C, o.p, 16, .9); C.A.play?.('amb/boom', { p: o.p, dB: 4, r: 1.5, max: 80 }); } if (t0 < o.tell && o.t >= o.tell) { if (o.k === 'zone' && o.kind !== 'rai' && o.kind !== 'rock' && o.kind !== 'oto' && !(C.FX?.ok && o.kind !== 'light' && hifuki(o))) { o.col = new THREE.Mesh(G.col, fxMat(COL, { c: { value: new THREE.Color(...(o.kind === 'light' ? [5, 3.3, 1.4] : o.kind === 'fire' ? [3.6, .85, .12] : [.62, .72, .74])) } }, o.kind === 'light' || o.kind === 'fire')); o.col.position.copy(o.p); o.col.renderOrder = 8; C.R.scene.add(o.col); } const near = Math.hypot(P.pos.x - o.p.x, P.pos.z - o.p.z); if (near < 30) { o.kind === 'light' ? C.A.bell?.(.25) : C.A.slam?.(o.k === 'spike' ? .22 : .4); C.shake(.3 * Math.max(0, 1 - near / 18)); } if (o.k === 'zone' && !/^(fire|oto|rock|light|rai)$/.test(o.kind)) C.FX?.uchi ? C.FX.uchi(o.p, o.r) : C.splash(o.p, 22, 1.8); else C.dust(o.p, 7, .8); if (o.kind === 'rock' || o.kind === 'oto') C.dust(o.p, 24, 1.6); if (d < o.r + P.r * .4 && P.pos.y < o.p.y + 2.6) hitP(o, 1); }
    if (o.col) { const e = (o.t - o.tell) / .8; o.col.scale.set(o.r * (.75 + e * .25), (o.kind === 'fire' ? 2.0 : 2.6) * (1 - (1 - Math.min(1, e * 3)) ** 3), o.r * (.75 + e * .25)); o.col.material.uniforms.a.value = Math.max(0, 1 - e * 1.1); }
    if (o.k === 'spike') { const e = o.t - o.tell; o.up = e < 0 ? 0 : e < .10 ? e / .1 : e < (o.stand ?? .9) ? 1 : Math.max(0, 1 - (e - (o.stand ?? .9)) / .7); if (o.stand && e > .1 && !o.pil) { o.pil = { x: o.p.x, z: o.p.z, r: .8, o }; pillars.push(o.pil); } return e < (o.stand ?? .9) + .75; }
    return o.t < o.tell + .9;
  }
  if (o.k === 'front') {
    const tl = o.t - o.tell; o.m.scale.y = tl < 0 ? .10 + .55 * (o.t / o.tell) ** 2 : Math.min(o.h ?? 1.9, .65 + tl * 4); o.m.material.uniforms.a.value = Math.min(1, o.t * 1.5) * Math.min(1, Math.max(0, (o.len - (o.go ?? 0)) / 3)); if (tl < 0) { o.p.y = gy(o.p.x, o.p.z, o.p.y + 2); return true; }
    const s0 = o.go ?? 0; o.go = s0 + o.sp * dt; const sx = Math.sin(o.dir), cz = Math.cos(o.dir); o.m.position.set(o.p.x + sx * o.go, 0, o.p.z + cz * o.go); o.m.position.y = (o.flat ?? gy(o.m.position.x, o.m.position.z, o.p.y + 3)) - .05;
    const dx = P.pos.x - o.p.x, dz = P.pos.z - o.p.z, al = dx * sx + dz * cz, ac = dx * cz - dz * sx; for (let i = 0; i < 4; i++) { const q = C.rnd(-o.w, o.w); if (o.gaps.some(g => Math.abs(q - g[0]) < g[1])) continue; C.FX.add({ x: o.m.position.x + cz * q, y: o.m.position.y + C.rnd(.2, 1.4), z: o.m.position.z - sx * q }, { x: sx * 2, y: C.rnd(1, 3), z: cz * 2 }, [.6, .68, .7, .45], .14, .5, -8); }
    if (!o.done && al > s0 - .35 && al < o.go + .35 && Math.abs(ac) < o.w && !o.gaps.some(g => Math.abs(ac - g[0]) < g[1])) { o.done = 1; o.from = v().copy(P.pos).addScaledVector(v().set(sx, 0, cz), -1); hitP(o, 1); } return o.go < o.len;
  } return false;
}
const KORI9 = new THREE.Color(.50, .72, .95), SHIRO9 = new THREE.Color(1, 1, 1), _m = new THREE.Matrix4(), _q = new Q4(), _e = new THREE.Euler(), _s = v(), _p = v();
function drawBlocks() { let n = 0; for (const o of shots) if (o.k === 'spike' && o.up > 0) { const N = o.stand ? 9 : 6; for (let i = 0; i < N && n < 240; i++) { const r = x => { const y = Math.sin(o.seed * 13.7 + i * 47.3 + x * 91.1) * 43758.5; return y - Math.floor(y); }, a = i * 2.4 + r(1), q = o.r * .62 * Math.sqrt(i / N), h = (o.stand ? 2.7 : 1.7) * (o.take ?? 1) * (1 - .55 * i / N) * (.75 + r(2) * .5) * o.up, w = o.r * (o.stand ? .46 : .30) * (.7 + r(3) * .6); _e.set((r(4) - .5) * .5 + Math.cos(a) * q * .5, r(5) * 3, (r(6) - .5) * .5 - Math.sin(a) * q * .5); blocks.setColorAt(n, o.kind === 'kori' ? KORI9 : SHIRO9); blocks.setMatrixAt(n++, _m.compose(_p.set(o.p.x + Math.sin(a) * q, o.p.y - .15, o.p.z + Math.cos(a) * q), _q.setFromEuler(_e), _s.set(w, h, w))); } } blocks.count = n; if (n) { blocks.instanceMatrix.needsUpdate = true; blocks.instanceColor.needsUpdate = true; } }
export function update(dt, ctx) {
  HIGH.stepRoutes(ctx); MURE.tick(dt, ctx); rules(dt, ctx);
  C = ctx; ctx.shot9 ??= addProjectile; ctx.kuzure9 ??= kuzure9; if (!blocks) return; shots = shots.filter(o => stepShot(o, dt) || (drop(o), o.pil && (pillars = pillars.filter(p => p !== o.pil)), false)); drawBlocks(); stepBits(dt); LORDS.update(dt, ctx); OLDREK.update(dt, ctx); NUSHI.update(dt, ctx); for (const h of HITO) h.update?.(dt, ctx); LIFE.update(dt, ctx); const P = ctx.P;
  for (const p of pillars) { const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z), m = p.r + P.r; if (d < m && d > .01) { P.pos.x += (P.pos.x - p.x) / d * (m - d); P.pos.z += (P.pos.z - p.z) / d * (m - d); } }
  if (P.mark > ctx.T && !P.dead) { if (Math.random() < dt * 22) { const a = ctx.rnd(0, 6.28); ctx.FX.add({ x: P.pos.x + Math.sin(a) * .5, y: P.pos.y + ctx.rnd(.1, 1.2), z: P.pos.z + Math.cos(a) * .5 }, { x: 0, y: 1.1, z: 0 }, [4, 2.6, 1, 1], .035, .9, .5); } } else P.mark = 0;
}
// 長い布。右手に端を結び、左手が空けば放す。構えでは両手の間に垂れ、振る間は刃の線（grip→tip）へ張る。乾くと硬く短い
function cloth(ctx, f) {
  const N = 16, C5 = 5, p = [], o = [], geo = new THREE.BufferGeometry(), pos = new Float32Array(N * C5 * 3), uv = new Float32Array(N * C5 * 2), ix = []; for (let i = 0; i < N; i++) { p.push(v()); o.push(v()); for (let j = 0; j < C5; j++) { uv[(i * C5 + j) * 2] = j / (C5 - 1); uv[(i * C5 + j) * 2 + 1] = i / (N - 1); if (i < N - 1 && j < C5 - 1) { const a = i * C5 + j; ix.push(a, a + 1, a + C5, a + 1, a + C5 + 1, a + C5); } } }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(ix); const mat = new THREE.MeshStandardMaterial({ color: 0x8f887a, roughness: .55, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat hh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float nn(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(hh(i),hh(i+vec2(1,0)),q.x),mix(hh(i+vec2(0,1)),hh(i+1.),q.x),q.y); }').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 q=vUv2*vec2(1.,6.); float st=smoothstep(.45,.80,nn(q*3.)*.6+nn(q*9.)*.4); diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.20,.15),st*.75); diffuseColor.rgb*=.82+.18*sin(vUv2.x*340.)*sin(vUv2.y*2100.); diffuseColor.rgb*=.75+.5*nn(q*2.+7.); }').replace('varying vec3 vViewPosition;', 'varying vec3 vViewPosition; varying vec2 vUv2;'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv2;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vUv2=uv;'); };
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; ctx.R.scene.add(m); let T0 = ctx.T, init = 0; const a = v(), b = v(), d = v(), s = v(), w = v();
  return { low: () => p[N >> 1].clone(), dispose() { ctx.R.scene.remove(m); geo.dispose(); mat.dispose(); }, step() {
    const dt = Math.min(1 / 30, Math.max(1e-3, ctx.T - T0)); T0 = ctx.T; m.visible = f.body.root.visible; const B = f.body, c = f.c; B.wp('handR', a); B.wp('handL', b); if (!init) { init = 1; p.forEach((q, i) => { q.lerpVectors(a, b, i / (N - 1)); o[i].copy(q); }); }
    const L = f.len, seg = L / (N - 1), wt = f.t - (c?.fork && f.t > .7 ? c.hit[0] - c.fork.hit[0] : 0) /* 待つ版は、分かれた後の布の時刻を遅らせる */, whip = !!c?.whip && f.t > .30 && wt < 1.85, free = whip || f.torn || f.dead || c?.open, grip = whip ? Math.min(1, (f.t - .30) / .55) * Math.min(1, Math.max(.05, (1.85 - wt) / .6)) : 0, y0 = f.pos.y + .025;
    for (let i = 1; i < N; i++) { const q = p[i]; w.copy(q); q.addScaledVector(d.subVectors(q, o[i]), .965); q.y -= 9.8 * dt * dt; o[i].copy(w); if (grip > 0) { d.lerpVectors(B.grip, B.tip, i / (N - 1)); const lag = Math.pow(grip, .6) * (.62 - .34 * i / N * (wt < 1.0 ? 1 : .2)); q.lerp(d, lag); } }
    for (let n = 0; n < 9; n++) { p[0].copy(a); if (!free) p[N - 1].copy(b); for (let i = 1; i < N; i++) { d.subVectors(p[i], p[i - 1]); const l = d.length() || 1e-4, e = (l - seg) / l * (l > seg ? 1 : f.wetT > ctx.T ? .15 : .8), h = i === 1 ? 0 : .5; p[i - 1].addScaledVector(d, e * h); p[i].addScaledVector(d, -e * (1 - h)); } for (let i = 1; i < N; i++) if (p[i].y < y0) p[i].y = y0; }
    for (let i = 0; i < N; i++) { d.subVectors(p[Math.min(N - 1, i + 1)], p[Math.max(0, i - 1)]).normalize(); s.set(-d.z, 0, d.x); if (s.lengthSq() < .02) s.set(Math.cos(f.face), 0, -Math.sin(f.face)); s.normalize(); w.crossVectors(d, s); if (Math.abs(d.y) < .8) { const t = s.x; s.copy(w); w.set(t, 0, 0).crossVectors(s, d); } const u = i / (N - 1), wd = (.055 + .15 * Math.min(1, Math.min(u, free ? 1 : 1 - u) * 5)) * (f.torn ? .6 : 1); for (let j = 0; j < C5; j++) { const x = j / (C5 - 1) * 2 - 1, k = (i * C5 + j) * 3, z = .035 * Math.sin(x * 4.2 + i * .55) + .012 * Math.sin(i * 1.3 + j); pos[k] = p[i].x + s.x * x * wd + w.x * z; pos[k + 1] = Math.max(y0, p[i].y + s.y * x * wd + w.y * z); pos[k + 2] = p[i].z + s.z * x * wd + w.z * z; } }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  } };
}
// 割れて落ちる欠片。床で一度跳ね、溶けるように縮んで消える
let bits = [];
function shatter(ctx, at, r, n, mat, up = 2.4) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(G.rock, mat), a = i * 2.4 + ctx.rnd(0, .6), q = ctx.rnd(.3, 1) * r, s = ctx.rnd(.10, .34); m.scale.set(s, s * ctx.rnd(.5, 1.3), s * ctx.rnd(.5, 1)); m.position.set(at.x + Math.sin(a) * q, at.y + ctx.rnd(.2, 1.5), at.z + Math.cos(a) * q); m.rotation.set(a, a * 2, 0); m.castShadow = true; ctx.R.scene.add(m); bits.push({ m, v: v(Math.sin(a) * ctx.rnd(1, 3.6), ctx.rnd(.2, up), Math.cos(a) * ctx.rnd(1, 3.6)), w: ctx.rnd(4, 12), t: ctx.rnd(1.6, 2.8), s: m.scale.clone() }); } ctx.dust(at, 14, 1.2); }
function stepBits(dt) { bits = bits.filter(b => { b.t -= dt; b.v.y -= 9.8 * dt; b.m.position.addScaledVector(b.v, dt); const y = gy(b.m.position.x, b.m.position.z, b.m.position.y + 1) + b.s.y * .2; if (b.m.position.y < y) { b.m.position.y = y; b.v.set(b.v.x * .4, Math.abs(b.v.y) > 1.5 ? -b.v.y * .28 : 0, b.v.z * .4); b.w *= .4; } b.m.rotation.x += b.w * dt; b.m.rotation.z += b.w * .6 * dt; if (b.t < .7) b.m.scale.copy(b.s).multiplyScalar(Math.max(.01, b.t / .7)); if (b.t <= 0) { C.R.scene.remove(b.m); return false; } return true; }); }
export function clear() { HIGH.reset(); MURE.reset(); LORDS.clear(); OLDREK.clear(); NUSHI.clear(); for (const h of HITO) h.clear?.(); for (const b of bits) C?.R.scene.remove(b.m); bits = []; LIFE.clear(); shots.forEach(drop); shots = []; pillars = []; for (const b of beams) b.visible = false; if (blocks) blocks.count = 0; if (C?.P) C.P.mark = 0; }

// ---------- 水と押し（どの種類の敵からも使う） ----------
// 敵は出身の高さで消えない。いま立っている所の深さだけで決まる：0.35m超で遅い、0.7m超で近くの高い所へ逃げる、1.3m超で3.3秒で沈む。
//  使い方：足の速さ(vx,vz)を決めた後、go の直前に [vx,vz] = bodyForces(f, dt, ctx, vx, vz) を挟む。f.fleeing の間は新しい技を出さない
//  f.water で種類ごとに変えられる（潜りだけは水の者なので逃げも沈みもしない）
export const WATER = { slow: .35, k: .6, flee: .7, drown: 1.3, secs: 3.3, fumu: .6 /* これより深い方へは、自分からは踏み込まない */ };
export const MASS = { boss_saigo: 1.5, axe: 1, spear: 1, elite: 2.2, archer: .85, monk: .95, diver: 1, knight: 1.5, icehusk: 1.7, saltstatue: 1.8, resident: 1, mura_chichi: 1.4, mura_haha: 1.2, mura_ami: .9, mura_kan: 1.3, mura_kagi: 1, nagare: 1.6, laundress: .9, hound: .7, giant: 5, boss_salt: 6, boss_oldrek: 5, boss_ashi_yaso: 3.5, boss_oto_mizukagami: 2.6, boss_kuro_kagura: 7, boss_sake_uro: 6, boss_shimo_shigure: 3, boss_ashi_orusu: 8 };
// 沈む深さは体の高さで決まる：人より頭二つ高い者（巨人）は、丈の6割まで立っていられる。主は戦いの場ごとに決めてあるので、そのまま
const waterOf = f => { const k = !f.boss && f.h > 2.6 ? f.h * .6 / WATER.drown : 1; return k > 1 ? { ...WATER, slow: WATER.slow * k, flee: WATER.flee * k, drown: WATER.drown * k, fumu: WATER.fumu * k } : WATER; };
const depthAt = (ctx, x, z, y) => { const g = ctx.W.ground(x, z, y); return ctx.waterDepth({ x, y: g, z }); };
// 押す。dir は向き（ラジアン、+z が 0）か Vector3。重さで減り、崩れている間は 2.5倍。返り値は実際に押す距離(m)
export function push(f, dir, metres) { const a = typeof dir === 'number' ? dir : Math.atan2(dir.x, dir.z), m = metres / (f.mass ?? MASS[f.kind] ?? 1) * (f.open ? 2.5 : 1); if (f.dead || f.under) return 0; const p = f.pushed ??= { x: 0, z: 0 }; p.x += Math.sin(a) * m; p.z += Math.cos(a) * m; return m; }
// 逃げる先：周りを輪に調べ、浅い所のうち近くて、途中が今より深くならない所
function shore(f, ctx) { let b = null, bs = 1e9; const y = f.pos.y + 1.2, here = ctx.waterDepth(f.pos); for (const R of [1.5, 3, 5, 8, 12, 17, 24, 32]) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = f.pos.x + Math.sin(a) * R, z = f.pos.z + Math.cos(a) * R, d = depthAt(ctx, x, z, y); if (d > .25) continue; const m = depthAt(ctx, f.pos.x + Math.sin(a) * R * .5, f.pos.z + Math.cos(a) * R * .5, y), s = R + Math.max(0, m - here) * 14; if (s < bs) { bs = s; b = { x, z }; } } if (b && bs <= R * 1.4) return b; } if (b) return b; let g = here - .05; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = f.pos.x + Math.sin(a) * 3, z = f.pos.z + Math.cos(a) * 3, d = depthAt(ctx, x, z, y); if (d < g) { g = d; b = { x, z }; } } return b; }
export function bodyForces(f, dt, ctx, vx, vz) {
  const o = f.water ??= waterOf(f), T = ctx.T, d = f.air || f.still ? -9 : ctx.waterDepth(f.pos); f.depth = d; // 固まったままの塩の像（still）は、息をしない。起きてからは、深い水で溶ける
  if (d > o.slow) { vx *= o.k; vz *= o.k; }
  f.fleeing = d > o.flee || (f.fleeing && d > .3);
  if (f.fleeing) { f.aggro = 1; if (T - (f.shT ?? -9) > .6) { f.shT = T; f.sh = shore(f, ctx); } if (!f.c && f.sh) { const x = f.sh.x - f.pos.x, z = f.sh.z - f.pos.z, l = Math.hypot(x, z), v = (f.fleeV ?? 3.6) * o.k; if (l > .3) { f.turn(Math.atan2(x, z), 6, dt); vx = x / l * v; vz = z / l * v; } } else if (!f.c) vx = vz = 0; if (T - (f.spT ?? 0) > .35) { f.spT = T; ctx.splash(f.pos, 5, Math.min(1.6, f.sc)); } }
  if (d > o.drown) { f.drown = (f.drown ?? 0) + dt; if (f.drown >= o.secs && !f.dead) { f.drowned = 1; ctx.splash(f.pos, 30, f.sc); (ctx.drownFoe ?? (q => ctx.hurtFoe(q, q.hp + 1, 0, q.body.wp('chest', v()), 0)))(f); } } else f.drown = Math.max(0, (f.drown ?? 0) - dt * 2);
  const p = f.pushed; if (p) { const l = Math.hypot(p.x, p.z); if (l < .004) f.pushed = null; else { const k = Math.min(1, 1 - Math.exp(-dt / .07)), sx = p.x * k, sz = p.z * k; vx += sx / dt; vz += sz / dt; p.x -= sx; p.z -= sz; } }
  return [vx, vz];
}
// 沈みかけた体：腕で水を掻き、顔を上へ出す（anim の第2引数へ渡す）
export const thrash = (f, T) => f.drown > 0 ? t => { const k = Math.min(1, f.drown * 2), a = T * 9; t[8] += k * (.62 + .2 * Math.sin(a)); t[14] += k * (.62 + .2 * Math.sin(a + 2.4)); t[9] += k * .1 * Math.cos(a); t[15] += k * .1 * Math.cos(a + 2.4); t[16] *= 1 - k; t[26] -= k * .5; t[5] -= k * .15; t[6] += k * .12 * Math.sin(a * .5); } : undefined;

// ---------- 左手の物・弓・灯 ----------
const qi = new Q4(), mb = new THREE.Matrix4(), X = v(), Y = v(), Z = v(), H = v(), E = v();
function place(m, body, pos, y, z) { Z.copy(z).normalize(); Y.copy(y).addScaledVector(Z, -y.dot(Z)); if (Y.lengthSq() < 1e-5) Y.set(.01, 1, .02); Y.normalize(); X.crossVectors(Y, Z); m.quaternion.setFromRotationMatrix(mb.makeBasis(X, Y, Z)).premultiply(qi.copy(body.root.quaternion).invert()); m.position.copy(pos); body.root.worldToLocal(m.position); }
const child = (body, g, mat, s = 1) => { const m = new THREE.Mesh(g, mat); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.kata9 = 1; body.root.add(m); return m; };
function rig(f, ctx) { // 体の動きの後に、左手の物を合わせる
  { const ap = f.body.apply.bind(f.body), q = new Float32Array(f.buf.length); f.body.apply = (p, ...r) => { q.set(p); f.layer?.(q); sugata(f, q); ap(q, ...r); }; }
  plant(f, { off: () => f.under || (f.c === MF.d_rise && f.t < .9) || f.c?.dive }); const b = f.body, an = f.anim.bind(f), F = v(), Lf = v(), D = v(), N = v(), P1 = v(), u = v(); f.anim = (dt, idle) => { an(dt, idle); f.hdt = dt; hold(); };
  const hold = () => {
    if (f.rise) { b.root.position.y += f.rise; b.root.updateMatrixWorld(true); } if (f.after) f.after();
    if (f.kind === 'saltstatue' && f.dead && f.dt > .45 && !f.gone) { f.gone = 1; b.root.visible = false; shatter(ctx, f.pos, .4, 24, MT.saltbit, 1.6); }
    const c = f.c, t = f.t; b.wp('handL', H); b.wp('foreL', E); D.subVectors(H, E).normalize(); F.set(Math.sin(f.face), 0, Math.cos(f.face)); Lf.set(F.z, 0, -F.x);
    if (f.shield) { const back = f.dead || f.cn === 'k_broken'; N.copy(F).multiplyScalar(back ? .2 : 1).addScaledVector(Lf, back ? 1 : .22); N.y += back ? .1 : .06; N.addScaledVector(D, -N.dot(D) * .85); P1.copy(H).lerp(E, .30).addScaledVector(N.normalize(), .085 * f.sc); if (f.kind === 'knight' && !back && !f.hei) P1.y -= .17 * f.sc; /* 棺の蓋の縁から、目だけ覗く高さ */ place(f.shield, b, P1, UP, N); }
    if (f.bow) { const dr = c?.bow && t > c.bow[0] && t < c.bow[1], cant = c === MF.a_fan ? 1.35 : .22; u.copy(UP).multiplyScalar(Math.cos(cant)).addScaledVector(Lf, Math.sin(cant)); const w = f.body.weapon; if (dr) { D.subVectors(b.wp('handL', H), b.grip).normalize(); w.quaternion.copy(b.b.handR.getWorldQuaternion(qi).invert()).multiply(_q.setFromUnitVectors(UP, D)); } w.visible = !(c?.shoot && t > c.shoot[0]) && !(c === MF.a_hop); place(f.bow, b, P1.copy(H).addScaledVector(D, .055 * f.sc), u, D); f.bow.updateMatrixWorld(); if (dr) f.bow.worldToLocal(P1.copy(b.grip)); else P1.set(0, 0, -.215); f.str.forEach((s, i) => { u.set(0, i ? -.985 : .985, -.215); D.subVectors(P1, u); s.position.copy(u).addScaledVector(D, .5); s.scale.set(.0035, D.length(), .0035); s.quaternion.setFromUnitVectors(UP, D.normalize()); }); }
    if (f.clawL) { const gr = f.pos.y + .03, ty = H.y + D.y * .60 * f.sc; if (ty < gr && !f.under && f.c !== MF.d_rise && !f.c?.dive) { D.y = Math.max(-.95, (gr - H.y) / (.60 * f.sc)); const k = Math.sqrt(Math.max(.01, 1 - D.y * D.y)) / Math.max(.05, Math.hypot(D.x, D.z)); D.x *= k; D.z *= k; } } if (f.clawL) place(f.clawL, b, P1.copy(H).addScaledVector(D, .07 * f.sc), D, N.copy(F).multiplyScalar(-.4).addScaledVector(UP, -1));
    if (f.rock) { f.rock.visible = !!(c?.rockL && t > c.rockL[0] && t < c.rockL[1]); if (f.rock.visible) f.rock.position.copy(b.root.worldToLocal(P1.copy(H).addScaledVector(D, .22 * f.sc))); }
    if (f.core && f.dead) { f.lt = Math.max(0, (f.lt ?? 1) - (f.dt > 2.4 ? .02 : .002)); const k = f.lt * (.7 + .3 * Math.sin(f.dt * 23) * Math.sin(f.dt * 7)); f.core.material.color.setRGB(9 * k, 6 * k, 2.6 * k); f.glow.material.opacity = k * .7; f.beams?.forEach(b => b.visible = false); }
    const seg = c?.hit2 && t > (c.hit[1] + c.hit2[0]) / 2 ? c.seg2 : c?.seg; if (seg === 'H') { b.wp('chest', b.grip); b.wp('head', b.tip); b.tip.addScaledVector(F, .28 * f.sc).addScaledVector(UP, .12 * f.sc); b.mid.lerpVectors(b.grip, b.tip, .5); if (f.sg !== c) { f.sg = c; f.pa?.copy(b.grip); f.pb?.copy(b.tip); } } else if (seg === 'B') { b.wp('chest', b.grip); b.tip.copy(b.grip).addScaledVector(F, .62 * f.sc); b.mid.lerpVectors(b.grip, b.tip, .5); if (f.sg !== c) { f.sg = c; f.pa?.copy(b.grip); f.pb?.copy(b.tip); } } else if (seg === 'R') { b.wp('foreR', b.grip); b.wp('handR', b.tip); P1.subVectors(b.tip, b.grip).normalize(); b.tip.addScaledVector(P1, .34 * f.sc); b.mid.lerpVectors(b.grip, b.tip, .5); if (f.sg !== c) { f.sg = c; f.pa?.copy(b.grip); f.pb?.copy(b.tip); } } else if (seg === 'L') { b.grip.copy(E); b.tip.copy(H).addScaledVector(D, (f.shield ? .30 : f.def?.yosooi === 'hama' ? 1.12 /* 見た目の長い腕の先まで（docs/80） */ : .52) * f.sc); if (f.shield) { b.grip.copy(f.shield.position).add(P1.set(0, -.35, 0)); b.root.localToWorld(b.grip); b.tip.copy(f.shield.position).add(P1.set(0, .30, .10)); b.root.localToWorld(b.tip); } b.mid.lerpVectors(b.grip, b.tip, .45); if (f.sg !== c) { f.sg = c; f.pa?.copy(b.grip); f.pb?.copy(b.tip); } } else f.sg = null;
  }; f.hold = hold;
}
function spawn(ctx, d, o) {
  const { Actor, Body, R, rnd } = ctx, lv = ctx.level?.(d.site) ?? 1, sc = o.sc * (d.sc ?? 1) * (o.boss ? 1 : rnd(.97, 1.03));
  const f = new Actor({ x: d.x, z: d.z, sc, st: STF[o.kind], face: d.a ?? rnd(-3, 3), ph0: rnd(0, 6), br: o.br ?? 1.3, kind: o.kind, r: o.r * sc, h: o.h * sc, metal: o.metal });
  f.body = new Body(o.mesh ?? o.kind, R.scene, R, sc, o.boss ? 1 : rnd(.88, 1.1)); f.max = f.hp = Math.round(o.hp * lv * (o.boss ? .85 : 1)); f.pz = f.poise = o.pz * (o.boss ? 1 : 1 + (lv - 1) * .3); f.echo = Math.round(o.echo * lv ** 1.6); f.dmg = 1 + (lv - 1) * .7; f.cd = rnd(.4, 1.2); f.or = Math.random() < .5 ? 1 : -1; f.def = d; f.sc0 = o.sc; f.fl = {}; f.fln = 0; f.view = o.view ?? 15; f.tough = o.tough; f.lead = o.lead ?? .5; f.cn = '';
  if (d.y !== undefined) f.pos.y = d.y; if (d.path) f.path = d.path.map(p => [(d.site?.x ?? 0) + p[0], (d.site?.z ?? 0) + p[1]]);
  const st = ctx.steps?.(o.step ?? .7); f.onStep = function (s) { st?.call(f, s); if (o.quake) { const q = ctx.near(f, ctx.P); if (q < 16) ctx.shake(o.quake * (1 - q / 16)); } };
  f.clips = o.clips; const pl = f.play.bind(f); // 共通の「のけぞり・崩れ・死」の呼び出しを、この体の動きへ読み替える
  f.play = (c, b) => { if (c === 's_die' || c === 'b_die') return pl(f.clips.die, b); if (c === 'b_stag') { f.open = 1; return pl(f.clips.stag, b); } if (c === 's_hurt') { if (f.c?.open) return ctx.P.cn === 'crit' ? (f.open = 0, pl(f.clips.hurt, b)) : undefined; if (f.poise >= f.pz) { f.open = 1; f.comb = []; ctx.A.clang?.(.7); return pl(f.clips.stag, b); } if (f.tough || ++f.fln > 2) return; return pl(f.clips.hurt, b); } return pl(c, b); };
  return f;
}
const strap = (f, main, parts, len, k = 1) => { f.body.arm(main[0], main[1], k, len); for (const [g, m] of parts) { const c = new THREE.Mesh(g, m); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; f.body.weapon.add(c); } };

// ---------- 技の進行 ----------
const rndp = d => ((Math.abs(d.x * 7.3 + d.z * 3.1) % 1) * 2.9);
// 種類の本来の大きさに対する倍率。大きく置いた者は、間合い・踏み込み・叩きつけの届く所も同じだけ伸びる
const REL = f => { const k = f.boss ? 1 : f.sc / (f.sc0 ?? f.sc); return Math.abs(k - 1) < .08 ? 1 : k; };
const FACE = f => v().set(Math.sin(f.face), 0, Math.cos(f.face));
function run(f, dt, ctx) { // 技の間の向き直り・前進・出来事。戻り値は速度
  const { P, inW, clamp, wrap, angTo, near, A } = ctx, c = f.c, a = angTo(f, P), d = near(f, P); let vx = 0, vz = 0;
  if (c.track && f.t < c.track) f.turn(a, f.t > c.track - .3 ? f.tr * .6 : f.tr, dt); if (inW(f.t, c.track2)) f.turn(a, f.tr, dt);
  let s = f.mvs(dt) * REL(f); const hurtish = f.cn === f.clips.hurt; if (hurtish || c === MF.k_block) { const k = f.uk?.c === c ? f.uk.a : angTo(P, f); vx = Math.sin(k) * -s; vz = Math.cos(k) * -s; } else { s += okuriashi(f, P, c, angTo(f, P)); if (s > 0 && d < P.r + f.r + tomari(f, c, P)) s = 0; vx = Math.sin(f.face) * s; vz = Math.cos(f.face) * s; }
  if (c.jump) { const [t0, t1, h] = c.jump, y0 = f.arena?.y ?? gy(f.pos.x, f.pos.z, f.pos.y + 1); if (f.t >= t0 && f.t < t1) { if (!f.air) { f.air = 1; f.tb9 = c; f.jv = clamp((d - (c.yoru ?? 2.8)) / (t1 - t0), 0, 17); A.swing?.(2.4, .8); ctx.dust(f.pos, 12, 1.6); } const u = (f.t - t0) / (t1 - t0); f.pos.y = y0 + h * 4 * u * (1 - u); vx = Math.sin(f.face) * f.jv; vz = Math.cos(f.face) * f.jv; } else if (f.air && f.t >= t1) { f.air = 0; f.tb9 = null; f.pos.y = y0; } }
  const once = (k, t) => t !== undefined && f.t >= t && !f.fl[k] && (f.fl[k] = 1);
  if (once('b', c.boom?.[0])) { const [, fw, r, dm, ps] = c.boom, q = f.pos.clone().addScaledVector(FACE(f), fw * REL(f)); q.y = gy(q.x, q.z, f.pos.y + 1.2) + .1; const k = clamp(1.4 - d / 20, 0, 1); A.slam?.(k); ctx.shake(.75 * k); ctx.vib(30); ctx.dust(q, 30, 1.8); ctx.spark(q, 10); if (f.phase === 2) ctx.splash(q, 40, 2.2); ctx.ring(q, r * REL(f) * 1.3, 9, 0); pillars.forEach(p => { if (Math.hypot(p.x - q.x, p.z - q.z) < r + .6) p.o.stand = Math.min(p.o.stand, p.o.t - p.o.tell); }); if (!f.hitSet.has(P) && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < r * REL(f) && Math.abs(P.pos.y - q.y) < 2.5 * REL(f) && ctx.hurtMe(dm * f.dmg, ps ?? 62, q, 1)) f.hitSet.add(P); }
  if (once('r', c.ring?.[0])) { const [, mx, sp, dm] = c.ring; A.bell?.(.7); ctx.shake(.35); ctx.ring(f.pos.clone().setY(gy(f.pos.x, f.pos.z, f.pos.y + 1) + .1), mx, sp, dm * f.dmg); }
  if (c.bow && once('g', c.bow[1] - .42)) { hirameki(f, ctx.KZ); /* 矢尻の鋼が一度だけ日を返す（前の光は 1cm 未満の火の粉になり、見えていなかった） */ if (d < 30) A.tone?.(2300, 2280, .25, .03); }
  if (once('s', c.shoot?.[0])) shoot(f, c.shoot[1], ctx); if (once('c', c.cast?.[0])) cast(f, c.cast[1], c.cast[2], ctx); if (c.beam) beam(f, c, ctx);
  if (once('ih', c.inhale)) A.play?.('breath/in_hard', { p: f.body.wp('head', v()), dB: 5, r: (f.vo ?? 1) * (f.sc > 1.6 ? .7 : 1), ref: 5, max: 26, pri: 6 }); // 待つ版：息を吸う音で「まだ来ない」と分かる
  if (once('roar', c.roar)) { A.roar?.(); ctx.shake(.8); }
  if (c.sig && !f.fl.sg) { f.fl.sg = 1; f.sigK = ctx.T + c.sig; } if (c.koto9) for (let i = f.fl.k9 ?? 0; i < c.koto9.length && f.t >= c.koto9[i][0]; i = f.fl.k9 ?? 99) { f.fl.k9 = i + 1; c.koto9[i][1](f, ctx); if (f.c !== c) return [vx, vz]; } /* 種ごとの一つだけの技（kosei.js）の、技の中の出来事 */
  if (c.chain && f.t > c.chain && f.comb?.length) f.play(f.comb.shift());
  if (c.open) f.open = inW(f.t, c.open) ? 1 : 0; return [vx, vz];
}
const SHOOT = {}; // 主が持ち込む飛び道具（lords.js）
function shoot(f, kind, ctx) {
  const { P, clamp, near, A } = ctx; if (SHOOT[kind]) return SHOOT[kind](f, ctx);
  if (kind === 'rock') { const p = f.body.wp('handL', v()), to = P.pos.clone(), T = clamp(near(f, P) / 13, .75, 1.5); to.y = gy(to.x, to.z, to.y + 1); A.swing?.(2, .8); addProjectile({ k: 'rock', p, to, T, H: 1.6 + T * 1.6 }); addProjectile({ k: 'zone', kind: 'rock', p: to, r: 1.8, tell: T, dm: 30 * f.dmg, ps: 62 }); return; }
  const p = f.body.wp('handL', v()), d = Math.max(2, near(f, P)), sp = 27, T = d / sp, q8 = P.gl ? HIGH.ahead(P, T) : null, vy = ((q8?.y ?? P.pos.y + 1.15) - p.y) / T + 2.5 * T, ya = q8 ? Math.atan2(q8.x - p.x, q8.z - p.z) : f.face; A.swing?.(1.6, .45); const mu9 = kind === 'fan' ? { n: 0 } : null; /* 三本で一打：二本目は半分、三本目は四分の一。前は三本とも入ると命 156 のうち 69（docs/117 本土） */ for (const o of kind === 'fan' ? [-.24, 0, .24] : [0]) { const a = ya + o; addProjectile({ k: 'arrow', p, v: v().set(Math.sin(a) * sp, vy, Math.cos(a) * sp), dm: (kind === 'fan' ? 16 : 22) * f.dmg, ps: 26, mu9 }); }
}
function cast(f, kind, tell, ctx) {
  const { P, A, T } = ctx, fw = FACE(f), at = (o, w) => (o.wait = w, (f.q ??= []).push({ t: T + w, o }));
  if (kind === 'pool') { A.bell?.(.35); for (let i = 0; i < 3; i++) at({ k: 'zone', r: 1.55, tell, dm: 24 * f.dmg, ps: 46, lead: i === 1 ? .35 : 0 }, i * .48); }
  if (kind === 'wave') { A.bell?.(.35); addProjectile({ k: 'front', p: f.pos.clone().addScaledVector(fw, 1.0), dir: f.face, w: 2.1, len: 15, sp: 8, tell, dm: 22 * f.dmg, ps: 62, h: 1.35 }); }
  if (kind === 'spikes') { A.slam?.(.6); ctx.shake(.4); for (const o of f.phase === 2 ? [-.42, 0, .42] : [0]) { const a = f.face + o, n = 10; for (let i = 0; i < n; i++) { const r = 3.0 + i * 1.75, p = v().set(f.pos.x + Math.sin(a) * r, f.pos.y + .5, f.pos.z + Math.cos(a) * r); if (f.arena && (Math.abs(p.x - f.arena.x) > f.arena.w || Math.abs(p.z - f.arena.z) > f.arena.l)) break; const end = i === 4 || i === 8; addProjectile({ k: 'spike', p, r: 1.0 + i * .03, tell: tell + i * .10, dm: 28 * f.dmg, ps: 62, stand: end && pillars.length < 6 ? 16 : undefined }); } } }
  if (kind === 'judge') { A.bell?.(.9); P.mark = 0; for (let i = 0; i < 4; i++) at({ k: 'zone', kind: 'light', r: 1.9, tell, dm: 30 * f.dmg, ps: 62, lead: i % 2 ? .4 : 0 }, i * .62); }
  if (kind === 'tide') { const ar = f.arena ?? { x: f.pos.x, z: f.pos.z, w: 24, l: 24, y: f.pos.y }, n = f.hp < f.max * .3 ? 2 : 1; A.bell?.(1); ctx.shake(.6); f.tideT = T; for (let i = 0; i < n; i++) { const ax = Math.random() < .5, s = Math.random() < .5 ? 1 : -1, half = ax ? ar.l : ar.w, L = (ax ? ar.w : ar.l), dir = ax ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI, p = v().set(ar.x - (ax ? s * L : 0), ar.y, ar.z - (ax ? 0 : s * L)), dx = P.pos.x - p.x, dz = P.pos.z - p.z, ac = dx * Math.cos(dir) - dz * Math.sin(dir), g1 = ctx.clamp(ac + (Math.random() < .5 ? 1 : -1) * ctx.rnd(3.5, 6.5), -half + 2.5, half - 2.5), g2 = ctx.clamp(g1 + (g1 > 0 ? -1 : 1) * half * .9, -half + 2, half - 2); at({ k: 'front', at: p, dir, w: half, len: L * 2, sp: 7.5, tell, dm: 30 * f.dmg, ps: 62, h: 2.2, flat: ar.y, gaps: [[g1, 2.3], [g2, 2.0]] }, i * 2.2); } }
}
function queue(f, ctx) { if (f.q?.length && f.boss && kuzure9(f)) f.q.length = 0; /* 崩れたら、これから落ちる分も捨てる */ if (f.q?.length) f.q = f.q.filter(e => { if (ctx.T < e.t) return true; const o = e.o, P = ctx.P; o.p = o.at ?? P.pos.clone(); if (o.lead) { const s = Math.sin(P.face), c = Math.cos(P.face), w = P.vz * o.lead, u = P.vx * o.lead; o.p.x += s * w + c * u; o.p.z += c * w - s * u; } addProjectile(o); return false; }); }
// 灯の筋。照らされたら印がつく（痛みは無い）。遮蔽・塩柱・転がりで避けられる
const near2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** 縁の無い滲み。中ほどから外へ、なだらかに 0 へ（丸い板に見えない） */
let yw9; const YAWA = () => { if (yw9) return yw9; const n = 64, D = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.min(1, Math.hypot(i % n - 31.5, (i / n | 0) - 31.5) / 31.5), v = Math.round(255 * (.75 * Math.exp(-r * r * 22) + .25 * Math.exp(-r * r * 5)) * (1 - r * r) ** 2); D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = v; D[i * 4 + 3] = 255; } yw9 = new THREE.DataTexture(D, n, n); yw9.minFilter = yw9.magFilter = THREE.LinearFilter; yw9.needsUpdate = true; return yw9; };
const lamps = ctx => [0, 1].map(ib => { const L = 46, g = new THREE.PlaneGeometry(1, 1, 1, 1); const p = g.attributes.position; for (let i = 0; i < 4; i++) { const x = p.getX(i), y = p.getY(i) + .5; p.setXYZ(i, x * (.45 + y * 6.4), 0, y * L); } g.computeBoundingSphere(); const m = new THREE.Group(); m.mat = fxMat(BEAM, { c: { value: new THREE.Color(2.6, 1.75, .8) }, kb: { value: 0 } }); for (const r of [0, Math.PI / 2]) { const q = new THREE.Mesh(g, m.mat); q.rotation.z = r; q.frustumCulled = false; q.renderOrder = 9; m.add(q); } ctx.R.scene.add(m); beams.push(m); return m; });
function beam(f, c, ctx) {
  const { P, T, wrap } = ctx, [t0, t1, arc] = c.beam, on = f.t > t0 - .55 && f.t < t1 + .25, u = ctx.clamp((f.t - t0) / (t1 - t0), 0, 1), n = f.phase === 2 ? 2 : 1; f.beams ??= lamps(ctx);
  const o = f.body.wp('head', v()); o.y += .29 * f.sc; const live = f.t >= t0 && f.t <= t1;
  f.beams.forEach((m, i) => { m.visible = on && i < n; if (!m.visible) return; const a = f.face + (-arc + 2 * arc * u) * f.or + i * Math.PI; m.position.copy(o); m.rotation.set(0, a, 0, 'YXZ'); m.rotation.x = f.btl = (f.btl ?? .1) + (Math.atan2(o.y - (P.pos.y + 1), ctx.clamp(near2(o, P.pos), 7, 34)) - (f.btl ?? .1)) * .06; m.mat.uniforms.a.value = live ? 1 : f.t < t0 ? .22 * (1 - (t0 - f.t) / .55) : Math.max(0, 1 - (f.t - t1) / .25);
    if (live && !(P.mark > T + 7) && !P.dead) { const dx = P.pos.x - o.x, dz = P.pos.z - o.z, d = Math.hypot(dx, dz), w = .07 + P.r / Math.max(d, 1); if (d > 2.2 && d < 46 && Math.abs(wrap(Math.atan2(dx, dz) - a)) < w) { if (P.c?.inv && ctx.inW(P.t, P.c.inv)) return; const k = d * d; if (pillars.some(p => { const e = ((p.x - o.x) * dx + (p.z - o.z) * dz) / k; return e > 0 && e < 1 && Math.hypot(o.x + dx * e - p.x, o.z + dz * e - p.z) < p.r; })) return; if (ctx.W.ray && ctx.W.ray(o.clone(), P.pos.clone().setY(P.pos.y + 1.1), .05) < .95) return; P.mark = T + 9; ctx.A.bell?.(.5); ctx.vib(30); ctx.tip(''); } } });
}
// ---------- 共通の頭 ----------
function pick(f, L, ctx) {
  const { P, near, angTo, wrap, T } = ctx, g0 = (near(f, P) - f.r - P.r) / REL(f), n0 = L.reduce((m, q) => (!q.p || f.phase === q.p) && (!(q.ok ?? q.if) || (q.ok ?? q.if)(f, ctx)) ? Math.min(m, q.near) : m, 9), g = n0 < 9 ? Math.max(n0, g0) : g0, bh = Math.abs(wrap(angTo(f, P) - f.face)) > 2.0; if (f.sz?.first && f.grip_ === 'long' && ctx.S && !ctx.S.hatsu) { if (g > 2.4 || bh) return null; ctx.S.hatsu = 1; f.last = 'sp_wait'; f.rq = f.rfa = undefined; return ['sp_wait']; } /* 最初の相手の、最初の一振り：一番長く振りかぶる技で「見て、知る」を教える。一度だけ（保存に残る） */ let o = L.filter(o => g >= o.near && g <= o.far && (!o.p || f.phase === o.p) && (!o.ok || o.ok(f)) && (o.q === 'behind' ? bh : o.q === 'round' || o.q === 'hop' || !bh || f.bt > 3 || f.boss) && (o.q !== 'hop' || T - (f.hopT ?? -9) > 5) && (o.q !== 'beam' || T - (f.beamT ?? -99) > 24 && !(P.mark > T)) && (o.q !== 'marked' || P.mark > T) && (o.q !== 'tide' || T - (f.tideT ?? -99) > 20)); if (!o.length) return null;
  const nw = o.filter(x => x.c.join() !== f.last); if (nw.length && L.length > 2 && !(f.rush8 > T)) o = nw; // 同じ技は続けない。ただし、それしか出せない時は続ける（背に居座られて黙らない）
  const go8 = f.rush8 > T && o.some(x => x.rush), wt = x => (go8 && !x.rush ? 0 : x.w * (x.kk?.[f.kuse ?? 9] ?? 1)); /* 瓶へ踏み込む時は、踏み込みの技だけ */ let r = Math.random() * o.reduce((s, x) => s + wt(x), 0); for (const x of o) if ((r -= wt(x)) <= 0) { f.last = x.c.join(); f.rq = x.q; f.rfa = x.fa; if (x.q === 'hop') f.hopT = T; if (x.q === 'beam') f.beamT = T; return x.c; } return null;
}
const act = (f, c) => { f.comb = c.slice(1); f.play(c[0]); f.fln = 0; f.or = Math.random() < .5 ? 1 : -1; };
function gate(f, ctx, far = 64) { // 遠い敵は止める
  far = Math.max(far, f.far8 ?? 0);
  const { P } = ctx; if (f.hid && !f.under) f.hid = false; const d = ctx.near(f, P); if (d > far) { f.body.root.visible = false; return false; } f.body.root.visible = !f.under; f.body.mesh.castShadow = d < 34; return true;
}
function sense(f, ctx) {
  if (!f.aggro && ctx.P.cl) { f.ear = Math.max(0, (f.ear ?? 0) + (HIGH.hear(f, ctx) * 1.1 - .25) * (f.hdt ?? .016)); if (f.ear > 1) { f.ear = 0; f.aggro = 1; f.cd = Math.max(f.cd, .5); ctx.A.growl?.(1.2 / f.sc, .4); } } // 頭の上で、壁を掻く音がする
  const { P, W, near, angTo, wrap, T } = ctx, d = near(f, P); const lash = nawa(f, f.def?.site?.yose?.leash), H8 = Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z); if (!f.aggro && !P.dead && !(f.back && H8 > lash * .9) && yurusu(f, ctx)) { const s = Math.abs(wrap(angTo(f, P) - f.face)); if ((d < f.view * MURE.viewK(f, P) && s < 1.25 || d < MURE.nearR(f, ctx, 4.2) && Math.abs(P.pos.y - f.pos.y) < 2.4) && Math.abs(P.pos.y - f.pos.y) < (P.gl ? 24 : 9) && (!W.ray || W.ray(f.pos.clone().setY(f.pos.y + 1.5 * f.sc), P.pos.clone().setY(P.pos.y + 1.4), .1) > .97)) { f.aggro = 1; f.cd = Math.max(f.cd, .5); ctx.A.growl?.(1.2 / f.sc, .4); if (f.mu8?.type !== 'kane' || f.mu8.broke) for (const o of ctx.foes) if (!o.boss && !o.under && !o.def?.mimi /* 手もとに気を取られている者 */ && near(o, f) < (f.def?.wake ?? f.def?.site?.yose?.wake ?? 7)) o.aggro = 1; } }
  f.oi9 = f.aggro ? f.boss ? 0 : ou(f, f.hdt ?? .016, ctx, lash) : (f.oK9 = null, 0); // 縁でも、相手が目の前に居る間は戦い続ける（oikake.js）
}
function calm(f, dt, ctx) { // 戻る・見回る
  { const r = MURE.probe(f, dt, ctx); if (r) return r; }
  const { T } = ctx, go = (x, z, sp) => { const hx = x - f.pos.x, hz = z - f.pos.z, l = Math.hypot(hx, hz); if (l < .8) return null; f.turn(Math.atan2(hx, hz), 3.5, dt); return [hx / l * sp, hz / l * sp]; };
  if (f.back) { const r = go(f.home.x, f.home.z, 2.7 * Math.sqrt(f.sc)); if (r) return r; f.back = 0; f.hp = f.max; } if (f.path?.length) { const p = f.path[f.pi ??= 0], r = go(p[0], p[1], 1.1 * Math.sqrt(f.sc)); if (r) return r; f.pi = (f.pi + 1) % f.path.length; } f.face += Math.sin(T * .35 + f.ph0) * .12 * dt; return [0, 0];
}
// 背に居座られたら（1.4秒）、足を踏み替えて速く振り向く
/** 背を向けて歩き、OTOMO 秒のあいだ誰にも打たれていない人の、離れる速さ（それ以外は 0：追い方も踏み込みも、元のまま）。
 *  前は「間合い＋4m」の中で敵が歩きへ落ち、歩く人（1.9m/s）に永久に追いつかず、大勢がお供の列になった。いつも詰めると、歩く人への傷が 2〜3 倍になった（docs/119 §34・§35）。P.vx・P.vz は体から見た向きなので使わない */
const OTOMO = 12, senaka = (P, a) => !globalThis.TSUME9 /* r139 では切。r140 で測ってから入れる */ || !((P.aruT9 ?? 0) > OTOMO) || P.c || Math.cos(a - P.face) < .5 ? 0 : (P.sp ?? 0) * Math.cos(a - (P.ma ?? P.face));
/** 番の来た者は詰め、番を待つ者は遅れない */
export const tsumeru = (f, P, a, walk, run) => { const v = senaka(P, a); return v > walk * .6 ? Math.max(walk, Math.min(run, v + (f.cd <= .05 ? .9 : 0))) : walk; };
/** 振り始めてから当たるまで、歩く人の分の半分ほど、踏み込みを足す。1m/s まで（2.2 では、歩く人への傷が r138 の 1.3〜1.8 倍になった） */
export const okuriashi = (f, P, c, a) => f.boss || !c?.hit || !(c.hit[0] < 3) || f.t >= c.hit[0] ? 0 : Math.max(0, Math.min(1.0, senaka(P, a)));
function space(f, dt, ctx, o) { // 間合いの取り方。lo..hi に入ろうとし、入ったら回り込む
  const { P, near, angTo } = ctx, d = near(f, P) - f.r - P.r, a = angTo(f, P), K8 = REL(f), rush = f.rush8 > ctx.T; if (rush) o = { ...o, hi: o.hi * .8, dash: 0 }; if (K8 !== 1) o = { ...o, lo: o.lo * K8, hi: o.hi * K8, walk: o.walk * Math.sqrt(K8), run: o.run * Math.sqrt(K8) }; f.bt = Math.abs(ctx.wrap(a - f.face)) > .9 ? (f.bt ?? 0) + dt : 0; f.turn(a, f.tr * (f.bt > 1.4 ? 2.2 : 1), dt); const go = d > o.hi ? 1 : d < o.lo ? -(o.bk ?? .6) : 0, s = d > o.hi + (o.dash ?? 4) ? o.run : f.boss || go < 1 ? o.walk : tsumeru(f, P, a, o.walk, o.run), si = intoView(f, ctx) ?? (rush ? 0 : d < o.hi + 3 ? o.side * f.or : 0); return [Math.sin(a) * go * s + Math.cos(a) * si, Math.cos(a) * go * s - Math.sin(a) * si];
}
const KAWASU = [.8, -.8, 1.4, -1.4], fuka9 = (f, W, x, z, l, r) => f.pos.y - W.ground(f.pos.x + x / l * r, f.pos.z + z / l * r, f.pos.y + .3), gake9 = (f, ctx, x, z, l) => { const d = fuka9(f, ctx.W, x, z, l, .6), e = fuka9(f, ctx.W, x, z, l, 2.2); return d > 8.5 || (d > 3 || e > 3.4) && f.pos.y - ctx.P.pos.y < 1.5; };
function finish(f, dt, ctx, vx, vz) {
  const { near, T } = ctx; for (const o of ctx.foes) if (o !== f && !o.dead && !o.under) { const q = near(f, o), m = f.r + o.r + .2; if (q < m && q > .01) { vx += (f.pos.x - o.pos.x) / q * 1.4; vz += (f.pos.z - o.pos.z) / q * 1.4; } }
  // 自分からは深みへ踏み込まない。技の勢いと、押されたときは入る（誘って落とせる）
  if (!f.c && f.kind !== 'diver' && Math.hypot(vx, vz) > .05) { const l = Math.hypot(vx, vz), n = depthAt(ctx, f.pos.x + vx / l * (.6 + f.r), f.pos.z + vz / l * (.6 + f.r), f.pos.y + 1); if (n > (f.water?.fumu ?? .6) && n > (f.depth ?? 0)) vx = vz = 0; }
  // 縁の上で待つ者は、仲間に押されても踏み外さない。間合いを取って下がる足も、崖の縁で止まる
  if (f.cn !== f.clips?.hurt && f.cn !== 's_wall' && f.aggro && f.hi?.role !== 'round' && f.hi?.role !== 'down' && !(f.air && f.alt) /* 羽で浮いている者に、縁は無い */ && (ctx.P.pos.x - f.pos.x) * vx + (ctx.P.pos.z - f.pos.z) * vz < .3 * ctx.near(f, ctx.P) * Math.hypot(vx, vz) && HIGH.brink(ctx.W, f, vx, vz, 1.5)) vx = vz = 0;
  // 追う足も、崖は越えない：8.5m より深い縁はいつでも、3m より深い縁と、立っていられない急な坂（2.2m 先で 3.4m 下）は、相手が下に居ない限り。縁に沿って回り、道が無ければ止まる（技の勢いと、押された時は落ちる）
  if (f.aggro && !f.c && !f.air && f.hi?.role !== 'round') { const l = Math.hypot(vx, vz); if (l > .3 && gake9(f, ctx, vx, vz, l)) { let ok = 0; for (const q of KAWASU) { const a = q * (f.or || 1), x = vx * Math.cos(a) + vz * Math.sin(a), z = vz * Math.cos(a) - vx * Math.sin(a); if (!gake9(f, ctx, x, z, l)) { vx = x; vz = z; ok = 1; break; } } if (!ok) vx = vz = 0; } }
  if (f.hi?.role === 'edge') { const l = Math.hypot(vx, vz); if (l > .02 && f.pos.y - gy(f.pos.x + vx / l * .32, f.pos.z + vz / l * .32, f.pos.y) > 1) vx = vz = 0; }
  [vx, vz] = bodyForces(f, dt, ctx, vx, vz); if (f.dead) return; f.go(dt, vx, vz); if (f.arena) { const a = f.arena; f.pos.x = ctx.clamp(f.pos.x, a.x - a.w + f.r, a.x + a.w - f.r); f.pos.z = ctx.clamp(f.pos.z, a.z - a.l + f.r, a.z + a.l - f.r); }
  f.anim(dt, thrash(f, T)); ctx.atkFoe(f, f.c); if (f.trail && !ctx.inW(f.t, f.c?.hit) && !ctx.inW(f.t, f.c?.hit2)) f.trail.push(false, f.body.mid, f.body.tip); queue(f, ctx); if (T - (f.pzT ?? 0) > 4) f.poise = f.pz; if (f.guard !== undefined && T - (f.gT ?? 0) > 3) f.guard = Math.min(f.gmax, f.guard + 30 * dt); if (f.open && !f.c?.open) f.open = 0; if (f.wake) { f.wake = 0; if (f.c?.open) f.t = f.c.len - .7; }
}
function brain(f, dt, ctx, o) {
  if ((f.aggro || f.kieK || f.tunaK) && koseiStep(f, dt, ctx)) return;
  if (!gate(f, ctx)) { if (f.aggro && !f.boss) { f.aggro = 0; f.back = 1; f.oK9 = null; } return; } f.hdt = dt; sense(f, ctx); const { P, wrap, angTo, rnd } = ctx; let r;
  if (!f.boss && f.sc < 1.6 && f.kind !== 'diver' && !(f.air && f.alt) /* 羽の者の高さは、段の差ではない。真上まで寄って止まっていた */ && (r = HIGH.high(f, dt, ctx))) return finish(f, dt, ctx, ...r);
  if (f.c) r = run(f, dt, ctx); else if (!f.aggro) r = calm(f, dt, ctx); else if (f.oi9 === 2) r = sagasu(f, dt, ctx, o.run); else { f.cd -= dt * (ctx.seme?.(f) ?? 1); r = null; const n9 = f.chief ? tsugi(f, ctx) : null; if (n9) { f.play(n9); f.fln = 0; r = [0, 0]; } if (!r && f.cd <= 0 && !P.dead && !f.fleeing && HIGH.busy(ctx, f) < Math.min(uteru(f, ctx), MURE.limit(f, f.def?.site?.yose?.atk ?? ctx.nin?.(f.def?.site) ?? 2))) { const c = pick(f, COMBOS[f.kind], ctx); if (c && (f.rq === 'behind' || f.rq === 'round' || f.rq === 'hop' || Math.abs(wrap(angTo(f, P) - f.face)) < (f.bt > 3 ? 2.6 : f.rfa ?? o.face ?? .55)) && (!o.sight || sight(f, ctx))) { act(f, c); if (f.chief) tsugiKime(f, c, COMBOS[f.kind], n => !!MF[n]?.hit); f.cd = rnd(...o.cd); r = [0, 0]; } } r ??= jinV(f, dt, ctx) ?? ikiV(f, dt, ctx, space(f, dt, ctx, o)); }
  finish(f, dt, ctx, ...r);
}
const sight = (f, ctx) => !ctx.W.ray || ctx.near(f, ctx.P) < 4 || ctx.W.ray(f.pos.clone().setY(f.pos.y + 1.4 * f.sc), ctx.P.pos.clone().setY(ctx.P.pos.y + 1.2), .08) > .96;

// ---------- 種類 ----------
const TQ9 = new THREE.Quaternion(), UP9 = new THREE.Vector3(0, 1, 0);
export const FOES = {
  knight: { mesh8: 'soldier',
    make(ctx, d) {
      const f = spawn(ctx, d, { kind: 'knight', mesh: 'soldier', sc: 1.06, r: .40, h: 1.95, hp: 130, pz: 60, echo: 120, metal: 1, tough: 1, step: .95, clips: { hurt: 'k_hurt', stag: 'k_broken', die: 'k_die' } }); f.tr = 4.6; strap(f, [G.wedgeknife, MT.prop], [], 1.13); f.shield = child(f.body, G.board, MT.prop, 1.0); f.guard = f.gmax = 70; rig(f, ctx); kiseru6(f, 'knight', d);
      // 盾：正面で受ける間は刃が通らない。重い一撃か、軽い連撃5回で割れて致命を取れる
      f.onHit = h => { const c = f.c, up = !f.dead && f.aggro && (!c || c === MF.k_block) && Math.abs(ctx.wrap(ctx.angTo(f, ctx.P) - f.face)) < 1.1; if (!up) return h; f.gT = ctx.T; f.guard -= h.ps * (h.hv ? 1.15 : 1); if (f.guard <= 0) { f.guard = f.gmax; f.open = 1; f.comb = []; f.play('k_broken'); ctx.A.clang?.(1.2); ctx.spark(h.at ?? f.pos, 26); return { ...h, dm: h.dm * .4, ps: 0, blocked: 1, broke: 1 }; } f.play('k_block'); f.cd = Math.min(f.cd, .35); ctx.A.clang?.(.8); ctx.spark(h.at ?? f.pos, 12); return { ...h, dm: h.dm * .08, ps: 0, blocked: 1 }; }; return f;
    }, ai: (f, dt, ctx) => brain(f, dt, ctx, { lo: 1.3, hi: 2.3, walk: 1.35, run: 3.9, dash: 1.2, side: .65, cd: [.9, 1.9] })
  },
  archer: { mesh8: 'soldier',
    make(ctx, d) { const f = spawn(ctx, d, { kind: 'archer', mesh: 'soldier', sc: 1.0, r: .34, h: 1.85, hp: 58, pz: 20, echo: 62, view: 30, clips: { hurt: 'a_hurt', stag: 'a_stag', die: 'a_die' } }); f.tr = 5.5; strap(f, [G.shaft, MT.prop], [], .80); f.bow = child(f.body, G.bow, MT.prop, 1.0); f.str = [0, 1].map(() => { const m = new THREE.Mesh(STR(), MT.string); f.bow.add(m); return m; }); rig(f, ctx); kiseru6(f, 'archer', d); return f; },
    ai: (f, dt, ctx) => brain(f, dt, ctx, { lo: 7, hi: 17, bk: .8, walk: 1.6, run: 3.2, side: .5, cd: [1.1, 2.3], sight: 1 })
  },
  monk: {
    make(ctx, d) { const f = spawn(ctx, d, { kind: 'monk', sc: 1.16, r: .36, h: 2.05, hp: 96, pz: 34, echo: 130, view: 20, br: .9, step: .4, clips: { hurt: 'm_hurt', stag: 'm_stag', die: 'm_die' } }); f.tr = 3.8; strap(f, [G.staff, MT.prop], [], 1.25); rig(f, ctx); return f; },
    ai: (f, dt, ctx) => { brain(f, dt, ctx, { lo: 5.5, hi: 11, bk: .75, walk: 1.15, run: 2.0, side: .35, face: .9, cd: [1.1, 2.1], sight: 1 }); if (f.aggro && f.body.root.visible && !f.dead && ctx.T - (f.tk ?? 0) > 2.4) { f.tk = ctx.T; if (ctx.near(f, ctx.P) < 22) ctx.A.tone?.(1480, 1460, .5, .015); } }
  },
  diver: {
    make(ctx, d) { const f = spawn(ctx, d, { kind: 'diver', sc: 1.05, r: .42, h: 1.35, hp: 84, pz: 30, echo: 78, br: 2.0, clips: { hurt: 'd_hurt', stag: 'd_stag', die: 'd_die' } }); f.tr = 5.2; strap(f, [G.hook, MT.prop], [], .50, 1.15); f.clawL = child(f.body, G.hook, MT.prop, 1.15); f.water = { ...WATER, slow: 9, flee: 99, drown: 99 }; f.under = f.hid = 1; f.near0 = 0; f.n = 0; rig(f, ctx); return f; },
    ai(f, dt, ctx) {
      const { P, T, near, angTo, rnd } = ctx, d = near(f, P);
      if (f.under) { // 泡と波紋だけが見える。近づくほど濃くなり、0.7秒続いてから湧く
        f.body.root.visible = false; if (d > 40 || P.dead) return; const w = d < 3.6 ? 1 : d < 14 ? .35 : .08; if (Math.random() < dt * 26 * w) { const a = rnd(0, 6.28), r = rnd(0, .55), p = v().set(f.pos.x + Math.sin(a) * r, Math.max(gy(f.pos.x, f.pos.z, f.pos.y + 1), Math.min(ctx.W.tide, f.pos.y + 1.2)) + .05, f.pos.z + Math.cos(a) * r); ctx.FX.add(p, { x: 0, y: rnd(.5, 1.5), z: 0 }, [.30, .30, .26, .7], rnd(.05, .13), .5, -3); } if (T - (f.rp ?? 0) > (w === 1 ? .28 : 1.1) && w > .1) { f.rp = T; ctx.ring(f.pos, w === 1 ? 1.5 : .9, 1.6, 0); if (w === 1) ctx.A.step?.(1, .35); }
        f.near0 = d < 3.6 ? f.near0 + dt : 0; let vx = 0, vz = 0; if (T > (f.ut ?? 0) && d < 14 && d > 2.0) { const a = angTo(f, P); vx = Math.sin(a) * 2.5; vz = Math.cos(a) * 2.5; } else if (d >= 14) { const x = f.home.x - f.pos.x, z = f.home.z - f.pos.z, l = Math.hypot(x, z); if (l > 1) { vx = x / l * 2; vz = z / l * 2; } } /* 相手を見失ったら、持ち場の水へ戻る */ if (Math.hypot(f.pos.x + vx * .3 - f.home.x, f.pos.z + vz * .3 - f.home.z) > Math.max(22, Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z))) vx = vz = 0; f.go(dt, vx, vz); if (f.near0 > .7 && T > (f.ut ?? 0) + .4) { f.under = f.hid = 0; f.aggro = 1; f.n = 0; f.face = angTo(f, P); f.buf.set(f.st); f.play('d_rise'); ctx.splash(f.pos, 26, 1.6); ctx.A.growl?.(1.5, .5); } return;
      }
      if (f.c === MF.d_rise && f.t > .60 && !f.fl.sp) { f.fl.sp = 1; ctx.splash(f.pos, 34, 2.0); ctx.dust(f.pos, 10, .8); } if (f.c?.dive && f.t > f.c.dive) { f.under = f.hid = 1; f.ut = T + rnd(1.6, 3.0); f.near0 = 0; f.c = null; f.cn = ''; f.buf.set(f.st); f.hp = Math.min(f.max, f.hp + f.max * .04); if (ctx.lock === f) ctx.unlock?.(); return; }
      if (!f.c && f.aggro && f.n >= 3) { f.play('d_dive'); ctx.splash(f.pos, 18, 1.2); f.n = 0; } const c0 = f.c; brain(f, dt, ctx, { lo: 1.0, hi: 2.6, walk: 2.0, run: 4.4, side: 1.0, cd: [.5, 1.2] }); if (f.c !== c0 && f.c?.hit) f.n++;
    }
  },
  giant: {
    make(ctx, d) { const f = spawn(ctx, d, { kind: 'giant', sc: 2.35, r: .42, h: 1.95, hp: 430, pz: 120, echo: 430, view: 22, br: .8, tough: 1, step: 1.5, quake: .22, clips: { hurt: 'g_hurt', stag: 'g_stag', die: 'g_die' } }); f.tr = 2.0; strap(f, [G.log, MT.prop], [], 1.35, 1.1); f.rock = child(f.body, G.rock, MT.prop, .80); f.rock.visible = false; f.trail = new ctx.Trail(ctx.R.scene, [.5, .48, .42]); rig(f, ctx); return f; },
    ai: (f, dt, ctx) => brain(f, dt, ctx, { lo: .4, hi: 1.8, walk: 2.1, run: 4.0, dash: 1.8, side: .3, cd: [.9, 1.8] })
  },
  icehusk: { // どの氷に息の穴があるか。息のある者は口もとに白い息が出る。正面（穴の側）は薄く、先に割れば崩れた所を取れる。他の面は通らず、起こすだけ
    make(ctx, d) {
      const f = spawn(ctx, d, { kind: 'icehusk', sc: 1.04, r: .38, h: 1.9, hp: 108, pz: 44, echo: 92, tough: 1, br: .7, step: .9, clips: { hurt: 'ih_hurt', stag: 'ih_stag', die: 'ih_die' } }); f.tr = 2.8; strap(f, [G.none, MT.string], [], .2); const on = (bone, g) => { const m = new THREE.Mesh(g, MT.ice); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; f.body.b[bone].add(m); return m; };
      f.back_ = on('chest', G.icechest); f.arm_ = on('foreR', G.icearm); f.ice = child(f.body, G.iceblock, MT.koori ??= Object.assign(MT.ice.clone(), { opacity: .58 }), 1); f.frozen = 1; f.shell = 46; f.near0 = 0; f.puff = rndp(d); f.view = 0; f.face0 = f.face; rig(f, ctx);
      f.thaw = quiet => { if (!f.frozen) return; f.frozen = 0; f.view = 15; f.ice.visible = false; shatter(ctx, f.pos, .45, 16, MT.ice, 3.2); ctx.A.clang?.(.8); if (quiet) return; let b = null, bd = 7; for (const o of ctx.foes) if (o !== f && o.kind === 'icehusk' && o.frozen && !o.dead && !o.call) { const q = ctx.near(o, f); if (q < bd) { bd = q; b = o; } } if (b) b.call = ctx.T + 2.4; }; // 前の人が動くと、次の人が動く
      const pl = f.play; f.play = (c, b) => { const r = pl(c, b); if (f.frozen && f.cn && f.cn !== 'ih_burst') f.thaw(1); if (f.cn === 'ih_stag' && f.arm_.visible) { f.arm_.visible = f.back_.visible = false; f.light = 1; f.dmg *= .65; f.mass = 1; f.tough = 0; shatter(ctx, f.body.wp('handR', v()), .15, 7, MT.ice); } return r; };
      f.onHit = h => { if (!f.frozen || f.dead) return h; const at = h.at ?? ctx.P.pos, fr = Math.abs(ctx.wrap(Math.atan2(at.x - f.pos.x, at.z - f.pos.z) - f.face)) < .62 && Math.abs(ctx.wrap(ctx.angTo(f, ctx.P) - f.face)) < .9; ctx.A.clang?.(.5); if (fr) { f.shell -= h.dm * (ctx.W.tideTo > 1 ? 2 : 1) * (h.hv ? 1.6 : 1); if (f.shell <= 0) { f.thaw(0); f.aggro = 1; f.open = 1; f.comb = []; f.play('ih_stag'); return { ...h, dm: h.dm * 1.3, ps: 0 }; } if (f.cn !== 'ih_burst' && !f.call) f.call = ctx.T + .5; ctx.spark(at, 5); return { ...h, dm: h.dm * .5, ps: 0 }; } if (f.cn !== 'ih_burst') f.call = ctx.T; return { ...h, dm: h.dm * .1, ps: 0, blocked: 1 }; };
      return f;
    },
    ai(f, dt, ctx) {
      const { P, T, near } = ctx, d = near(f, P);
      if (f.frozen && !f.c) { if (!gate(f, ctx)) return; f.aggro = 0; f.buf.set(FROZEN); const r = (ctx.W.tideTo > 1 ? 4.2 : 2.7); f.near0 = d < r && !P.dead ? f.near0 + dt : Math.max(0, f.near0 - dt); f.puff -= dt * (d < 5.5 ? 2.2 : 1);
        if (f.puff <= 0 && d < 30) { f.puff = 2.9; const h = f.body.wp('head', v()), F = FACE(f); h.addScaledVector(F, .36 * f.sc); h.y -= .02; for (let i = 0; i < 5; i++) ctx.FX.add(h, { x: F.x * ctx.rnd(.15, .5), y: ctx.rnd(.05, .22), z: F.z * ctx.rnd(.15, .5) }, [.55, .60, .64, .16], ctx.rnd(.05, .12), ctx.rnd(.8, 1.5), -.04, 1, .5); if (d < 5.5) ctx.A.step?.(1, .25); }
        f.anim(dt, t => { t.set(FROZEN); if (f.near0 > .1) t[4] += Math.sin(T * 47) * .012; }); if (f.near0 > .45 || f.call && T >= f.call || ctx.waterDepth(f.pos) > .6) { f.aggro = 1; f.call = 0; f.comb = []; f.play('ih_burst'); ctx.A.growl?.(.8, .35); } return; }
      if (f.c?.burst && f.frozen && f.t >= f.c.boom[0] - .02) f.thaw(0);
      brain(f, dt, ctx, f.light ? { lo: .5, hi: 1.5, walk: 2.1, run: 3.7, side: .5, cd: [.4, 1.0] } : { lo: .4, hi: 1.4, walk: 1.35, run: 2.3, side: .15, cd: [.7, 1.5] });
    }
  },
  saltstatue: { // 影の落ちる向きが違う像はどれか。見ていない間に一歩だけ寄る。先に叩けば鈍い音がして、中の骨が起きる前に割れる
    make(ctx, d) {
      const f = spawn(ctx, d, { kind: 'saltstatue', sc: 1.08, r: .38, h: 1.95, hp: 96, pz: 48, echo: 90, tough: 1, br: .15, step: .9, clips: { hurt: 'sa_hurt', stag: 'sa_stag', die: 'sa_die' } }); f.tr = 2.4; f.view = 0; strap(f, [G.none, MT.string], [], .2); f.still = 1; f.unseen = 0; f.nxt = ctx.T + 4; rig(f, ctx);
      // 影：本物は落とさず、日の向きから 62度 ずれた影を地面に敷く。これだけが見分ける手がかり（動けば本物の影に戻る）
      const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), m = f.shade = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { a: { value: .62 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float a; void main(){ float y=1.-u.y, x=(u.x-.5)*2.; float w=mix(.34,.62,smoothstep(.0,.35,y))*mix(1.,.55,smoothstep(.62,.80,y))*(1.+.12*sin(y*31.)); float e=mix(.05,.26,y); float k=smoothstep(w+e,w-e,abs(x))*smoothstep(1.,.90-.1*y,y)*smoothstep(0.,.03,y); gl_FragColor=vec4(.012,.012,.016,k*a); }' })); m.renderOrder = 1; ctx.R.scene.add(m); f.dispose = () => { ctx.R.scene.remove(m); g.dispose(); m.material.dispose(); };
      f.wakeUp = () => { if (!f.still) return; f.still = 0; f.aggro = 1; f.view = 14; f.shade.visible = false; f.body.mesh.castShadow = true; ctx.dust(f.pos, 18, 1.2); if (ctx.W.tideTo > 1) { f.hp *= .7; f.body.root.scale.multiplyScalar(.92); } };
      const pl = f.play; f.play = (c, b) => { const r = pl(c, b); if (f.still && f.cn) f.wakeUp(); return r; };
      f.onHit = h => { if (f.dead) return h; ctx.dust(h.at ?? f.pos, 8, .5); ctx.A.step?.(1, .7); if (f.still) { f.wakeUp(); f.cd = 1.1; return { ...h, dm: h.dm * 1.8, ps: h.ps * 1.5 }; } return h; }; return f;
    },
    ai(f, dt, ctx) {
      const { P, T, near, angTo, wrap } = ctx, d = near(f, P);
      if (f.still) {
        if (!gate(f, ctx)) { f.shade.visible = false; return; } f.aggro = 0; f.buf.set(FLIGHT); f.body.mesh.castShadow = false; const s = ctx.R.sun, dx = s ? s.target.position.x - s.position.x : 1, dz = s ? s.target.position.z - s.position.z : 0, dy = s ? Math.max(.2, (s.position.y - s.target.position.y) / Math.max(.1, Math.hypot(dx, dz))) : 1; f.shade.visible = true; f.shade.position.copy(f.pos); f.shade.position.y += .03; f.shade.rotation.y = Math.atan2(dx, dz) + 1.08; f.shade.scale.set(1.1, 1, Math.min(5, f.h / dy));
        const q = f.body.wp('chest', v()), seen = ctx.R.cam ? (q.project(ctx.R.cam), q.z < 1 && Math.abs(q.x) < 1.08 && Math.abs(q.y) < 1.1) : true; f.unseen = seen ? 0 : f.unseen + dt;
        if (f.unseen > .5 && T > f.nxt && d < 18 && d > 2.0 && !P.dead) { const a = angTo(f, P), x = f.pos.x + Math.sin(a) * .8, z = f.pos.z + Math.cos(a) * .8; if (Math.hypot(x - f.home.x, z - f.home.z) < 7 && Math.abs(gy(x, z, f.pos.y + 1) - f.pos.y) < .5) { f.pos.x = x; f.pos.z = z; f.pos.y = gy(x, z, f.pos.y + 1); f.face += Math.max(-.7, Math.min(.7, wrap(a - f.face))); ctx.A.step?.(1, .5); } f.nxt = T + 3.2; }
        f.anim(0, t => t.set(FLIGHT)); if (d < 2.1 && !P.dead) f.near0 = (f.near0 ?? 0) + dt; else f.near0 = 0; if (f.near0 > .25) { f.comb = []; f.play('sa_grab'); ctx.A.growl?.(.6, .3); } return;
      }
      brain(f, dt, ctx, { lo: .4, hi: 1.5, walk: 1.2, run: 2.0, side: .1, cd: [.8, 1.7] });
    }
  },
  nagare: { // 荷は背と脇から叩けば落ちる。落とすと拾いにしゃがむ。満ちると荷が浮きになるので、荷を落とせば沈む
    make(ctx, d) {
      const f = spawn(ctx, d, { kind: 'nagare', sc: .98, r: .36, h: 1.75, hp: 62, pz: 26, echo: 46, br: 1.2, step: .8, clips: { hurt: 'ng_hurt', stag: 'ng_stag', die: 'ng_die' } }); f.tr = 3.2; f.view = 11; strap(f, [G.none, MT.string], [], .2); const m = f.load = new THREE.Mesh(G.load, MT.prop); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; f.body.b.chest.add(m); const FL = { slow: .35, k: .62, flee: 99, drown: 99 }; f.water = FL; f.ld = 34; rig(f, ctx);
      f.lose = quiet => { if (f.lost) return; f.lost = 1; f.water = WATER; f.mass = .9; f.rise = 0; const p = v(), q = new Q4(); m.updateWorldMatrix(true, false); m.getWorldPosition(p); m.getWorldQuaternion(q); f.body.b.chest.remove(m); ctx.R.scene.add(m); m.scale.setScalar(f.sc); m.position.copy(p); m.quaternion.copy(q); f.fall = { v: v(-Math.sin(f.face) * 1.2, .6, -Math.cos(f.face) * 1.2), t: 0 }; if (!quiet) { f.comb = []; f.play('ng_drop'); ctx.A.clang?.(.5); } };
      f.take = () => { f.lost = 0; f.ld = 34; f.water = FL; f.mass = 1.6; f.fall = null; ctx.R.scene.remove(m); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1); f.body.b.chest.add(m); }; f.dispose = () => ctx.R.scene.remove(m);
      f.after = () => { const w = f.fall; if (!w || w.rest) return; const h = f.hdt; w.t += h; w.v.y -= 9.8 * h; m.position.addScaledVector(w.v, h); m.rotateX(-1.6 * h * Math.max(0, 1 - w.t * 1.4)); const y = gy(m.position.x, m.position.z, m.position.y) + .34 * f.sc; if (m.position.y < y) { m.position.y = y; w.rest = 1; ctx.dust(m.position, 14, .9); ctx.A.slam?.(.25); ctx.shake(.12); } };
      f.onHit = h => { if (f.dead || f.lost) return h; const a = Math.abs(ctx.wrap(ctx.angTo(f, ctx.P) - f.face)); if (a < 1.05) return h; f.ld -= h.dm * (h.hv ? 1.5 : 1); ctx.dust(h.at ?? f.pos, 8, .6); if (f.ld <= 0) { f.lose(); return { ...h, dm: h.dm * .5, ps: 0 }; } return { ...h, dm: h.dm * .3, ps: h.ps * .5 }; }; return f;
    },
    ai(f, dt, ctx) {
      const dp = f.lost ? 0 : Math.max(0, ctx.waterDepth(f.pos) - 1.15); f.rise = dp > 0 ? dp + .05 * Math.sin(ctx.T * 1.7 + f.ph0) : 0;
      if (f.c?.pick && f.t >= f.c.pick && f.lost && !f.dead) f.take();
      if (f.lost && !f.c && !f.fleeing && f.fall?.rest && ctx.T > (f.pk ?? 0)) { if (!gate(f, ctx)) return; const q = f.load.position, dx = q.x - f.pos.x, dz = q.z - f.pos.z, l = Math.hypot(dx, dz); if (l > 14 || l > .75 && tomaru(f, 'ni', l, ctx.T)) { f.pk = ctx.T + 9; } else { let go = [0, 0]; f.turn(Math.atan2(dx, dz), 5, dt); if (l < .75) { f.comb = []; f.play('ng_pick'); f.pk = ctx.T + 7; } else go = [dx / l * 3.0, dz / l * 3.0]; return finish(f, dt, ctx, ...go); } }
      brain(f, dt, ctx, f.lost ? { lo: .3, hi: 1.5, walk: 2.0, run: 3.4, side: .4, cd: [.6, 1.4] } : { lo: .4, hi: 1.7, walk: 1.3, run: 2.1, side: .12, cd: [.9, 1.9] });
    }
  },
  laundress: { // 濡れているうちは遠くまで届く。水から出して乾くまで待てば短く、一度で折れる
    make(ctx, d) {
      const f = spawn(ctx, d, { kind: 'laundress', sc: 1.0, r: .33, h: 1.75, hp: 70, pz: 28, echo: 66, br: 1.2, step: .8, clips: { hurt: 'lw_hurt', stag: 'lw_stag', die: 'lw_die' } }); f.tr = 3.8; f.sit = 1; f.wetT = ctx.T + 9; f.len = 3.0; f.dryHp = 30; strap(f, [G.none, MT.string], [], 1.6); rig(f, ctx); f.cloth = cloth(ctx, f); f.dispose = () => f.cloth.dispose(); f.after = () => f.cloth.step();
      f.tear = () => { if (f.torn) return; f.torn = 1; f.len = .45; ctx.A.clang?.(.3); }; f.onHit = h => { if (f.sit) { f.sit = 0; f.aggro = 1; } if (!f.dead && !f.torn && f.len < 2.0 && (f.dryHp -= h.dm * (h.hv ? 2 : 1)) <= 0) { f.tear(); f.open = 1; f.comb = []; f.play('lw_stag'); return { ...h, ps: 0 }; } return h; }; return f;
    },
    ai(f, dt, ctx) {
      const { P, T, near, wrap, angTo } = ctx, d = near(f, P); if (ctx.waterDepth(f.pos) > -.06) f.wetT = Math.max(f.wetT, T + 9); if (!f.torn) { const L = f.wetT > T ? 3.0 : 1.35; f.len += Math.max(-dt * .5, Math.min(dt * 1.5, L - f.len)); } f.body.wlen = f.len; if (f.wetT > T && Math.random() < dt * 9) { const q = f.cloth.low(); ctx.FX.add(q, { x: 0, y: -.4, z: 0 }, [.34, .37, .38, .6], .018, .5, 6); }
      if (f.sit) { if (!gate(f, ctx)) return; const s = Math.abs(wrap(angTo(f, P) - f.face)); f.near0 = !P.dead && (d < 3.2 || d < 9 && s < 1.0) ? (f.near0 ?? 0) + dt : 0; f.buf.set(WASH); const [vx, vz] = bodyForces(f, dt, ctx, 0, 0); if (f.dead) return; f.go(dt, vx, vz); const k = (T * .62 + f.ph0) % 1, a = Math.sin(k * 6.283); f.anim(dt, t => { t.set(WASH); t[5] += .10 * a; t[8] += .10 * Math.max(0, a); t[14] += .10 * Math.max(0, a); t[9] -= .10 * a; t[15] -= .10 * a; }); if (k < (f.k0 ?? 0) && d < 24) { ctx.A.step?.(1, .5); if (ctx.waterDepth(f.pos) > -.2) ctx.splash(f.body.wp('handR', v()), 4, .5); } f.k0 = k; if (f.near0 > .35 || f.aggro || f.fleeing) { f.sit = 0; f.aggro = 1; f.cd = .7; } return; }
      brain(f, dt, ctx, f.torn ? { lo: .3, hi: 1.1, walk: 2.3, run: 4.0, side: .7, cd: [.5, 1.1] } : f.len > 2.4 ? { lo: 1.6, hi: 3.1, bk: .8, walk: 1.9, run: 3.2, side: .7, cd: [.8, 1.7] } : { lo: .5, hi: 1.6, bk: .9, walk: 1.9, run: 3.2, side: .7, cd: [1.0, 2.0] });
    }
  },
  boss_salt: {
    make(ctx, d) {
      const f = spawn(ctx, d, { kind: 'boss_salt', sc: 2.2, r: .42, h: 2.2, hp: 2100, pz: 150, echo: 4200, boss: 1, br: .9, tough: 1, step: 1.6, quake: .14, metal: 1, clips: { hurt: 'bs_hurt', stag: 'bs_stag', die: 'bs_die' } }); f.boss = true; f.name = '夜灼きのハルヴァン'; f.tr = 3.4; f.sleep = 1; f.comb = []; f.phase = 1; f.dmg = 1 + ((ctx.level?.(d.site) ?? 1) - 1) * .5;
      { const q9 = aru('horabashira'); f.body.arm(q9.geo, q9.mat, 1, 2.52); } kigae(f, 'tk_halv'); f.trail = new ctx.Trail(ctx.R.scene, [1, .9, .7]); const c = f.core = new THREE.Mesh(new THREE.SphereGeometry(.062, 12, 10), MT.core.clone()); c.scale.y = 1.7; c.position.set(0, .295, 0); f.body.b.head.add(c); const gl = f.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: YAWA(), color: new THREE.Color(1.1, .72, .32), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); gl.scale.setScalar(1.5); gl.position.copy(c.position); f.body.b.head.add(gl);
      { const o = new THREE.Group(); o.name = 'tomoshibi'; o.position.copy(c.position); const m = new THREE.Mesh(new THREE.CylinderGeometry(.098, .098, .20, 12, 1, true, Math.PI * .62, Math.PI * .76), new THREE.MeshStandardMaterial({ color: 0x3a3128, roughness: .5, metalness: .8, side: THREE.DoubleSide })); m.name = 'tomoshibi_kage'; o.add(m); f.body.b.head.add(o); f.tomoshi = { o, a: 0, w: -Math.PI / 6, p: new THREE.Vector3(), tome: 0 }; }   /* 灯の芯（docs/98 §14）：o は灯の位置、a は光の向き（世界の角。f.face と同じ数え方）、w は回る速さ（12 秒で一周、上から見て時計回り）、tome は 1 で止まって狙う。体の向きとは別に回る。光の部屋は a と p を読む */
      f.dispose = () => { f.beams?.forEach(b => { ctx.R.scene.remove(b); b.mat.dispose(); beams = beams.filter(x => x !== b); }); }; rig(f, ctx); return f;
    },
    ai(f, dt, ctx) {
      const { P, T, A, near, angTo, wrap, W, rnd } = ctx, ar = f.arena ??= ctx.arena ?? { x: f.home.x, z: f.home.z, w: 24, l: 24, y: f.home.y }, d = near(f, P); if (d > 170) { f.body.root.visible = false; return; } f.body.root.visible = true; if (f.pos.y < ar.y - .6) { const g = gy(f.pos.x, f.pos.z, ar.y + .6), q = g > ar.y - 2.6 ? Math.min(ar.y, g) : ar.y; if (f.pos.y < q - .6 || q === ar.y) f.pos.y = q; }
      const lit = f.sleep ? .25 + .06 * Math.sin(T * 2) : f.open ? .3 : f.c?.beam ? 1.9 : f.phase === 2 ? 1.25 + .2 * Math.sin(T * 9) : 1; f.lt = (f.lt ?? .25) + (lit - (f.lt ?? .25)) * ctx.damp(5, dt); f.core.material.color.setRGB(9 * f.lt, 6 * f.lt, 2.6 * f.lt); f.body.yo?.material.yU?.yG.value.set(3.4, 1.9, .70).multiplyScalar(Math.min(1.5, .12 + .88 * f.lt)); /* 窓とレンズも、灯と一緒に息をする */ f.glow.material.opacity = Math.min(1, f.lt * .7); f.glow.scale.setScalar(.8 + f.lt * .5);
      { const t = f.tomoshi, k9 = f.c && (f.c.beam || f.c.cast) ? 1 : 0; t.tome = k9; if (k9) t.a += wrap((f.c.beam ? f.face : angTo(f, P)) - t.a) * ctx.damp(9, dt); else if (!f.sleep && !f.open && !f.dead) t.a = wrap(t.a + t.w * dt); const h = f.body.b.head; h.getWorldQuaternion(TQ9).invert(); t.o.quaternion.setFromAxisAngle(UP9, t.a).premultiply(TQ9); t.o.getWorldPosition(t.p); }
      if (f.sleep) { f.anim(dt, t => { t[1] = -.44; t[5] = .42; t[26] = .55; t[25] = 0; t[3] = t[4] = 0; t[7] = -.16; t[8] = -.02; t[9] = .46; t[10] = 0; t[11] = 1; t[12] = .06; t[19] = .28; t[23] = -.36; t[24] = 1.; }); if (!P.dead && near(f, P) < 30 && Math.abs(P.pos.x - ar.x) < ar.w - 1 && Math.abs(P.pos.z - ar.z) < ar.l - 1) { f.sleep = 0; ctx.startFight?.(f); f.play('bs_roar'); f.beamT = T - 10; f.tideT = T - 14; } return; }
      if (f.phase === 1 && f.hp < f.max * .55 && (!f.c || !f.c.hit && !f.c.open && !f.c.cast)) { f.phase = 2; f.comb = []; f.play('bs_roar'); f.beamT = -99; if (ar.pool) W.poolTo = ar.y + .26; }
      let r; if (f.c) r = run(f, dt, ctx); else { if (f.beams) f.beams.forEach(b => b.visible = false); f.cd -= dt * (ctx.seme?.(f) ?? 1); r = null; if (P.dead) r = [0, 0]; else { if (f.cd <= 0 && !f.fleeing && Math.abs(wrap(angTo(f, P) - f.face)) < .65) { const c = pick(f, COMBOS.boss_salt, ctx); if (c) { act(f, c); f.cd = (f.phase === 2 ? .32 : .60) + rnd(0, .55) /* 一打を軽くした分、間を詰めた（docs/119 §28） */; r = [0, 0]; } } r ??= space(f, dt, ctx, { lo: 1.2, hi: 3.0, walk: 2.1, run: 4.2, dash: 2.5, side: .7 }); } }
      if (f.c !== MF.bs_beam && f.beams) f.beams.forEach(b => b.visible = false); finish(f, dt, ctx, ...r);
    }
  }
};
export const LIFE = life({ glow: () => glowTex(), loadChar, FOES, get G() { return G; }, get MT() { return MT; }, spawn, rig, strap, child, brain, gate, finish, bodyForces, gy, FACE, shatter, loadProps, HAVE });
export const __shots = () => shots;
export const __pillars = () => pillars; // 検査が、立っている石を見るため
const LORDS = lords({ HAVE, load9: k => load(k), FOES, spawn, strap, rig, run, space, act, finish, FACE, gy, shot: addProjectile, glow: () => glowTex(), pillars: () => pillars, SHOOT, fx: (g, frag, uni, add) => new THREE.Mesh(G[g], fxMat(frag === 'col' ? COL : frag, uni, add)), get G() { return G; }, get MT() { return MT; } });
const OLDREK = oldrek({ FOES, shatter, get MT() { return MT; } });
export const __oldrek = OLDREK; const HITO_ = { FOES, shatter, finish, FACE, gy, strap, lamps, run, spawn, shot: addProjectile, glow: () => glowTex(), pillars: () => pillars, get MT() { return MT; }, get G() { return G; } }, HITO = [halvan(HITO_), roku(HITO_)]; // 葬る道のある主
for (const k in FOES) if (FOES[k].mesh8) Object.assign(FOES[k], { ready: () => HAVE.has(FOES[k].mesh8) && HAVE.has('props'), load: () => load(FOES[k].mesh8) });
{ let ok = 0; Object.assign(FOES.boss_salt, { state: 'candidate', ready: () => ok && HAVE.has('boss_salt') /* 体の形は、使わない旅が二つ続くと手放される（char.js の kura）。印だけを見ると、無い形で作ろうとして落ち、主がその遊びの間ずっと出なかった（docs/115 M-40） */, load: () => yomu9({ load9: load }, 'boss_salt', ['tk_halv'], ['horabashira']).then(() => { ok = 1; }) }); let ok2 = 0; Object.assign(FOES.boss_oldrek, { ready: () => ok2, load: () => yomu9({ load9: load }, 'boss', ['tk_shi'], []).then(() => { ok2 = 1; }) }); }
for (const k in FOES) if (!FOES[k].load) Object.assign(FOES[k], { ready: () => HAVE.has(k) && HAVE.has('props'), load: () => load(k), state: 'candidate' });
let _str, _gt; const STR = () => _str ??= new THREE.BoxGeometry(1, 1, 1);
function glowTex() { if (_gt) return _gt; const n = 64, a = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = (i % n + .5) / n * 2 - 1, y = ((i / n | 0) + .5) / n * 2 - 1, k = Math.max(0, 1 - Math.hypot(x, y)) ** 2.4 * 255; a.set([k, k, k, 255], i * 4); } _gt = new THREE.DataTexture(a, n, n); _gt.needsUpdate = true; _gt.magFilter = _gt.minFilter = THREE.LinearFilter; return _gt; }
