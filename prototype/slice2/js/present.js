// present.js（slice2、docs/78）：模擬（combat.js の makeSim）の状態と出来事を、人物の位置・向き・動き・光・カメラへ写す。規則はここに無い。
//  ・位置と向き：模擬 (x, z) → 乗り物の座標 (x, 0, −z)。主人公はいつも相手を向く。相手は模擬の向き（向き直りに上限がある＝回り込むと横・背が見える）。
//  ・板：街は −z へ流れる。板の向きは「路面に対する速さ」（街の流れ＋自分の滑り）へ沿わせる。構え合いでは体を半身に開き（板は進行方向、顔は相手）、
//    受け・抜けでは板を横へ切る（パワースライド）。足は板についていく（motion.js の Rig.ext.by）。
//  ・技（docs/77 §2.6）：跳びの高さ・体ごとの横回転・板の回転は、模擬の技の時刻から毎コマ置く（kaze の playerPose と同じ式）。体の形は motion.js の k_ のキー。
//  ・光：新海調の光の弧・フレア・露出の跳ねのまま、旧作の本数と色の法則（弾き 80 本・紅／弾かれ 40 本・青白／受け 14 本・鈍い橙／斬れた＝火花なしで光の弧と三日月）へ揃え、
//    技ごとに板の回転の光の軌跡・車輪の火花と水しぶきを足した。
import * as THREE from 'three';
import { COL } from './fx.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3), easeIn = (t) => Math.pow(clamp(t, 0, 1), 2.4);
const wrapPi = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

export function makePresent(o) {
  const { R, hero, getEnemy, fx, cam, ride, FE } = o, Cm = R.combat, K = Cm.CFG.K;
  const PR = { h: { pa: null, snap: false, recoil: false, phaseB: false, x: 0, z: 0, vx: 0, vz: 0, by: 0, tau: 0, hk: 1, air: false, init: false }, e: { act: 0, lunged: false, mode: '', x: 0, z: 0, vx: 0, vz: 0, by: 0, tau: 0, hk: 1, init: false, who: null }, grindT: 0, slideT: 0, lastS: null, stat: { anims: {} } };
  const note = (n) => { PR.stat.anims[n] = (PR.stat.anims[n] || 0) + 1; };
  const hplay = (n, op) => { hero.play(n, op); note(n); };
  const local = (x, y, z) => V(x, y, -z);                         // 模擬 → 乗り物の座標
  const world = (x, y, z) => ride.localToWorld(V(x, y, -z));       // 模擬 → 世界
  const contact = (S) => { const e = getEnemy(), a = hero.chest(V()), b = e.chest(V()); return a.lerp(b, 0.55).add(V(0, 0.1, 0)); };
  const feet = (who) => who.root.getWorldPosition(V());

  // ── 人物の置き方（毎コマ）──
  function place(who, st, x, z, yaw, mirrored, dtG, idle, slide, S) {
    if (!st.init) { st.x = x; st.z = z; st.vx = st.vz = 0; st.init = true; }
    if (dtG > 1e-5) { const k = 1 - Math.exp(-dtG * 14); st.vx += ((x - st.x) / dtG - st.vx) * k; st.vz += ((z - st.z) / dtG - st.vz) * k; st.x = x; st.z = z; } else { st.x = x; st.z = z; }
    const Fx = Math.sin(yaw), Fz = Math.cos(yaw), Nx = mirrored ? Math.cos(yaw) : -Math.cos(yaw), Nz = mirrored ? -Math.sin(yaw) : Math.sin(yaw);   // 体の正面と板の鼻（模擬の座標）
    const gx = st.vx, gz = st.vz + K.cruise, gF = gx * Fx + gz * Fz, gN = gx * Nx + gz * Nz;   // 路面に対する速さ
    let beta = Math.atan2(-gF, gN); const cur = st.by + st.tau; while (beta - cur > Math.PI / 2) beta -= Math.PI; while (beta - cur < -Math.PI / 2) beta += Math.PI;   // 板は前後どちら向きでも同じ＝今の向きに近い方
    const rdt = R.time.rdt || 1 / 60;
    st.hk += ((idle ? 1 : 0) - st.hk) * (1 - Math.exp(-rdt * (idle ? 6 : 16)));
    const tauT = st.hk * 0.5 * beta, byT = slide != null ? slide : clamp(beta - tauT, -1.3, 1.3);
    st.tau += (tauT - st.tau) * (1 - Math.exp(-rdt * 9)); st.by += (byT - st.by) * (1 - Math.exp(-rdt * (slide != null ? 22 : 10)));
    who.root.position.set(x, 0, -z);
    who.root.rotation.y = (mirrored ? -Math.PI / 2 - yaw - st.tau : Math.PI / 2 - yaw + st.tau);
    const X = who.ext; X.by = st.by; X.headYaw = -st.tau; X.headK = st.hk;
    const vF = st.vx * Fx + st.vz * Fz, vN = st.vx * Nx + st.vz * Nz, lk = 0.04 * (0.3 + 0.7 * st.hk);
    X.leanZ += (clamp(-vF * lk, -0.2, 0.2) - X.leanZ) * (1 - Math.exp(-rdt * 8)); X.leanX += (clamp(-vN * lk, -0.22, 0.22) - X.leanX) * (1 - Math.exp(-rdt * 8));
  }

  // ── 主人公の技 → 動き ──
  function heroAnim(S) {
    const pa = S.pa, H = PR.h, X = hero.ext;
    if (pa !== H.pa) {
      H.pa = pa; H.snap = false; H.recoil = false; H.phaseB = false;
      if (!pa) { if (S.mode === 'defeat') hplay('fall'); else if (!/^(ride|fall|win)$/.test(hero.anim)) { /* 動作の終わりは chars.js が板の上の待機へ戻す */ } }
      else switch (pa.kind) {
        case 'deflect': hplay('k_guard', { dur: pa.def.dur }); break;
        case 'slash1': case 'slash2': hplay(pa.alt ? 'k_slash' : 'k_slash2', { dur: pa.def.dur }); fx.trailStart(COL.warm, 0.3, 0.6, 0.35); break;
        case 'slash3': hplay('k_spin', { dur: pa.def.dur }); fx.trailStart(COL.warm, 0.5, 0.8, 0.3, 9); fx.boardTrail(hero, COL.warm, 0.5, 0.8); break;
        case 'dash': hplay('k_ollie_a', { dur: pa.def.hitAt }); fx.trailStart(COL.warm, pa.def.dur, 0.7, 0.3, 9); fx.boardTrail(hero, COL.ice, pa.def.hitAt + 0.2, 1); pop(S, 10); break;
        case 'counter': hplay('k_flip_a', { dur: pa.def.hitAt }); fx.trailStart(COL.warm, pa.def.dur, 0.8, 0.3, 9); fx.boardTrail(hero, COL.white, pa.def.hitAt + 0.2, 0.55); pop(S, 16); break;
        case 'dodge': hplay(pa.side > 0 ? 'k_pslide_r' : 'k_pslide_l', { dur: pa.def.dur }); PR.slideT = 0.24; break;
        case 'stomp': hplay('k_grind', { dur: pa.def.dur }); fx.boardTrail(hero, COL.hot, 0.5, 1); break;
        case 'hit': hplay('hurt'); break;
        case 'issen': hplay('k_issen', { dur: pa.def.dur }); fx.trailStart(COL.warm, 0.5, 0.6, 0.3, 10); break;
        default: break;
      }
    }
    if (pa) {
      if (pa.kind === 'deflect' && pa.snap && !H.snap) { H.snap = true; hplay(S.lastResult === 'perfect' ? 'k_tail' : 'k_parry'); }
      if (pa.recoil && !H.recoil) { H.recoil = true; hplay('recoil'); }
      if ((pa.kind === 'dash' || pa.kind === 'counter') && pa.hitDone && !H.phaseB && !pa.recoil) { H.phaseB = true; hplay('k_air_b', { dur: 0.41 }); }
    }
    // 跳びの高さ・体ごとの横回転・板の回転（kaze の playerPose と同じ式）
    let jy = 0, ry = 0, bf = 0, bspin = 0, slide = null, bjy = 0;
    if (pa) { const t = S.gt - pa.t0, d = pa.def, u = t / d.dur, k = pa.kind;
      if (d.spin) { const sg = pa.alt ? 1 : -1, ju = clamp(t / (d.hitAt + 0.16), 0, 1), w = clamp(t / (d.hitAt * 0.45), 0, 1), sp = clamp((t - d.hitAt * 0.45) / (d.hitAt * 0.75 + 0.06), 0, 1);
        jy = Math.sin(Math.PI * ju) * d.jump;
        ry = pa.recoil ? 0 : sg * (-0.9 * easeOut(w) * (1 - sp) + TAU * smooth(sp));   // 逆へひねり切る → 一回転
        if (k === 'counter') { bf = ju * TAU * 2; bjy = Math.sin(Math.PI * ju) * 0.12; }   // キックフリップ：板が足の下で縦に二回転
        else if (k === 'dash') { bspin = -sg * smooth(ju) * TAU; }                         // オーリー：板は体と逆へ横に一回転（ショービット）
      }
      else if (k === 'stomp') { jy = Math.sin(Math.PI * clamp(u * 1.2, 0, 1)) * d.jump; slide = 1.3; }
      else if (k === 'dodge') slide = pa.side * 1.25 * Math.sin(Math.PI * clamp(u * 1.15, 0, 1));
      else if (k === 'deflect' || k === 'hit') slide = 0;
      else if (k === 'issen') slide = 1.2 * (1 - smooth((t - 1.2) / 0.5));
    }
    // 見切りが決まったら縦回転（宙返り、板ごと）：避けの横滑りの勢いのまま、体と板がまるごと一回転する。見切りのスロー（0.3 倍 0.95 秒）の中で回るので、ゆっくり大きく見える
    let flip = 0; if (PR.flip) { const u = (S.gt - PR.flip.t0) / PR.flip.dur; if (u >= 1 || (pa && pa.def.spin)) PR.flip = null; else { flip = PR.flip.side * TAU * smooth(u); jy = Math.max(jy, Math.sin(Math.PI * u) * 0.55); slide = null; } }
    X.flip = flip;
    const air = jy > 0.05; if (H.air && !air) land(S); H.air = air;
    X.jy = jy; X.ry = ry; X.bf = bf; X.bspin = bspin; X.bjy = bjy;
    return slide;
  }
  const pop = (S, n) => { const p = local(S.p.x, 0.03, S.p.z); fx.splash(p, n, 1.1); };
  const land = (S) => { const p = local(S.p.x, 0.03, S.p.z), f = S.dirPE(); fx.splash(p, 16, 1.2); fx.streak(p, V(-f.x * 2, 0, f.z * 2 + 3), COL.warm, 10, 1.6, 0.35); cam.kick(0.25); };

  // ── 相手の技 → 動き ──
  const TELL = (mv) => (mv.rush ? 'rush' : mv.leap ? 'leap' : mv.peril === 'sweep' ? 'sweep' : mv.shape === 'arc' ? 'slash' : mv.name === '振り下ろし' ? 'over' : 'thrust');
  function enemyAnim(S, e) {
    const a = S.action, m = S.mode, Es = PR.e, X = e.ext; let jy = 0, slide = null;
    if (Es.who !== e) { Es.who = e; Es.act = 0; Es.mode = ''; Es.init = false; }
    if (m === 'attack' && a) {
      const kind = TELL(a.move);
      if (a.id !== Es.act) { Es.act = a.id; Es.lunged = false; Es.mode = 'attack'; e.play('tell_' + kind, { dur: Math.max(0.08, a.T - a.S - S.gt) }); note('e:tell_' + kind); }
      if (a.lunged && !Es.lunged) { Es.lunged = true; const sk = kind === 'leap' ? 'over' : kind; e.play('strike_' + sk, { dur: a.S + a.F }); note('e:strike_' + sk); }
      if (a.move.leap) { const ju = clamp((S.gt - a.t0 - a.O) / (a.W + a.S), 0, 1); jy = Math.sin(Math.PI * ju) * 1.7; }
      if (a.move.rush && a.lunged) slide = 0;
    } else if (m !== Es.mode) {
      Es.mode = m; Es.act = 0;
      if (m === 'staggered') { e.play('stagger', { dur: Math.max(0.3, S.modeUntil - S.gt) }); e.desatT = 0.12; e.rimT = 1; }
      else if (m === 'broken') { e.play('break', { loop: true }); e.desatT = 0.2; e.rimT = 1.3; }
      else if (m === 'falling') e.play('down', { dur: 1.4 });
      else if (m === 'victory') { /* 倒れたまま */ }
      else if (m === 'defeat') e.play('ready');
      else { if (e.anim !== 'ride') e.play('ride', { loop: true }); e.desatT = 0; e.rimT = 0; }
    }
    X.jy = jy; X.ry = 0; X.bf = 0; X.bspin = 0; X.bjy = 0; X.flip = 0;
    return slide;
  }

  // ── 出来事 → 光・カメラ（旧作の本数と色の法則。docs/77 §1.6）──
  const up = V(0, 1, 0);
  R.bus.on('k', (ev) => {
    const S = Cm.sim(), e = getEnemy(); if (!S || !e) return; const P = S.p, E = S.e;
    switch (ev.type) {
      case 'parry': case 'perfect': { const pf = ev.type === 'perfect', p = contact(S), mid = local((P.x + E.x) / 2, 0.03, (P.z + E.z) / 2);
        fx.kaze(p, pf ? 120 : 80, pf ? 5.2 : 4.2, COL.white, COL.crimson); fx.flare(p, pf ? COL.white : COL.crimson, pf ? 0.5 : 0.38, pf ? 0.3 : 0.2, pf ? 1.3 : 1.1, 1.5); fx.ring(mid, 3.0, pf ? COL.warm : COL.crimson);
        fx.lightAt(p, pf ? COL.white : COL.crimson, pf ? 0.5 : 0.34, pf ? 0.4 : 0.24); fx.motes(ride.worldToLocal(p.clone()), pf ? 14 : 6, COL.warm, 0.2);
        cam.kick(0.9); cam.fovPunch(pf ? 8 : 5); cam.shakeBy(0.05); FE.impact(pf ? 'invert' : 'white', 2);
        if (pf) { FE.flowDip(0.45, 0.35, 0.75); if (R.audio && R.audio.duck) R.audio.duck(0.6, 0.5); fx.backGlow(p, COL.sun, 2.6, 0.8, 0.2 * FE.flashK(), 1.3); FE.rays(0.9, 0.6); fx.boardTrail(hero, COL.white, 0.35, 0.8); const hp = local(P.x, 0.03, P.z); fx.streak(hp, V(0, 2.5, 2), COL.hot, 14, 1.5, 0.4); }
        else { FE.rays(0.5, 0); const hp = local(P.x, 0.03, P.z), f = S.dirPE(); fx.streak(hp, V(-f.x * 3, 0.5, f.z * 3 + 2), COL.warm, 8, 1.4, 0.3); }   // パワースライドで受けた車輪の水しぶき
        break; }
      case 'block': { const p = contact(S); fx.kaze(p, 14, 1.4, COL.gold, COL.sun, true); fx.flare(p, COL.sun, 0.3, 0.12, 0.7); cam.kick(0.35); cam.shakeBy(0.06); hplay('block'); break; }
      case 'mikiri': { PR.flip = { t0: S.gt, dur: 0.42, side: S.dodgeSide || 1 }; hplay('k_flip_a', { dur: 0.42 }); fx.boardTrail(hero, COL.ice, 0.6, 1.2); FE.sat(0.25, K.mikT * 1000 * 0.9, 300); fx.flare(e.chest(V()), COL.ice, 0.45, 0.42, 0.9); cam.fovPunch(5); fx.boardTrail(hero, COL.ice, 0.4, 0.8); FE.rays(0.4, 0); break; }
      case 'stomp': { const p = contact(S), mid = local((P.x + E.x) / 2, 0.03, (P.z + E.z) / 2); fx.kaze(p, 80, 4.2, COL.white, COL.hot); fx.flare(p, COL.hot, 0.45, 0.25, 1.2, 1.5); fx.ring(mid, 3.6, COL.hot); cam.kick(1.1); cam.fovPunch(5); FE.impact('white', 1); PR.grindT = 0.34; break; }
      case 'cut': { const big = !!ev.big, ep = e.chest(V()), el = ride.worldToLocal(ep.clone());
        // 法則「火花＝刃と刃。光の弧と三日月＝斬れた」：斬れた時は火花を出さない。弧を金へ染め、相手の足元の水しぶきと舞う光の粒で世界が応える
        fx.trailTint(COL.gold, big ? 1.0 : 1.2, 0.3, big ? 0.25 : 0.4);
        const pts = fx.trailPts(); for (let i = 0; i < Math.min(pts.length, 12); i += 3) fx.motes(pts[i][1].clone(), big ? 3 : 2, COL.gold, 0.12);
        fx.splash(el, big ? 26 : 12, big ? 1.3 : 1); fx.lightAt(ep, COL.gold, big ? 0.5 : 0.3, big ? 0.35 : 0.22); e.rimT = Math.max(e.rimT, 0.8);
        cam.kick(big ? 1.0 : 0.5); FE.kick(big ? 0.3 : 0.16, 0.12);
        if (big) { fx.ring(local(E.x, 0.03, E.z), 3.2, COL.warm); cam.fovPunch(6); cam.shakeBy(0.07); fx.petals(el.clone().add(V(0, 0.9, 0)), 10, 0.7); }
        break; }
      case 'deflected': { const p = contact(S); fx.kaze(p, 40, 2.8, COL.ice, COL.white); fx.flare(p, COL.ice, 0.4, 0.2, 1); fx.trailTint(COL.ice, 0.6, 0.2); cam.kick(0.5); cam.shakeBy(0.04); FE.impact('ink', 2); e.play('block'); break; }
      case 'evaded': FE.sat(0.3, 500, 250); fx.trailTint(COL.ice, 0.5, 0.2); fx.splash(local(E.x, 0.03, E.z), 10, 1); break;
      case 'whiff': fx.trailTint(COL.ice, 0.45, 0.2); break;
      case 'shallow': fx.kaze(contact(S), 8, 1.0, COL.ice, COL.ice); fx.trailTint(COL.ice, 0.5, 0.2); break;
      case 'hit': { const p = hero.chest(V()); fx.kaze(p, 16, 2.2, COL.bruise, COL.bruise); fx.flare(p, COL.bruise, 0.4, 0.16, 0.8); FE.sat(0.3, 350, 400); FE.impact('ink', 3); cam.kick(1.0); cam.shakeBy(0.18); hero.rimT = 0; break; }
      case 'break': { fx.flare(e.chest(V()).add(V(0, 0.5, 0)), COL.warm, 0.36, 0.25, 0.8); fx.ring(local(E.x, 0.03, E.z), 4, COL.warm); FE.kick(0.3, 0.2); break; }
      case 'issen': { const p = e.chest(V()), f = S.dirPE(); cam.issen(S); fx.finLine(p.clone().add(V(0, 0.1, 0)), 1, 0.7, V(-f.z, 0, -f.x).normalize()); FE.quiet(1); fx.backGlow(p.clone().add(V(0, 0.2, 0)), COL.sun, 3.2, 1.1, 0.18 * FE.flashK(), 9);   // 背の光は二人の奥へ（とどめの画は相手の向こうから撮るので、主人公が相手より奥にいる）
        fx.ring(local(E.x, 0.03, E.z), 4.5, COL.white); fx.petals(ride.worldToLocal(p.clone()).add(V(0, 0.8, 0)), 14, 0.9); fx.motes(ride.worldToLocal(p.clone()).add(V(0, 0.7, 0)), 8, COL.warm, 0.6); hero.rimT = 0.7; e.rimT = 1.2; fx.streak(local(P.x, 0.03, P.z), V(f.x * 4, 0.5, -f.z * 4), COL.warm, 8, 1.2, 0.3); break; }
      case 'victory': case 'phase': FE.quiet(0); FE.sunrise(); hero.rimT = 0; if (ev.type === 'victory') hplay('win'); break;
      case 'defeat': hplay('fall'); break;
      case 'dodgeStart': { const hp = local(P.x, 0.03, P.z); fx.splash(hp, 12, 1.1); break; }
      case 'backStart': break;
      case 'estep': case 'eflow': fx.splash(local(E.x, 0.03, E.z), ev.type === 'eflow' ? 10 : 4, 0.8); break;
      case 'eleap': fx.splash(local(E.x, 0.03, E.z), 10, 1.2); break;
      case 'strike': { const a = S.action; if (a && a.move.rush) fx.streak(local(E.x, 0.03, E.z), V(0, 0.5, 3), COL.peril, 12, 1.4, 0.4); break; }
      case 'miss': { const a = ev; fx.splash(local(E.x, 0.03, E.z), 8, 0.9); break; }
      case 'enemyEvade': fx.splash(local(E.x, 0.03, E.z), 8, 1); break;
      case 'fightStart': PR.h.init = false; PR.e.init = false; PR.h.pa = null; PR.e.mode = ''; PR.e.act = 0; hero.play('ready'); FE.quiet(0); cam.cut(); break;
      case 'camcut': break;
      default: break;
    }
  });

  PR.update = (rdt) => {
    const S = Cm.sim(), e = getEnemy(), dtG = Cm.live.dtG;
    if (!S) {   // タイトル：主人公だけが滑る
      place(hero, PR.h, 0, 0, 0, false, 0, true, null, null); hero.ext.jy = hero.ext.ry = hero.ext.bf = hero.ext.bspin = 0; hero.update(rdt); if (e) e.root.visible = false; cam.update(rdt, null, K, hero, e); return; }
    if (S !== PR.lastS) { PR.lastS = S; PR.h.init = false; PR.e.init = false; PR.h.pa = null; }
    const P = S.p, E = S.e; let pyaw = Math.atan2(E.x - P.x, E.z - P.z);
    PR.vw = S.mode === 'victory' ? Math.min(1, (PR.vw || 0) + rdt / 0.9) : 0; if (PR.vw > 0) pyaw += wrapPi(0 - pyaw) * smooth(PR.vw);   // 勝った後：流れの先（夕日の方）へ向き直って滑っていく
    const hs = heroAnim(S), heroIdle = !S.pa && S.mode !== 'defeat';
    place(hero, PR.h, P.x, P.z, pyaw, false, dtG, heroIdle, hs, S);
    if (e) { e.root.visible = true; const es = enemyAnim(S, e), eIdle = ['stalk', 'approach', 'intro', 'retreat', 'open', 'retreatStart'].includes(S.mode);
      place(e, PR.e, E.x, E.z, E.yaw, true, dtG, eIdle, es, S); }
    // 続く光：パワースライドの車輪の水しぶき、刃の上のグラインドの火花
    if (PR.slideT > 0) { PR.slideT -= rdt * Math.max(0.2, S.scale); const hp = local(P.x, 0.03, P.z); fx.streak(hp, V(-PR.h.vx * 0.5, 0.3, PR.h.vz * 0.5 + 2), COL.warm, 2, 0.9, 0.28); }
    if (PR.grindT > 0 && e) { PR.grindT -= rdt * Math.max(0.2, S.scale); const b = hero.board.getWorldPosition(V()); fx.kaze(b, 3, 2.4, COL.white, COL.hot); fx.lightAt(b, COL.hot, 0.25, 0.08, 1); }
    hero.holdMul = 1; hero.update(dtG); if (e) { e.holdMul = 1; e.update(dtG); }
    cam.update(rdt, S, K, hero, e);
  };
  return PR;
}
