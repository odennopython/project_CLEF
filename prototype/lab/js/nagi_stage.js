// ナギ（prototype/lab_char）を絵の実験室の場面に置く（?nagi）。lab_char のファイルは書き換えず、読み込んで使う。
// 仕組み：lab_char/lab.js の loadVRM() と同じ手順（VRM を読む → nagi.js で作り替え → motion.js の Rig で姿勢）を、ここで最小限に写した。
// 板・揺れるマフラーの尾・ポニーテールの房は lab.js の中にあり（書き出されていない）、ここには無い。
// 陰影は lab_char/shade.js の celMat。色は ENV／SHARED の値を、この場面の光（mat.js の U）から差し替える＝人物を場面の明るさへ落とす（docs/68 柱1・5）。
// シェーダーの文字列は実行時に3か所だけ書き換える：(1) alpha を 0（この場面では alpha＝空の抜け。1 のままだと人物から光芒が出る）、
// (2) 肌の陰と目の陰の固定色（lab_char の明るさ用の定数）を場面の陰色から取る、(3) 肌の線の固定色を線色から取る。
import * as THREE from 'three';
import { U } from './mat.js';

const VRM_URL = 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable/AvatarSample_B.vrm';   // lab_char と同じ（第三者の写し。リポジトリには置かない。docs/72）

export async function placeNagi(scene, world, o = {}) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { VRMLoaderPlugin, VRMUtils } = await import('@pixiv/three-vrm');
  const { ENV, SHARED, celMat } = await import('../../lab_char/shade.js');
  const { Rig, sample } = await import('../../lab_char/motion.js');
  const { buildNagi } = await import('../../lab_char/nagi.js');
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const mv = new THREE.Group(), root = new THREE.Group(); root.rotation.y = Math.PI / 2; mv.add(root); scene.add(mv);   // 模型の +x（進行方向）＝世界の -z
  mv.position.set(...(o.pos || [0.5, 0, -7.5]));
  const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p));
  const gltf = await loader.loadAsync(o.url || VRM_URL), vrm = gltf.userData.vrm; VRMUtils.rotateVRM0(vrm); VRMUtils.combineSkeletons(vrm.scene);
  const v0 = vrm.meta && vrm.meta.metaVersion === '0';
  root.add(vrm.scene); mv.updateMatrixWorld(true);
  const rest = {}, H = vrm.humanoid; for (const n of Object.keys(H.humanBones)) { const nd = H.getNormalizedBoneNode(n); if (nd) rest[n] = root.worldToLocal(nd.getWorldPosition(V())); }
  const rig = new Rig(rest), s = rig.s;
  mv.position.y -= 0.115 * s;   // Rig は板の上に立つ高さ（DECK）を足すので、板なしの分だけ下げる

  // 場面の光へ合わせる（リニア。mat.js の U と同じ単位）
  const sh = (c, k) => new THREE.Color(c.r * k[0], c.g * k[1], c.b * k[2]);
  ENV.sunDir.copy(U.uSunDir.value);
  const amb = new THREE.Color().copy(U.uSkyCol.value).lerp(U.uGndCol.value, 0.5).add(sh(U.uWarmCol.value, [0.12, 0.12, 0.12]));
  ENV.shadeCol.copy(amb).multiplyScalar(1.25);                            // 陰＝壁の陰と同じ空の色（固有色に掛ける）
  ENV.deepCol.copy(amb).multiplyScalar(0.85);
  ENV.sunCol.copy(sh(U.uSunCol.value, [0.55, 0.55, 0.6]));                 // 日向（逆光なので見えるのは縁と横だけ）
  ENV.rimCol.copy(sh(U.uSunCol.value, [1.0, 1.0, 1.1]));                   // 逆光の縁（HDR。ブルームでにじむ）
  ENV.bounceCol.copy(sh(U.uWarmCol.value, [0.9, 1.0, 1.0]));               // 第三の色：夕日に焼けた路面の照り返し
  ENV.lineCol.copy(amb).multiplyScalar(0.55);
  const patch = (fs) => fs
    .replace('gl_FragColor = vec4(col, 1.);', 'gl_FragColor = vec4(col, 0.);')
    .replace('gl_FragColor = vec4(lc, 1.); return;', 'gl_FragColor = vec4(lc, 0.); return;')
    .replace('mix(uShadeCol, vec3(.86,.60,.66), .45)', 'mix(uShadeCol, uShadeCol * vec3(1.9, 1.25, 0.95), .45)')
    .replace('mix(uShadeCol, vec3(1.), .45)', 'mix(uShadeCol, uShadeCol * 1.8, .45)')
    .replace('vec3(.62,.30,.30)', 'uLineCol * vec3(2.0, 1.1, 0.9)');
  const cm = (op) => { const m = celMat(op); m.fragmentShader = patch(m.fragmentShader); return m; };
  const built = buildNagi(vrm, root, rig, { repaint: true, wrinkles: false, gear: true, shape: true, hairLine: true });
  // アトラスの縮小（lab_char は 4096²＝ミップ込み約85MB。スマホのテクスチャの目安 100MB を1枚で使い切るため、ここで 2048² へ縮める。?nagiAtlas=4096 で元のまま）
  if (o.atlas && built.atlas.image && built.atlas.image.width > o.atlas) { const c = document.createElement('canvas'); c.width = c.height = o.atlas; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(built.atlas.image, 0, 0, o.atlas, o.atlas); built.atlas.image = c; built.atlas.needsUpdate = true; }
  const meshes = built.make(cm); SHARED.uThMap.value = built.thMap; SHARED.uUseTh.value = 1;
  const fl = v0 ? -1 : 1, setQ = (nd, q) => nd.quaternion.set(fl * q.x, q.y, fl * q.z, q.w);
  const apply = (dt) => { for (const n in rig.lq) { const nd = H.getNormalizedBoneNode(n); if (nd) setQ(nd, rig.lq[n]); } H.getNormalizedBoneNode('hips').position.set(fl * rig.hipsPos.x, rig.hipsPos.y, fl * rig.hipsPos.z); vrm.update(dt); };
  // 建物の影に入っているか：胸から太陽へ光線を飛ばす（街は動かないので置いた時に1回）
  const chest = V(); const rc = new THREE.Raycaster(); let inShade = false;
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = V();
  const pose = (anim, t) => {
    rig.solve(sample(anim, t, 0)); apply(1 / 60); mv.updateMatrixWorld(true);
    const hq = _q.copy(rig.wq.head).premultiply(root.getWorldQuaternion(_q2));
    SHARED.uHeadR.value.set(1, 0, 0).applyQuaternion(hq); SHARED.uHeadU.value.set(0, 1, 0).applyQuaternion(hq); SHARED.uHeadF.value.set(0, 0, 1).applyQuaternion(hq);
    SHARED.uHeadSize.value = 0.108 * s; SHARED.uHeadPos.value.copy(rig.wp.head).add(_p.set(0, 0.075 * s, 0.012 * s).applyQuaternion(rig.wq.head)).applyMatrix4(root.matrixWorld);
  };
  const N = { mv, root, vrm, rig, meshes, built, ENV, SHARED, inShade: false,
    // 撮影用：待機を warm 秒流して揺れ物（髪・スカートのばね）を落ち着かせる
    settle(anim = 'idle', t = 0.6, warm = 1.2) { if (vrm.springBoneManager) vrm.springBoneManager.reset(); for (let i = 0; i < Math.round(warm * 60); i++) pose('idle', i / 60); if (anim !== 'idle') for (let i = 0; i <= Math.round(t * 60); i++) pose(anim, i / 60); else pose('idle', warm); },
    tick(time) { SHARED.uTime.value = time; },
    stats() { let tris = 0; for (const m of meshes) tris += m.geometry.index ? m.geometry.index.count / 3 : 0; const at = built.atlas.image; return { meshes: meshes.length, tris, atlasPx: at ? at.width : 0, atlasMB: at ? +(at.width * at.height * 4 * 1.333 / 1048576).toFixed(1) : 0, inShade: N.inShade }; },
  };
  N.settle();
  chest.copy(rig.wp.upperChest || rig.wp.chest).applyMatrix4(root.matrixWorld);
  rc.set(chest, U.uSunDir.value.clone()); rc.far = 300;
  const hits = rc.intersectObjects([world.meshes.f0, world.meshes.f1, world.meshes.p].filter(Boolean), false); inShade = hits.length > 0; N.inShade = inShade;
  if (inShade) { ENV.sunCol.copy(ENV.shadeCol).multiplyScalar(1.15); ENV.rimCol.copy(sh(U.uSunCol.value, [0.30, 0.30, 0.36])); }   // 影の中：日向の段は陰に近く、縁は空の光だけ
  return N;
}
