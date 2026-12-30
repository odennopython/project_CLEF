// 塩の殻：名のある住人（父・井戸の母・住人三人）が、人の顔を出すまでの受け方
//  殻のある間は、押し合いでは終わらない。技を避けて、気を取られた隙を斬るほど早く終わる（覚えるほど短くなる。体力で長くしない）
import { THREE } from './engine.js';
const v = () => new THREE.Vector3();
/** 殻のある間の受け方：攻めている最中は塩の殻が刃を弾く（四割）。技を出し切って気を取られた隙（gap）と、膝を崩した時は深く入る。押し合いでは終わらず、隙を覚えるほど短くなる
 *  弾く：硬い音・火花・塩の欠片。血は出ず、剣が跳ね返って次の手が遅れる ／ 深い：鈍い音・多い血・体が大きくよろめく */
export const crust = (f, r, ctx, gap) => {
  if (!r || f.dead) return r; const P = ctx.P, crit = P.cn === 'crit', deep = gap || f.open || f.c?.open, at = r.at ?? f.body.wp('chest', v()); if (deep && !crit) { f.lur8 = ctx.T; const d = v().set(f.pos.x - P.pos.x, .2, f.pos.z - P.pos.z).normalize(); ctx.ichor?.(at, d, 22); ctx.A.play?.('v_soldier/hurt', { p: f.body.wp('head', v()), dB: 1, r: (f.vo ?? 1) * .9 }); }
  if (f.bare) return r; const k = crit ? CRUST.crit : deep ? CRUST.gap : CRUST.hard; if (deep || crit) return { ...r, dm: r.dm * k };
  const mae = P.body?.tip && P.pb ? v().copy(P.body.tip).sub(P.pb).setY(0) : v(), yoko = P.c?.next && !HAJIME.test(P.cn) || ctx.T < (f.suji ?? -9); if (mae.lengthSq() < 1e-6) mae.set(Math.sin(P.face), 0, Math.cos(P.face)); mae.normalize().setY(.55).normalize(); /* 刃の進む側の、少し上へ */ if (yoko) ctx.FX.burst?.(at, 14, 6, [6, 3.6, 1.6, 1], .038, .42, { g: -12, d: mae }); else ctx.FX.burst?.(at, 26, 7, [6, 3.6, 1.6, 1], .058, .5, { g: -11, d: mae }); ctx.A.play?.('impact/metal_hammer', { p: at.clone(), dB: 3, r: 1.45 }); ctx.A.play?.('world/salt_spike', { p: at.clone(), dB: -5, r: 1.35 }); for (let i = 0; i < 12; i++) ctx.FX.add(at, { x: (Math.random() - .5) * 3, y: Math.random() * 2.2, z: (Math.random() - .5) * 3 }, [.74, .72, .66, .9], .010 + Math.random() * .018, .6, -7); const sk = P.c?.next && !HAJIME.test(P.cn) || ctx.T < (f.suji ?? -9); if (P.c?.hit && !P.c.heavy && !sk) { f.rec8 = 1; f.suji = ctx.T + (USUI[f.kind] ?? 0); } const ma = ctx.T - (f.kzT ?? -9); f.kzT = ctx.T; return { ...r, dm: r.dm * (sk ? Math.min(k, Math.max(CRUST.kezu, k * ma / 1)) : k), ps: 0, blocked: 1, kara: 1 }; /* 続けて斬る時だけ減らす。1秒あけて一太刀ずつ斬る人からは減らさない */
};
/** 毎コマ：弾かれた剣を跳ね返す（刃の判定が終わった次のコマに） */
export const recoil = (f, ctx) => { if (!f.rec8) return; f.rec8 = 0; const P = ctx.P; if (P.c?.hit && !P.dead) { const n = P.c.next; P.hjL = 1; P.play('wall'); P.wn = n ?? ''; } };
const HAJIME = /^(l1|ra|rl|bk)$/; // 連撃の始めの一振り
const USUI = { mura_chichi: 3, mura_haha: 3, mura_kan: 3 }; // 殻の薄い人：一度弾いた所に筋が入り、この秒の間は弾かずに削れる。初めの一振りは、誰でも弾く
/** 深く入った時の、体のよろめき（技の動きに重ねる） */
export const stagger = (f, ctx) => { const l0 = f.layer; f.layer = p => { l0?.(p); const u = (ctx.T - (f.lur8 ?? -9)) / .42; if (u >= 0 && u < 1) { const k = Math.sin(Math.pow(u, .55) * Math.PI); p[5] += .34 * k; p[1] -= .05 * k; p[4] += .30 * k; p[26] += .30 * k; } }; };
export const CRUST = { hard: .4, kezu: .23, gap: 1.6, crit: .6 }; // kezu：二段目から先で削る割合。手が早く回る分を引き、隙を待たずに斬り続けた時の傷の量は前と同じ
/** 当てた組では、気を取られない：この組の間に傷を負わせたら、隙の技（名が re に合う物）を組から外す */
export function landed(f, P, re) { if (!f.c) { f.hp8 = P.hp; return; } if (P.hp > (f.hp8 ?? 0)) f.hp8 = P.hp; if (P.hp < f.hp8 - .5 && f.comb?.some(n => re.test(n))) f.comb = f.comb.filter(n => !re.test(n)); }
