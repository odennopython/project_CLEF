# ムービーのつなぎ（統合の係へ）

本体への変更はこれだけ。`python3 choso/dev/katachi/movie/ateru.py choso/dev/js` で同じ物が当たる（決まった文字列が一つに決まらなければ止まる）。この文書は ateru.py から書き出している。

新しく要る物：`choso/dev/js/movie/`（`kumi.sh` がそのまま束ねる）。画や音の追加は無い。

## 読み込み（game.js）

```js
// 前
import { tame } from './tame.js';
// 後
import { tame } from './tame.js'; import { eiga } from './movie/movie.js';
```

## 置き場（game.js）

```js
// 前
let KT = null; /* 強敵 */
// 後
let EG = null; /* ムービー */ let KT = null; /* 強敵 */
```

## 口を渡す（眠っている主・目・合図）（game.js）

```js
// 前
AT = new ATO.Ato({
// 後
EG = eiga({ get P() { return P; }, get W() { return W; }, get R() { return R; }, get T() { return T; }, get foes() { return foes; }, A, S, cam, ctx, save, setMode: v => mode = v, oriru: () => mount?.riding && mount.toggle(), nuku: () => IN.drop(), oshieru: (s, d) => tip(s, d) }); AT = new ATO.Ato({
```

## 眠っている主の頭の代わりに、ムービーを先に聞く（game.js）

```js
// 前
() => AR?.teki(f) ? kawari(f, d8)
// 後
() => EG?.kakaru(f) ? 0 : AR?.teki(f) ? kawari(f, d8)
```

## mode が 'eiga' の間、体と合図を進める（game.js）

```js
// 前
FX.on ||= mode === 'play';
// 後
if (mode === 'eiga') EG.step(rd); FX.on ||= mode === 'play';
```

## 普段の目を決めた後に、上書きする（game.js）

```js
// 前
camera(Math.max(d9, .004)); W.update(
// 後
camera(Math.max(d9, .004)); EG?.ato(d9); W.update(
```

## 近づいた主の本物の絵を先に読む（game.js）

```js
// 前
R.aim = lock && !lock.dead ? lock.body?.root : null;
// 後
R.aim = lock && !lock.dead ? lock.body?.root : EG?.aim ?? null;
```

## 初めての始まり：冒頭の後に、目を覚ます動きへ続く。飛ばした時だけ、三つの文を今までどおり出す（game.js）

```js
// 前
shoreStart(); P.play('wake'); P.c = M.wake; P.kiri = 1; evalClip(M.wake, 0, M.wake.ks[0].p, P.buf); P.from.set(P.buf); cam.pitch = .34; cam.intro = 6.2; jobun(); IN.hint = T; KO.t0 = T; KO.n = 0;
// 後
shoreStart(); const okiru = nuke => { P.play('wake'); P.c = M.wake; P.kiri = 1; evalClip(M.wake, 0, M.wake.ks[0].p, P.buf); P.from.set(P.buf); cam.pitch = .34; cam.intro = 6.2; if (nuke) jobun(); IN.hint = T; KO.t0 = T; KO.n = 0; }; if (!EG?.hajime(okiru)) okiru(1);
```

## 撮る道具のための口（遊びには使わない）（game.js）

```js
// 前
yomu9: K =>
// 後
get EG() { return EG; }, yomu9: K =>
```
