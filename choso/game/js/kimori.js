// 木守り（docs/39b ⑦「葉が鳥の木」）：塩の原に木を植え続け、鳥が巣を掛けるのを待って、両腕を上げたまま固まった大きな人
//  殻（木の皮と枝）と鳥は、気になる物の班の側（f.ki_ を書く）。こちらは、腕が下りた後の体・技・傷・鎮め（f.ki を書く）
//   f.ki  = { tori: 1 止まってよい／0 飛び立つ, ugoku: 当たるまでの秒, kizu: [骨, 0..1], yasumu: 鎮めを待っている }
//   f.ki_ = { mae: 1 まだ木, wareta: 0..1, tomatta: 0..1 いま体に止まっている鳥の割合 }（無ければ、ここで仮に進める）
//  読み方：鳥は、動く直前に飛び立ち（羽音が前触れ）、傷の所へ一番多く集まる。傷は、斬るたび別の所へ移る。傷でない所は樹皮が受ける
//  葬る道：人が出た後、この人は時々、また腕を上げて木に戻ろうとする。その間は振らない（鳥を潰したくない）。鳥が降り切るまで、斬らず走らず待って、傷へ
//  力で倒す道：鳥が降り切る前でも、いつ斬ってもよい。斬れば鳥は散り、また腕が下りる
import { THREE } from './engine.js';
import { clip, pose, ZERO } from './char.js';
import { MF, STF, COMBOS, rest, mark } from './moves_foes.js';
import { later, snd } from './nushi.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x)), PI = Math.PI;
export const SC = 5;
// ---- 姿。寸法は 1.8m の体のもの（手は胸の関節から） ----
export const KI = pose(ZERO, { yaw: 0, tw: 0, ln: 0, hy: -.02, hx: 0, hp: .44, hh: 0, R: [-.56, 1.11, .17], L: [.70, 1.09, .07], B: [0, 1, .1], two: 0, fL: [.20, 0, .02, 0], fR: [-.17, 0, -.06, 0] });
const K = STF.kimori = pose(ZERO, { yaw: -.10, tw: -.05, ln: .55, hy: -.14, hp: .10, R: [-.46, -.66, .34], L: [.44, -.68, .30], B: [0, -.4, 1], two: 0, fL: [.21, 0, .20, 0], fR: [-.23, 0, -.18, .08] });
const N = pose(K, { ln: .20, hy: -.05, hp: .22, yaw: 0, tw: 0, R: [-.60, .62, .22], L: [.66, .60, .16], fL: [.20, 0, .06, 0], fR: [-.20, 0, -.06, 0] }); // 木に戻ろうとする：腕は肩の上まで。もう高くは上がらない
const k = (ks, o) => clip(K, ks, o);
// 手を「地面からの所」で書く：腰と背の傾きから、胸の関節の座標へ直す（char.js の apply と同じ式）。w：1.8m の寸法で、体の前が +z
const J = { spine: [0, .14, -.03], chest: [0, .17, -.02] }, qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
let B0 = K; const g = (o, w = {}) => { const p = pose(B0, o); B0 = p; const [hx, hy, hz, yaw, tw, ln, sd] = p, q = qe(ln * .3, yaw, sd * .3), c = v(hx, 1 + hy, hz).add(v(...J.spine).applyQuaternion(q)); q.multiply(qe(ln * .35, tw * .45, sd * .35)); c.add(v(...J.chest).applyQuaternion(q)); q.multiply(qe(ln * .35, tw * .55, sd * .35)); q.invert(); const r = { ...o }; for (const s of 'RL') if (w[s]) { const t = v(...w[s]).sub(c).applyQuaternion(q); r[s] = [t.x, t.y, t.z]; } B0 = pose(p, r); return r; };
const kg = (ks, o, base = K) => { B0 = base; return clip(base, ks.map(q => { const { w, ...r } = q; return g(r, w); }), o); };
Object.assign(MF, {
  // 殻が割れて、腕が下りる。長い間上げていた腕は、すぐには曲がらない
  ki_oriru: kg([{ t: .4 }, { t: 1.2, ln: -.06, hp: .20, R: [-.60, 1.05, .22], L: [.72, 1.04, .10], e: 'io' }, { t: 2.0, ln: .10, tw: .12, w: { R: [-.95, 1.55, .20], L: [.86, 2.10, .10] }, hp: .34, e: 'io' }, { t: 2.65, ln: .34, tw: -.10, hy: -.10, w: { R: [-.72, .62, .40], L: [1.00, 1.20, .28] }, hp: .50, e: 'in' }, { t: 3.2, ln: .74, hy: -.22, tw: 0, w: { R: [-.50, .12, .62], L: [.56, .10, .66] }, hp: .36, fL: [.21, 0, .16, 0], fR: [-.23, 0, -.20, .1], e: 'in' }, { t: 3.9, ln: .80, hy: -.24, hp: .10, w: { R: [-.50, .10, .62], L: [.56, .08, .66] }, e: 'io' }, { t: 4.7, ln: .40, hy: -.10, hp: -.16, w: { R: [-.54, .50, .40], L: [.54, .48, .40] }, e: 'io' }, rest(K, 5.5)], {}, KI),
  // 掌を見る：葉は一枚も無い
  ki_te: k([{ t: .8, ln: .34, hy: -.10, R: [-.24, -.10, .56], L: [.24, -.12, .54], hp: .40, e: 'io' }, { t: 1.8, hp: .46, hh: -.18, e: 'io' }, { t: 2.6, hh: .20, e: 'io' }, rest(K, 3.4)], { open: [.6, 2.6] }),
  // 薙ぎ：腰から回し、長い腕が地面のすぐ上を走る
  ki_nagi: kg([{ t: .75, yaw: -.62, tw: -.50, ln: .52, hy: -.16, w: { R: [-1.02, .80, -.40], L: [.10, .62, .70] }, hh: .55, e: 'io' }, { t: 1.34, yaw: -.78, tw: -.68, ln: .60, hy: -.22, w: { R: [-.98, .60, -.62], L: [-.16, .60, .72] }, hh: .75, fL: [.22, 0, .28, 0], fR: [-.24, 0, -.22, .1], e: 'io' }, { t: 1.52, yaw: -.55, tw: -.40, ln: .78, w: { R: [-1.10, .30, .10] }, hh: .4, e: 'in' }, { t: 1.68, yaw: -.10, tw: -.02, ln: .92, hy: -.26, w: { R: [-.52, .08, 1.02], L: [.62, .70, .50] }, hh: .05, e: 'lin' }, { t: 1.86, yaw: .45, tw: .48, ln: .86, w: { R: [.62, .12, .98], L: [.98, .80, .02] }, hh: -.30, fR: [-.22, .02, -.28, .4], e: 'lin' }, { t: 2.40, yaw: .66, tw: .72, ln: .74, w: { R: [1.02, .50, .52], L: [.96, .80, -.20] }, e: 'out' }, { t: 3.05, tw: .60, e: 'io' }, rest(K, 3.9)], { ude: ['R', 1.50, 1.92, 30, 62], mv: [1.24, 1.74, 2.2], track: 1.16, voice: .5, chain: 2.25 }),
  ki_kaeshi: kg([{ t: .55, yaw: .62, tw: .62, ln: .60, hy: -.18, w: { L: [1.02, .78, -.36], R: [-.10, .60, .72] }, hh: -.55, e: 'io' }, { t: 1.06, yaw: .74, tw: .70, ln: .64, hy: -.22, w: { L: [.98, .58, -.60], R: [.14, .58, .74] }, hh: -.7, e: 'io' }, { t: 1.24, yaw: .52, tw: .40, ln: .80, w: { L: [1.10, .30, .12] }, hh: -.35, e: 'in' }, { t: 1.40, yaw: .06, tw: .0, ln: .92, hy: -.26, w: { L: [.50, .08, 1.02], R: [-.64, .70, .48] }, hh: 0, e: 'lin' }, { t: 1.58, yaw: -.42, tw: -.48, ln: .84, w: { L: [-.62, .12, .96] }, hh: .3, e: 'lin' }, { t: 2.15, yaw: -.60, tw: -.68, w: { L: [-.98, .50, .50] }, e: 'out' }, { t: 2.8, e: 'io' }, rest(K, 3.6)], { ude: ['L', 1.22, 1.64, 28, 58], mv: [1.0, 1.46, 1.8], track: .90, voice: .3 }),
  // 叩き：両腕を木の姿まで上げて、下ろす。手は土に埋まり、抜くまで少し掛かる
  ki_tataki: kg([{ t: .85, ln: .12, hy: -.04, hp: .05, R: [-.50, .55, .16], L: [.52, .55, .14], e: 'io' }, { t: 1.55, ln: -.14, hy: .0, hp: -.05, w: { R: [-.38, 2.36, -.06], L: [.38, 2.36, -.06] }, fL: [.20, 0, .10, 0], fR: [-.22, 0, -.18, .1], e: 'io' }, { t: 1.74, ln: -.18, e: 'lin' }, { t: 1.92, ln: .16, w: { R: [-.36, 2.10, .72], L: [.36, 2.10, .72] }, e: 'in' }, { t: 2.05, ln: .62, hy: -.14, w: { R: [-.28, 1.15, 1.16], L: [.28, 1.15, 1.16] }, fL: [.20, .02, .34, 0], e: 'lin' }, { t: 2.17, ln: 1.10, hy: -.32, w: { R: [-.20, .05, 1.14], L: [.20, .05, 1.14] }, hp: -.25, fL: [.22, 0, .36, 0], fR: [-.24, 0, -.24, .4], e: 'lin' }, { t: 3.60, ln: 1.08, w: { R: [-.20, .03, 1.12], L: [.20, .03, 1.12] } }, { t: 4.05, ln: .84, hy: -.24, w: { R: [-.40, .40, .92], L: [.40, .40, .92] }, e: 'io' }, rest(K, 4.8)], { te: [2.16, 36, 78], ude: ['RL', 1.98, 2.18, 32, 74], mv: [1.74, 2.10, 1.6], track: 1.40, voice: .6, ume: [2.2, 3.60] }),
  // 踏む：根の張った足を抜く
  ki_fumi: kg([{ t: .70, ln: .30, hy: -.05, sd: -.16, hx: -.10, w: { L: [.98, .95, .20], R: [-.95, .80, .10] }, fL: [.22, .20, .20, .3], e: 'io' }, { t: 1.18, hy: .0, fL: [.23, .42, .30, .1], hp: .25, w: { L: [1.05, 1.25, .16], R: [-1.02, 1.05, .06] }, e: 'out' }, { t: 1.30, e: 'lin' }, { t: 1.46, ln: .62, hy: -.24, sd: .08, hx: .04, fL: [.22, 0, .34, 0], w: { L: [.92, .60, .40], R: [-.86, .50, .30] }, e: 'in' }, { t: 2.3, e: 'io' }, rest(K, 3.1)], { ashi: [1.45, 26, 60], track: 1.02, voice: .4 }),
  // 払う：足もとの草を払うように、手の甲を自分の足の間へ走らせる。懐に居る者へ
  ki_haki: kg([{ t: .70, yaw: -.30, tw: -.30, ln: .66, hy: -.20, w: { R: [-1.02, .52, .46], L: [.62, .55, .50] }, hh: .30, hp: .25, e: 'io' }, { t: 1.12, yaw: -.42, tw: -.44, ln: .74, hy: -.26, w: { R: [-1.08, .34, .40] }, e: 'io' }, { t: 1.26, e: 'lin' }, { t: 1.42, yaw: -.10, tw: -.10, ln: .92, hy: -.30, w: { R: [-.46, .05, .50], L: [.78, .60, .30] }, hh: .05, e: 'in' }, { t: 1.58, yaw: .20, tw: .22, w: { R: [.22, .05, .46] }, e: 'lin' }, { t: 1.74, yaw: .40, tw: .42, ln: .84, w: { R: [.86, .22, .30], L: [.98, .72, .0] }, hh: -.2, e: 'lin' }, { t: 2.45, e: 'io' }, rest(K, 3.3)], { ude: ['R', 1.32, 1.76, 27, 58], track: 1.0, voice: .4, chain: 2.3 }),
  // 後ろへ：根の足を、土ごと蹴り返す
  ki_ushiro: kg([{ t: .60, ln: .66, hy: -.16, fR: [-.22, .10, .16, -.2], w: { R: [-.72, .62, .60], L: [.70, .60, .60] }, e: 'io' }, { t: .98, ln: .74, fR: [-.20, .20, .26, -.3], hp: .3, e: 'io' }, { t: 1.08, e: 'lin' }, { t: 1.28, ln: .96, hy: -.18, fR: [-.24, .16, -.62, .6], e: 'in' }, { t: 1.80, fR: [-.24, .06, -.50, .5], e: 'out' }, rest(K, 2.7)], { ashi: [1.24, 26, 60, 'R'], track: 0, voice: .3 }),
  // 囲う：両腕を地に開き、鳥を抱くように閉じる。手の内に居ると挟まれる
  ki_kakoi: kg([{ t: .85, ln: .74, hy: -.24, w: { R: [-1.10, .62, .14], L: [1.10, .62, .14] }, hp: -.10, e: 'io' }, { t: 1.50, ln: .90, hy: -.32, w: { R: [-1.20, .12, .26], L: [1.20, .12, .26] }, e: 'io' }, { t: 1.76, ln: .96, w: { R: [-.86, .07, .92], L: [.86, .07, .92] }, e: 'in' }, { t: 2.00, ln: 1.04, hy: -.34, w: { R: [-.14, .07, 1.16], L: [.14, .07, 1.16] }, e: 'lin' }, { t: 3.05, ln: 1.02, e: 'io' }, { t: 3.55, ln: .76, hy: -.24, w: { R: [-.40, .36, .86], L: [.40, .36, .86] }, e: 'io' }, rest(K, 4.3)], { ude: ['RL', 1.56, 2.04, 34, 70], track: 1.18, voice: .5, ume: [2.1, 3.10] }),
  // 種を撒く：腰の袋から掬い、腕を広げて撒く。落ちた所から、塩の若木が突き上がる
  ki_maki: k([{ t: .65, tw: .35, ln: .62, L: [.20, -.56, .26], R: [-.34, -.60, .34], hp: .3, e: 'io' }, { t: 1.0, tw: .40, e: 'lin' }, { t: 1.50, yaw: .40, tw: .50, ln: .22, hy: -.06, L: [.78, .10, -.06], hh: -.4, e: 'io' }, { t: 1.78, yaw: -.10, tw: -.10, ln: .50, L: [.40, .20, .80], hh: 0, fL: [.21, 0, .32, 0], e: 'q' }, { t: 2.04, yaw: -.42, tw: -.45, L: [-.24, -.10, .74], e: 'lin' }, { t: 2.7 }, rest(K, 3.4)], { tane: 1.76, track: 1.45, voice: .7 }),
  // 木に戻ろうとする。前半に一度は短く、人が出た後は長く。腕は震え、鳥が降り切るのを待つ
  ki_modoru: k([{ t: 1.2, ln: .30, hp: .05, R: [-.62, .10, .36], L: [.66, .06, .32], hy: -.08, e: 'io' }, { ...rest(N, 2.4) }, { t: 4.4, hp: .12, hh: .12, e: 'io' }, { t: 7.8, hp: .06, hh: -.10, e: 'io' }, { t: 8.6, ln: .44, R: [-.62, .0, .40], L: [.66, .0, .36], e: 'io' }, rest(K, 9.4)], { matsu: [2.4, 7.9] }),
  ki_hurt: k([{ t: .28, ln: .34, tw: .16, sd: .08, hh: .2, R: [-.56, -.52, .16], e: 'out' }, rest(K, 1.1)], { mv: [0, .25, -.5], uke: 1 }),
  // 崩れ：膝をつき、片手で支える。頭が、人の手の届く所まで下りる
  /* hizaK：名を hiza にすると、oldrek.js が「ひざまずいて待つ人」と見て、その場で立たせてしまう */ ki_stag: kg([{ t: .55, ln: .80, hy: -.44, tw: .10, yaw: 0, w: { R: [-.42, .10, .72], L: [.46, .50, .62] }, hp: .15, fL: [.22, 0, .30, 0], fR: [-.22, .02, -.44, 1.05], e: 'in' }, { t: .85, ln: 1.04, hy: -.50, hp: .28, w: { R: [-.40, .05, .84], L: [.42, .08, .80] }, e: 'out' }, { t: 4.3, ln: 1.02, hp: .20, w: { R: [-.40, .05, .84], L: [.42, .08, .80] }, e: 'io' }, { t: 5.1, ln: .74, hy: -.30, w: { R: [-.46, .26, .66], L: [.46, .30, .66] }, e: 'io' }, rest(K, 5.9)], { open: [.5, 4.5], hizaK: 1 }),
  // 半分：顔の塩が落ち、名が戻る。自分の両手に、巣を探す
  ki_ware: k([{ t: .50, ln: .30, hp: -.35, tw: .20, R: [-.60, -.10, .20], L: [.34, .04, .30], e: 'out' }, { t: 1.2, ln: .66, hy: -.30, hp: .50, R: [-.18, .02, .34], L: [.18, .04, .34], e: 'io' }, { t: 2.2, hp: .46, e: 'io' }, { t: 3.1, ln: .30, hy: -.12, hp: -.40, R: [-.40, -.20, .50], L: [.42, -.20, .50], e: 'io' }, { t: 4.1, hp: -.44, hh: .35, e: 'io' }, { t: 4.9, hh: -.35, e: 'io' }, rest(K, 5.7)], { crack: 1.2 }),
  // 葬られる：膝を折り、袋の種を一粒、土に埋める。両手で覆ったまま、丘になる
  ki_lay: kg([{ t: 1.0, ln: .46, hy: -.30, hp: .35, L: [.22, -.40, .36], w: { R: [-.40, .34, .52] }, fL: [.17, 0, .16, 0], fR: [-.16, .02, -.36, 1.], e: 'io' }, { t: 2.2, ln: .88, hy: -.50, w: { L: [.14, .14, .62], R: [-.30, .08, .60] }, hp: .52, fL: [.15, .03, -.30, 1.], fR: [-.15, .02, -.36, 1.], e: 'io' }, { t: 3.3, ln: 1.02, hy: -.54, w: { L: [.10, .04, .64], R: [-.12, .05, .64] }, hp: .72, e: 'io' }, { t: 5.0, ln: 1.12, hy: -.56, hp: .86, w: { L: [.10, .03, .64], R: [-.12, .04, .64] }, e: 'io' }], { len: 60, umeru: 2.8 }),
  // 力で倒れる：腕を上げようとして、上がらず、前へ
  ki_die: kg([{ t: .9, ln: .10, hp: -.30, R: [-.60, .40, .20], L: [.60, .20, .24], e: 'out' }, { t: 1.7, ln: .40, hy: -.38, w: { R: [-.66, .70, .50], L: [.68, .60, .50] }, fL: [.22, 0, .20, .5], fR: [-.22, .02, -.40, 1.], e: 'in' }, { t: 2.4, ln: 1.10, hy: -.52, w: { R: [-.56, .06, .90], L: [.58, .06, .86] }, hp: .1, e: 'in' }, { t: 3.0, ln: 1.32, hy: -.58, hp: .45, w: { R: [-.62, .01, .92], L: [.62, .01, .88] }, e: 'out' }], { len: 60 })
});
mark({ ki_haki: 'h', ki_nagi: 'h', ki_kaeshi: 'h', ki_tataki: 'v', ki_kakoi: 'h' });
COMBOS.kimori = [{ w: 3, near: 1.3, far: 6.5, c: ['ki_nagi'] }, { w: 2.4, near: 1.3, far: 6.5, c: ['ki_nagi', 'ki_kaeshi'] }, { w: 3.2, near: 1.8, far: 6.5, c: ['ki_tataki'] }, { w: 3, near: 0, far: 2.4, c: ['ki_fumi'], q: 'round' }, { w: 3.4, near: 0, far: 2.2, c: ['ki_haki'] }, { w: 1.8, near: 0, far: 2.2, c: ['ki_haki', 'ki_fumi'], ok: f => f.bare }, { w: 6, near: 0, far: 2.6, c: ['ki_ushiro'], q: 'behind' }, { w: 2.4, near: 1.8, far: 5.6, c: ['ki_kakoi'], ok: f => f.bare }, { w: 2.4, near: 6.0, far: 26, c: ['ki_maki'] }];
// 傷の場所：[骨, 次の骨, 所]。どれも、立ったままの相手に剣の届く高さ（脛・足・垂れた指先）
const KIZU = [['shinL', 'footL', .45], ['handR', 'foreR', -.18], ['footL', 'shinL', .20], ['shinR', 'footR', .40], ['handL', 'foreL', -.18], ['footR', 'shinR', .15]];
const TAMA = [['footL', 'shinL', .15, .42], ['shinL', 'footL', .35, .46], ['shinL', 'footL', 0, .50], ['footR', 'shinR', .15, .42], ['shinR', 'footR', .35, .46], ['shinR', 'footR', 0, .50], ['handL', 'foreL', -.22, .55], ['foreL', 'handL', .62, .46], ['foreL', 'handL', .15, .46], ['handR', 'foreR', -.22, .55], ['foreR', 'handR', .62, .46], ['foreR', 'handR', .15, .46], ['chest', 'neck', .4, 1.15], ['head', 'neck', -.4, .62]];
export function install(E) {
  const { FOES, spawn, finish, FACE, gy, run, shot, pillars } = E, HAVE = E.HAVE ?? new Set(); let me = null, fallT = -9; /* 落ちながらの斬りの、最後の時刻 */
  const at = (f, a, b, u, o) => { const p = f.body.wp(a, o), q = f.body.wp(b, v()); return p.lerp(q, u); };
  const kizuP = f => { const [a, b, u] = f.kz; return at(f, a, b, u, v()); };
  /** 腕の当たり：前のこまからいままで、前腕と手が通った所。跳んでも伏せてもよいように、太さは見た目どおり */
  function ude(f, s, dm, ps, ctx, dake) {
    const { P } = ctx, H = f.ud ??= {}, e = f.body.wp('fore' + s, v()), h = f.body.wp('hand' + s, v()); h.addScaledVector(v().subVectors(h, e).normalize(), .95); const a = H[s]; H[s] = { e, h, t: ctx.T }; if (dake || !a || ctx.T - a.t > .2 || f.hitSet.has(P) || P.dead) return;
    for (let i = 1; i <= 3; i++) for (let j = 0; j <= 8; j++) { const u = j / 8, w = i / 3, x = (a.e.x + (e.x - a.e.x) * w) * (1 - u) + (a.h.x + (h.x - a.h.x) * w) * u, y = (a.e.y + (e.y - a.e.y) * w) * (1 - u) + (a.h.y + (h.y - a.h.y) * w) * u, z = (a.e.z + (e.z - a.e.z) * w) * (1 - u) + (a.h.z + (h.z - a.h.z) * w) * u, r = .40 + P.r, yy = cl(y, P.pos.y + .1, P.pos.y + (P.h ?? 1.8)); if ((x - P.pos.x) ** 2 + (y - yy) ** 2 + (z - P.pos.z) ** 2 < r * r) { if (ctx.hurtMe(dm * f.dmg, ps, f.pos, ps >= 50)) f.hitSet.add(P); return; } }
  }
  const once = (f, n, t) => t !== undefined && f.t >= t && !f.fl[n] && (f.fl[n] = 1);
  function utsu(f, ctx, p, r, dm, ps, big) { const { P } = ctx, q = p.clone(); q.y = gy(q.x, q.z, f.pos.y + 2) + .06; const d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z), n = cl(1.25 - d / 26, 0, 1); ctx.A.slam?.(n * (big ? 1 : .6)); ctx.shake((big ? .62 : .36) * n); ctx.dust(q, big ? 34 : 20, 2.2); ctx.ring(q, r * 1.3, 10, 0); if (!f.hitSet.has(P) && !P.dead && d < r + P.r && Math.abs(P.pos.y - q.y) < 1.6 && ctx.hurtMe(dm * f.dmg, ps, q, 0)) f.hitSet.add(P); }
  /** 傷を次へ移す。いま居る側から遠い方へは飛ばさない：遊び手から見える所を選ぶ */
  function utsuru(f, ctx) { const L = KIZU.filter(q => q !== f.kz), D = L.map(q => at(f, q[0], q[1], q[2], v()).distanceTo(ctx.P.pos) + rnd(0, 5)); let b = 0; D.forEach((d, i) => { if (d < D[b]) b = i; }); f.kz = L[b]; f.kzT = ctx.T; }
  function ai(f, dt, ctx) {
    const { P, T, near, angTo, wrap, inW } = ctx, h = f.k9, S = f.ki_ ??= { mae: 1, wareta: 0, tomatta: 0 }; let c = f.c; if (!f.def?.kini) S.kari = 1; /* 鳥と殻の側が居ない所では、合図をここで進める */ f.hush = 0; me = f; const d = near(f, P);
    for (const [i, q] of TAMA.entries()) at(f, q[0], q[1], q[2], f.parts[i].p); f.ki.kizu[0] = f.kz[0]; f.ki.kizu[1] = Math.max(0, f.kz[2]); f.ki.moto = f.kz[1];
    if (d > 175 && !f.aggro) { f.body.root.visible = false; return; }
    // ---- まだ木 ----
    if (S.kari && S.mae && d < 18 && !P.dead) S.mae = 0; if (S.mae) { f.st = KI; f.c = null; f.cn = ''; f.ki.tori = 1; f.ki.yasumu = 0; f.anim(dt); f.body.root.visible = !!S.kari; return; }
    f.body.root.visible = true; if (!h.oki) { h.oki = 1; f.aggro = 1; f.play('ki_oriru'); f.ki.tori = 0; h.nt = T; } if (S.kari) S.wareta = cl(S.wareta + dt / 2.4, 0, 1);
    if (f.cn === 'ki_oriru') { f.ki.tori = 0; if (f.t > 3.5) f.turn(angTo(f, P), .7, dt); if (once(f, 'z', 3.15)) { utsu(f, ctx, f.body.wp('handR', v()), 1, 0, 0); } return finish(f, dt, ctx, 0, 0); }
    if (!h.st1) { h.st1 = 1; f.st = K; f.cd = 1.4; f.c = null; f.cn = ''; c = null; }
    // ---- 半分：人が出る ----
    const bz = c && !c.hizaK && (c.ude && f.t < c.ude[2] || c.te && f.t < c.te[0] || c.ashi && f.t < c.ashi[0] || c.tane && f.t < c.tane); if (!f.bare && f.hp <= f.max * .5 && h.mise && !bz && f.cn !== 'ki_ware' && !(P.crit === f && P.cn === 'crit')) { f.comb = []; f.open = 0; f.play('ki_ware'); }
    if (f.cn === 'ki_ware') { if (once(f, 'k', f.c.crack)) { f.bare = 1; const p = f.body.wp('head', v()); ctx.dust(p, 20, 1.2); snd(ctx, 'world/salt_spike', p, { dB: 2, r: .7 }); snd(ctx, 'breath/gasp', p, { dB: 6, r: .55 }); ctx.WHO?.know(f.who.id); } f.ki.tori = f.t > 1.6 ? 1 : 0; tomaru(f, S, dt, 0); h.cdm = 3; return finish(f, dt, ctx, 0, 0); }
    // ---- 木に戻る：前半は短く一度（前触れ）、人が出た後は、三手ごと ----
    if (!c && !P.dead && f.cn !== 'ki_modoru' && (f.bare ? h.te >= 3 : !h.mise && (f.hp < f.max * .74 || h.te >= 4))) { h.te = 0; h.nd = 0; f.comb = []; f.play('ki_modoru'); c = f.c; if (!f.bare) h.mise = 1; }
    if (f.cn === 'ki_modoru') {
      f.ki.tori = f.t > 1.4 && !(T < (h.chiru ?? -9)) ? 1 : 0; f.ki.yasumu = f.bare ? 1 : 0; const abare = P.c && P.cn !== 'crit' || Math.hypot(P.vx ?? 0, P.vz ?? 0) > 3.4; if (d < 9 && abare) h.chiru = T + 1.1; tomaru(f, S, dt, T < (h.chiru ?? -9) ? -1 : 1);
      const lim = f.bare ? c.matsu[1] : 4.4, on = P.crit === f && P.cn === 'crit'; if (on && f.t > lim - .1) f.t = lim - .1; if (f.bare && (on || S.tomatta > .8 && inW(f.t, c.matsu))) f.hush = 1; f.open = f.hush ? 1 : 0; if (!f.bare && f.t > lim && f.t < 7.8) { f.ki.tori = 0; f.t = 7.8; } if (h.nd > f.max * .05) { h.nd = 0; f.open = 0; f.ki.tori = 0; f.c = null; f.cn = ''; f.cd = .9; } return finish(f, dt, ctx, 0, 0);
    }
    f.ki.yasumu = 0;
    // ---- 鳥：止まっている間だけ降りる。技が始まれば、当たるずっと前に飛び立つ ----
    const w = c && (c.ude?.[1] ?? c.te?.[0] ?? c.ashi?.[0] ?? c.tane), ume = c?.ume && inW(f.t, c.ume), hz = c?.hizaK && f.t > .6 && f.t < 4.3; f.ki.ugoku = c && w && f.t < w ? w - f.t : -1; f.ki.tori = ume || hz || c?.open && inW(f.t, c.open) || !c && f.cd > .45 ? 1 : 0; tomaru(f, S, dt, f.ki.tori ? 1 : -2.2); if (c && f.cn !== h.cn) { h.cn = f.cn; if (w) h.te = (h.te ?? 0) + 1; } if (!c) h.cn = '';
    // ためらう：人が出た後は、上げた腕に鳥が降りて来る。潰したくなくて、下ろせない。鳥が飛び立った 0.4 秒後に、下りる
    if (f.cn === 'ki_tataki' && f.bare && f.t > 1.60 && f.t < 1.74) { h.ta ??= rnd(.45, 1.0); h.tt = (h.tt ?? 0) + dt; if (h.tt < h.ta + .4) { f.t = 1.62; f.ki.tori = h.tt < h.ta ? 1 : 0; f.ki.ugoku = h.ta + .4 - h.tt + .5; } } else if (f.cn !== 'ki_tataki') { h.ta = undefined; h.tt = 0; }
    // ---- 技 ----
    if (c?.ude && inW(f.t, [c.ude[1] - .08, c.ude[2]])) { if (once(f, 'sw', c.ude[1] - .05)) { ctx.A.swing?.(3.2, 1.2); ctx.dust(f.pos, 10, 1.4); } for (const s of c.ude[0]) if (f.t >= c.ude[1]) ude(f, s, c.ude[3], c.ude[4], ctx); else ude(f, s, 0, 0, ctx, 1); }
    if (once(f, 'te', c?.te?.[0])) { const p = at(f, 'handR', 'handL', .5, v()).addScaledVector(FACE(f), .6); utsu(f, ctx, p, 2.9, c.te[1], c.te[2], 1); const n = f.bare ? 5 : 3; for (let i = 0; i < n; i++) { const a = f.face + (i - (n - 1) / 2) * .34, x = p.x + Math.sin(a) * 4.2, z = p.z + Math.cos(a) * 4.2; shot({ k: 'spike', p: v(x, gy(x, z, f.pos.y + 1.5) + .05, z), r: .95, tell: .42 + .06 * Math.abs(i - (n - 1) / 2), dm: 20 * f.dmg, ps: 34 }); } }
    if (once(f, 'as', c?.ashi?.[0])) { const R = c.ashi[3] === 'R', p = f.body.wp(R ? 'footR' : 'footL', v()); if (!R) p.lerp(f.pos, .35).addScaledVector(FACE(f), .5); utsu(f, ctx, p, R ? 2.4 : 3.3, c.ashi[1], c.ashi[2]); }
    if (once(f, 'ta', c?.tane)) { const n = f.bare ? 9 : 6, a0 = angTo(f, P), D = cl(d, 5, 20); snd(ctx, 'step/gravel', f.body.wp('handL', v()), { dB: 6, r: .8, ref: 10 }); for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, a = a0 + u * .62 + rnd(-.05, .05), r = D + (i % 3 - 1) * 2.1 + (i ? 0 : 0), x = i === (n >> 1) ? P.pos.x : f.pos.x + Math.sin(a) * r, z = i === (n >> 1) ? P.pos.z : f.pos.z + Math.cos(a) * r; shot({ k: 'spike', p: v(x, gy(x, z, f.pos.y + 3) + .05, z), r: 1.0, tell: 1.05 + i % 3 * .16, dm: 22 * f.dmg, ps: 36, stand: 5 }); } }
    if (P.dead && !c) return finish(f, dt, ctx, 0, 0);
    E.brain(f, dt, ctx, { lo: 2.0, hi: 4.8, bk: .9, walk: 2.6, run: 3.8, side: .3, face: .55, cd: f.bare ? [1.0, 1.9] : [1.3, 2.4] });
  }
  /** 鳥の側がまだ無い時の、仮の降り方：降り切るまで約4秒、散るのは半秒 */
  const tomaru = (f, S, dt, s) => { if (S.kari) S.tomatta = cl(S.tomatta + (s > 0 ? dt / 3.8 : s < 0 ? -dt * 2.2 : 0), 0, 1); };
  FOES.kimori = { ready: () => HAVE.has('kimori'), load: () => E.loadChar('kimori').then(() => HAVE.add('kimori')), state: 'candidate', ai,
    make(ctx, d) {
      const f = spawn(Object.create(ctx, { rnd: { value: () => 1 } }) /* 殻と寸法が合うよう、大きさを揺らさない */, d, { kind: 'kimori', mesh: 'kimori', sc: SC, r: .24, h: 1.7, hp: 900, pz: 170, echo: 2600, view: 18, br: .5, tough: 1, step: 2.2, quake: .34, clips: { hurt: 'ki_hurt', stag: 'ki_stag', die: 'ki_die' } }); f.exact = 1; f.kind = 'kimori'; f.tr = 1.15; f.mass = 3; f.named = 1; f.who = d.who ?? { id: 'kini_kimori', see: '鳥の木', who: '木を植えた男', name: '〔仮〕' }; f.end = '木は、鳥に返った'; f.k9 = { te: 0, nd: 0 }; f.h8 = {}; f.st = KI;
      f.ki = { tori: 1, ugoku: -1, kizu: ['shinL', .45], yasumu: 0 }; f.kz = KIZU[0]; f.parts = TAMA.map(q => ({ p: v(), r: q[3] * (SC / 5), kn: q[0], solid: /foot|shin/.test(q[0]) ? 1 : 0 }));
      f.wakeUp = () => { (f.ki_ ??= { mae: 1, wareta: 0, tomatta: 0 }).mae = 0; f.k9.oki = 1; }; // 木の姿（根を張り、歩かず、押されない）を解く。検査が、起きた姿で測るため。本編では、割れるのを仕掛け（mech/ki.js）が決める
      f.onHit = q => {
        if (f.dead) return q; const crit = ctx.P.cn === 'crit', w = kizuP(f), a = q.at, fall = q.hv && q.ps >= 60 && ctx.T - fallT < .15, on = crit || a && a.distanceTo(w) < 1.35 || f.c?.hizaK && f.hitPart && /head|chest/.test(f.hitPart.kn); f.k9.nd += q.dm; let r = q;
        if (!crit) { if (on) { r = { ...q, dm: q.dm * 1.75, ps: q.ps * 1.5 }; f.kzN = (f.kzN ?? 0) + 1; ctx.ichor?.(w, v().subVectors(w, f.pos).setY(.2).normalize(), 26); snd(ctx, 'impact/flesh', w, { dB: 2, r: .7 }); f.ki.kiri = { p: w, t: ctx.T }; if (!f.dead) later(ctx.T + .25, () => f.dead || utsuru(f, ctx)); } else { r = { ...q, dm: q.dm * .62, ps: q.ps * .5 }; ctx.A.play?.('guard/wood', { p: a ?? f.pos, dB: 0, r: .62 }); ctx.dust(a ?? f.pos, 5, .5); } }
        if (fall) { r = { ...r, dm: Math.max(r.dm, q.dm), ps: Math.max(r.ps, f.pz * 1.05) }; f.kzN = (f.kzN ?? 0) + 1; ctx.dust(a ?? f.pos, 14, 1.2); } // 高い所から斬り込むと、どこに当たっても膝が落ちる（樹皮に守られない）。割れる前の体力の底（lim）は、そのまま
        const lim = f.bare ? 0 : f.max * .46; if (lim && f.hp - r.dm < lim) r = { ...r, dm: Math.max(0, f.hp - lim) }; if (f.cn === 'ki_ware' || f.cn === 'ki_oriru') r = { ...r, ps: 0 }; return r; };
      const pl = f.play; f.play = (c, b) => (f.cn === 'ki_ware' && f.t < 4.9 || f.cn === 'ki_oriru') && !f.dead && /hurt|stag/.test(c) ? undefined : pl.call(f, f.laid && (c === f.clips.die || c === 's_die' || c === 'b_die') ? 'ki_lay' : c, b); return f;
    } };
  return { update(dt, ctx) { if (ctx.P?.plunge) fallT = ctx.T; const f = me; if (!f?.dead) return; f.ki.tori = f.laid ? 1 : 0; f.ki.yasumu = 0; if (f.laid && f.cn === 'ki_lay' && f.t > f.c.umeru && !f.fl.um) { f.fl.um = 1; const p = at(f, 'handR', 'handL', .5, v()); snd(ctx, 'step/gravel', p, { dB: 0, r: .7 }); ctx.dust(p, 8, .6); f.ki.umeta = p; } }, clear() { me = null; } };
}
