// 大きさの物差し（docs/28 §4の5）：遠くの鳥の群れと、火のある所から立つ煙の柱。煙の下には、必ず本当に火がある。命令は二回だけ
import { itadaki } from './itadaki.js';
import { THREE, G, ATMOS, FOG } from './engine.js';
const V3 = THREE.Vector3, h1 = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const WA = 9; // 一つの輪の鳥の数
const HEAD = `uniform float t,fogDensity; uniform vec4 uLow,uAir;`;
export class Far {
  constructor(W, scene, R) {
    this.W = W; const U = () => ({ t: R.time, fogDensity: { value: scene.fog.density }, uLow: G.uLow, uAir: G.uAir }); this._smoke(scene, U()); this._birds(scene, U());
  }
  // ---- 煙の柱：拠点の火ごとに一本。近く（14〜46m）で薄れ、根もとは life.js の煙に任せる ----
  _smoke(scene, U) {
    const L = []; this.W.sites.forEach((s, i) => { const f = (s.life ?? []).find(d => d.k === 'fire' || d.k === 'smoke'); if (!f || (f.k === 'fire' && h1(i) > .42 && s.id !== 'shima_shiomachi')) return; /* 潮待ちの丘には必ず立てる：浜から、火を焚く者の居る事が見える */ const x = s.x + (f.x ?? 0), z = s.z + (f.z ?? 0); L.push(x, this.W.raw(x, z) + 1.2, z, s.id === 'shima_shiomachi' ? 1.05 : h1(i + 3)); /* 1 を越えると、濃く太い狼煙 */ }); this.columns = L.length / 4; this.at = L; this.at0 = L.slice();   // 昇れる煙（guide.js）は、この柱と必ず同じ
    const N = 12, g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= N; i++) P.push(-1, i / N, 0, 1, i / N, 0); for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const A9 = new THREE.InstancedBufferAttribute(new Float32Array(L.length), 4); A9.setUsage(THREE.DynamicDrawUsage); g.setAttribute('A', A9); g.instanceCount = 0; /* 送るのは画に入る柱だけ（miru） */
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U,
      vertexShader: `attribute vec4 A; ${HEAD} varying vec3 w; varying vec4 q; void main(){ float k=position.y, D=distance(A.xz,cameraPosition.xz), H=34.+44.*A.w; q=vec4(position.x,k,A.w,smoothstep(14.,46.,D)*mix(.62,1.,smoothstep(60.,240.,D))*smoothstep(3000.,1800.,D));   // 近く（14m 以内）だけ消す。離れて見つけた煙が、近づく途中で消えないように
        if(q.w<.01){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 r=normalize(vec3(cameraPosition.z-A.z,0.,A.x-cameraPosition.x)); float y=k*H, b=pow(k,1.7)*H*(.62+.25*sin(t*.06+A.w*9.)); w=A.xyz+vec3(.82*b,y,.52*b)+vec3(sin(k*5.+t*.22+A.w*40.),0.,cos(k*4.-t*.19+A.w*31.))*k*H*.075; float wd=(.6+k*H*.15)*(1.+.42*sin(k*13.-t*.6+A.w*20.)+.2*sin(k*31.-t*1.1)); wd=max(wd,D*.0011)*(A.w>1.?1.75:1.); w+=r*position.x*wd; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `varying vec3 w; varying vec4 q; ${HEAD} ${ATMOS} ${FOG} void main(){ float k=q.y, n=vn(vec2(q.x*1.4+q.z*50.,k*13.-t*.40+q.z*90.))*.6+vn(vec2(q.x*3.2+q.z*20.,k*31.-t*.85))*.4; float e=1.-smoothstep(.35,1.,abs(q.x)+(n-.5)*.5), a=e*smoothstep(0.,.03,k)*pow(1.-k,1.6)*smoothstep(.12+.30*k,.58+.25*k,n)*q.w*.70; if(q.z>1.) a=1.-pow(1.-min(a,1.),2.8); if(a<.004) discard; vec3 d=normalize(w-cameraPosition); float s=max(dot(d,SUN),0.); vec3 c=mix(vec3(.030,.032,.038),vec3(.125,.132,.148),k)+vec3(.62,.40,.24)*(.03+.30*pow(s,6.))*(.25+.75*max(0.,q.x*.5+.5)); gl_FragColor=vec4(applyFog(c*(.45+.55*cloudSun(w)),w)*a,a); }` });
    const o = this.smoke = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; scene.add(o);
  }
  /** 画に入る煙の柱だけを、元の並びのまま送る（描く直前。fr は枠）。前は世界中の千本余りを毎コマ全部送っていた（docs/81 §65） */
  miru(fr, c) { const L = this.at, g = this.smoke.geometry, a = g.attributes.A.array, K = this.ks9 ??= new Int16Array(L.length / 4).fill(-1), S = this.sp9 ??= new THREE.Sphere(); let n = 0, k = 0; for (let i = 0; i < L.length; i += 4) { const x = L[i] - c.x, z = L[i + 2] - c.z, d = x * x + z * z; if (d < 196 || d > 9e6) continue; const H = 34 + 44 * L[i + 3]; S.center.set(L[i] + .36 * H, L[i + 1] + .5 * H, L[i + 2] + .23 * H); S.radius = 1.25 * H + 8; if (!fr.intersectsSphere(S)) continue; if (K[n] !== i >> 2) { K[n] = i >> 2; k = 1; a[n * 4] = L[i]; a[n * 4 + 1] = L[i + 1]; a[n * 4 + 2] = L[i + 2]; a[n * 4 + 3] = L[i + 3]; } n++; } g.instanceCount = n; if (k) { const A = g.attributes.A; A.clearUpdateRanges(); A.addUpdateRange(0, n * 4); A.needsUpdate = true; } }
  /** 残す柱だけにする（ato.js）。keep(x, z)。命令の数は変わらない */
  sift(keep) { const L = this.at, N = []; for (let i = 0; i < L.length; i += 4) { if (keep(L[i], L[i + 2])) N.push(L[i], L[i + 1], L[i + 2], L[i + 3]); else for (const u of this.W.upSmoke ?? []) if (u.x === L[i] && u.z === L[i + 2]) u.v = 0; } /* 消えた煙では、もう昇れない */ if (N.length === L.length) return; L.length = 0; for (const v of N) L.push(v); this.columns = L.length / 4; this.ks9 = null; this.gone = (this.gone ?? 0) + 1;
  }
  // ---- 鳥：512m ごとに、いちばん高い所のまわりを回る群れ。近づき過ぎない高さで、滑空と羽ばたきを混ぜる ----
  _birds(scene, U) {
    const A = [], S = [], W = this.W; let T9 = W.itad9; W.itad9 = null; if (!T9) for (T9 of itadaki(W)); let n9 = 0; for (let cz = -5; cz < 5; cz++) for (let cx = -5; cx < 5; cx++) { const b = T9[n9++]; if (b[0] < 9) continue; const sd = cx * 13 + cz * 71, n = 6 + (h1(sd) * 9 | 0), r = 22 + 46 * h1(sd + 1), up = 9 + 26 * h1(sd + 2); for (let i = 0; i < n; i++) { A.push(b[1], b[0] + up, b[2], r); S.push(h1(sd + i * 7.3), h1(sd + i * 3.1 + 5), h1(sd), i / n); } }
    this.wa0 = A.length / 4; for (let i = 0; i < 6 * WA; i++) { A.push(0, 1e6, 0, 13); const k = i % WA; S.push(k / WA, .30 + .05 * (k % 3), 1, k / WA * 1.95); /* 輪いっぱいに散らす（式の a = S.w*2.4 + S.x*1.6） */ } /* 輪を描く席（wa）：使わない間は空の上の遠く（式の中で消える） */
    const g = new THREE.InstancedBufferGeometry(); // 翼は二つ折れ。胴は細い菱形
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .16, 0, 0, -.14, .42, 1, .04, .42, 1, .04, 0, 0, -.14, .95, 2, -.16, 0, 0, .16, -.42, 1, .04, 0, 0, -.14, -.42, 1, .04, -.95, 2, -.16, 0, 0, -.14, 0, 0, .34, .05, 0, 0, 0, 0, -.38, 0, 0, .34, 0, 0, -.38, -.05, 0, 0], 3)); g.setAttribute('A', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('S', new THREE.InstancedBufferAttribute(new Float32Array(S), 4)); g.instanceCount = this.birds = A.length / 4;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: U,
      vertexShader: `attribute vec4 A,S; ${HEAD} varying vec3 w; void main(){ float D=distance(A.xyz,cameraPosition); if(D>1900.){ gl_Position=vec4(2.,2.,2.,1.); return; } float dr=S.z>.5?1.:-1., R=A.w*(.55+.75*S.y), a=t*dr*9.5/R+S.w*2.4+S.x*1.6+S.z*6.28; vec3 c=A.xyz+vec3(sin(a)*R+sin(t*.05+S.z*9.)*R*.6,sin(a*.7+S.x*6.)*3.5+S.y*7.,cos(a)*R*.8);
        vec2 f=vec2(cos(a),-sin(a)*.8)*dr; f=normalize(f); float gl=smoothstep(.35,.7,sin(t*.7+S.x*30.)*.5+.5), fl=sin(t*(9.+3.*S.y)+S.x*40.)*(1.-gl)*.55+.12*gl; float y=position.y<.5?0.:position.y<1.5?.42*fl:.42*fl+.53*sin(fl*1.5-.35*(1.-gl)*cos(t*(9.+3.*S.y)+S.x*40.)); float k=S.z>.999?max(2.4,D*.011):max(.85+.45*S.y,D*.0036); /* 輪を描く海鳥は、700m 先からも輪と読める大きさに保つ */ vec3 p=vec3(position.x,y,position.z)*k; float bk=.35*dr; p.xy=mat2(cos(bk),sin(bk),-sin(bk),cos(bk))*p.xy; w=c+vec3(f.y,0.,-f.x)*p.x+vec3(0.,1.,0.)*p.y+vec3(f.x,0.,f.y)*p.z; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `varying vec3 w; ${HEAD} ${ATMOS} ${FOG} void main(){ gl_FragColor=vec4(applyFog(vec3(.045,.046,.050),w),1.); }` });
    const o = this.flock = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o);
  }
  /** 海鳥の輪：i 番目の輪を、at の上に（null で居なくなる）。拾う物の在る所（hako.js の海図）。鳥の列へ席を足しただけで、命令は増えない */
  wa(i, at) { const a = this.flock.geometry.attributes.A; for (let k = 0; k < WA; k++) at ? a.setXYZ(this.wa0 + i * WA + k, ...at) : a.setXYZ(this.wa0 + i * WA + k, 0, 1e6, 0); a.needsUpdate = true; }
}
