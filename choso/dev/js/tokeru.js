// 縮めた流れ（deflate-raw）をほどいて、一つの配列にする。new Response(流れ).arrayBuffer() だと、途中の切れ端が、ほどいた量と同じだけ掃除待ちのごみに残る（手元の Chrome で 20MB → 20MB。docs/88 §43）。
//  ここでは、切れ端を写したら、その場で返す（20MB → 0.2MB）
/** S：縮めた流れ（fetch の body か、Blob の stream()）。返すのは、ちょうどの長さの Uint8Array */
export async function tokeru(S) { const r = S.pipeThrough(new DecompressionStream('deflate-raw')).getReader(), L = []; let n = 0; for (; ;) { const { done, value } = await r.read(); if (done) break; L.push(value); n += value.byteLength; } const A = new Uint8Array(n); n = 0; for (const c of L) { A.set(c, n); n += c.byteLength; c.buffer.transfer?.(0); } return A; }
