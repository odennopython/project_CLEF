# UX監査 — 没入と主体感を壊している所

対象：コミット `994ce6f` の写し。行番号はその版。計測は `tools/ux/`（Chromium、描画抜きで `step(1/60)` を回した値。**iPhone実機の値ではない**）。
状態はすべて「未解決」。直したら人が実機で確かめるまで「解決済み」にしない（`docs/17`）。仕様の根拠と全数値は `docs/19-ux-immersion.md`。

## 0. 回復の杯を飲んでもHPが一切戻らない【致命・十件より先】
- 場所：`game.js:56`。杯を減らし動作と音を出すだけで、`P.hp` を増やす行が**どこにも無い**（`grep` で確認。HPが増えるのは休む・鍛える・復帰だけ）。
- 計測（`measure.js`）：HP30で飲む→増えたHP **0**、杯は4→3。
- これは「行動と結果の結びつき」の完全な欠落。敵も主も、回復できない前提で遊ばせている。設計書 `02-design.md` の自動操作による勝率も、この状態での値である可能性が高い。
- 直し（`player()` の :71 の近くへ）：
```js
if (cc === M.drink && !P.fl.h && P.t > .62) { P.fl.h = 1; P.flask--; P.heal = Math.min(maxHp() - P.hp, 42 + maxHp() * .12); hud(); hap('drink'); }
if (P.heal > 0) { const q = Math.min(P.heal, 160 * dt); P.hp += q; P.heal -= q; } // 約0.35秒で満ちる。棒が一度に跳ばない
```
　:56 の `P.flask--` は消す（飲み切る前に打たれたら減らない）。被弾したら `P.heal=0` にはしない。

## 先に直す十件（効く順）

### 1. 鐘の前で「跪く」に触れない。休む・鍛える・渡るが指では不可能【致命】
- 場所：`index.html:16`（`#use2{margin-top:52px}`）、`game.js:148,164`
- 計測（`overlap.js`）：二つの札は同じ高さに重なる。852×393で 跪く=[383,241,86,46]、鐘を打つ=[324,241,205,46]。「跪く」の中心に触れると当たるのは**「鐘を打つ」**。縦持ちも同じ。
- 原因：下端で固定した要素に `margin-top` は効かない。しかも画面中央で、横持ちの親指の付け根から約79mm（ProMax 86mm）。**持ち替えないと届かない**。
- 直し：右親指の内側へ移し、縦に積む。
```css
#use,#use2{left:auto;transform:none;right:calc(204px + env(safe-area-inset-right));min-height:48px;margin:0}
#use{bottom:calc(112px + env(safe-area-inset-bottom))}#use2{bottom:calc(168px + env(safe-area-inset-bottom))}
@media(orientation:portrait){#use,#use2{right:calc(18px + env(safe-area-inset-right))}#use{bottom:calc(262px + env(safe-area-inset-bottom))}#use2{bottom:calc(318px + env(safe-area-inset-bottom))}}
```
- 鐘を打つのは世界を変える行為なので、触れた瞬間ではなく**0.45秒の長押し**にする（押している間、札の下線が伸び、鐘が微かに鳴り始める）。跪くは即時。

### 2. 触覚が iPhone で一度も鳴らない
- 場所：`game.js:139` `navigator.vibrate?.(n)`（呼び出し :76 :83 :123）
- 原因：iOS の Safari は `navigator.vibrate` を実装したことがない。チェックボックスの切り替えを `.click()` で鳴らす抜け道も iOS 26.5 で塞がれ、**指が直接その部品に触れたときの1回だけ**になった（開発者の報告：[flarum #4694](https://github.com/flarum/framework/issues/4694)、[haptics](https://github.com/howdoiusekeyboard/haptics)）。つまり「斬った手応え」はWebでは出せない。
- 直し：`WKWebView` で包んだアプリにし、Core Haptics へ橋を渡す。JS側は今すぐ種類で呼ぶ形に変える。
```js
const hap = k => { const h = window.webkit?.messageHandlers?.haptic; h ? h.postMessage(k) : navigator.vibrate?.(HV[k] ?? 10); };
// k: 'swing' 'hit' 'heavy' 'crit' 'clang' 'hurt' 'down' 'dodge' 'step' 'bell' 'deny' 'death'  波形は docs/19 §7
```
- Web版で出せないことは消えない欠陥として残す。

### 3. 注視すると右の指が死ぬ（視点も対象の切り替えも無い）
- 場所：`game.js:134`（`if (lock) {…} else { …IN.cx… }` の後で `IN.cx = IN.cy = 0`）
- 計測：注視中に120pt払っても入力は捨てられ、視点は対象を追うだけ。複数の敵で隣へ移れない。いったん外して、選び直すしかない。
- 直し：横に払う速さで隣へ。ゆっくりした引きは±14度の「覗き」にし、離すと戻す。
```js
// pointerdown で fl={t:performance.now(),x,y,used:0}、pointermove で
const v=(e.clientX-fl.x)/Math.max(16,performance.now()-fl.t); // pt/ms
if(lock&&!fl.used&&Math.abs(e.clientX-fl.x)>28&&Math.abs(v)>.35&&Math.abs(e.clientX-fl.x)>1.5*Math.abs(e.clientY-fl.y)){fl.used=1;switchLock(Math.sign(e.clientX-fl.x));}
function switchLock(s){ // 画面上で s の側にいる一番近い敵。いなければ何もしない（外さない）
 const v=new V3(),x0=lock.body.wp('chest',v).project(R.cam).x;let b=null,bs=9;
 for(const f of foes){if(f===lock||f.dead||f.hid||near(P,f)>20)continue;f.body.wp('chest',v).project(R.cam);const dx=(v.x-x0)*s;if(v.z>1||dx<.02||Math.abs(v.x)>1.15)continue;const q=dx+Math.abs(v.y)*.4+near(P,f)*.03;if(q<bs)bs=q,b=f;}
 if(b){lock=b;hap('dodge');A.tone(900,880,.07,.05);} }
```

### 4. 走るたびに前転させられる
- 場所：`game.js:177,196`（`rollDn` が即 `want('roll')`、走りは押し続けて0.28秒後かつ `!P.c`）
- 計測：走りに入るまで**45コマ＝750ms**、持久19を前転で失う。「走ろう」とした意図と違う動作が出る。主体感をいちばん壊す型（結果が意図と食い違う）。
- 直し：前転は触れた瞬間のまま残す（離した時に出す本家の方式は遅れの不満が多い）。走りは**スティックの押し込み**へ移す。輪の外へさらに押す（半径の1.45倍＝75pt以上を120ms）で走り、1.15倍＝60pt未満で歩きへ戻る。
```js
// pointermove: 原点の追従は 1.6r を超えた分だけにする（今は r を超えると即追従し、押し込みが測れない）
const m=Math.hypot(x,y),r=52,lim=r*1.6; if(m>lim){sx+=x*(1-lim/m);sy+=y*(1-lim/m);x*=lim/m;y*=lim/m;} const q=Math.min(m,lim);
if(q>r*1.45){IN.ov??=T;}else if(q<r*1.15){IN.ov=null;IN.dash=0;} if(IN.ov!=null&&T-IN.ov>.12)IN.dash=1; // 判定は step で毎コマ行う
IN.mx=x/Math.max(m,r);IN.my=-y/Math.max(m,r);
```
　回避ボタンの長押しで走る操作も残す（慣れた人のため）。ただし押した時点ですでに `IN.dash` なら前転のみ。

### 5. 押したのに何も起きず、理由も分からない
- 場所：`game.js:52`（先行入力0.38秒で無言で消える）、`:53,:55`（持久0で `P.q=null`）、`:56`（杯0）、`:83`（被弾で `P.q=null`）
- 計測：持久0で攻撃、杯0で回復、どちらも**動作・画面・音の変化なし**。前転の最初の0.15秒、被弾直後の0.05秒、回復の最初の0.8秒に押した回避は消える。
- 直し：
  1. 持久0：持久の棒を赤く1回（180ms）点滅、息切れの音、`hap('deny')`。動作は `cost` 不足でも持久>0なら出る今の方式を保つ。
  2. 杯0：空の杯を傾ける短い動作（0.45秒、前転で取り消せる）。文字は出さない。
  3. 回避の先行入力だけ、**押している間は期限を切らない**：`if (T - q.t > (q.k==='roll' && IN.rh ? 1.2 : .38))`。
  4. `:83` の `P.q=null` は、回避は残す：`if (P.q?.k !== 'roll') P.q = null;`
  5. 回復は飲み込む前（t<0.40）なら回避で取り消せる。杯は減らさない。減るのは t=0.62 で口に当てた時（今は押した瞬間 :56 に減り、HPが戻る処理は別途確認）。

### 6. 死んでから操作が戻るまで4.8秒。早められない
- 場所：`game.js:163`（3.6秒待ち＋暗転0.9秒＋復帰）、`:85`
- 計測（`death.js`）：暗転開始3.89秒、操作復帰**4.81秒**、明るくなりきるまで5.6秒。触れても早まらない。
- 直し：`deadT>3.6`→`2.1`、`setTimeout(respawn,900)`→`350`、`#fade` を入り0.35秒・戻り0.45秒。死後0.9秒から、画面のどこでも触れれば即暗転へ。目標：触れなければ2.6秒、触れれば1.4秒。暗転中に `W.ready` を先読みする（死んだ瞬間に始める）。

### 7. スティックが「遅い」と「速い」の二段しか無い
- 場所：`game.js:66`（`d.m > .82 ? 4.25 : 1.2 + d.m * 2.2`）、`:50`（不感帯0.12）
- 計測：6pt=0 → 7pt=**1.50** m/s、42pt=2.98 → 43pt=**4.25** m/s。1ptで1.27 m/s跳ぶ。
- 直し：
```js
const u=clamp((m-.13)/(.92-.13),0,1); const spd = u<=0?0 : u<.55 ? .9+u/.55*1.3 : 2.2+ (u-.55)/.45*2.05; // 0.9→2.2→4.25 連続
```
　歩きの動きと走りの動きは速さで混ざっている（`char.js gait` の run は2.2〜4.4）ので、跳びを消すだけで足も自然につながる。

### 8. 画面が常に「ゲームの部品」で覆われ、最初に操作の説明文が出る
- 場所：`index.html:8,14`（`.playing .h{opacity:1}`、`.k` 常時0.82）、`game.js:197`（「左で歩く　右を滑らせて…」）、`:153`、`:151`
- 直し：説明文を削除し、出し方を `docs/19 §8` の最初の10分へ置き換える。HUDは「要る時だけ」：棒は満タンかつ敵なしで2.5秒後に消す（900ms）。ボタンは敵の気配が無く4秒触れなければ0.28まで下げる。触れれば80msで戻す（消えていても当たり判定は生かす）。残響の数は増減時と鐘の前だけ3秒。

### 9. 電話・通知・画面を消すと、続きを失う
- 場所：`game.js:196`（`document.hidden` で描画を止めるだけ）、`:71,:79,:118,:120,:154,:163`（`setTimeout` でゲームを進めている）、保存は `:11` の `S` に**位置・HP・杯が無い**
- 起きること：隠れている間も `setTimeout` は進み、主の咆哮や復帰がゲーム内の時刻とずれる。iOSがページを破棄すると鐘まで戻る。戻った瞬間に、敵の振りが途中から続く。触れていた指の状態が残る。
- 直し：
```js
const pause=()=>{ if(mode==='play'){S.at={x:P.pos.x,y:P.pos.y,z:P.pos.z,yaw:cam.yaw,hp:P.hp,fl:P.flask,t:Date.now()};save();mode='hold';A.c?.suspend();releaseAll();} };
addEventListener('visibilitychange',()=>document.hidden?pause():resumeUi()); addEventListener('pagehide',pause); addEventListener('blur',pause);
```
　戻ったら止まった画のまま。最初に触れた瞬間から0.6秒かけて動き出し、その間は無敵（1.0秒）。`setTimeout` はすべて `after(sec,fn)`（`step` で数える列）へ置き換える。

### 10. 斬った時の時間の止まり方が、視点・水・風まで全部止める
- 場所：`game.js:162`（`dt *= .12` が世界全体）、`:76,:82`、`:136`（揺れ＝10Hzの正弦波＋回転）
- 起きること：1対多で斬るたびに全体がかくつき、「処理落ち」に見える。ボスの後半の重い処理と区別が付かない。揺れは映像酔いの原因になる低い周波数を含み、切る設定も無い。
- 直し：止めるのは**当たった二人の動作だけ**。`f.hs`・`P.hs`（残り秒）を持ち、`anim` に渡す `dt` だけ0にする。視点・粒・布・環境は動かし続ける。長さは軽67ms・重117ms・致命200ms・被弾83ms（`docs/19 §7`）。揺れは回転を使わず、当たった向きへの一方向の押し（最大6cm、80msで戻る）に替える。
