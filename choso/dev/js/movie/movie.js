// ムービーの入り口。本体は、これだけを読む（tsunagi.md）
import { Eiga } from './eiga.js';
import { HON, NAKA, kumu } from './hon_nushi.js';
import { hajimeKumu } from './hon_hajime.js';
export { Eiga }; export { tasu } from './hon_nushi.js';
export const eiga = X => Object.assign(new Eiga(X, HON), { naka: NAKA, kumu() { hajimeKumu(); kumu(); } });
