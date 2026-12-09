// sk_heavy.js（slice2、docs/121 の質感 B：重さ・迫力）。clash.js（当たりのコマの層の束、docs/101）の上に重ねる層。判定・規則の位置・時刻は変えない（見た目の根のずれは次のコマの頭で引く）。
//   層の名（URL の ?sk= に並べると、その層を切る。例 ?sk=shove,boom。?sk=all で全部切る。開発者モードの「質感 B」でも切り替えられる）：
//   shove＝重さ：受けた側が、当たったコマから押される。量は「打った側の強さ ÷ 受けた側の重さ」。斬り（相手が押される）・弾き（重い得物ほど主人公が押され、足元に擦れの線）・一拍と崩し切り（相手が押される）・被弾。
//          当たったコマで 4 割、3 コマで 8 割まで出て、止めの間は実時間で伸び、解けてから 0.2 秒でほどける。押された向きへ体が少し傾く。
//   tame＝迫力の溜め：とどめの入力から刃が抜けるまで、画を暗く・画角を狭く（寄る）していく。崩し切りは抜いた数コマだけ。大きい瞬間の前を静かにして落差を作る。
//   boom＝迫力の解放：とどめの刃が抜けたコマから 3 コマは画を落とし、相手を通る一文字の光（画の幅）だけを立てる。4 コマ目に露出を跳ねさせ、画角は溜めの寄りのまま止めの間保ち、解けたら広げて戻す（とどめの画は主人公が端に居るので、当たりのコマでは寄せない）。
//          斬った向きの両側へ路面の粒が走る。崩し切りは暗転なしで小さく。
//   entry＝ボスの登場（目の拍。曲と音は質感 C の sk_flow.js と音の担当）：現れたコマ（juice の bossentry）から画を少し沈めて画角をゆっくり寄せ、構えたコマ（sk:beat の bossin）に 2 コマ落として、
//          露出を小さく跳ねさせ、画角を広げて戻す。ボスの足元から両側へ路面の粒が走る。
//   low＝ボスが構えた時の見上げる低い置き場（0.8 秒。相手が動き出したらすぐ戻す。entry が入っている時だけ）。?sk=low で切る。
//   siege＝守りの区間（受け切るまで斬れない型）：受けるたびに相手の構えが段々崩れる（肩と頭が落ち、得物の先が下がり、腰が沈む）。字は出さない。最後の 1 回の前は大きくよろける。
//          予兆と打ちの間は崩れを引く（相手の打ちの形＝合図を変えない。signs.js の崩れの姿勢と同じ引き方）。
//   hibi＝守りの区間で、受けるたびに相手の得物の罅が 1 段ずつ進む（signs.js の得物の割れ＝R.signs の確かめ用の口 st.force に、崩しの値と受けた数の大きい方を渡す）。光らせない（割れの形と、受けるたびに飛ぶ欠片だけ。値は 0.85 まで）。
//   bosscam＝ボスの最後のとどめの間だけ、カメラを自分で置く（統括の B-5 の判定）：ボスの斜め前（主人公が来る側の横）から、ボスの体が画の 1/3 以上。刃が抜けて暗転が明けたら、同じ向きのまま寄る（切り返し）。
//          膝から落ちるまで画に残し、刃が抜けて 0.4 秒で元のカメラへ返す。cam.js は触らない。
//   描く物は足さない（既存の粒の置き場と、画面の合成の既存の値だけ）。光の跳ねは main.js の安全弁（設定「光」・1 秒に 2 回まで）を通った時だけ強める。画角とカメラは設定「動き」（cam.shK）に従う。
import { heftS } from './fx.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KAESHI = (() => { try { return new URLSearchParams(location.search).get('kaeshi') !== '0'; } catch (er) { return true; } })();   // 守り付きの大きい返しを、ふつうの斬りの段に（present.js と同じ旗。?kaeshi=0 で前へ）
const KF = (() => { let y = 1.1, t = -0.12; try { const q = new URLSearchParams(location.search); if (q.has('ukey')) y = +q.get('ukey'); if (q.has('uket')) t = +q.get('uket'); } catch (er) { /* 既定のまま */ } return { y, t }; })();   // 刀の受けの手の高さ・刃の傾き（B-20。撮って決める間の口）
const UKQ = (() => { try { return new URLSearchParams(location.search).get('uke'); } catch (er) { return null; } })(), UKE = UKQ !== '0', UKE_KATANA = UKQ === '1';   // 浅い斬りを相手の受けの姿勢で見せる（docs/121 B-17〜B-20）。棒・大太刀・短い刃は既定（?uke=0 で前へ）。刀は B-20 で直した形の判定が通るまで ?uke=1 の時だけ
export const SK_B = ['shove', 'tame', 'boom', 'entry', 'low', 'siege', 'bosscam', 'hibi', 'kakera'];
// ?sk=…：切る層の名の集まり。他の部隊（質感 A・C）と同じ口を使う（R.skCut＝Set、R.skOff(名)＝切ってあるか）
export function skInit(R) {
  if (R.skOff) return R.skOff;
  const s = new Set(String((R.query && R.query.get('sk')) || '').split(',').map((x) => x.trim()).filter(Boolean)); R.skCut = s;
  R.skOff = (n) => s.has('all') || s.has(n); return R.skOff;
}
export function makeHeavy(o) {
  const { R, fx, cam, camera, hero, getEnemy, THREE, clash, post, FE, ride } = o;
  const off = skInit(R), H = { on: !!(clash && clash.on), act: [], undo: [], tame: { a: 0, to: 0, z: 0, until: 0 }, boom: null, stat: { n: {}, last: null, peak: {} } };
  if (!H.on) return H;
  const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const flashK = () => { const m = R.cfg && R.cfg.motion, v = m && m.flash; return v === 'off' ? 0 : v === 'low' ? 0.5 : 1; };   // 設定「光」（main.js と同じ）
  const shK = () => clamp(cam.shK ? cam.shK() : 1, 0, 1.5);
  const count = (k) => { H.stat.n[k] = (H.stat.n[k] || 0) + 1; };
  const heftOf = () => { const S = R.combat && R.combat.sim && R.combat.sim(); return S && S.E && isFinite(S.E.heft) ? S.E.heft : 1; };
  const dirOf = (e) => { const a = hero.root.getWorldPosition(V()), b = e.root.getWorldPosition(V()), d = b.sub(a).setY(0); if (d.lengthSq() < 1e-6) d.set(0, 0, -1); return d.normalize(); };
  const layer = () => {};   // 音の層（低い帯域の一打・金属の余韻）は外した：音の鳴らし方は音の実装の担当の受け持ち（docs/122）。望む事は docs/121 B-1 §7 に書いた
  // 根の位置を世界の向きで足す・根を世界の軸で傾ける。次のコマの頭で引く（clash.js の shift と同じ考え）
  const shift = (obj, vW) => { const p = obj.parent; let lv; if (!p) lv = vW.clone(); else { p.updateWorldMatrix(true, false); M.copy(p.matrixWorld).invert(); const sc = Math.abs(p.getWorldScale(V()).x) || 1; lv = vW.clone().transformDirection(M).multiplyScalar(vW.length() / sc); }
    obj.position.add(lv); H.undo.push(() => obj.position.sub(lv)); };
  const tilt = (obj, axisW, ang) => { const p = obj.parent, ax = axisW.clone(); if (p) { p.updateWorldMatrix(true, false); M.copy(p.matrixWorld).invert(); ax.transformDirection(M); }
    const q = new THREE.Quaternion().setFromAxisAngle(ax, ang), q0 = obj.quaternion.clone(); obj.quaternion.premultiply(q); H.undo.push(() => obj.quaternion.copy(q0)); };
  const PS = (R.query && R.query.has('skps')) ? +R.query.get('skps') : -1;   // 姿勢の「後ろへ反る」の符号（cr・hr・hd の 2 番目の値）
  // ── shove：押され ──
  //   who＝'e'（相手が押される）／'h'（主人公が押される）、amp＝山（m）、hold＝山のまま保つ秒（止めの長さの見積もり）、lean＝傾き（rad）
  const shove = (who, e, dir, amp, hold, lean, pose) => { if (off('shove') || !(amp > 0.004)) return; H.act.push({ who, e, dir: dir.clone(), amp, hold, lean: lean || 0, pose: pose || null, t: 0 }); if (pose) hook(who === 'h' ? hero : e); count('shove:' + who); H.stat.last = { who, amp: +amp.toFixed(3), hold: +hold.toFixed(3) }; };
  const guardK = (t) => { const up = 1 - Math.exp(-t / 0.03); return t < 0.22 ? up : up * Math.exp(-(t - 0.22) / 0.07); };   // 受けの上乗せ：実時間 0.22 秒保ち、0.07 秒の速さで戻る（0.25 秒前後で戻り始め、0.4 秒でほぼ消える。止めとスローの間も実時間で数える）
  const shoveK = (A, t) => { const up = 1 - Math.exp(-t / 0.03), T1 = A.hold + 0.05; return t < T1 ? up : up * Math.exp(-(t - T1) / 0.2); };
  // 体の応え：姿勢の値（motion.js の P：hp＝腰の位置、hr＝腰の向き、cr＝胸の向き、hd＝頭、rh・lh＝手の位置）へ足す。chars.js が姿勢を解く直前の口（C.poseMod。signs.js の崩れの姿勢と同じ口）に重ねる。
  //   足は板の上に置き直される（IK）ので、腰を下げれば膝が折れ、胸を反らせば上体が折れる＝輪郭の形が変わる。値は毎コマ作り直されるので積み上がらない
  const poseOf = (c, P) => { for (const A of H.act) { if (!A.pose || (A.who === 'h' ? hero : A.e) !== c) continue; const o = A.pose; if (o.guard && !A.cut && (PRED.test(c.animRaw || c.anim || '') || (R.state && R.state.tell))) { A.cut = true; count('uke:cut'); } if (A.cut) continue;   /* 受けの上乗せ（guard）：途中で予兆・打ちの型に入ったら、そこで切る */
    const k = o.guard ? guardK(A.t + 1 / 60) : shoveK(A, A.t + 1 / 60);
    if (o.hpY) P.hp[1] += o.hpY * k; if (o.hpX) P.hp[0] += o.hpX * k; if (o.cr) P.cr[1] += o.cr * k; if (o.hr) P.hr[1] += o.hr * k; if (o.hd) P.hd[1] += o.hd * k;
    if (o.rhY) P.rh[1] = Math.max(0.12, P.rh[1] + o.rhY * k); if (o.lhY) P.lh[1] = Math.max(0.12, P.lh[1] + o.lhY * k); if (o.rhX) P.rh[0] += o.rhX * k; if (o.swFlat && P.sw) { const q = Math.min(1, o.swFlat * k); P.sw[1] += (-0.12 - P.sw[1]) * q; P.sw[0] += (0.9 - P.sw[0]) * q * 0.6; }
    if (o.swUp && P.sw) { const q = Math.min(1, o.swUp * k); P.sw[1] += (0.38 - P.sw[1]) * q; P.sw[0] += (-0.9 - P.sw[0]) * q; P.sw[2] += (0.1 - P.sw[2]) * q; }   /* swUp：得物を、こちらの刃の通り道を横切る向き（斜め〜水平に近い）に立てる。B-18：真上に立てて両手を上げた形は万歳に見えた */
    if (o.lhTo) P.lh[1] += (o.lhTo - P.lh[1]) * Math.min(1, k);
    if (o.rhTo) { const q = Math.min(1, k), dy = o.rel ? P.hp[1] - (A.hp0 === undefined ? (A.hp0 = P.hp[1]) : A.hp0) : 0; for (let i = 0; i < 3; i++) P.rh[i] += (o.rhTo[i] + (i === 1 ? dy : 0) - P.rh[i]) * q; }   /* rel：受けが始まった後の腰の沈みの分だけ手も下げる（B-20。受けの型で体が沈む間、手が決めた高さに残ると、頭の上へ出た。腰の値そのものに付けると胸まで下がった） */   /* rhTo：得物の手を決めた所へ（額の上・体の前＝肘が曲がる） */
    if (o.swTo && P.sw) { const q = Math.min(1, k); for (let i = 0; i < 3; i++) P.sw[i] += (o.swTo[i] - P.sw[i]) * q; }
    if (o.gp && P.sw) { const q = Math.min(1, k), l = Math.hypot(P.sw[0], P.sw[1], P.sw[2]) || 1; for (let i = 0; i < 3; i++) P.lh[i] += (P.rh[i] + P.sw[i] / l * o.gp - P.lh[i]) * q; } } };   /* gp：もう片方の手を得物に添える（握りから得物の向きへ m。motion.js の添えと同じ式。姿勢の口は添えの計算の後に呼ばれるので、ここで置き直す） */   /* lhTo：もう片方の手を胸の高さへ（峰に添える高さ） */   // swFlat：得物の向きを寝かせる（手から力が抜けて倒れる）
  // 守りの区間の崩れ（siege）：p＝受けた数÷要る数。v は p へ 0.25 秒で寄る。pw＝予兆・打ちの間は 0 へ（合図の形を変えない）
  const PRED = /^rv_.*_[ts][A-Z]*$|^k_|^intro$/;
  const siegePose = (c, P, dt) => { const G = H.siege; if (!G || G.e !== c) return; const bad = PRED.test(c.animRaw || c.anim || ''); G.pw += ((bad ? 0 : 1) - G.pw) * (1 - Math.exp(-Math.max(0, dt) * (bad ? 14 : 3)));
    G.v += (G.p - G.v) * (1 - Math.exp(-Math.max(0, dt) / 0.25)); const v = G.v * (0.35 + 0.65 * G.pw), k = G.v * G.pw; if (G.v < 0.01) return;   // 予兆と打ちの間：腰と上体の崩れは 35% まで引く（全部残すと、沈んだ体で得物の振り上げの形が変わった＝撮って確かめた）。得物と手は全部引く G.ph += Math.max(0, dt) * Math.PI * 2 * (0.6 + 0.9 * G.v); const br = Math.sin(G.ph) * v;
    // 腰の沈み・上体と頭の落ちは、打ちの間も残す（相手は守りの区間の間ほぼ打ち続けるので、引くと何も見えなかった）。得物と手の下がりだけ、予兆と打ちの間は引く（合図＝得物の動きは変えない）
    // 通り道は 5 つ（docs/124 §3 の 5）：(1) 腰の沈み (2) 上体と頭の落ち・肩の上下 (3) 得物の先（予兆の外では下がったまま） (4) 板の揺れと体の横ぶれ (5) 息の粒（下の siegeTick）
    const sw = Math.sin(G.ph * 0.53 + 1.1) * v;
    P.hp[1] -= 0.3 * v + 0.03 * br; P.hp[0] += 0.06 * sw; P.cr[1] -= PS * (0.46 * v + 0.09 * br); P.cr[2] += 0.12 * sw; P.hd[1] -= PS * 0.4 * v;
    P.rh[1] = Math.max(0.12, P.rh[1] - 0.7 * k); P.lh[1] = Math.max(0.12, P.lh[1] - 0.45 * k); P.bd[1] += 0.14 * sw * G.pw; P.bd[0] += 0.05 * br * G.pw; };
  // 息の粒：崩れが進むほど間を詰めて、頭の前へ白い粒（既存の粒の置き場）
  const siegeTick = (rdt) => { const G = H.siege; if (!G || G.v < 0.25 || !fx.motes || !ride || !G.e || G.e.disposed || !G.e.root.visible) return; G.bt = (G.bt || 0) - rdt; if (G.bt > 0) return; G.bt = 0.9 - 0.55 * G.v;
    const hp = G.e.head ? G.e.head(V()) : null; if (!hp) return; const lp = ride.worldToLocal(hp); fx.motes(lp, Math.round(3 + 5 * G.v), null, 0.08); };
  const hook = (c) => { if (!c || (c._skPose && c.poseMod === c._skPose)) return;   /* _skPose が無い時は必ず付ける（主人公は他の姿勢の口を持たない＝未定義どうしが等しくなり、付かなかった。B-13 で発見） */ const inner = c.poseMod; c._skPose = (P, dt) => { if (inner) inner(P, dt); try { poseOf(c, P); siegePose(c, P, dt); } catch (er) { /* 姿勢の足しが無くても進む */ } }; c.poseMod = c._skPose; };
  // 路面の擦れ：押された足元から、押された向きの逆へ短い線（既存の粒の置き場）
  const skid = (c, dir, n, k) => { if (!fx.streak || !ride) return; const lp = ride.worldToLocal(c.root.getWorldPosition(V())); lp.y = 0.03; const d = dir.clone().multiplyScalar(-k); fx.streak(lp, V().set(d.x, 0.35, d.z), null, n, 0.5, 0.3); };
  R.bus.on('k', (d) => { if (!d || !d.type) return; const e = getEnemy(); if (!e || e.disposed || !e.root.visible) return;
    const heft = heftOf(), s = heftS(heft), dir = dirOf(e), back = dir.clone().negate();
    switch (d.type) {
      case 'cut': {   // 斬りが入る：相手が斬られた向きへ。大きい斬りは 30 cm・傾き 11°、普通 12 cm・5°、硬い構えに浅い太刀は 4 cm。重い相手ほど動かない
        const kae = !!(d.ward && d.big && KAESHI), big = !!d.big && !kae, shallow = !!d.ward && !d.big, amp = (big ? 0.5 : shallow ? 0.04 : 0.16) / s;   /* docs/121 B-15・B-16：守り付きの大きい返しの押されも、ふつうの斬りの段へ */
        // 浅い斬りを相手の体で見せる（docs/121 B-17〜B-19。旗 ?uke=1 の裏）：浅い斬りは主人公の背中に隠れて「何も起きなかった」に見えた（B-13）。頭の上の光（B-16）は天使の輪に見えて不合格。
        //   光と色は足さない。present.js が出す受けの型（uke）に、姿勢の口で上乗せする：得物を持つ手だけを上げ、得物をこちらの刃の通り道を横切る向きに頭の上で構え（主人公に隠れない）、もう片方の手は胸の高さ、上体を半歩こちらへ押し返し、0.15 秒止めてから戻す
        const Sm = R.combat && R.combat.sim && R.combat.sim(), E0 = (Sm && Sm.E) || {}, wp = E0.wpn || E0.id || '', fb = /^tei/.test(wp) || /^rv_tei_/.test(e.animRaw || '') ? 'teisoku' : /^nek/.test(wp) || /^rv_nek_/.test(e.animRaw || '') ? 'neko' : /odachi/.test(wp) ? 'odachi' : 'katana';   /* 相手の得物（戦いの表には名前が無いので、相手の値と型の名前の頭から） */
        if (UKE && shallow && (fb !== 'katana' || UKE_KATANA)) { const busy = (Sm && Sm.action && !Sm.action.resolved) || (R.state && R.state.tell) || PRED.test(e.animRaw || e.anim || '');   /* 予兆と打ちの間に当たった時は出さない（予兆の形を崩さない事が最優先） */
          count(busy ? 'uke:skip' : 'uke');
          if (!busy) { const hh = 1.5;   // hh＝額の上の高さ（姿勢の値の物差し。姿勢の値は骨組みに合わせて当てられるので、背丈の違う相手でも体に対する割合は同じになる。その場の頭の位置から取る案は、受けの型で体が沈む間の値が合わず採らなかった）
            // 受けの型（B-19）：肘を曲げ、手は額の上・体の前。棒＝両手を肩幅に開いて頭の上に水平。刀・大太刀＝柄の手は額の上、もう片方の手は刃の中ほどの峰に添える（受け太刀）。短い刃＝B-18 の形のまま
            const pose = fb === 'neko' ? { swUp: 2.5, rhY: 0.6, lhTo: 1.12, cr: -PS * 0.3, hd: -PS * 0.12, hpY: -0.07, guard: 1 }
              : fb === 'teisoku' ? { rhTo: [-0.3, hh + 0.06, 0.3], swTo: [1, 0.04, 0.02], gp: 0.46, cr: -PS * 0.22, hd: -PS * 0.1, hpY: -0.06, guard: 1 }
              : fb === 'odachi' ? { rhTo: [-0.24, hh + 0.04, 0.3], swTo: [0.86, 0.42, 0.06], gp: 0.46, cr: -PS * 0.22, hd: -PS * 0.1, hpY: -0.06, guard: 1 }
              : { rhTo: [-0.26, KF.y, 0.34], swTo: [1, KF.t, 0.06], gp: 0.34, rel: 1, cr: -PS * 0.22, hd: -PS * 0.1, hpY: -0.06, guard: 1 };   /* 刀（B-20）：頭の上に斜めに掲げる形は上段の振りかぶり（＝予兆）と同じ形に読めた。手は顔の高さ、刃は水平に近く切先をやや下げて、顔の前で横に受ける（十文字受け）。頭より上に上げない */
            shove('e', e, back, 0.1 / s, 0.15, 0, pose); } break; }
        // 画面の上で読める向きへ（統括の B-3 の判定：背中側の高いカメラでは、後ろへの反りは奥行きに潰れる）：押す向きに画面の横を足す＝相手は板ごと斜め後ろへ 1 足ぶん滑る。得物の腕は上へ大きく跳ねる
        const rt = V().set(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize(), sg = rt.dot(e.root.getWorldPosition(V()).sub(hero.root.getWorldPosition(V()))) >= 0 ? 1 : -1, dir2 = shallow ? dir : dir.clone().addScaledVector(rt, sg * 0.9).normalize();
        shove('e', e, dir2, amp, big ? 0.15 : 0.08, (big ? 0.07 : 0.03) / s, shallow ? null : { cr: PS * (big ? 0.5 : 0.24) / s, hr: PS * (big ? 0.16 : 0.08) / s, hd: PS * (big ? 0.3 : 0.15) / s, rhY: big ? 0.55 : 0.22, hpY: big ? -0.05 : -0.02 });   /* 上体が腰から後ろへ折れる（大きい斬り 29°＋腰 9°）。根の傾きは小さく */
        if (big) skid(e, dir2, 10, 3.5);   // 足元の擦れの線（B-3 から、行末の注釈に飲み込まれて一度も出ていなかった。B-15 で直した。向きは実際に滑る向き dir2）
        if (big) layer('stamp', { gain: 0.85, rate: 0.6, lp: 320 }); else if (!shallow) layer('stamp', { gain: 0.3, rate: 0.78, lp: 420 });
        break; }
      case 'parry': case 'perfect': { if (heft < 0.5) break;   // 弓（矢を弾く）は押されない
        const pf = d.type === 'perfect';   // 弾き：主人公が相手の得物の重さの 2 乗で押される（刀 3 cm・大太刀 23 cm・傾き 6° を clash.js の段に足す）。一拍は半分、代わりに相手が押し返される
        const ah = Math.max(0, 0.09 * heft * heft - 0.06) * (pf ? 0.5 : 1); shove('h', e, back, ah, s * (pf ? 6 : 3) / 60, 0.45 * ah); if (ah > 0.05) skid(hero, back, 8, 3);
        if (pf) shove('e', e, dir, 0.07 / s, s * 6 / 60, 0.06 / s);
        if (heft >= 1.3) layer('parry', { gain: 0.3, rate: 0.6, verbK: 2.2, lp: 2400 });   // 重い得物：低く長い金属の余韻
        break; }
      case 'hit': shove('h', e, back, 0.05 * heft, 2 / 60, 0.04 * heft); break;   // 被弾：重い得物ほど大きく
      case 'kuzushi': { shove('e', e, dir, 0.14 / s, 0.5, -0.1 / s, { hpY: -0.3 / s, cr: -PS * 0.55 / s, hr: -PS * 0.2 / s, hd: -PS * 0.3, rhY: -0.6, lhY: -0.35 });   // 崩し切り：上から叩き落とされ、相手は後ろへずれながら前へつんのめる（板の尾が浮く）。崩れた形を当たりのコマから、ゆっくりの間（0.5 秒）保つ
        skid(e, dir, 12, 3); layer('stamp', { gain: 0.95, rate: 0.55, lp: 300 }); layer('don', { gain: 0.45, rate: 0.8 }); boom('kuzushi', e, dir, 6); break; }
      case 'iaiDraw': if (d.kind === 'kuzushi') tame(0.34, 0, 0.25, 0.05); break;   // 崩し切り：抜いてから叩き落とすまでの数コマだけ暗く（外れても 0.25 秒でほどける）
      case 'issen': tame(d.final ? (isBoss() ? 0.62 : 0.5) : 0.3, d.final ? (isBoss() ? -3.5 : -2) : -1, 2.0); break;   // ボスの最後のとどめは深く   // とどめ：入力から刃が抜けるまで暗く・寄る
      default: break;
    } });
  const isBoss = () => { try { const S = R.combat.sim(), F = R.combat.FIGHTS; return !!(S && F && F[S.ei] && F[S.ei].boss); } catch (er) { return false; } };
  // ── tame：溜め（暗さ a、画角の寄り z 度。until 秒を過ぎたらほどける）──
  const tame = (to, z, dur, tau) => { if (off('tame')) return; const T = H.tame; T.to = to; T.zTo = z; T.until = dur; T.tau = tau || 0.14; T.zTau = 0; count('tame'); };
  // ── boom：解放（刃が抜けたコマ）──
  const boom = (kind, e, dir, stopN) => { const T = H.tame, z0 = T.z; T.to = 0; T.zTo = 0; T.until = 0; T.a = 0; T.z = 0;   // 溜めは同じコマで 0 へ（切ってあっても戻す）
    if (off('boom')) return; count('boom:' + kind); const big = kind === 'issen';   // 溜めの寄り z0 は止めの間そのまま保ち、解けてから広げる
    const fk = flashK(), ok = !!(FE && FE.kick >= 0.2 && FE.kickT < 0.05), k1 = ok ? Math.min(0.31, FE.kick * (big ? 1.05 : 1.2)) : 0;   // 上限 +31%（統括の判定：+62% では昼の画の 3 割が白く飛んだ）   // 露出の跳ね：安全弁（main.js）を通った物だけ強める
    // とどめ：刃が抜けたコマから 3 コマは画を落とし（暗い中に一文字の光だけ）、4 コマ目に明るさを跳ねさせる＝静けさから解放への落差。設定「光」が弱い・なしの時は落とす量を減らす・無くす
    H.boom = { t: 0, f: 0, hold: (stopN || 0) / 60, z: (off('boom') ? 0 : z0) + (big ? 0 : -2.5), out: big ? 3.5 : 2, dark: big ? (isBoss() ? 5 : 3) : 0, dk: big ? 0.5 + (isBoss() ? 0.36 : 0.3) * fk : 0, k1, kd: big ? 0.24 : 0.16 };
    if (big && ok) FE.kick = 0; else if (ok) { FE.kick = Math.max(FE.kick, k1); FE.kickD = Math.max(FE.kickD, 0.16); }
    if (big && fx.slash && e.chest) fx.slash(e.chest(V()), 12, 0.24, 0.36, 1.2, 0.45);   // 相手の体の奥（0.45 m）に置く＝体は光に被られず、影の形で線を切る（隠れ率を上げない）
    if (ride && e && fx.streak) { const lp = ride.worldToLocal(e.root.getWorldPosition(V())); lp.y = 0.03; const sd = V().set(-dir.z, 0, dir.x), n = big ? 22 : 10, v = big ? 8 : 5;   // 斬った向きの両側へ、路面の粒が走る
      fx.streak(lp, V().set(sd.x * v, 0.5, sd.z * v), null, n, 0.6, 0.45); fx.streak(lp, V().set(-sd.x * v, 0.5, -sd.z * v), null, n, 0.6, 0.45);
      if (big && fx.splash) fx.splash(lp, 30, 1.5); if (big && fx.motes) fx.motes(lp.clone().add(V().set(0, 0.8, 0)), 14, null, 0.7); } };
  // ── siege：守りの区間。mod:count（n＝受けた数、of＝要る数）ごとに崩れを 1 段進める。最後の 1 回の前（n＝of−1）は大きくよろけ、足元の粒を増やす ──
  R.bus.on('mod:count', (d) => { if (!d || !(d.of > 1) || off('siege') || R.skCut.has('siegeB')) return;   /* siegeB：質感 C の同じ名の切り替えと分けて、この層だけ切る（比べ用） */ const e = getEnemy(); if (!e || e.disposed) return;
    if (!H.siege || H.siege.e !== e) H.siege = { e, p: 0, v: 0, pw: 1, ph: 0 }; const G = H.siege, last = d.n === d.of - 1; G.p = clamp(d.n / (d.of - 1), 0, 1); hook(e); count('siege');
    const dir = dirOf(e); if (ride && fx.streak) { const lp = ride.worldToLocal(e.root.getWorldPosition(V())); lp.y = 0.03; fx.streak(lp, V().set(dir.x * 3, 0.5, dir.z * 3), null, 4 + 3 * d.n, 0.9, 0.35); if (last && fx.splash) fx.splash(lp, 20, 1.3); }
    if (last) shove('e', e, dir, 0.16, 0.25, 0, { hpY: -0.1, cr: PS * 0.3, hd: PS * 0.25 }); });   // 最後の 1 回の前：一度のけぞってから、深く崩れた構えへ
  // 罅：受けた数 n、要る数 of。1 回ごとに 1 段（0.2＋0.65×n÷(of−1)）。欠片は signs.js が値の跳びで飛ばす（既存）
  R.bus.on('mod:count', (d) => { if (!d || !(d.of > 1) || off('hibi')) return; const e = getEnemy(); if (!e || e.disposed) return; { const q = clamp(d.n / (d.of - 1), 0, 1); H.hibi = { e, c: 0.2 + 0.65 * q }; } count('hibi'); });   // 割れの値：1 回目 0.36 → 最後の 1 回の前 0.85。光らせない（金の光は「とどめが入る」の合図。守りの区間で出すと意味が壊れ、予兆の閃きも埋めた＝統括の B-7 の判定）   // g＝裂け目の光の段（1 回目から薄く光り、回を追って強く。最後の 1 回の前は「とどめが入る」の光）
  const hibiStep = () => { const G = R.signs && R.signs.st; if (!G) return; const B = H.hibi; if (!B || off('hibi') || B.e !== getEnemy() || B.e.disposed) { if (H.hibiOn) { G.force = null; H.hibiOn = false; } if (B && (B.e !== getEnemy() || B.e.disposed)) H.hibi = null; return; }
    const en = R.state && R.state.enemy, po = en && isFinite(en.posture) ? en.posture : 0; const br = !!(en && en.st === 'broken'); G.force = [br ? Math.max(po, B.c) : Math.min(0.85, Math.max(po, B.c)), br]; H.hibiOn = true; };   // 守りの区間の間は 0.85 まで（0.86 を越えると signs.js が薄い光を付ける）。崩れきった時だけ既存の光   // signs.js は光を毎コマ 0 へ寄せるので、段の値を毎コマ入れ直す
  const siegeEnd = () => { if (H.siege) H.siege.p = 0; };
  R.bus.on('mod:release', siegeEnd); R.bus.on('mod:off', siegeEnd); R.bus.on('mod:on', () => { H.siege = null; });
  // ── entry：ボスの登場 ──
  R.bus.on('juice', (d) => { if (d && d.kind === 'bossentry' && !off('entry')) { const T = H.tame; T.to = 0.2; T.zTo = -4; T.until = 9; T.tau = 0.5; T.zTau = 1.6; count('entry:in'); } });
  R.bus.on('sk:beat', (d) => { if (!d || d.kind !== 'bossin') return; const T = H.tame, z0 = T.z, was = T.to > 0 || T.a > 0.01; T.to = 0; T.zTo = 0; T.until = 0; T.a = 0; T.z = 0; T.zTau = 0;
    if (off('entry') || !was) return; count('entry:beat'); const fk = flashK(), e = getEnemy();
    if (e && !e.disposed && !off('low') && lowOn()) { H.low = { t: 0, e, out: 0 }; count('entry:low'); }
    H.boom = { t: 0, f: 0, hold: 2 / 60, z: z0, out: 4, dark: 2, dk: 0.35 + 0.25 * fk, k1: 0.24 * fk, kd: 0.2 };   // 露出の跳ねは +24% まで（main.js の安全弁の閾値 +25% の下）
    if (ride && e && !e.disposed && fx.streak) { const lp = ride.worldToLocal(e.root.getWorldPosition(V())); lp.y = 0.03; const d2 = dirOf(e), sd = V().set(-d2.z, 0, d2.x);
      fx.streak(lp, V().set(sd.x * 7, 0.4, sd.z * 7), null, 18, 0.7, 0.5); fx.streak(lp, V().set(-sd.x * 7, 0.4, -sd.z * 7), null, 18, 0.7, 0.5); if (fx.splash) fx.splash(lp, 22, 1.4); } });
  // 見上げる低い置き場（統括の条件：ボスが構えたコマから、最初の予兆の 0.3 秒前までに戻り終える）。0.1 秒で入り、0.4 秒保ち、0.3 秒で戻る（計 0.8 秒）。
  //   相手が動き出した・予兆・打ち・こちらの入力の出来事が来たら、その場で 0.08 秒で戻す。cam.js は触らない（clash.js と同じく、解いた後のカメラへ足して次のコマの頭で引く）
  R.bus.on('k', (d) => { if (H.low && d && /^(estep|tell|strike|touch|swing|eflow|eleap|iai|hit)$/.test(d.type)) H.low.out = 1; });
  const lowOn = () => H.lowOn !== false;   // 既定で入る（統括の了解 2026-12-09）。開発者モードの「見上げ」で切れる。?sk=low でも切れる
  const lowK = (L) => { const t = L.t; return t < 0.05 ? Math.sin(Math.PI / 2 * t / 0.05) : t < 0.5 ? 1 : t < 0.8 ? 0.5 * (1 + Math.cos(Math.PI * (t - 0.5) / 0.3)) : 0; };
  const lowStep = (rdt) => { const L = H.low; if (!L) return; L.t += rdt; if (L.out) { L.ko = (L.ko === undefined ? lowK(L) : L.ko) * Math.exp(-rdt / 0.08); } const k = (L.out ? L.ko : lowK(L)) * Math.min(1, shK() + 0.5);
    if (L.t > 0.82 || (L.out && k < 0.01) || !L.e || L.e.disposed || !L.e.root.visible) { H.low = null; return; }
    const g = L.e.root.getWorldPosition(V()), cw = camera.getWorldPosition(V());
    if (!L.d) { const d0 = cw.clone().sub(g).setY(0); if (d0.lengthSq() < 1e-6) return; L.d = d0.normalize(); }   // 寄る向きは入りのコマで決めて固定（コマごとに構図が動かない）
    const d = L.d, sc = (L.e.s || 1), lf = V().crossVectors(UP, d).normalize();   // lf＝カメラから見た右（up × d）
    // 構図（統括の B-4 の判定）：膝下で切り、頭の上に空を残す。体の中心は画の中央より少し右に固定＝狙いを相手の左（画面の左）へ 0.08 m ずらす（縦画面は横の画角が狭い。0.22 m では体が右端で切れた）
    const tgt = g.clone().addScaledVector(d, 3.3).setY(g.y + 0.36), look = g.clone().addScaledVector(lf, -0.08).setY(g.y + 1.3);   // 距離と高さは実寸（人物の係数 s は掛けない：掛けると近すぎて腰で切れた）
    const p0 = camera.position.clone(), q0 = camera.quaternion.clone(), par = camera.parent; let pl = cw.clone().lerp(tgt, k); const m = new THREE.Matrix4().lookAt(pl, look, UP), qw = new THREE.Quaternion().setFromRotationMatrix(m);
    if (par) { par.updateWorldMatrix(true, false); pl = par.worldToLocal(pl); qw.premultiply(par.getWorldQuaternion(new THREE.Quaternion()).invert()); }
    camera.position.copy(pl); camera.quaternion.slerp(qw, k); camera.updateMatrixWorld(true); H.undo.push(() => { camera.position.copy(p0); camera.quaternion.copy(q0); }); H.stat.low = +k.toFixed(3); };
  // ── bosscam：ボスの最後のとどめのカメラ ──
  R.bus.on('k', (d) => { if (!d) return; if (d.type === 'issen' && d.final && isBoss() && !off('bosscam')) { const e = getEnemy(); if (!e || e.disposed) return;
      const f = dirOf(e), sd = V().set(-f.z, 0, f.x), cw = camera.getWorldPosition(V()), g = e.root.getWorldPosition(V()); { const a = ride ? ride.worldToLocal(g.clone().add(sd)) : null, b = ride ? ride.worldToLocal(g.clone().sub(sd)) : null; if (a && b ? Math.abs(b.x) < Math.abs(a.x) : sd.dot(cw.clone().sub(g)) < 0) sd.negate(); }   // 道の中央の側の横（今のカメラの側にすると、道端の相手で建物の中に入った＝撮って気付いた）
      H.bc = { e, t: 0, f, sd, cutAt: -1 }; count('bosscam'); shove('e', e, f, 0.02, 2.5, 0, { swFlat: 1.6, rhY: -0.5 }); }   // とどめの入力で、杖が手から力が抜けて倒れる（統括の B-6 の判定：立てた杖が画を縦に二分した）
    else if (H.bc && (d.type === 'victory' || d.type === 'fightEnd' || d.type === 'arrive')) H.bc = null; });
  const bossCamStep = (rdt) => { const B = H.bc; if (!B) return; B.t += rdt; const e = B.e; if (!e || e.disposed || !e.root.visible) { H.bc = null; return; }
    if (B.cutAt < 0 && H.boom && H.boom.dark) B.cutAt = B.t;   // 刃が抜けたコマ
    const after = B.cutAt >= 0 ? B.t - B.cutAt : -1, falling = !!(e.ext && e.ext.tq); if (falling && !B.fallAt) B.fallAt = B.t;
    if (B.t > 4 || (B.fallAt && B.t - B.fallAt > 0.5)) { H.bc = null; return; } if (B.ret === undefined && (after > 0.22 || B.fallAt)) B.ret = 0; if (B.ret !== undefined) { B.ret += rdt; if (B.ret >= 0.22) { H.bc = null; return; } }   /* 刃が抜けて 0.44 秒で返し終える：その後の反りの光（既存）が体を覆う前に（0.8 秒保った版は隠れ率 0.16〜0.18 になった） */   // 返しは 0.4 秒かけて引いてから返す（切って戻すと、遠く小さい画へ飛んだ）   // 刃が抜けて 0.4 秒（膝が落ちきるまで）で元のカメラへ返す。その後の反りの光（既存）は、寄った画では体を 2 割覆った
    const g = e.root.getWorldPosition(V()), close = after >= 5 / 60;   // 暗転（5 コマ）が明けたら寄る
    const ru = B.ret !== undefined ? (() => { const x = Math.min(1, B.ret / 0.22); return x * x * (3 - 2 * x); })() : 0;   // 返しの 0.22 秒：同じ向きのまま後ろ上へ引き、奥の主人公を画に入れてから元のカメラへ返す（2 つのカメラの間を補間すると、壁と鉢の中を通った＝撮って気付いた）
    const pos = g.clone().addScaledVector(B.f, (close ? -2.0 : -2.5) - 2.6 * ru).addScaledVector(B.sd, (close ? 1.5 : 1.7) + 1.2 * ru).setY(g.y + (close ? 0.75 : 0.9) + 0.9 * ru), look = g.clone().addScaledVector(B.sd, close ? 0 : -0.25).setY(g.y + (close ? 0.7 : 0.8));   // ボスは崩れて低い（頭 1 m 前後）ので、狙いも低く
    const p0 = camera.position.clone(), q0 = camera.quaternion.clone(), par = camera.parent; let pl = pos; const qw = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, look, UP));
    if (par) { par.updateWorldMatrix(true, false); pl = par.worldToLocal(pos.clone()); qw.premultiply(par.getWorldQuaternion(new THREE.Quaternion()).invert()); }
    camera.position.copy(pl); camera.quaternion.copy(qw); camera.updateMatrixWorld(true); H.undo.push(() => { camera.position.copy(p0); camera.quaternion.copy(q0); }); H.stat.bc = close ? 2 : 1; };
  if (clash.issen) { const i0 = clash.issen; clash.issen = function (e, f) { const r = i0.call(this, e, f); try { const d = V().set(f.x, 0, -f.z); if (d.lengthSq() < 1e-6) d.set(0, 0, -1); d.normalize();
    const L = clash.stat && clash.stat.last, n = L && L.kind === 'issen' ? L.n : 10; boom('issen', e, d, n); { const bs = isBoss(); shove('e', e, d, 0.08, n / 60 + (bs ? 0.5 : 0.3), 0, { hpY: bs ? -0.34 : -0.28, cr: -PS * 0.3, hd: -PS * 0.4, rhY: bs ? -0.75 : -0.45, lhY: -0.3, swFlat: bs ? 1.6 : 0 }); }   /* ボス：得物（杖）が手から力が抜けて倒れる（立ったままだと寄った画を縦に二分した＝統括の B-6 の判定） */ /* 斬られた相手：刃が抜けたコマから膝が落ち、頭が下がり、得物が垂れる（背中側の画でも頭の高さで読める。反りは奥行きに潰れた）。既存の倒れ（板から離れる）が始まったら外れる */ } catch (er) { console.error('[sk_heavy] boom', er); } return r; }; }
  // ── 毎コマ：clash.js の pre（引く）・post（足す）に重ねる ──
  const pre0 = clash.pre, post0 = clash.post;
  clash.pre = function () { while (H.undo.length) H.undo.pop()(); if (H.fovD) { camera.fov -= H.fovD; H.fovD = 0; camera.updateProjectionMatrix(); } return pre0.call(this); };
  clash.post = function (rdt) { post0.call(this, rdt); try { step(rdt); } catch (er) { if (!H.err) { H.err = 1; console.error('[sk_heavy]', er); } } };
  const step = (rdt) => {
    // shove
    for (let i = H.act.length - 1; i >= 0; i--) { const A = H.act[i]; A.t += rdt; const c = A.who === 'h' ? hero : A.e;
      if (A.t > A.hold + 0.6 || !c || c.disposed || (c.ext && c.ext.tq)) { H.act.splice(i, 1); continue; }
      const k = shoveK(A, A.t), x = A.amp * k; if (x < 1e-4) continue;
      shift(c.root, A.dir.clone().multiplyScalar(x)); if (A.lean) { tilt(c.root, V().crossVectors(UP, A.dir).normalize(), A.lean * k); shift(c.root, UP.clone().multiplyScalar(0.36 * Math.abs(Math.sin(A.lean * k)))); }   // 傾きの支点は板の端（板の中心で回すと、板の先が路面に潜る）
      H.stat.peak[A.who] = Math.max(H.stat.peak[A.who] || 0, x); }
    // tame
    { const T = H.tame; if (T.until > 0) { T.until -= rdt; if (T.until <= 0) { T.to = 0; T.zTo = 0; } }
      const g = 1 - Math.exp(-rdt / (T.to > T.a ? (T.tau || 0.14) : 0.1)); T.a += (T.to - T.a) * g; T.z += ((T.zTo || 0) - T.z) * (1 - Math.exp(-rdt / (T.zTau || 0.3)));
      if (T.a > 0.004 && post && post.comp && post.comp.uShade) post.comp.uShade.value = Math.max(post.comp.uShade.value, T.a); }
    // boom：画角（寄って保ち、解けたら広げて戻す）
    let z = H.tame.z;
    if (H.boom) { const B = H.boom, u = B.t - B.hold; B.t += rdt; B.f++;
      if (B.f <= B.dark) { if (post && post.comp && post.comp.uShade) post.comp.uShade.value = Math.max(post.comp.uShade.value, B.dk); }
      if (B.f >= B.dark && B.k1 && B.dark && !B.fired) { B.fired = 1; FE.kick = B.k1; FE.kickD = B.kd; FE.kickT = 0; }   // 露出の値は次のコマの頭で画に出る＝落とした最後のコマに仕込む
      z += u < 0 ? B.z * (1 - Math.exp(-(B.t + rdt) / 0.012)) : B.z * Math.exp(-u / 0.05) + B.out * (Math.exp(-u / 0.2) - Math.exp(-u / 0.05));
      if (u > 0.9) H.boom = null; }
    z *= shK(); if (Math.abs(z) > 0.01) { H.fovD = z; camera.fov += z; camera.updateProjectionMatrix(); }
    H.stat.z = z; H.stat.a = H.tame.a; H.stat.low = 0; lowStep(rdt); siegeTick(rdt); hibiStep(); bossCamStep(rdt); if (fx) fx.kakera = !off('kakera'); if (fx && post && fx.late && post.late !== fx.late) { post.late = fx.late; fx.lateOn = true; }   /* 得物の破片を、白熱の粒ではなく地の色の欠片に（fx.js の F.shards。docs/121 B-11） */
  };
  const reset = () => { while (H.undo.length) H.undo.pop()(); H.act.length = 0; H.boom = null; H.low = null; H.siege = null; H.bc = null; H.hibi = null; H.tame.a = H.tame.to = H.tame.z = H.tame.zTo = 0; H.tame.until = 0; };
  R.bus.on('title', reset); R.bus.on('duel:start', (d) => { if (!(d && d.arrive)) reset(); });
  // 開発者モードの欄（dev.js が R.devExt を順に呼ぶ）：層ごとの入・切。その場で効く（読み直さない）
  const devSec = ({ sec, line, el }) => { sec('質感 B：重さ・迫力（sk_heavy.js、?sk=）'); const r = line(), NAME = { shove: '押され', tame: '溜め', boom: '解放', entry: 'ボスの登場', low: '見上げ', siege: '守りの崩れ', bosscam: 'ボスのとどめの画', hibi: '守りの罅', kakera: '光らない欠片' };
    for (const n of SK_B) { const isOff = () => off(n) || (n === 'low' && !lowOn()); const b = el('button', 'b', '', () => { if (n === 'low') { H.lowOn = !lowOn(); R.skCut.delete('low'); } else if (R.skCut.has(n)) R.skCut.delete(n); else R.skCut.add(n); show(); }); const show = () => { b.textContent = NAME[n] + (isOff() ? '：切' : '：入'); }; show(); r.appendChild(b); } };
  (R.devExt = R.devExt || []).push(devSec);
  { const root = typeof document !== 'undefined' && document.getElementById('devp');   // 操作盤が先に作られていた時（?dev の起動）：同じ形の部品で、その場に足す
    if (root) { const el = (tag, cls, txt, on) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (on) e.addEventListener('click', on); return e; };
      try { devSec({ el, sec: (t) => root.appendChild(el('h3', '', t)), line: (cls) => root.appendChild(el('div', cls || 'row')) }); } catch (er) { /* 欄が無くても遊びは進む */ } } }
  return H;
}
