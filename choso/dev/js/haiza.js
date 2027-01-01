// 残響の姿：倒れた自分が、膝をつき剣を支えにした形のまま、灰で立っている。胸にだけ冷たい光が残る
//   体・剣・マントを、一つの動かない形へ一度だけ焼き込む（毎コマの骨の計算も布の計算も無い）。描くのは1回、影で1回
import { THREE, G, SUN } from './engine.js';
import { Body, Cape, SCAPE, evalClip, clip } from './char.js';
import { LIT } from './kemuri.js'; import { MIZU } from './shio_kie.js';
const V3 = THREE.Vector3, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), GRAIN = 5, EMBER = 6;

/** 膝をついた姿を焼く。at 足もとの点、face 向き。返す形は at を原点にした値。
 *  一度に焼くと画が止まるので、細かく yield で区切る（続きは tick が、1コマ約2ms ずつ進める）。途中でやめても finally が片付ける */
function* yaku(R, W, P, st, at, face) {
  const kari = new THREE.Group() /* 場面に入れない（途中の体が画に写らない） */, gr = (x, z, y) => W.ground(x, z, y), B = new Body('player', kari, R), w0 = P.body?.weapon, C = [], a = new V3(); let cape = null;
  try {
    yield; if (w0?.geometry) B.arm(w0.geometry, B.mat, w0.scale.x, P.body.wlen); for (const n of P.body?.hid ?? []) { B.part(n, false); yield; } const buf = Float32Array.from(st); evalClip(clip(st, [{ t: .1, hy: -.46, ln: .40, yaw: 0, tw: 0, hp: .52, two: .9, R: [-.03, .03, .40], B: [0, -1, .10], fL: [.14, 0, .28, 0], fR: [-.13, .03, -.36, 1.0] }], { hold: 1, len: 99 }), 9, st, buf); /* 頭を垂れ、逆さに突いた剣へ両手を置く */ B.apply(buf, at, face, gr); yield; B.apply(buf, at, face, gr); B.root.updateMatrixWorld(true); yield;
    const put = function* (g, f, k) { const p = g.attributes.position, n = p.count, I = g.index ? g.index.array : null, r = g.drawRange, i0 = r.start, i1 = Math.min(I ? I.length : n, r.count === Infinity ? 1e9 : i0 + r.count), pos = new Float32Array(n * 3), kk = new Float32Array(n * 2); for (let i = 0; i < n; i++) { f(i, a); a.sub(at); a.toArray(pos, i * 3); kk[i * 2] = k; kk[i * 2 + 1] = k === 2 ? g.attributes.uv.getY(i) : 0; if ((i & 127) === 127) yield; } C.push({ pos, kk, n, ix: I ? I.subarray(i0, i1) : Array.from({ length: i1 - i0 }, (_, i) => i + i0) }); yield; };
    const mw = B.mesh.matrixWorld; yield* put(B.mesh.geometry, (i, o) => B.mesh.getVertexPosition(i, o).applyMatrix4(mw), 0); if (B.weapon && B.weapon.visible) { const m = B.weapon.matrixWorld; yield* put(B.weapon.geometry, (i, o) => o.fromBufferAttribute(B.weapon.geometry.attributes.position, i).applyMatrix4(m), 1); }
    cape = new Cape(B, kari, SCAPE); yield; for (let i = 0; i < 34; i++) { cape.step(1 / 24, i / 24, gr); yield; } yield* put(cape.g, (i, o) => o.fromBufferAttribute(cape.attr, i), 2);
    const N = C.reduce((s, c) => s + c.n, 0), L = C.reduce((s, c) => s + c.ix.length, 0), pos = new Float32Array(N * 3), kk = new Float32Array(N * 2), ix = new (N > 65535 ? Uint32Array : Uint16Array)(L); let v = 0, e = 0; for (const c of C) { pos.set(c.pos, v * 3); kk.set(c.kk, v * 2); for (let i = 0; i < c.ix.length; i++) { ix[e++] = c.ix[i] + v; if ((i & 8191) === 8191) yield; } v += c.n; }
    const nr = new Float32Array(N * 3); let R2 = 0; // 面の向き（computeVertexNormals と同じ式を、区切りながら）
    for (let t = 0; t < L; t += 3) { const A = ix[t] * 3, B = ix[t + 1] * 3, D = ix[t + 2] * 3, x = pos[D] - pos[B], y = pos[D + 1] - pos[B + 1], z = pos[D + 2] - pos[B + 2], u = pos[A] - pos[B], q = pos[A + 1] - pos[B + 1], w = pos[A + 2] - pos[B + 2], a = y * w - z * q, b = z * u - x * w, c = x * q - y * u; nr[A] += a; nr[A + 1] += b; nr[A + 2] += c; nr[B] += a; nr[B + 1] += b; nr[B + 2] += c; nr[D] += a; nr[D + 1] += b; nr[D + 2] += c; if (t % 6144 === 0) yield; }
    for (let i = 0; i < N * 3; i += 3) { const l = Math.hypot(nr[i], nr[i + 1], nr[i + 2]) || 1; nr[i] /= l; nr[i + 1] /= l; nr[i + 2] /= l; R2 = Math.max(R2, pos[i] ** 2 + (pos[i + 1] - .8) ** 2 + pos[i + 2] ** 2); if (i % 6144 === 0) yield; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.BufferAttribute(kk, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.boundingSphere = new THREE.Sphere(new V3(0, .8, 0), Math.sqrt(R2)); return { g, mune: B.wp('chest', new V3()).sub(at) };
  } finally { B.dispose(); cape?.dispose(); }
}
export const haiMat = (R, W) => new THREE.ShaderMaterial({ name: 'haiza', defines: { STANDARD: 1, USE_FOG: 1 }, side: THREE.DoubleSide, uniforms: { ...G, fogDensity: { value: W.scene?.fog?.density ?? .0011 }, fogColor: { value: new THREE.Color() }, t: R.time, nr: { value: 0 }, ch: { value: 0 }, mu: { value: new V3(0, .9, 0) }, fd: { value: new V3(0, 0, 1) }, kz: { value: new V3(.8, 0, .6) } }, vertexShader: `attribute vec2 aK; uniform float t,ch; uniform vec3 mu,kz; varying vec3 vP,vN,vL,w; varying vec2 k;
${LIT()}
  void main(){ vP=position; k=aK; vN=normalize(mat3(modelMatrix)*normal); vec3 p=position; float n=vn(p.xy*6.+p.z*5.); p+=(kz*(.5+1.3*n)+vec3(0.,.7*n,0.))*ch*ch; w=(modelMatrix*vec4(p,1.)).xyz; vec3 N=vN; if(dot(N,cameraPosition-w)<0.) N=-N; vL=hiFx()*sunVis(w,N)*max(0.,dot(N,SUN))*.32+giLight(w,N,N)*.318+lampLight(w,N)*.3; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
  fragmentShader: `uniform float t,nr,ch; uniform vec3 mu,kz,fd; varying vec3 vP,vN,vL,w; varying vec2 k;
${LIT()}
  void main(){ vFogW=w; vec3 q=vP-kz*t*.045; float n=vn(q.xy*11.+q.z*8.)*.50+vn(q.zy*31.+q.x*19.)*.34+vn(q.xy*83.+q.z*47.)*.16, m=vn(vP.xz*37.+vP.y*19.)*.5+vn(vP.xy*97.+vP.z*41.)*.5, lw=dot(vP.xz-mu.xz,kz.xz);
    // 灰は、風下の縁・マントの裾から剥がれる。近づくほど崩れる。胸と頭は最後まで残る
    float er=.24+.18*smoothstep(-.05,.42,lw)+.26*smoothstep(.30,1.,k.y)*step(1.5,k.x)+.16*nr+1.1*ch-.13*smoothstep(.55,.15,length(vP-mu-vec3(0.,.14,0.))); if(n<er) discard; float dz=smoothstep(.06,0.,n-er);
    vec3 N=normalize(vN), V=normalize(cameraPosition-w); float ri=pow(1.-abs(dot(N,V)),3.), up=smoothstep(.15,.95,abs(N.y)*step(0.,N.y)); vec3 a=mix(vec3(.030,.030,.032),vec3(.098,.097,.098),clamp(m*.75+.22*up-.08,0.,1.)); a=mix(a,vec3(.27),dz*.6);
    vec3 l=mix(vL,vec3(dot(vL,vec3(.3,.5,.2))),.55), c=a*l+vec3(.016,.032,.038)*ri*(.4+.6*m); vec3 e=vP-mu; float g=exp(-dot(e,e)*46.), hb=.80+.20*sin(t*1.5), ush=smoothstep(.05,-.25,dot(N*(gl_FrontFacing?1.:-1.),fd)), yo=dot(e,vec3(fd.z,0.,-fd.x)), wa=vn(vP.xy*5.5+vP.z*4.7);
    float mae=smoothstep(.034,.004,abs(wa-.5)), se=smoothstep(.016,.003,abs(yo+(vn(vec2(vP.y*13.,3.))-.5)*.035))*smoothstep(.34,.60,vn(vec2(vP.y*9.+4.,7.)))*smoothstep(.34,.10,abs(e.y+.02))*1.6;
    c+=vec3(.26,.80,.95)*hb*mix(g*(.03+1.25*mae+.25*dz),se,ush)*(1.-ch); /* 冷えた光は、胸では二、三本の割れ目から。背では、背骨の線に沿って途切れながら */ gl_FragColor=vec4(applyFog(c,w),1.); }` });

/** 残響。p は地面から 0.7m 上（game.js の dropSoul と同じ）。返す物を場面から外すか、chiru(P) で終わる */
export function haiza({ FX, R, W, P, st }, p, face = P.face) {
  const o = new THREE.Object3D(), K = R.time, me = { o, a: 0, e: 0, f: 0 }; o.position.copy(p); let m = null, S = null, ch = 0, to = null, G9 = null, mi = 0;
  const tsukuru = function* () { const y = W.ground(p.x, p.z, p.y + .3), at = new V3(p.x, y > p.y - 2.2 && y < p.y + .5 ? y : p.y - .7, p.z), q = yield* yaku(R, W, P, st, at, face); m = new THREE.Mesh(q.g, haiMat(R, W)); m.position.copy(at).sub(p); m.material.uniforms.mu.value.copy(q.mune); m.material.uniforms.fd.value.set(Math.sin(face), 0, Math.cos(face)); m.castShadow = true; m.renderOrder = 1; if (R.hold >= 0 && R.r?.compileAsync) { /* 描き方の用意も裏で済ませ、出来てから映す */ m.layers.mask = 0; mi = 3; const k = m, end = () => { k.layers.mask = 1; mi = 0; }; try { const t = R.r.getRenderTarget(); k.layers.mask = 1; R.r.setRenderTarget(R.rt); R.r.compileAsync(k, R.cam, R.scene).then(end, end); k.layers.mask = 0; R.r.setRenderTarget(t); } catch { end(); } } o.add(m); const w = FX.wind, l = Math.hypot(w.x, w.z) || 1; m.material.uniforms.kz.value.set(w.x / l, 0, w.z / l); // 剥がれた灰が出る点
    const A = q.g.attributes.position, N = 320; S = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const j = Math.random() * A.count | 0; S[i * 3] = A.getX(j) + at.x; S[i * 3 + 1] = A.getY(j) + at.y; S[i * 3 + 2] = A.getZ(j) + at.z; } };
  const ten = () => { const i = (Math.random() * S.length / 3 | 0) * 3; return { x: S[i], y: S[i + 1], z: S[i + 2] }; }, iro = () => { const v = Math.random(); return v < .55 ? [.055, .054, .056] : v < .9 ? [.17, .168, .165] : [.42, .43, .43]; };
  const owari = () => { G9?.return(); G9 = null; R.scene.remove(o); FX.src.delete(me); if (m) { m.geometry.dispose(); m.material.dispose(); m = null; } };
  me.tick = dt => {
    if (!o.parent) { owari(); return; } dt = Math.min(dt, .1); const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z), cd = R.cam.position.distanceTo(p); o.visible = !P.dead || !!to; if (!m || G9) { if (me.ng || !G9 && (cd > 150 || P.dead && (me.w = (me.w ?? 0) + dt) < .25)) return; /* 倒れた瞬間は触らず、その後の少しずつの合間に焼く。1コマ約2ms、長くて4msまで（撮影や検査では、その場で終える） */ try { G9 ??= tsukuru(); const t0 = performance.now(), all = !(R.hold >= 0); let k; do k = G9.next(); while (!k.done && (all || performance.now() - t0 < 1.8)); if (!k.done) return; G9 = null; } catch (e) { G9 = null; me.ng = 1; console.warn('残響の姿を作れない', e.message ?? e); return; } } if (mi > 0 && (mi -= dt) <= 0) m.layers.mask = 1; if (!o.visible) return; m.visible = cd < 170; const U = m.material.uniforms;
    if (to) { ch += dt / .6; U.ch.value = Math.min(1, ch); if (ch >= 1) owari(); return; }
    const near = 1 - Math.min(1, Math.max(0, (d - 1.8) / 5)); U.nr.value += (near - U.nr.value) * Math.min(1, dt * 3); if (cd > 45) return; const w = U.kz.value;
    for (me.e += dt * (22 + 60 * U.nr.value); me.e > 1; me.e--) { const q = ten(), v = rnd(.5, 1.5); FX.put(GRAIN, q, { x: w.x * v + rnd(-.15, .15), y: rnd(-.05, .45), z: w.z * v + rnd(-.15, .15) }, rnd(.0035, .010), iro(), .95, rnd(.9, 2.2), { g: .05, d: .25, tu: .8, wi: .35, st: .022 }); }
    for (me.f += dt * 3; me.f > 1; me.f--) { const c = U.mu.value; FX.put(EMBER, { x: p.x + c.x + rnd(-.14, .14), y: p.y + m.position.y + c.y + rnd(-.16, .16), z: p.z + c.z + rnd(-.14, .14) }, { x: w.x * .15, y: rnd(.12, .4), z: w.z * .15 }, rnd(.003, .006), [.9, 2.4, 2.8], .9, rnd(.9, 1.8), { g: .1, d: .6, tu: .8, wi: .1, st: .02 }); }
    // 背丈を越える葦の上まで、まっすぐ昇る：暗い灰（昼の白い空で見える）と冷たい光（暗い所で見える）を交互に。埋もれて、二人続けて見落とした（docs/112 九人目）
    if (!MIZU) for (me.g = (me.g ?? 0) + dt * 7; me.g > 1; me.g--) { const c = U.mu.value, h = me.h = 1 - (me.h ?? 0); FX.put(h ? GRAIN : EMBER, { x: p.x + c.x + rnd(-.1, .1), y: p.y + m.position.y + c.y, z: p.z + c.z + rnd(-.1, .1) }, { x: w.x * .05, y: rnd(1.2, 1.7), z: w.z * .05 }, rnd(.7, 1.2) * Math.min(.17, Math.max(.022, cd * (h ? .0075 : .0055))) /* 画の上で 2〜3 点を保つ */, h ? [.05, .05, .055] : [.9, 2.4, 2.8], .95, rnd(2.6, 3.6), { g: 0, d: .06, tu: .15, wi: .03, st: .03 }); }
  };
  /** 触れた：一気に崩れ、灰と光が触れた者の胸へ吸い込まれる */
  o.chiru = Q => { if (!m || !S) { owari(); return; } to = Q; const c = Q.body?.wp?.('chest', new V3()) ?? Q.pos.clone().setY(Q.pos.y + 1.2); for (let i = 0; i < 150; i++) { const q = ten(), T = rnd(.38, .85), hi = i % 5 === 0; FX.put(hi ? EMBER : GRAIN, q, { x: (c.x - q.x) / T + rnd(-.5, .5), y: (c.y - q.y) / T + rnd(-.3, .8), z: (c.z - q.z) / T + rnd(-.5, .5) }, hi ? rnd(.004, .008) : rnd(.004, .011), hi ? [.9, 2.4, 2.8] : iro(), 1, T * .96, { d: .05, st: .03 }); } };
  R.scene.add(o); FX.src.add(me); return o;
}
