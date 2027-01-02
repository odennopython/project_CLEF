// 昇る滴（docs/125 §8）：まだ拾われていない物と、まだ鳴らしていない鐘の縁から、本物の滴がまばらに昇って消える。昇る雨の、いちばん小さな子ども。15〜40m の遠さから「あそこに何か在る」と分かるための物
//  ・描くのは、時間の超解像を重ねて画へ出した後（engine.js の終わり）。端末の画素の細かさで描くので、一粒 1〜2 点でも崩れない。重ねた画には書かないので、尾も残らない
//  ・命令は皆で一つ（近い五つまで）。近くに何も無ければ、何も描かない。奥行きは、滴の頭と尾の二点で、描いた深さと自分で比べる
//  ・光らせない：滴の明るさは、その後ろの画の明るさから決める。暗い所の前では空を映して明るく、空や霧の前では暗い筋になる（本物の雨と同じ）。日の当たる所だけ、白く返す
import { THREE, SUN } from './engine.js';
const N = 5, M = 16, V3 = THREE.Vector3; let me = null, at = 0; const a9 = new V3(), b9 = new V3();
export function kumu() {
  const p = [], e = [], ix = []; for (let s = 0; s < N; s++) for (let i = 0; i < M; i++) { const b = p.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { p.push(u, v, 0); e.push(s, i); } ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 2)); g.setIndex(ix);
  const U = { A: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, B: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, t: { value: 0 }, h: { value: null }, dz: { value: null }, P: { value: new THREE.Vector4() }, os: { value: new THREE.Vector2() } };
  // A：元の所 x,y,z と、見える強さ。B：縁の半径・昇る高さ・粒の数・日の当たり
  const m = new THREE.ShaderMaterial({ name: 'noboru', transparent: true, depthTest: false, depthWrite: false, fog: false, side: 2, uniforms: U, vertexShader: `uniform vec4 A[${N}],B[${N}],P; uniform vec2 os; uniform float t; uniform sampler2D h; uniform highp sampler2D dz; attribute vec2 e; varying vec2 q; varying vec4 c9; float hs(float n){ return fract(sin(n)*43758.5453); }
bool kage(vec4 c,float d){ vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return true; vec2 s=vec2(textureSize(dz,0)); float z=texelFetch(dz,ivec2(u*s),0).r; return abs(P.x/(z-P.y))<d-.25; }
void main(){ int s=int(e.x+.5); vec4 a=A[s], b=B[s]; gl_Position=vec4(2.,2.,2.,1.); q=position.xy; c9=vec4(0.); if(a.w<.01||e.y>=b.z) return;
 float sd=e.y*17.3+dot(a.xz,vec2(.731,1.37)), h1=hs(sd), T=mix(2.1,4.3,h1), k=t/T+hs(sd+3.1), n=floor(k), u=(k-n)*1.12; if(u>=1.) return; /* 間を空ける。粒ごとに速さが違うので、列にも波にもならない */
 float h2=hs(sd+n*7.7), h3=hs(sd+n*3.3+1.9), an=(e.y+h2*.8)/b.z*6.2832, fa=smoothstep(10.,44.,distance(a.xyz,cameraPosition)), H=b.y*mix(.55,1.,h3)*(1.+.75*fa); /* 遠いほど、少し高く・太く・はっきりと */ float y=H*(.25*u+.75*u*u), vy=H*(.25+1.5*u)/T*1.12; vec3 c=a.xyz+vec3(sin(an),0.,cos(an))*b.x*mix(.35,1.,hs(sd+n*5.1))*(1.+(b.x>.3?.35:1.3)*fa)+vec3(.05*sin(u*2.6+h2*6.),y,.05*cos(u*2.1+h3*6.))*vec3(u,1.,u);
 vec4 v=viewMatrix*vec4(c,1.); float D=-v.z; if(D<.6) return; float px=D*2./(projectionMatrix[1][1]*min(os.y,780.)); /* 画の高さの 780 分の1。端末の画素で数えると、細かい端末ほど細く、見えなくなる */
 float wd=max(.0065*(b.x>.3?1.35:1.),px*mix(.85,1.35,h1)*(1.+.28*fa)*(b.x>.3?1.05:1.))*smoothstep(0.,.06,u), L=max(vy*.13,wd*5.5)*(.65+1.1*h2); /* 動いた分だけ伸びる短い筋 */
 float al=a.w*smoothstep(0.,.05,u)*(1.-smoothstep(.72,1.,u)); if(e.y>2.5) al*=smoothstep(7.,13.,D); /* 近くでは、数を減らす。近くの見分けは、物の材が担う */ if(al<.02) return;
 vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; vec4 f0=projectionMatrix*vec4(v.xyz,1.), f1=projectionMatrix*vec4(v.xyz-up*L,1.); if(kage(f0,D)||kage(f1,D)) al*=kage(f0,D)?0.:.5; if(al<.02) return;
 vec2 g=f0.xy/f0.w*.5+.5, d=vec2(9./os.x,9./os.y); vec3 bg=(textureLod(h,g,0.).rgb*2.+textureLod(h,g+vec2(d.x,0.),0.).rgb+textureLod(h,g-vec2(d.x,0.),0.).rgb+textureLod(h,g+vec2(0.,d.y),0.).rgb+textureLod(h,g-vec2(0.,d.y),0.).rgb)/6.; float l=dot(bg,vec3(.3,.6,.1));
 float ku9=smoothstep(.0,.05,l-mix(.62,.72,b.w)); vec3 akaru=mix(bg,vec3(l)*vec3(.94,1.01,1.06),.5)*1.3+vec3(.21,.24,.255)*(.6+l)*(1.+.75*fa), hi=mix(akaru,vec3(.93,.92,.87),b.w*mix(.62,.9,fa)*mix(.7,1.,h3)*smoothstep(.06,.24,l)), kurai=bg*mix(vec3(.60,.65,.69),vec3(.46,.52,.57),fa); c9=vec4(mix(min(hi,vec3(.93)),kurai,ku9),al); wd*=1.-.38*ku9; /* 明るい所の前の暗い筋は、細く。太いと、黒い棒が立って見えた */
 vec3 w=v.xyz-up*L*(1.-position.y)+vec3(1.,0.,0.)*position.x*wd; gl_Position=projectionMatrix*vec4(w,1.); gl_Position.z=0.; }`,
    fragmentShader: `varying vec2 q; varying vec4 c9; void main(){ float v=q.y, w=mix(.35,1.,smoothstep(0.,.8,v))*sqrt(max(0.,1.-smoothstep(.86,1.,v)*.8)), a=(1.-smoothstep(w*.45,w,abs(q.x)))*smoothstep(0.,.55,v); gl_FragColor=vec4(c9.rgb,c9.a*a*.95); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; const S = new THREE.Scene(); S.matrixWorldAutoUpdate = false; S.add(o); return { S, U, m, L: Array.from({ length: N }, () => ({ k: null, on: 0, a: 0 })), n: 0 };
}
/** 毎コマ。四分の一秒ごとに、近い五つを選び直す。入れ替わりは、薄れてから */
export function noboru(W, R, S, items, dt, ok) {
  me ??= R.noboru9 = Object.assign(kumu(), { kaku }); const c = R.cam.position; me.n = 0;
  if ((at -= dt) <= 0) { at = .25; const Q = []; const tasu = (k, x, y, z, B) => { const d = Math.hypot(x - c.x, y - c.y, z - c.z); if (d < 66) Q.push({ k, d, x, y, z, B }); };
    if (ok) { for (const n of items) { if (!n.o?.visible) continue; const p = n.o.position; tasu(n, p.x, p.y - (n.dy9 ?? .6) + (n.dy9 === .5 ? .55 : .16), p.z, n.dy9 === .5 ? [.42, 1.35, 11] : [.20, 1.35, 10]); } if (W.bells && S.bells) for (const b of W.bells) if (b.g?.visible && b.o && !S.bells.includes(b.id)) { const e = b.o.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]); a9.set(0, 1.74, 0).applyMatrix4(b.o.matrixWorld); tasu(b, a9.x, a9.y, a9.z, [.43 * s, 2.3, 16]); } }
    Q.sort((a, b) => a.d - b.d); Q.length = Math.min(N, Q.length); for (const s of me.L) { const q = Q.find(q => q.k === s.k); s.on = q ? 1 : 0; if (q) { q.z9 = 1; oku(s, q); } } for (const q of Q) if (!q.z9) { const s = me.L.find(s => s.a <= 0 && !s.on); if (!s) break; s.k = q.k; s.on = 1; oku(s, q); }
    const s = me.L[me.hi = ((me.hi ?? 0) + 1) % N]; if (s.on) { a9.set(s.x, s.y + .7, s.z); s.hi = SUN.y > .02 && W.ray(a9, b9.copy(a9).addScaledVector(SUN, 45), .05) > .95 ? 1 : 0; } }
  for (let i = 0; i < N; i++) { const s = me.L[i], mo = s.on ? Math.max(0, Math.min(1, (64 - Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z)) / 12)) : 0; s.a += Math.max(-dt * 2.5, Math.min(dt * 1.2, mo - s.a)); if (s.a < .001) s.a = 0; if (!s.a) { me.U.A.value[i].w = 0; continue; } me.n++; s.h9 = (s.h9 ?? 0) + ((s.hi ?? 0) - (s.h9 ?? 0)) * Math.min(1, dt * 3); me.U.A.value[i].set(s.x, s.y, s.z, s.a); me.U.B.value[i].set(s.B[0], s.B[1], s.B[2], s.h9); }
}
const oku = (s, q) => { s.x = q.x; s.y = q.y; s.z = q.z; s.B = q.B; };
/** engine.js の終わりから：画へ出した後に、同じ描く先へ重ねる。R 描く係、h 重ねた画、rt 描いた面、P 深さの戻し方 */
function kaku(R, h, rt, P, t) { if (!this.n) return; const r = R.r, U = this.U, ac = r.autoClear, mz = r.matazu; U.h.value = h.texture; U.dz.value = rt.depthTexture; U.P.value.copy(P); U.os.value.set(h.width, h.height); U.t.value = t % 3600; r.autoClear = false; r.matazu = true; /* 式が組み上がるまで待たない */ try { r.render(this.S, R.cam); } finally { r.autoClear = ac; r.matazu = mz; } }
