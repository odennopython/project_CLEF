// 神々の体の道具：置き物の形を読み、体に持たせ、着せる
import { THREE } from '../engine.js';
import { loadMats, makeMat } from '../arms.js';
import { kiseru, load as yoLoad, IRO } from '../yoroi.js';
import { KA } from './kami_mono.js';
import { hodoku } from './kami_hodoku.js';
export const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x));
const got = {};
// 大きな置き物の白い石：塩の粒の絵は大きくすると砂に見えるので、筋の入った滑らかな石に替える。金は日陰でも色が残る
const shiro = m => { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); const a = 'vec3 col=BC[id]*cd/.42;'; if (!s.fragmentShader.includes(a)) return console.warn('白い石の式を入れる所が無い'); s.fragmentShader = s.fragmentShader.replace(a, 'vec3 col=BC[id]*cd/.42; if(id==7){ float s1=vn(vOP.xy*5.+vOP.z*4.1), s2=vn(vOP.zy*15.+vOP.x*9.); float s3=vn(vOP.xz*2.3+vOP.y*1.7); col=mix(vec3(.300,.280,.245),vec3(.155,.145,.130),smoothstep(.42,.75,s3*.7+s2*.3))*(.84+.28*s2); col=mix(col,col*vec3(.60,.61,.66),smoothstep(.05,.0,abs(s1*.7+s2*.3-.5))*.55); nd.b=.66; aN=normalize(gN); } else if(id==12) col=col*.62+vec3(.018,.011,.003);').replace("else if(id==7){ col=mix(col,vec3(.62,.61,.585)", "else if(id==7){ col=mix(col,vec3(.36,.34,.30)"); }; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + 'kami'; };
/** 置き物・武器の形を一つ読む。{ geo, mat, len } */
export const kata = id => got[id] ??= Promise.all([fetch(KA + 'w/' + id + '.json').then(r => r.json()), fetch(KA + 'w/' + id + '.bin').then(r => { if (!r.ok) throw Error('神々の形 ' + id); return hodoku(r); })]).then(async ([j, b]) => {
  await loadMats(j.mats); const g = new THREE.BufferGeometry(); let o = 0; const at = (n, T, s, nm) => { g.setAttribute(n, new THREE.BufferAttribute(new T(b, o, j.v * s), s, nm)); o += j.v * s * T.BYTES_PER_ELEMENT; }; at('position', Float32Array, 3); at('uvm', Float32Array, 2); at('nao', Int8Array, 4, true); at('am', Uint8Array, 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, j.i), 1)); g.computeBoundingSphere();
  const mat = makeMat('sword', .28, id); mat.side = THREE.DoubleSide; mat.envMapIntensity = .50; shiro(mat); return got[id].ok = { geo: g, mat, len: j.len, j }; }).catch(e => { delete got[id]; throw e; });
export const aru = id => got[id]?.ok;
/** 種に要る物をまとめて読む */
export const EK = {}; // foes.js の口（主の側からも使う）
export const junbi = (E, body, yo, W) => Promise.all([(E.load9 ?? EK.load9)(body), ...[].concat(yo ?? []).map(q => yoLoad(IRO[q].mesh ?? q)), ...W.map(kata)]);
export const mono = (par, id, k = 1) => { const q = aru(id), m = new THREE.Mesh(q.geo, q.mat); m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; par.add(m); return m; };
export const motsu = (f, id, k = 1) => { const q = aru(id); f.body.arm(q.geo, q.mat, k, q.len); return f.body.weapon; };
/** 都の者の材：空の映り込みを抑え、肌を荒くする（遊び手の具足には掛けない） */
const kusumu = m => { if (!m || m.ku9) return; m.ku9 = 1; m.envMapIntensity = .50; const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = s => { f?.(s); s.fragmentShader = s.fragmentShader.replace('clamp(R9,.06,1.)', 'clamp(R9*.38+.58,.06,1.)'); }; m.customProgramCacheKey = () => k.call(m) + 'ku'; m.needsUpdate = true; };
/** 着せる。形は読み終えてあるので、次の一呼吸で着く。それまで体を見せない */
export const kiru = (f, yo, o = {}) => { const B = f.body, m = B.mesh; m.visible = false; if (f.body.weapon) f.body.weapon.visible = false; return kiseru(B, yo, o).then(M => { kusumu(M?.material ?? B.yo?.material); m.visible = true; if (f.body.weapon) f.body.weapon.visible = true; o.after?.(M); return M; }); };
const mb = new THREE.Matrix4(), X = v(), Y = v(), Z = v(), qi = new THREE.Quaternion();
/** 体の子にした物を、世界の点 p へ、上 y・面 z の向きで置く */
export function oku(m, body, p, y, z) { Z.copy(z).normalize(); Y.copy(y).addScaledVector(Z, -y.dot(Z)); if (Y.lengthSq() < 1e-5) Y.set(.01, 1, .02); Y.normalize(); X.crossVectors(Y, Z); m.quaternion.setFromRotationMatrix(mb.makeBasis(X, Y, Z)).premultiply(qi.copy(body.root.quaternion).invert()); m.position.copy(p); body.root.worldToLocal(m.position); }
export const UP = v(0, 1, 0);
