# 21 図鑑と主の作り方（2026-12-23）

**この文書の数はその日の写し。正しい数は `python3 tools/check_bestiary.py` が出す。紙の上の数と、動く数を混ぜない。**

## 考え方
- 敵は「配役」ではなく**仕事**から作る。海に葬る人々の、まだ続いている仕事（舟を解く、澪を打つ、潮を読む、棺を運ぶ）と、その傍で生きる物。`docs/22` §6 の18〜20 による。騎士・司教・処刑人・巨人などの語は検査が弾く。
- 図鑑は一覧ではなく**つながり**。すべての敵に「誰も見ていない時に何をしているか」「誰と関わるか」「潮で何が変わるか」がある。
- 一種ごとに**問い**が一つ。体×役×問いが同じ敵、体×問い×決め技が同じ主は作らない。

## 置き場
| 物 | 場所 |
|---|---|
| 敵の図鑑（正） | `design/bestiary.json`。元は `tools/beasts/zukan/*.txt`、書き出しは `python3 tools/beasts/zukan/gen.py`（地方班の `native_foes` も、書式が揃っていれば取り込む） |
| 主の約束と書式 | `design/bosses/_system.json` |
| 主の審査 | `design/bosses/_review.json`（元は `tools/beasts/zukan/review.py`） |
| 検査 | `tools/check_bestiary.py`（`--warn` で注意も、`--json 出力` で機械用） |
| 彫る・焼く | `tools/bake_creatures.py 名前… [--draft]`、彫り方は `tools/beasts/*.py`。焼くのは必ず `tools/beasts/bench/bake.sh` で（順番待ち込み） |
| 撮る | `tools/beasts/bench/look.sh sheet 名前 列 幅 高 '[…]'`、動かして測るのは `look.sh sim` |
| 体の解き方 | `game/js/rigs/*.js` |
| 動き | `game/js/moves_creatures.js` |
| 頭と登録 | `game/js/creatures.js`（`register` `FOES` `update` `clear`。foes.js と同じ口） |

## 体の型と、その解き方
| 型 | 解き方 | ここが固有 |
|---|---|---|
| 節足 | `rigs/crab.js` | 脚ごとに足場を世界へ留める（滑り0）。横へも前へも同じ式で歩く。節は一つずつ固い殻 |
| 多腕・二人・巨体・根付き | `rigs/limbs.js` | 手足の数は自由。腕は「床から離す重み」で脚から武器に変わる。後ろ向きの腕も書ける |
| 蛇・鰻 | `rigs/chain.js` | 頭が通った道を体がたどる。うねりは道の側に書くので横滑りしない |
| 羽 | `rigs/wings.js` | 風切羽の束が腕と別に向きを持つ。畳む・干す・羽ばたく・滑るが一つの式 |
| 柔らかい体 | `rigs/soft.js` | 前が細れば後ろが太る。潮で膨れる |
| 群れ | `rigs/flock.js` | 一匹ずつ行き先を持つ。残りの体力が数で見える |
| 乗る者 | `rigs/rider.js` | 馬（`quad.js`）と乗り手を鞍で結ぶ |

共有してよいのは解き方と材の写真だけ。輪郭・動き・問いは一種ごとに書く。

## 一体を作る順
1. 図鑑の文から影の形を決める。
2. `tools/beasts/` に彫る。別々に動く物は `sub()` で層を分ける（くっつけて彫ると、動いた時に面が伸びる）。人の体は `limb()` `trunk()`（Blender Studio Human Base Meshes、CC0）から起こす。
3. `--draft` で焼き、顔0.8m・手足0.6m・全身2m・背面、逆光・順光・日陰で撮って直す。
4. `moves_creatures.js` に動きを書く。初手0.80秒以上、追尾の終わりは判定の0.20秒以上前、隙は0.65秒（威力36以上は1.0秒）以上。
5. `creatures.js` に `def('id', {make, ai})` を足し、図鑑の問いを**規則として**入れる（例：塩負い蟹は満ち潮で塩が溶ける）。
6. 本番の大きさで焼き、検査を通す。状態は `candidate`。`ready` は審査役だけが付ける。

## 分かっている限界
- 主のほとんどは紙の上にしか無い。数は検査が出す。
- 人が遊んで確かめた物は一つも無い。公平さは数字だけで見ている。
- iPhone の実機で一度も測っていない。体の絵は 2048 の色と法線、1024 の質感で、圧縮（`texpack`）をまだ通していない。
- 音は既存の音を借りている。図鑑の「音の署名」は書いただけで、鳴っていない物が多い。

## つなぎ方（`js/game.js` を持つディレクターへ）
`game.js` は図鑑班の持ち場ではないので、直していない。次の四か所で、獣と主が遊べるようになる。

1. `extend()`：`foes.js` を読んだ後に足す。素材はまだ読まない。
```js
const c = await get('./creatures.js'); if (c) { await c.register(ctx); Object.assign(EXT.foes ??= {}, c.FOES); const u = EXT.update; EXT.update = (dt, x) => { u?.(dt, x); c.update(dt, x); }; }
```
2. `wake(s)`：作る前に、素材が届いているかを見る。届いたら、その拠点をもう一度起こす（一種あたり約2.3MB。拠点の手前で呼べば待ちは見えない）。
```js
const F = EXT.foes?.[d.k]; if (F?.ready && !F.ready()) { F.load().then(() => live.has(s.id) && addOne(s, d, i)); return; }
```
3. `hurtFoe(f, dm, ps, at, hv)` の先頭：**今は呼ばれていない。** これが無いと、盾も殻も罅も効かない（`foes.js` の騎士の盾も同じ）。
```js
const h = f.onHit?.({ dm, ps, at, hv }); if (h) { dm = h.dm; ps = h.ps; if (h.blocked) { P.hs = f.hs = .05; kick(.2, new V3(0, 0, 0)); } }
```
4. 配信：`game/js/rigs/`（10本）と `game/assets/chars/c_*` を、キャッシュの一覧に足す。

`register()` は `Actor.prototype.strike` を一度だけ包み、`f.parts`（球の集まり）を持つ相手の当たりを取る。`parts` の無い相手は元のまま。
