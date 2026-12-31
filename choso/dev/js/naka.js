// 大きな置き場の一部を書き直す時の中継ぎ：小さな置き場へ入れて、GPU の中で写す（copyBufferSubData）。
//  じかに bufferSubData を呼ぶと、iPhone（ANGLE の Metal）では、使用中の置き場を一回ごとに丸ごと新しく作る（docs/88 §43「画の置き場が消える件」）。
//  番号の置き場は、番号の置き場どうしでしか写せないので、中継ぎも二つ。始まりと長さは 4 の倍数で呼ぶ
const N = new WeakMap();
/** bango：番号の置き場か。b の at バイト目へ、a の from 番目から n 個 */
export function utsusu(gl, bango, b, at, a, from = 0, n = a.length - from) {
  if (!n) return; let T = N.get(gl); if (!T) N.set(gl, T = [null, null]); let h = T[+bango]; if (!h) { h = T[+bango] = gl.createBuffer(); if (bango) { const va = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, h); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindVertexArray(va); } }
  gl.bindBuffer(gl.COPY_READ_BUFFER, h); gl.bufferData(gl.COPY_READ_BUFFER, a, gl.STREAM_DRAW, from, n); gl.bindBuffer(gl.COPY_WRITE_BUFFER, b); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, at, n * a.BYTES_PER_ELEMENT); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
}
