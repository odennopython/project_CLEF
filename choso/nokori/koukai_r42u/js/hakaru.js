// 重さの内訳を、その端末で測る（?hakaru を付けて開くと「測る」が出る）。今の場所の画を、部分を一つずつ外して描き、1枚の時間を比べる。描き終わりは1画素を読み返して待つので、画面の更新の間隔に丸められない
const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
export async function hakaru(R, P, say) {
  const r = R.r, gl = r.getContext(), px = new Uint8Array(4), rest = ms => new Promise(o => setTimeout(o, ms)), out = [], N = +(location.search.match(/hakaru=(\d+)/)?.[1] ?? 7);
  const one = () => { const t = performance.now(); R.render(P, 0); const c = performance.now(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [performance.now() - t, c - t]; };
  const go = async (n, on, off) => { say(n); on?.(); await rest(60); for (let i = 0; i < Math.min(3, N); i++) { one(); await rest(4); } const L = []; for (let i = 0; i < N; i++) { L.push(one()); await rest(4); } off?.(); out.push([n, mid(L.map(q => q[0])), mid(L.map(q => q[1]))]); };
  const S0 = R.scale, T0 = R.tier, M0 = R.msaa, D0 = R.dpr, pass = R.pass, rd = r.render, SM = r.shadowMap, size = () => R.setScale(R.scale, true), hide = f => { const L = []; return [() => { R.scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite) && o.layers.mask && f(o)) { L.push([o, o.layers.mask]); o.layers.mask = 0; } }); }, () => { for (const [o, m] of L) o.layers.mask = m; L.length = 0; }]; };
  const W = o => o.material?.world, body = o => o.isSkinnedMesh, S = o => o.material?.type === 'ShaderMaterial';
  try {
    R.tier = 2; R.scale = 1; size(); await go('そのまま');
    await go('影を描き直さない', () => { SM.autoUpdate = false; }, () => { SM.autoUpdate = true; });
    await go('仕上げなし', () => { R.pass = function (m, o) { if (!o) pass.call(this, m, o); }; }, () => { R.pass = pass; });
    await go('隅の陰なし', () => { R.tier = 1; }, () => { R.tier = 2; });
    { const h = R.chou, u = R.mSh.uniforms, k0 = u.k.value; if (h) await go('前の方式（超解像なし）', () => { R.chou = null; R.msaa = 4; u.k.value = .55; u.vz.value = 0; h.kiru(1); size(); }, () => { R.chou = h; R.msaa = M0; u.k.value = k0; h.kiru(0); h.ok = 0; R.big = null; size(); }); }
    await go('細かさ .75', () => { R.scale = .75; size(); }, () => { R.scale = 1; size(); });
    await go('細かさ .5', () => { R.scale = .5; size(); }, () => { R.scale = 1; size(); });
    for (const [n, f] of [['地面と建物なし', o => W(o)], ['人と敵なし', body], ['空・水・光なし', S], ['草と小物なし', o => !W(o) && !body(o) && !S(o)], ['全部なし', () => true]]) { const [a, b] = hide(f); await go(n, a, b); }
    await go('そのまま2');
  } finally { R.pass = pass; R.msaa = M0; R.tier = T0; R.scale = S0; SM.autoUpdate = true; R.setScale(S0, true); }
  return out;
}
export function hakaruBotan(g) { // g：{ R, P, held(v), W }
  const F = []; let last = 0; const f = t => { if (last) F.push(t - last); last = t; if (F.length > 900) F.shift(); requestAnimationFrame(f); }; requestAnimationFrame(f);
  const e = document.createElement('div'); e.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99;font:500 15px/1.5 sans-serif;color:#fff;background:#0009;padding:8px 18px;border-radius:8px;white-space:pre;max-height:94vh;overflow:auto'; e.textContent = '重さを測る'; document.body.append(e); let run = 0;
  e.addEventListener('pointerdown', async ev => { ev.stopPropagation(); ev.preventDefault(); if (run) return; run = 1; const Q = [...F].sort((a, b) => a - b), n = Q.length, hd = `間隔 真ん中 ${Q[n >> 1]?.toFixed(1)} 九割 ${Q[n * .9 | 0]?.toFixed(1)} 最長 ${Q[n - 1]?.toFixed(0)}ms　50ms超 ${Q.filter(v => v > 50).length}/${n}`, R = g.R, st = `${R.w}×${R.h} 描く ${R.rt.width}×${R.rt.height} 出す ${R.oW}×${R.oH}　${R.half ? '30枚' : '60枚'} 細かさ ${R.scale.toFixed(2)} 段 ${R.tier}`;
    g.held(1); try { const o = await hakaru(R, g.P.pos, s => { e.textContent = '測っています… ' + s; }), b = o[0][1], i = R.r.info.render; e.textContent = `${hd}\n${st}\n${g.P.pos.toArray().map(v => v | 0)}\n` + o.map(([k, t, c]) => `${t.toFixed(1).padStart(6)} ms  ${(t - b >= 0 ? '+' : '') + (t - b).toFixed(1)}  計算 ${c.toFixed(1)}  ${k}`).join('\n') + '\n（この画面の写真を送ってください。もう一度触ると消えます）'; } catch (x) { e.textContent = '測れなかった ' + x.message; } finally { g.held(0); } e.style.font = '500 12px/1.45 ui-monospace,monospace'; run = 2; e.addEventListener('pointerdown', () => { e.style.font = '500 15px/1.5 sans-serif'; e.textContent = '重さを測る'; setTimeout(() => { run = 0; }, 300); }, { once: true }); });
}
