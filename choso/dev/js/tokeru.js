// 縮めた物をほどいて、一つの配列にする。new Response(流れ).arrayBuffer() だと、途中の切れ端が、ほどいた量と同じだけ掃除待ちのごみに残る（手元の Chrome で 20MB → 20MB。docs/88 §43）。
//  ここでは、切れ端を写したら、その場で返す（20MB → 0.2MB）
/** R：fetch の答え・Blob・配列・流れのどれか。始まりの一包み（net.js）から来る答えは、流れ（body）を持たないので、中身から作る。返すのは、ちょうどの長さの Uint8Array（.buffer も、ちょうど） */
export async function tokeru(R, kata = 'deflate-raw') {
  const S = R.getReader ? R : R.body ?? (R.stream && !R.arrayBuffer ? R : new Blob([R.arrayBuffer && !(R instanceof Blob) ? await R.arrayBuffer() : R])).stream(), r = S.pipeThrough(new DecompressionStream(kata)).getReader(), L = []; let n = 0;
  for (; ;) { const { done, value } = await r.read(); if (done) break; L.push(value); n += value.byteLength; } const A = new Uint8Array(n); n = 0; for (const c of L) { A.set(c, n); n += c.byteLength; c.buffer.transfer?.(0); } return A;
}
