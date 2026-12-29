# ムービーのつなぎ（統合の係へ）

初めの九か所は本体に入った（c9edb66）。残りは game.js の次の 2 か所。`python3 choso/dev/katachi/movie/ateru.py choso/dev/js` で当たる（二度当てても重ならない）。**これが無いと、王の火の輪・ウルゴーンの石・都の主の光が出ず、冒頭の墓掘りと起き上がる三人の画が飛び、都へ渡る場面が始まらない。** この文書は `ateru.py --md` の書き出し。

## 冒頭の浜の者（墓を掘る者と、起き上がる三人）を出し入れする口（game.js）

```js
// 前
oshieru: (s, d) => tip(s, d) }); AT = new ATO.Ato({
// 後
oshieru: (s, d) => tip(s, d), yobu: (k, x, z, a, o) => { const E9 = EXT.foes?.[k]; if (!E9?.make) return null; if (E9.ready && !E9.ready()) { Promise.resolve(E9.load?.()).catch(() => { }); return null; } if (x === undefined) return null; const f = E9.make(ctx, { k, x, z, a, ...o }); f.ext = E9; f.kind ??= k; f.bid = k; foes.push(f); return f; }, kesu: f => unmake(f) }); AT = new ATO.Ato({
```

## mode が 'eiga' の間も、足もとの輪と飛ぶ物（火の輪、立つ石、都の主の光）を進める。遊びの間は、都へ渡る場面の番を見る（EG.mi）（game.js）

```js
// 前
if (mode === 'eiga') EG.step(rd); FX.on ||= mode === 'play';
// 後
if (mode === 'eiga') { EG.step(rd); ringStep(dt); mamo('飛び道具', () => EXT.update?.(dt, ctx)); } else if (mode === 'play') mamo('ムービー', () => EG?.mi?.()); FX.on ||= mode === 'play';
```

