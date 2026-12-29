// ムービーの入り口。本体は、これだけを読む（tsunagi.md）
import { Eiga } from './eiga.js';
import { HON, NAKA, kumu } from './hon_nushi.js';
import { hajimeKumu } from './hon_hajime.js';
import { kumuTk, NAKA_TK } from './hon_tk.js';
export { Eiga }; export { tasu } from './hon_nushi.js';
export const eiga = X => Object.assign(new Eiga(X, HON), { naka: { ...NAKA, ...NAKA_TK }, kumu() { hajimeKumu(); kumu(); kumuTk(); } });
