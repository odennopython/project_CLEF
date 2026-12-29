# ムービーのつなぎ（統合の係へ）

本体への変更は、game.js の次の 9 か所だけ。`python3 choso/dev/katachi/movie/ateru.py choso/dev/js` で同じ物が当たる（決まった文字列が一つに決まらなければ、何も書かずに止まる。早い版がもう入っていれば、足りない所だけを足す）。この文書は `ateru.py --md` の書き出し。

- 新しく要る物：`choso/dev/js/movie/` の 4本（`kumi.sh` がそのまま束ねる）。画・音・形の追加は無い
- 保存に増える物：`S.eiga`（見た主の番号）だけ
- 新しい主を足す時：`import { tasu } from "./movie/movie.js"` で `tasu("boss_tk_mon", 表)`。表が無い主は今までどおり始まる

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

## 口を渡す（値は全部その時の物を取る。yobu・kesu は冒頭の浜の者を出し入れする）（game.js）

```js
// 前
AT = new ATO.Ato({
// 後
EG = eiga({ get P() { return P; }, get W() { return W; }, get R() { return R; }, get T() { return T; }, get foes() { return foes; }, A, S, cam, ctx, save, setMode: v => mode = v, oriru: () => mount?.riding && mount.toggle(), nuku: () => IN.drop(), oshieru: (s, d) => tip(s, d), yobu: (k, x, z, a, o) => { const E9 = EXT.foes?.[k]; if (!E9?.make) return null; if (E9.ready && !E9.ready()) { Promise.resolve(E9.load?.()).catch(() => { }); return null; } if (x === undefined) return null; const f = E9.make(ctx, { k, x, z, a, ...o }); f.ext = E9; f.kind ??= k; f.bid = k; foes.push(f); return f; }, kesu: f => unmake(f) }); AT = new ATO.Ato({
```

## 眠っている主の頭の代わりに、ムービーを先に聞く（game.js）

```js
// 前
() => AR?.teki(f) ? kawari(f, d8)
// 後
() => EG?.kakaru(f) ? 0 : AR?.teki(f) ? kawari(f, d8)
```

## mode が 'eiga' の間、体・足もとの輪・飛ぶ物（火の輪、立つ石）を進める（game.js）

```js
// 前
FX.on ||= mode === 'play';
// 後
if (mode === 'eiga') { EG.step(rd); ringStep(dt); mamo('飛び道具', () => EXT.update?.(dt, ctx)); } FX.on ||= mode === 'play';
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

