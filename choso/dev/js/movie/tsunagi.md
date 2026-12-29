# ムービーのつなぎ（統合の係へ）

ほかはすべて本体に入った。残りは game.js の次の 1 か所。`python3 choso/dev/katachi/movie/ateru.py choso/dev/js` で当たる（二度当てても重ならない）。都の主3体の登場は、これが無くても出る。この文書は `ateru.py --md` の書き出し。

## 遊びの間、都へ渡る場面の番を見る（道が降りる・都に初めて着く）（game.js）

```js
// 前
mamo('飛び道具', () => EXT.update?.(dt, ctx)); } FX.on ||= mode === 'play';
// 後
mamo('飛び道具', () => EXT.update?.(dt, ctx)); } else if (mode === 'play') mamo('ムービー', () => EG?.mi?.()); FX.on ||= mode === 'play';
```

