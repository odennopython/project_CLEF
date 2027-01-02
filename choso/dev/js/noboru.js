// 昇る滴（docs/125 §8）：まだ拾われていない物と、まだ鳴らしていない鐘の縁から、本物の滴がまばらに昇って消える。昇る雨の、いちばん小さな子ども。15〜40m の遠さから「あそこに何か在る」と分かるための物
//  ・描くのは、時間の超解像を重ねて画へ出した後（engine.js の終わり）。端末の画素の細かさで描くので、一粒 1〜2 点でも崩れない。重ねた画には書かないので、尾も残らない
//  ・命令は皆で一つ（近い五つまで）。近くに何も無ければ、何も描かない。奥行きは、滴の頭と尾の二点で、描いた深さと自分で比べる
//  ・光らせない：滴の明るさは、その後ろの画の明るさから決める。暗い所の前では空を映して明るく、空や霧の前では暗い筋になる（本物の雨と同じ）。日の当たる所だけ、白く返す
import { THREE, SUN } from './engine.js';
const N = 5, M = 14, V3 = THREE.Vector3; let me = null, at = 0; const a9 = new V3(), b9 = new V3();
export function kumu() {
  const p = [], e = [], ix = []; for (let s = 0; s < N; s++) for (let i = 0; i < M; i++) { const b = p.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { p.push(u, v, 0); e.push(s, i); } ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 2)); g.setIndex(ix);
  const U = { A: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, B: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, t: { value: 0 }, h: { value: null }, dz: { value: null }, P: { value: new THREE.Vector4() }, os: { value: new THREE.Vector2() } };
  // A：元の所 x,y,z と、見える強さ。B：縁の半径・昇る高さ・粒の数・日の当たり
  const m = new THREE.ShaderMaterial({ name: 'noboru', transparent: true, depthTest: false, depthWrite: false, fog: false, side: 2, uniforms: U, vertexShader: `uniform vec4 A[${N}],B[${N}],P; uniform vec2 os; uniform float t; uniform sampler2D h; uniform highp sampler2D dz; attribute vec2 e; varying vec2 q; varying vec4 c9; varying vec3 h9; float hs(float n){ return fract(sin(n)*43758.5453); }
bool kage(vec3 v,float d){ vec4 c=projectionMatrix*vec4(v,1.); vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return true; vec2 s=vec2(textureSize(dz,0)); float z=texelFetch(dz,ivec2(u*s),0).r; return abs(P.x/(z-P.y))<d; }
void main(){ int s=int(e.x+.5); vec4 a=A[s], b=B[s]; gl_Position=vec4(2.,2.,2.,1.); q=position.xy; c9=vec4(0.); h9=vec3(0.); if(a.w<.01||e.y>=b.z) return;
 vec3 o=(viewMatrix*vec4(a.xyz,1.)).xyz, up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float D=-o.z; if(D<.6) return; bool kn=b.x>.3; float fa=smoothstep(10.,44.,D);
 { float m=0.; for(int i=0;i<6;i++){ float f=float(i); vec3 w=o+up*(kn?mix(.05,1.,f/5.):mix(-.06,.30,f/5.))+vec3((mod(f,2.)*2.-1.)*b.x*.5,0.,0.); if(!kage(w,D-(kn?.9:1.6))) m+=1.; /* 拾い物は、草に隠れないよう目の方へ 1.2m 寄せて描いてある */ } a.w*=smoothstep(.5,2.5,m); if(a.w<.02) return; } /* 元の物が見えない時は出さない。滴だけが見えると、画の乱れに見えた */
 /* 逆さの滴り：縁の決まった二点から、膨らんで離れ、だんだん速く昇る。同じ点から続けて出るので、上ほど間の開いた点の列になる */
 float sd=dot(a.xz,vec2(.731,1.37)), n1=ceil(b.z*.68), pt=step(n1,e.y), j=e.y-pt*n1, nj=pt>.5?b.z-n1+1.4:n1, /* 二点の片方が主、もう片方は時々。揃えると、真珠の首飾りに見えた */ T=mix(2.6,3.1,hs(sd+pt*9.1)), k=t/T+(j+1.15*hs(sd+e.y*3.7))/nj+pt*.37, n=floor(k), u=k-n, h1=hs(sd+e.y*5.3+n*7.7), h2=hs(sd+e.y*2.9+n*3.3), H=b.y*(1.+.55*fa)*mix(.74,1.08,h2)*(pt>.5?.7:1.);
 float ta=.16, g=max(0.,u-ta)/(1.-ta), y=H*(.34*g+.66*g*g), vy=step(ta,u)*H*(.34+1.32*g)/(T*(1.-ta)), sz=mix(.42,1.2,h1*h1*.6+h1*.4)*smoothstep(0.,ta,u)*(1.-smoothstep(.70,1.,g)*.9); if(sz<.05||u>.985) return;
 float sg=(pt*2.-1.)*(hs(sd+4.4)<.5?-1.:1.); vec3 v=o+up*(y+(kn?0.:mix(.02,.12,pt)))+vec3(sg*b.x*(kn?1.03:mix(.35,.75,hs(sd+pt)))+(.05*sin(g*3.+h2*6.)+(h1-.5)*.50)*g,0.,0.); /* 鐘の前には重ねない：見ている向きの両脇 */
 float px=D*2./(projectionMatrix[1][1]*min(os.y,780.)), r=max(kn?.0145:.0105,px*mix(1.40,1.75,fa)*(kn?1.1:1.))*sz, L=r*2.15+min(vy*.040,r*2.); if(e.y>3.5) r*=smoothstep(5.,9.,D); if(r<=0.) return; if(kage(v,D-(kn?.5:1.6))) return;
 vec4 f0=projectionMatrix*vec4(v,1.); vec2 c=f0.xy/f0.w*.5+.5, d=vec2(9./os.x,9./os.y); vec3 bg=(textureLod(h,c,0.).rgb*2.+textureLod(h,c+vec2(d.x,0.),0.).rgb+textureLod(h,c-vec2(d.x,0.),0.).rgb+textureLod(h,c+vec2(0.,d.y),0.).rgb+textureLod(h,c-vec2(0.,d.y),0.).rgb)/6.; float l=dot(bg,vec3(.3,.6,.1)), ku=smoothstep(0.,.06,l-.60);
 vec3 ak=mix(bg,vec3(l)*vec3(.97,1.01,1.03),.35)*1.2+vec3(.165,.178,.183)*(.5+l)*(1.+.7*fa), hi=ak+vec3(.20,.22,.22)*(.4+l)+b.w*vec3(.34,.32,.27)*smoothstep(.04,.22,l); c9=vec4(mix(ak,bg*vec3(.66,.69,.71),ku),a.w*mix(1.,.62,ku)); h9=mix(min(hi,vec3(.95)),bg*vec3(.74,.77,.79),ku); /* 体は透けて後ろの色、上の片側だけが空と日を返す。明るい所の前では、一様に薄く暗い。縁を黒く・芯を白くすると、画の乱れに見えた */
 vec3 w=v+up*L*(position.y-.62)+vec3(1.,0.,0.)*position.x*r; gl_Position=projectionMatrix*vec4(w,1.); gl_Position.z=0.; }`,
    fragmentShader: `varying vec2 q; varying vec4 c9; varying vec3 h9; void main(){ float v=q.y, w=v>.58?sqrt(max(0.,1.-(v-.58)*(v-.58)/.1764)):pow(v/.58,1.35), x=abs(q.x), aa=max(fwidth(q.x),.02)*.9, a=clamp((w-x)/aa+.5,0.,1.)*smoothstep(0.,.10,w); vec3 c=mix(c9.rgb,h9,smoothstep(.62,.10,length((q-vec2(-.26,.72))*vec2(1.,1.9)))); gl_FragColor=vec4(c,c9.a*a*.94); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; const S = new THREE.Scene(); S.matrixWorldAutoUpdate = false; S.add(o); return { S, U, m, L: Array.from({ length: N }, () => ({ k: null, on: 0, a: 0 })), n: 0 };
}
/** 毎コマ。四分の一秒ごとに、近い五つを選び直す。入れ替わりは、薄れてから */
export function noboru(W, R, S, items, dt, ok) {
  me ??= R.noboru9 = Object.assign(kumu(), { kaku }); const c = R.cam.position; me.n = 0;
  if ((at -= dt) <= 0) { at = .25; const Q = []; const tasu = (k, x, y, z, B) => { const d = Math.hypot(x - c.x, y - c.y, z - c.z); if (d < 66) Q.push({ k, d, x, y, z, B }); };
    if (ok) { for (const n of items) { if (!n.o?.visible) continue; const p = n.o.position; tasu(n, p.x, p.y - (n.dy9 ?? .6) + (n.dy9 === .5 ? .55 : .16), p.z, n.dy9 === .5 ? [.29, 1.5, 10] : [.20, 1.5, 10]); } if (W.bells && S.bells) for (const b of W.bells) if (b.g?.visible && b.o && !S.bells.includes(b.id)) { const e = b.o.matrixWorld.elements, s = Math.hypot(e[0], e[1], e[2]); a9.set(0, 1.74, 0).applyMatrix4(b.o.matrixWorld); tasu(b, a9.x, a9.y, a9.z, [.43 * s, 2.5, 10]); } }
    Q.sort((a, b) => a.d - b.d); Q.length = Math.min(N, Q.length); for (const s of me.L) { const q = Q.find(q => q.k === s.k); s.on = q ? 1 : 0; if (q) { q.z9 = 1; oku(s, q); } } for (const q of Q) if (!q.z9) { const s = me.L.find(s => s.a <= 0 && !s.on); if (!s) break; s.k = q.k; s.on = 1; oku(s, q); }
    const s = me.L[me.hi = ((me.hi ?? 0) + 1) % N]; if (s.on) { a9.set(s.x, s.y + .7, s.z); s.hi = SUN.y > .02 && W.ray(a9, b9.copy(a9).addScaledVector(SUN, 45), .05) > .95 ? 1 : 0; } }
  for (let i = 0; i < N; i++) { const s = me.L[i], mo = s.on ? Math.max(0, Math.min(1, (64 - Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z)) / 12)) : 0; s.a += Math.max(-dt * 2.5, Math.min(dt * 1.2, mo - s.a)); if (s.a < .001) s.a = 0; if (!s.a) { me.U.A.value[i].w = 0; continue; } me.n++; s.h9 = (s.h9 ?? 0) + ((s.hi ?? 0) - (s.h9 ?? 0)) * Math.min(1, dt * 3); me.U.A.value[i].set(s.x, s.y, s.z, s.a); me.U.B.value[i].set(s.B[0], s.B[1], s.B[2], s.h9); }
}
const oku = (s, q) => { s.x = q.x; s.y = q.y; s.z = q.z; s.B = q.B; };
/** engine.js の終わりから：画へ出した後に、同じ描く先へ重ねる。R 描く係、h 重ねた画、rt 描いた面、P 深さの戻し方 */
function kaku(R, h, rt, P, t) { if (!this.n) return; const r = R.r, U = this.U, ac = r.autoClear, mz = r.matazu; U.h.value = h.texture; U.dz.value = rt.depthTexture; U.P.value.copy(P); U.os.value.set(h.width, h.height); U.t.value = t % 3600; r.autoClear = false; r.matazu = true; /* 式が組み上がるまで待たない */ try { r.render(this.S, R.cam); } finally { r.autoClear = ac; r.matazu = mz; } }
