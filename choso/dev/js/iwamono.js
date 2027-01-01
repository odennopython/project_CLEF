// 空の大岩の上の供え台に置く、ここでしか取れない品（docs/81 §29、docs/99）。落ちる・飛ぶ・駆けるための物を、六つの岩に一つずつ
//  ほかの箱や鐘や制圧では出ない（yorimichi.js の erabu9 が除く）
import { IWA_Y } from './ookina.js';
/** 岩の番号（kibutsu.js の ob の i）→ 品。六つの方角に散らした */
const MONO = { 41: ['c', 'kazakiri'], 51: ['w', 'hoshimi'], 92: ['c', 'hibi_no_kutsu'], 148: ['c', 'ondori'], 209: ['c', 'oikaze'], 63: ['w', 'kazami'] };
/** 都の下の陸の品（tenkuu/shita.js）も、ほかでは出さない */
const SHITA = ['nokorika', 'osore', 'sokonashi', 'kanemei', 'omoide', 'suisou', 'utsusemi', 'toushin', 'ai_tenugui', 'mizuban'];
export const IWA_NOMI = new Set([...Object.values(MONO).map(q => q[1]), ...SHITA]);
export function iwaOku(W, ob) { if (!W.sites) return; for (const q of ob) { const gear = MONO[q.i], o = q.iw; if (!gear || !o || W.sites.some(s => s.id === 'iwa9_' + q.i)) continue; W.sites.push({ id: 'iwa9_' + q.i, kind: 'iwa', x: o.x, z: o.z, r: 12, level: 4, foes: [], doors: [], life: [], items: [{ id: 'iwa9_i_' + q.i, kind: 'weapon', gear, name: '', x: 0, z: 0, y: o.y + (IWA_Y + .45) * o.s - W.raw(o.x, o.z) }] }); } }
