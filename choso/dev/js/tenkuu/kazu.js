// 天空の都の置き場と決まった数。都の中の座標（x,y,z）に O を足すと世界の座標
export const O = { x: 0, y: 900, z: -3120 }, KITA = -2590; // この線より北が都の空
export const inTk = p => p.z < KITA;
export const CELL = 64, X0 = -832, Z0 = -1472, PQ = 128, FQ = 64, FS = 128; // 焼いた形の升（katachi/tenkuu/yaku.mjs と同じ）
export const UMI = -330; // 雲の海の高さ（都の中の座標）
export const ZOU6 = ['shio', 'ashi', 'oto', 'kuro', 'sake', 'shimo']; // 開く条件：六つの土地の巨像の頂
