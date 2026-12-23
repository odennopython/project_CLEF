// 塩の殻：名のある住人（父・井戸の母・住人三人）が、人の顔を出すまでの受け方
//  殻のある間は、押し合いでは終わらない。技を避けて、気を取られた隙を斬るほど早く終わる（覚えるほど短くなる。体力で長くしない）
import { THREE } from './engine.js';
const v = () => new THREE.Vector3();
/** 殻のある間の受け方：攻めている最中は塩の殻が刃を弾く（四割）。技を出し切って気を取られた隙（gap）と、膝を崩した時は深く入る。押し合いでは終わらず、隙を覚えるほど短くなる */
export const crust = (f, r, ctx, gap) => { if (!r || f.bare || f.dead) return r; const k = ctx.P.cn === 'crit' ? CRUST.crit : gap || f.open || f.c?.open ? CRUST.gap : CRUST.hard; if (k < 1) { ctx.A.clang?.(.22); const p = f.body.wp('chest', v()); for (let i = 0; i < 7; i++) ctx.FX.add(p, { x: (Math.random() - .5) * 2.4, y: Math.random() * 1.8, z: (Math.random() - .5) * 2.4 }, [.62, .60, .55, .8], .008 + Math.random() * .014, .5, -7); } return { ...r, dm: r.dm * k }; };
export const CRUST = { hard: .4, gap: 1.6, crit: .6 };
/** 当てた組では、気を取られない：この組の間に傷を負わせたら、隙の技（名が re に合う物）を組から外す */
export function landed(f, P, re) { if (!f.c) { f.hp8 = P.hp; return; } if (P.hp > (f.hp8 ?? 0)) f.hp8 = P.hp; if (P.hp < f.hp8 - .5 && f.comb?.some(n => re.test(n))) f.comb = f.comb.filter(n => !re.test(n)); }
