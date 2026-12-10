// vrm_skiptex.js：GLTF の読み手の plugin。VRM の元の絵のうち、組み立ての後に必ず別の絵へ差し替えられる物は、読まない・解かない（docs/127 P1 の 4 周目 B）。
//   差し替え：native.js の loadTex／applyTex が、assets/vrm/tex/<key>/tex.json の materials[材質名][口] にある絵（KTX2）を、その口へ入れる。
//     _ShadeTexture→shadeMultiplyTexture、_SphereAdd→matcapTexture、_EmissionMap→emissiveMap。_BumpMap（normalMap）は必ず外す。
//   読まないのは、VRM0 の materialProperties でその絵を使う全部の（材質・口）が「差し替えられる口」の時だけ。1 か所でも差し替えない口（輪郭の太さ・
//   一覧に無い口・装いで KTX2 を読まない上衣と下衣）で使われる絵は、今までどおり読む。読まない絵の代わりに、中身の無い Texture を返す（描く前に差し替わる）。
//   ?skiptex=0・?perf=0 で前（全部読む）
import * as THREE from 'three';
// _MainTex は読む：差し替えの前に native.js が元の絵の画素を読む（cullHiddenSkin＝肌の α で隠れた面を削る、mirrorProxy＝映り込み・待ち手の代役の頂点の色）。
//   飛ばすと代役の色が変わり、線の殻の焼き（HULL）も外れて組み立てが重くなった（docs/127 §3.13）
const KEYMAP = { _ShadeTexture: 1, _SphereAdd: 1, _EmissionMap: 1 };
export const SKIPTEX = { on: !/[?&](perf|skiptex)=0\b/.test(location.search), stat: { skipped: 0, kept: 0 } };
// man：tex.json（null なら何もしない）、keep：読む材質の名（RegExp、装いの上衣・下衣）
export function skipTexPlugin(man, keep) {
  return (parser) => ({ name: 'KZ_skip_tex',
    loadTexture(ti) {
      if (!SKIPTEX.on || !man) return null;
      if (!this._skip) { const J = parser.json, mp = (J.extensions && J.extensions.VRM && J.extensions.VRM.materialProperties) || [], use = new Map();
        for (const m of mp) { const tp = m.textureProperties || {}, mm = man.materials[m.name];
          for (const [k, t] of Object.entries(tp)) { const ok = !!(m.shader === 'VRM/MToon' && !(keep && keep.test(m.name)) && (k === '_BumpMap' || (KEYMAP[k] && mm && mm[k] !== undefined && man.images[String(mm[k])])));   /* !! ＝ undefined を「未定」と取り違えない（使う口が 1 つでも読むなら読む） */ const u = use.get(t); use.set(t, u === undefined ? ok : u && ok); } }
        this._skip = new Set([...use].filter(([, ok]) => ok).map(([t]) => t)); }
      if (!this._skip.has(ti)) { SKIPTEX.stat.kept++; return null; }
      SKIPTEX.stat.skipped++; const t = new THREE.Texture(); t.name = 'kz_skipped_' + ti; t.userData.kzSkipped = true; return Promise.resolve(t); } });
}
