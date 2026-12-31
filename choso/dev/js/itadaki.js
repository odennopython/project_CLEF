// 遠くの鳥の群れが回る、高い所（far.js と、全体の高さが届いた時の world.js が使う）
/** 512m ごとの、いちばん高い所。升ごとに止められる */
export function* itadaki(W) { const L = []; for (let cz = -5; cz < 5; cz++) for (let cx = -5; cx < 5; cx++) { let y0 = -99, x0 = 0, z0 = 0; for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) { const x = cx * 512 + 20 + i * 47, z = cz * 512 + 20 + j * 47, y = W.raw(x, z); if (y > y0) { y0 = y; x0 = x; z0 = z; } } L.push([y0, x0, z0]); yield L; } }
