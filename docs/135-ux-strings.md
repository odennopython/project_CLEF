# 135 画面に出る文字列の一覧（UX の棚卸し、2026-12-10）

`node prototype/slice2/tools/ux_strings.js` で作り直す。893 件。js の文字列から日本語を含む物を抜いた（注釈・開発者用は外す）。
「分岐」＝同じ行に ?ui3=0・?ui4=0 の前の形の字が混ざる（既定では出ない字を含む）。画面は、ファイルと囲む関数から見当を付けた物。

| ファイル:行 | 画面 | 関数 | 文言 | 分岐 |
|---|---|---|---|---|
| a2hs.js:48 | ホーム画面に追加の案内 | show | 全画面で遊べます。記録も消えにくくなります |  |
| a2hs.js:48 | ホーム画面に追加の案内 | show | ホーム画面に追加 全画面で遊べて、記録も消えにくくなります。 |  |
| a2hs.js:48 | ホーム画面に追加の案内 | show | → ホーム画面に追加 閉じる |  |
| a2hs.js:49 | ホーム画面に追加の案内 | show | ホーム画面に追加 全画面で遊べて、記録も消えにくくなります。オフラインでも遊べます。 |  |
| a2hs.js:49 | ホーム画面に追加の案内 | show | から「ホーム画面に追加」を選んでください。 閉じる |  |
| boot.js:20 | 起動の失敗 | fail | この端末では表示できません（WebGL 2 に対応していません） |  |
| boot.js:21 | 起動の失敗 | fail | このブラウザでは動作しません（iOS 16.4 以降が必要です） |  |
| boot.js:22 | 起動の失敗 | fail | インターネットに接続されていません。接続してから、もう一度お試しください |  |
| boot.js:23 | 起動の失敗 | fail | 読み込めませんでした |  |
| boot.js:24 | 起動の失敗 | fail | 表示が中断されました |  |
| boot.js:25 | 起動の失敗 | fail | 端末の空き容量が足りません |  |
| boot.js:26 | 起動の失敗 | fail | 読み込めませんでした |  |
| boot.js:33 | 起動の失敗 | fail | 再試行 |  |
| combat.js:176 | 遊びの中（教え・字幕） | rng | 定速会 |  |
| combat.js:179 | 遊びの中（教え・字幕） | rng | 猫足 |  |
| combat.js:182 | 遊びの中（教え・字幕） | rng | 無風 |  |
| combat.js:187 | 遊びの中（教え・字幕） | rng | 大太刀 |  |
| combat.js:189 | 遊びの中（教え・字幕） | rng | 居合 |  |
| combat.js:191 | 遊びの中（教え・字幕） | rng | 弓 |  |
| combat.js:200 | 遊びの中（教え・字幕） | rng | 鈍 |  |
| combat.js:200 | 遊びの中（教え・字幕） | rng | 研 |  |
| combat.js:200 | 遊びの中（教え・字幕） | rng | 冴 |  |
| combat.js:200 | 遊びの中（教え・字幕） | rng | 閃 |  |
| combat.js:200 | 遊びの中（教え・字幕） | rng | 凪 |  |
| combat.js:565 | 遊びの中（教え・字幕） | startAction | 振り下ろし |  |
| cont.js:51 | 続きの品 | purchase | 続き × |  |
| cont.js:51 | 続きの品 | purchase | 持ち |  |
| cont.js:51 | 続きの品 | purchase | 負けたその戦いから、すぐ続ける（1 ステージに 1 回） |  |
| cont.js:55 | 続きの品 | draw | 買う |  |
| cont.js:55 | 続きの品 | draw | 値段を確かめています |  |
| cont.js:59 | 続きの品 | f | 確かめています |  |
| cont.js:60 | 続きの品 | f | 受け取りました |  |
| cont.js:61 | 続きの品 | f | 購入できませんでした |  |
| dojo.js:14 | 修練（技） | sec | 弾き |  |
| dojo.js:14 | 修練（技） | sec | 下にはじく |  |
| dojo.js:14 | 修練（技） | sec | 相手の刀が当たる直前に、指を下へはじきます。刀が光ったら合図です。 |  |
| dojo.js:15 | 修練（技） | sec | 一拍 |  |
| dojo.js:15 | 修練（技） | sec | 当たる瞬間に下にはじく |  |
| dojo.js:15 | 修練（技） | sec | 刀が当たるちょうどその時に弾くと、一拍になります。相手が大きく崩れます。 |  |
| dojo.js:16 | 修練（技） | sec | 斬り |  |
| dojo.js:16 | 修練（技） | sec | 弾いた後に上にはじく |  |
| dojo.js:16 | 修練（技） | sec | 弾いた後、相手がのけぞっている間に上へはじくと斬れます。 |  |
| dojo.js:17 | 修練（技） | sec | 一閃 |  |
| dojo.js:17 | 修練（技） | sec | 相手が崩れたら上にはじく |  |
| dojo.js:17 | 修練（技） | sec | 相手の構えが尽きると、動きが止まります。その間に上へはじくと、とどめを刺します。 |  |
| dojo.js:18 | 修練（技） | sec | 回り斬り |  |
| dojo.js:18 | 修練（技） | sec | 弾いた後に左右にはじく |  |
| dojo.js:18 | 修練（技） | sec | 弾いた後、相手がのけぞっている間に左右へはじくと、脇へ回り込んで斬ります。正面より大きく削れます。 |  |
| dojo.js:19 | 修練（技） | sec | 風乗り |  |
| dojo.js:19 | 修練（技） | sec | 相手が遠い時に上にはじく |  |
| dojo.js:19 | 修練（技） | sec | 相手が離れている時に上へはじくと、板を蹴って一気に詰め、斬ります。 |  |
| dojo.js:20 | 修練（技） | sec | 崩し切り |  |
| dojo.js:20 | 修練（技） | sec | 長押し → 下にはじく |  |
| dojo.js:20 | 修練（技） | sec | 指を止めて置くと居合の構えになります。相手が打ってくる瞬間に下へはじくと、相手の構えを一度に崩します。早すぎると隙ができます。エンドレスの相手は一撃で倒れます。 |  |
| dojo.js:21 | 修練（技） | sec | 居合切り |  |
| dojo.js:21 | 修練（技） | sec | 長押し → 上にはじく |  |
| dojo.js:21 | 修練（技） | sec | 居合の構えから、相手が打ってくる前に上へはじきます。相手は刀で受けるしかなく、その後に斬る間ができます。 |  |
| dojo.js:26 | 修練（技） | sec | 刀が光ったら、下にスワイプ |  |
| dojo.js:26 | 修練（技） | sec | 当たる瞬間に、下にスワイプ |  |
| dojo.js:26 | 修練（技） | sec | 相手が大きく崩れます。 |  |
| dojo.js:26 | 修練（技） | sec | 弾いた後に、上にスワイプ |  |
| dojo.js:26 | 修練（技） | sec | 相手が崩れたら、上にスワイプ |  |
| dojo.js:26 | 修練（技） | sec | とどめを刺します。 |  |
| dojo.js:27 | 修練（技） | sec | 弾いた後に、左右にスワイプ | 分岐 |
| dojo.js:27 | 修練（技） | sec | 回り込んで斬ります。 | 分岐 |
| dojo.js:27 | 修練（技） | sec | 回り込んで斬ります。正面より大きく削れます。 | 分岐 |
| dojo.js:27 | 修練（技） | sec | 相手が遠い時に、上にスワイプ | 分岐 |
| dojo.js:27 | 修練（技） | sec | 一気に詰めて斬ります。 | 分岐 |
| dojo.js:28 | 修練（技） | sec | 長押し → 斬られる瞬間に下にスワイプ | 分岐 |
| dojo.js:28 | 修練（技） | sec | 長押しで構え、打たれる瞬間に下 | 分岐 |
| dojo.js:28 | 修練（技） | sec | 相手の体勢を一気に崩します。早すぎると隙ができます。 | 分岐 |
| dojo.js:28 | 修練（技） | sec | 相手の構えを一度に崩します。早すぎると隙ができます。 | 分岐 |
| dojo.js:28 | 修練（技） | sec | 長押し → 上にスワイプ | 分岐 |
| dojo.js:28 | 修練（技） | sec | 長押しで構え、上にスワイプ | 分岐 |
| dojo.js:28 | 修練（技） | sec | 相手に防がせて、隙を作ります。 | 分岐 |
| dojo.js:28 | 修練（技） | sec | 相手に受けさせ、斬る間を作ります。 | 分岐 |
| dojo.js:33 | 修練（技） | lockText | ステージ |  |
| dojo.js:33 | 修練（技） | lockText | をクリアすると覚えます |  |
| dojo.js:119 | 修練（技） | openList | 技 | 分岐 |
| dojo.js:119 | 修練（技） | openList | 操作 | 分岐 |
| dojo.js:119 | 修練（技） | openList | 修練 | 分岐 |
| dojo.js:119 | 修練（技） | openList | 戻る | 分岐 |
| dojo.js:127 | 修練（技） | openList | 見本 |  |
| dojo.js:127 | 修練（技） | openList | 試す |  |
| dojo.js:139 | 修練（技） | reveal | 試す | 分岐 |
| dojo.js:139 | 修練（技） | reveal | 動きを見る | 分岐 |
| dojo.js:139 | 修練（技） | reveal | 手本を見る | 分岐 |
| dojo.js:147 | 修練（技） | reveal | 操作 |  |
| dojo.js:149 | 修練（技） | opRow | はじく |  |
| dojo.js:149 | 修練（技） | opRow | 指を置いて、すぐに動かします。向きで、出る技が変わります。 |  |
| dojo.js:150 | 修練（技） | opRow | 長押し |  |
| dojo.js:150 | 修練（技） | opRow | 指を動かさずに |  |
| dojo.js:150 | 修練（技） | opRow | 秒置くと、居合の構えになります。刀の鳴る音が合図です。何もせずに離すと、構えを解きます。 |  |
| dojo.js:150 | 修練（技） | opRow | 崩し切りを覚えると使えます。 |  |
| dojo.js:158 | 修練（技） | addEntry | 技 | 分岐 |
| dojo.js:158 | 修練（技） | addEntry | 修練 | 分岐 |
| dojo.js:166 | 修練（技） | addEntry | 新しい技 |  |
| dojo.js:166 | 修練（技） | addEntry | エンドレスが開きました |  |
| dojo.js:167 | 修練（技） | addEntry | 技を覚えました | 分岐 |
| dojo.js:167 | 修練（技） | addEntry | 修練で試せます。 | 分岐 |
| dojo.js:167 | 修練（技） | addEntry | エンドレスが開きました。 | 分岐 |
| dojo.js:178 | 修練（技） | build | できました | 分岐 |
| dojo.js:178 | 修練（技） | build | 構え | 分岐 |
| dojo.js:178 | 修練（技） | build | 戻る | 分岐 |
| dojo.js:186 | 修練（技） | setMode | 見本 | 分岐 |
| dojo.js:186 | 修練（技） | setMode | 手本 | 分岐 |
| dojo.js:186 | 修練（技） | setMode | 修練 | 分岐 |
| dojo.js:187 | 修練（技） | setMode | 試す | 分岐 |
| dojo.js:187 | 修練（技） | setMode | 見本 | 分岐 |
| dojo.js:187 | 修練（技） | setMode | 動きを見る | 分岐 |
| dojo.js:187 | 修練（技） | setMode | 見る | 分岐 |
| dojo.js:208 | 修練（技） | host | 離した | 分岐 |
| dojo.js:208 | 修練（技） | host | 構えが解けました | 分岐 |
| dojo.js:208 | 修練（技） | host | 構えを解きました。構えたまま、はじきます。 | 分岐 |
| dojo.js:212 | 修練（技） | host | 一拍 | 分岐 |
| dojo.js:212 | 修練（技） | host | 一拍になりました。 | 分岐 |
| dojo.js:212 | 修練（技） | host | できました | 分岐 |
| dojo.js:212 | 修練（技） | host | できました。 | 分岐 |
| dojo.js:215 | 修練（技） | host | 遅い | 分岐 |
| dojo.js:215 | 修練（技） | host | 遅れました。刀が光ったら、すぐ下へはじきます。 | 分岐 |
| dojo.js:215 | 修練（技） | host | 早い | 分岐 |
| dojo.js:215 | 修練（技） | host | 早すぎました。刀が当たる直前まで待ちます。 | 分岐 |
| dojo.js:215 | 修練（技） | host | 光ったら ↓ | 分岐 |
| dojo.js:215 | 修練（技） | host | 刀が光ったら、下 | 分岐 |
| dojo.js:215 | 修練（技） | host | 相手の刀が来たら、下へはじいて弾きます。 | 分岐 |
| dojo.js:216 | 修練（技） | host | もう少し遅く | 分岐 |
| dojo.js:216 | 修練（技） | host | 弾きました。一拍は、もう少し遅く（当たるちょうどの時に）。 | 分岐 |
| dojo.js:217 | 修練（技） | host | 早い | 分岐 |
| dojo.js:217 | 修練（技） | host | 早すぎました。相手が打ってくる瞬間まで、構えたまま待ちます。 | 分岐 |
| dojo.js:217 | 修練（技） | host | 遅い | 分岐 |
| dojo.js:217 | 修練（技） | host | 遅れました。刀が光ったら下へ。 | 分岐 |
| dojo.js:217 | 修練（技） | host | 斬られる瞬間に | 分岐 |
| dojo.js:217 | 修練（技） | host | 打たれる瞬間に | 分岐 |
| dojo.js:217 | 修練（技） | host | 相手が打ってくる時に使います。 | 分岐 |
| dojo.js:218 | 修練（技） | host | 遠い | 分岐 |
| dojo.js:218 | 修練（技） | host | 遠すぎました。相手に近づいてから上へ。 | 分岐 |
| dojo.js:219 | 修練（技） | host | 遠い | 分岐 |
| dojo.js:219 | 修練（技） | host | 届きません | 分岐 |
| dojo.js:219 | 修練（技） | host | 届きませんでした。 | 分岐 |
| dojo.js:219 | 修練（技） | host | 遠い | 分岐 |
| dojo.js:219 | 修練（技） | host | 遠すぎました。弾いた直後に上へ。 | 分岐 |
| dojo.js:220 | 修練（技） | host | 弾いてから | 分岐 |
| dojo.js:220 | 修練（技） | host | 受けられた。弾いた直後に | 分岐 |
| dojo.js:220 | 修練（技） | host | 受けられました。弾いた後の、相手がのけぞっている間に。 | 分岐 |
| forge.js:23 | 鍛冶場・刀 | SG | 使用中 | 分岐 |
| forge.js:23 | 鍛冶場・刀 | SG | 使っている刀 | 分岐 |
| forge.js:89 | 鍛冶場・刀 | close | 戻る |  |
| forge.js:166 | 鍛冶場・刀 | tagOf | 使用中 |  |
| forge.js:166 | 鍛冶場・刀 | tagOf | 研ぎ |  |
| forge.js:169 | 鍛冶場・刀 | panel | 威力 |  |
| forge.js:171 | 鍛冶場・刀 | row | 研ぎ |  |
| forge.js:172 | 鍛冶場・刀 | row | 使用中 |  |
| forge.js:176 | 鍛冶場・刀 | openSwords | 刀 |  |
| forge.js:179 | 鍛冶場・刀 | draw | 刀 |  |
| forge.js:180 | 鍛冶場・刀 | draw | 使っている刀 | 分岐 |
| forge.js:181 | 鍛冶場・刀 | draw | 威力 |  |
| forge.js:182 | 鍛冶場・刀 | draw | 持っている刀 |  |
| forge.js:183 | 鍛冶場・刀 | draw | 鍛冶場で刀を打つと、ここに並びます。 | 分岐 |
| forge.js:183 | 鍛冶場・刀 | draw | ステージ 1 をクリアすると、鍛冶場で刀を打てます。 打った刀は、ここに並びます。 | 分岐 |
| forge.js:188 | 鍛冶場・刀 | draw | ・ | 分岐 |
| forge.js:188 | 鍛冶場・刀 | draw | は、まだ 1 振りもありません。 | 分岐 |
| forge.js:189 | 鍛冶場・刀 | draw | 鍛冶場へ |  |
| forge.js:210 | 鍛冶場・刀 | stats | 威力 | 分岐 |
| forge.js:210 | 鍛冶場・刀 | stats | 相手の構えを崩す量 | 分岐 |
| forge.js:210 | 鍛冶場・刀 | stats | 今の刀 | 分岐 |
| forge.js:210 | 鍛冶場・刀 | stats | 使っている | 分岐 |
| forge.js:210 | 鍛冶場・刀 | stats | より | 分岐 |
| forge.js:212 | 鍛冶場・刀 | stats | 研ぎ ＋ |  |
| forge.js:212 | 鍛冶場・刀 | stats | 威力 |  |
| forge.js:212 | 鍛冶場・刀 | stats | 。研ぎは上限です。次からは玉鋼に戻します |  |
| forge.js:212 | 鍛冶場・刀 | stats | （同じ刀が出ると |  |
| forge.js:214 | 鍛冶場・刀 | togiRow | 研ぎ |  |
| forge.js:214 | 鍛冶場・刀 | togiRow | 威力 |  |
| forge.js:214 | 鍛冶場・刀 | togiRow | 上限 |  |
| forge.js:215 | 鍛冶場・刀 | togiRow | 研ぎ ＋ |  |
| forge.js:215 | 鍛冶場・刀 | togiRow | 威力 |  |
| forge.js:215 | 鍛冶場・刀 | togiRow | 同じ刀が出ると、研がれて威力が上がります |  |
| forge.js:215 | 鍛冶場・刀 | togiRow | これより上は研げません。次からは玉鋼に戻ります |  |
| forge.js:217 | 鍛冶場・刀 | price | 玉鋼 |  |
| forge.js:217 | 鍛冶場・刀 | price | 玉鋼 |  |
| forge.js:226 | 鍛冶場・刀 | openDetail | この刀にする |  |
| forge.js:226 | 鍛冶場・刀 | openDetail | 使っている刀 |  |
| forge.js:310 | 鍛冶場・刀 | openForge | 鍛冶場 |  |
| forge.js:318 | 鍛冶場・刀 | openForge | 1 回打つ | 分岐 |
| forge.js:318 | 鍛冶場・刀 | openForge | 一振り打つ | 分岐 |
| forge.js:319 | 鍛冶場・刀 | openForge | 10 回打つ | 分岐 |
| forge.js:319 | 鍛冶場・刀 | openForge | 十振り打つ | 分岐 |
| forge.js:323 | 鍛冶場・刀 | draw | 玉鋼 |  |
| forge.js:324 | 鍛冶場・刀 | draw | 国宝刀の確定まで あと | 分岐 |
| forge.js:324 | 鍛冶場・刀 | draw | 回 | 分岐 |
| forge.js:324 | 鍛冶場・刀 | draw | 神器刀の確定まで あと | 分岐 |
| forge.js:324 | 鍛冶場・刀 | draw | 回 | 分岐 |
| forge.js:324 | 鍛冶場・刀 | draw | 確定の一振りを打てます（ | 分岐 |
| forge.js:324 | 鍛冶場・刀 | draw | ・あと | 分岐 |
| forge.js:324 | 鍛冶場・刀 | draw | 振り | 分岐 |
| forge.js:325 | 鍛冶場・刀 | draw | あと |  |
| forge.js:325 | 鍛冶場・刀 | draw | 回打つと、確定の一振り（国宝刀） |  |
| forge.js:325 | 鍛冶場・刀 | draw | 神器刀の確定の一振りまで、あと |  |
| forge.js:325 | 鍛冶場・刀 | draw | 回 |  |
| forge.js:326 | 鍛冶場・刀 | draw | 国宝刀はステージ |  |
| forge.js:326 | 鍛冶場・刀 | draw | をクリアすると出ます。そこから |  |
| forge.js:326 | 鍛冶場・刀 | draw | 回ごとに、確定の一振りを打てます。 |  |
| forge.js:328 | 鍛冶場・刀 | draw | 「—」の段は、まだ出ません。その割合は侍刀に足してあります。 | 分岐 |
| forge.js:329 | 鍛冶場・刀 | draw | 出る割合 | 分岐 |
| forge.js:329 | 鍛冶場・刀 | draw | 出る割合を見る | 分岐 |
| forge.js:330 | 鍛冶場・刀 | draw | 確定で打つ | 分岐 |
| forge.js:330 | 鍛冶場・刀 | draw | 選び札 | 分岐 |
| forge.js:330 | 鍛冶場・刀 | draw | あと | 分岐 |
| forge.js:330 | 鍛冶場・刀 | draw | 回 | 分岐 |
| forge.js:330 | 鍛冶場・刀 | draw | 確定の一振りを打つ 玉鋼は要りません | 分岐 |
| forge.js:332 | 鍛冶場・刀 | draw | 玉鋼があと |  |
| forge.js:332 | 鍛冶場・刀 | draw | 足りません |  |
| forge.js:333 | 鍛冶場・刀 | draw | 玉鋼があと | 分岐 |
| forge.js:333 | 鍛冶場・刀 | draw | 足りません | 分岐 |
| forge.js:333 | 鍛冶場・刀 | draw | 以上が必ず 1 | 分岐 |
| forge.js:333 | 鍛冶場・刀 | draw | 本 | 分岐 |
| forge.js:333 | 鍛冶場・刀 | draw | 振り | 分岐 |
| forge.js:333 | 鍛冶場・刀 | draw | より上が 1 振り以上出ます | 分岐 |
| forge.js:334 | 鍛冶場・刀 | draw | 玉鋼を買う |  |
| forge.js:351 | 鍛冶場・刀 | openRates | 出る割合 |  |
| forge.js:351 | 鍛冶場・刀 | openRates | 閉じる |  |
| forge.js:352 | 鍛冶場・刀 | openRates | 一振りごとの割合 | 分岐 |
| forge.js:354 | 鍛冶場・刀 | openRates | 本 | 分岐 |
| forge.js:354 | 鍛冶場・刀 | openRates | 振り | 分岐 |
| forge.js:354 | 鍛冶場・刀 | openRates | ・各 | 分岐 |
| forge.js:354 | 鍛冶場・刀 | openRates | ・ステージ | 分岐 |
| forge.js:354 | 鍛冶場・刀 | openRates | クリアで出ます | 分岐 |
| forge.js:357 | 鍛冶場・刀 | openRates | まだ出ない段の割合は、侍刀に足してあります。 | 分岐 |
| forge.js:359 | 鍛冶場・刀 | openRates | 確定 |  |
| forge.js:360 | 鍛冶場・刀 | openRates | 回ごと あと |  |
| forge.js:362 | 鍛冶場・刀 | openRates | 国宝刀 |  |
| forge.js:362 | 鍛冶場・刀 | openRates | 回ごと |  |
| forge.js:362 | 鍛冶場・刀 | openRates | 神器刀 |  |
| forge.js:362 | 鍛冶場・刀 | openRates | 回ごと |  |
| forge.js:363 | 鍛冶場・刀 | openRates | 持っていない刀から 1 本（全部持っていれば、その段の全部から）。途中で国宝刀や神器刀が出ても、回数は戻りません。 | 分岐 |
| forge.js:363 | 鍛冶場・刀 | openRates | まだ持っていない刀から出ます（全部持っている時は、その段の全部から）。途中で当たりが出ても、回数は戻りません。 | 分岐 |
| forge.js:364 | 鍛冶場・刀 | openRates | 10 回打つ | 分岐 |
| forge.js:364 | 鍛冶場・刀 | openRates | 十振り | 分岐 |
| forge.js:365 | 鍛冶場・刀 | openRates | 以上が必ず 1 本入ります。 | 分岐 |
| forge.js:365 | 鍛冶場・刀 | openRates | 以上が必ず 1 振り入ります。 | 分岐 |
| forge.js:366 | 鍛冶場・刀 | openRates | 同じ刀が出た時 |  |
| forge.js:367 | 鍛冶場・刀 | openRates | 研ぎ ＋1。＋ | 分岐 |
| forge.js:367 | 鍛冶場・刀 | openRates | の後は玉鋼に替わります（ | 分岐 |
| forge.js:367 | 鍛冶場・刀 | openRates | 研ぎ ＋1（威力が上がります）。＋ | 分岐 |
| forge.js:367 | 鍛冶場・刀 | openRates | の後は玉鋼に戻します（ | 分岐 |
| forge.js:367 | 鍛冶場・刀 | openRates | ・ | 分岐 |
| forge.js:369 | 鍛冶場・刀 | openRates | 確定の一振り |  |
| forge.js:370 | 鍛冶場・刀 | openRates | 国宝刀 |  |
| forge.js:370 | 鍛冶場・刀 | openRates | 回ごと 神器刀 |  |
| forge.js:370 | 鍛冶場・刀 | openRates | 回ごと |  |
| forge.js:371 | 鍛冶場・刀 | openRates | 打った回数がたまると、玉鋼の要らない「確定の一振り」を打てます。すぐに打たず、取っておけます。回数の数えは、途中で当たりが出ても戻りません。 |  |
| forge.js:372 | 鍛冶場・刀 | openRates | 確定の一振りでは、まだ持っていない国宝刀の中から、同じ割合で 1 振り出ます。国宝刀を全部持っている時は、国宝刀の全部から同じ割合で出て、研ぎになります。神器刀の確定の一振りも同じです。 |  |
| forge.js:373 | 鍛冶場・刀 | openRates | 十振り |  |
| forge.js:374 | 鍛冶場・刀 | openRates | 十振り（玉鋼 |  |
| forge.js:374 | 鍛冶場・刀 | openRates | ）では、最後の一振りの前までに |  |
| forge.js:374 | 鍛冶場・刀 | openRates | より上が出ていない時だけ、最後の一振りを |  |
| forge.js:374 | 鍛冶場・刀 | openRates | より上から選び直します。 |  |
| forge.js:375 | 鍛冶場・刀 | openRates | 同じ刀が出た時 |  |
| forge.js:376 | 鍛冶場・刀 | openRates | 研がれて、威力が少し上がります（＋ |  |
| forge.js:376 | 鍛冶場・刀 | openRates | まで）。上限の後は、玉鋼に戻します（侍刀 |  |
| forge.js:376 | 鍛冶場・刀 | openRates | ・名刀 |  |
| forge.js:376 | 鍛冶場・刀 | openRates | ・宝刀 |  |
| forge.js:376 | 鍛冶場・刀 | openRates | ・国宝刀 |  |
| forge.js:376 | 鍛冶場・刀 | openRates | ・神器刀 |  |
| forge.js:406 | 鍛冶場・刀 | show | スキップ | 分岐 |
| forge.js:406 | 鍛冶場・刀 | show | 飛ばす | 分岐 |
| forge.js:838 | 鍛冶場・刀 | again | もう 10 回 | 分岐 |
| forge.js:838 | 鍛冶場・刀 | again | もう十振り打つ | 分岐 |
| forge.js:838 | 鍛冶場・刀 | again | もう 1 回 | 分岐 |
| forge.js:838 | 鍛冶場・刀 | again | もう一振り打つ | 分岐 |
| forge.js:850 | 鍛冶場・刀 | cards | 10 回 | 分岐 |
| forge.js:850 | 鍛冶場・刀 | cards | 十振り | 分岐 |
| forge.js:852 | 鍛冶場・刀 | face | 玉鋼 |  |
| forge.js:852 | 鍛冶場・刀 | face | 研ぎ |  |
| forge.js:855 | 鍛冶場・刀 | face | 初 |  |
| forge.js:859 | 鍛冶場・刀 | face | 新しい刀 |  |
| forge.js:859 | 鍛冶場・刀 | face | 研ぎ |  |
| forge.js:859 | 鍛冶場・刀 | face | 玉鋼 |  |
| forge.js:864 | 鍛冶場・刀 | overlay | 確定 | 分岐 |
| forge.js:864 | 鍛冶場・刀 | overlay | 振り 打った分が、この一振りになります | 分岐 |
| forge.js:870 | 鍛冶場・刀 | overlay | 新しい刀 | 分岐 |
| forge.js:870 | 鍛冶場・刀 | overlay | 玉鋼 | 分岐 |
| forge.js:870 | 鍛冶場・刀 | overlay | 研ぎ | 分岐 |
| forge.js:870 | 鍛冶場・刀 | overlay | 新しく手に入れました | 分岐 |
| forge.js:871 | 鍛冶場・刀 | overlay | 研ぎは上限です。玉鋼 |  |
| forge.js:871 | 鍛冶場・刀 | overlay | に戻しました |  |
| forge.js:872 | 鍛冶場・刀 | overlay | 研ぎ ＋ |  |
| forge.js:872 | 鍛冶場・刀 | overlay | になりました |  |
| forge.js:872 | 鍛冶場・刀 | overlay | 威力 |  |
| forge.js:872 | 鍛冶場・刀 | overlay | 研ぎ ＋ |  |
| forge.js:872 | 鍛冶場・刀 | overlay | （威力 |  |
| forge.js:873 | 鍛冶場・刀 | overlay | 確定 |  |
| forge.js:875 | 鍛冶場・刀 | overlay | 戻る |  |
| forge.js:876 | 鍛冶場・刀 | overlay | この刀にする |  |
| forge.js:884 | 鍛冶場・刀 | overlay | 10 回 | 分岐 |
| forge.js:884 | 鍛冶場・刀 | overlay | 十振り | 分岐 |
| forge.js:885 | 鍛冶場・刀 | overlay | 玉鋼 |  |
| forge.js:885 | 鍛冶場・刀 | overlay | 研ぎ |  |
| forge.js:889 | 鍛冶場・刀 | overlay | 新しい刀 | 分岐 |
| forge.js:889 | 鍛冶場・刀 | overlay | 研ぎ | 分岐 |
| forge.js:889 | 鍛冶場・刀 | overlay | 玉鋼 | 分岐 |
| forge.js:889 | 鍛冶場・刀 | overlay | 新しい刀 | 分岐 |
| forge.js:889 | 鍛冶場・刀 | overlay | 振り | 分岐 |
| forge.js:889 | 鍛冶場・刀 | overlay | 研ぎ | 分岐 |
| forge.js:889 | 鍛冶場・刀 | overlay | 振り | 分岐 |
| forge.js:889 | 鍛冶場・刀 | overlay | 玉鋼に戻した分 ＋ | 分岐 |
| forge.js:892 | 鍛冶場・刀 | overlay | 戻る |  |
| grade.js:26 |  | lin | 0.0 ? uGK.y : uGK.w * gsky) * gp); // 色相を近い方の極へ回す（彩度は保つ＝緑は水色へ、紫は紅か藍へ分かれる）。暖の側は全体で、冷の側は空（遠く）だけ少し足す col = max(gl + ch + uGAx * uGK.z * gnear * smoothstep(0.02, 0. |  |
| grade.js:39 |  | lin | 0.00005) { // grade.js ②：版ずれ（赤の版は外へ、水色の版は内へ。接点の近くは一致したまま） vec2 gd = (vUv - uSplit.xy) * vec2(uSplit.w, 1.0); float gr = length(gd); vec2 go = gd / max(gr, 1e-4) |  |
| hero.js:48 | 主人公 | open | ナギ |  |
| hero.js:48 | 主人公 | open | 戻る |  |
| hero.js:55 | 主人公 | draw | 体力 |  |
| hero.js:56 | 主人公 | draw | 威力 |  |
| hero.js:63 | 主人公 | draw | 研ぎ |  |
| hero.js:70 | 主人公 | addHit | 主人公 |  |
| home.js:17 | ホーム・地図・設定・一時停止・負け | now | 一 |  |
| home.js:17 | ホーム・地図・設定・一時停止・負け | now | 二 |  |
| home.js:17 | ホーム・地図・設定・一時停止・負け | now | 三 |  |
| home.js:17 | ホーム・地図・設定・一時停止・負け | now | 四 |  |
| home.js:17 | ホーム・地図・設定・一時停止・負け | now | 五 |  |
| home.js:19 | ホーム・地図・設定・一時停止・負け | now | 凪の坂 |  |
| home.js:19 | ホーム・地図・設定・一時停止・負け | now | 夏の昼 |  |
| home.js:20 | ホーム・地図・設定・一時停止・負け | now | 西日の通り |  |
| home.js:20 | ホーム・地図・設定・一時停止・負け | now | 夕暮れ |  |
| home.js:21 | ホーム・地図・設定・一時停止・負け | now | 河川敷と鉄橋 |  |
| home.js:21 | ホーム・地図・設定・一時停止・負け | now | 宵の口 |  |
| home.js:22 | ホーム・地図・設定・一時停止・負け | now | 灯の消える街 |  |
| home.js:22 | ホーム・地図・設定・一時停止・負け | now | 雨の夜 |  |
| home.js:23 | ホーム・地図・設定・一時停止・負け | now | 防波堤と灯台 |  |
| home.js:23 | ホーム・地図・設定・一時停止・負け | now | 夜明け前 |  |
| home.js:24 | ホーム・地図・設定・一時停止・負け | now | エンドレス |  |
| home.js:197 | ホーム・地図・設定・一時停止・負け | metaRead | 玉鋼を買う |  |
| home.js:197 | ホーム・地図・設定・一時停止・負け | metaRead | 戻る |  |
| home.js:198 | ホーム・地図・設定・一時停止・負け | metaRead | 準備中 | 分岐 |
| home.js:198 | ホーム・地図・設定・一時停止・負け | metaRead | 玉鋼は、鍛冶場で刀を打つのに使います。 買う画面は、まだ用意できていません。 | 分岐 |
| home.js:203 | ホーム・地図・設定・一時停止・負け | cpName | ボス戦から |  |
| home.js:203 | ホーム・地図・設定・一時停止・負け | cpName | 戦目から |  |
| home.js:204 | ホーム・地図・設定・一時停止・負け | stageName | エンドレス |  |
| home.js:204 | ホーム・地図・設定・一時停止・負け | stageName | ステージ |  |
| home.js:210 | ホーム・地図・設定・一時停止・負け | home | 設定 |  |
| home.js:213 | ホーム・地図・設定・一時停止・負け | drawStat | 。主人公 |  |
| home.js:214 | ホーム・地図・設定・一時停止・負け | drawStat | 玉鋼 |  |
| home.js:214 | ホーム・地図・設定・一時停止・負け | drawStat | 。玉鋼を買う |  |
| home.js:218 | ホーム・地図・設定・一時停止・負け | drawStat | 最高 | 分岐 |
| home.js:218 | ホーム・地図・設定・一時停止・負け | drawStat | 戦目 | 分岐 |
| home.js:218 | ホーム・地図・設定・一時停止・負け | drawStat | 最高 | 分岐 |
| home.js:218 | ホーム・地図・設定・一時停止・負け | drawStat | 到達 | 分岐 |
| home.js:218 | ホーム・地図・設定・一時停止・負け | drawStat | 層 | 分岐 |
| home.js:219 | ホーム・地図・設定・一時停止・負け | drawStat | 最高 |  |
| home.js:219 | ホーム・地図・設定・一時停止・負け | drawStat | / 11 戦目 |  |
| home.js:220 | ホーム・地図・設定・一時停止・負け | drawStat | はじめる |  |
| home.js:220 | ホーム・地図・設定・一時停止・負け | drawStat | つづきから |  |
| home.js:220 | ホーム・地図・設定・一時停止・負け | drawStat | つづきから |  |
| home.js:220 | ホーム・地図・設定・一時停止・負け | drawStat | はじめる |  |
| home.js:226 | ホーム・地図・設定・一時停止・負け | drawHint | まだ開いていません |  |
| home.js:241 | ホーム・地図・設定・一時停止・負け | drawEnts | ステージ |  |
| home.js:253 | ホーム・地図・設定・一時停止・負け | card | ステージ | 分岐 |
| home.js:253 | ホーム・地図・設定・一時停止・負け | card | 第 | 分岐 |
| home.js:253 | ホーム・地図・設定・一時停止・負け | card | ステージ | 分岐 |
| home.js:258 | ホーム・地図・設定・一時停止・負け | card | 音が鳴ります |  |
| home.js:280 | ホーム・地図・設定・一時停止・負け | openMap | ステージ |  |
| home.js:288 | ホーム・地図・設定・一時停止・負け | openMap | エンドレス | 分岐 |
| home.js:288 | ホーム・地図・設定・一時停止・負け | openMap | 最速 | 分岐 |
| home.js:288 | ホーム・地図・設定・一時停止・負け | openMap | 最高 | 分岐 |
| home.js:288 | ホーム・地図・設定・一時停止・負け | openMap | 戦目 | 分岐 |
| home.js:288 | ホーム・地図・設定・一時停止・負け | openMap | 最高 | 分岐 |
| home.js:288 | ホーム・地図・設定・一時停止・負け | openMap | 層 | 分岐 |
| home.js:289 | ホーム・地図・設定・一時停止・負け | openMap | エンドレス |  |
| home.js:289 | ホーム・地図・設定・一時停止・負け | openMap | ステージ |  |
| home.js:299 | ホーム・地図・設定・一時停止・負け | openMap | 戻る |  |
| home.js:300 | ホーム・地図・設定・一時停止・負け | openMap | はじめる |  |
| home.js:325 | ホーム・地図・設定・一時停止・負け | drawInfo | ステージ |  |
| home.js:325 | ホーム・地図・設定・一時停止・負け | drawInfo | エンドレス |  |
| home.js:325 | ホーム・地図・設定・一時停止・負け | drawInfo | 戦目から |  |
| home.js:349 | ホーム・地図・設定・一時停止・負け | openSelect | ステージ | 分岐 |
| home.js:349 | ホーム・地図・設定・一時停止・負け | openSelect | ステージ選択 | 分岐 |
| home.js:360 | ホーム・地図・設定・一時停止・負け | openSelect | 最高 | 分岐 |
| home.js:360 | ホーム・地図・設定・一時停止・負け | openSelect | 到達 | 分岐 |
| home.js:360 | ホーム・地図・設定・一時停止・負け | openSelect | 層 | 分岐 |
| home.js:360 | ホーム・地図・設定・一時停止・負け | openSelect | 5 戦ごとに 1 層進みます | 分岐 |
| home.js:361 | ホーム・地図・設定・一時停止・負け | openSelect | クリア |  |
| home.js:361 | ホーム・地図・設定・一時停止・負け | openSelect | 最速 |  |
| home.js:361 | ホーム・地図・設定・一時停止・負け | openSelect | / 11 戦目 |  |
| home.js:363 | ホーム・地図・設定・一時停止・負け | openSelect | エンドレス |  |
| home.js:363 | ホーム・地図・設定・一時停止・負け | openSelect | ステージ |  |
| home.js:363 | ホーム・地図・設定・一時停止・負け | openSelect | （クリア） |  |
| home.js:371 | ホーム・地図・設定・一時停止・負け | openSelect | 戻る |  |
| home.js:372 | ホーム・地図・設定・一時停止・負け | openSelect | はじめる | 分岐 |
| home.js:372 | ホーム・地図・設定・一時停止・負け | openSelect | このステージへ | 分岐 |
| home.js:379 | ホーム・地図・設定・一時停止・負け | drawDetail | はじめる | 分岐 |
| home.js:379 | ホーム・地図・設定・一時停止・負け | drawDetail | エンドレスへ | 分岐 |
| home.js:379 | ホーム・地図・設定・一時停止・負け | drawDetail | このステージへ | 分岐 |
| home.js:418 | ホーム・地図・設定・一時停止・負け | close | 閉じる |  |
| home.js:426 | ホーム・地図・設定・一時停止・負け | openSettings | 設定 |  |
| home.js:434 | ホーム・地図・設定・一時停止・負け | hapI | 振動 |  |
| home.js:434 | ホーム・地図・設定・一時停止・負け | hapI | 入 |  |
| home.js:434 | ホーム・地図・設定・一時停止・負け | hapI | 切 |  |
| home.js:435 | ホーム・地図・設定・一時停止・負け | hapI | 音と振動 | 分岐 |
| home.js:435 | ホーム・地図・設定・一時停止・負け | hapI | 音 | 分岐 |
| home.js:436 | ホーム・地図・設定・一時停止・負け | hapI | 曲 |  |
| home.js:437 | ホーム・地図・設定・一時停止・負け | hapI | 効果音 | 分岐 |
| home.js:438 | ホーム・地図・設定・一時停止・負け | hapI | 画面 |  |
| home.js:439 | ホーム・地図・設定・一時停止・負け | hapI | 画質 | 分岐 |
| home.js:439 | ホーム・地図・設定・一時停止・負け | hapI | 自動 | 分岐 |
| home.js:439 | ホーム・地図・設定・一時停止・負け | hapI | 低 | 分岐 |
| home.js:439 | ホーム・地図・設定・一時停止・負け | hapI | 中 | 分岐 |
| home.js:439 | ホーム・地図・設定・一時停止・負け | hapI | 高 | 分岐 |
| home.js:439 | ホーム・地図・設定・一時停止・負け | hapI | 一部は次の起動から | 分岐 |
| home.js:439 | ホーム・地図・設定・一時停止・負け | hapI | 次の起動から変わります。 | 分岐 |
| home.js:439 | ホーム・地図・設定・一時停止・負け | hapI | 人物と街の細かさは、次の起動から変わります。 | 分岐 |
| home.js:440 | ホーム・地図・設定・一時停止・負け | hapI | 光の点滅 |  |
| home.js:440 | ホーム・地図・設定・一時停止・負け | hapI | 標準 |  |
| home.js:440 | ホーム・地図・設定・一時停止・負け | hapI | 弱め |  |
| home.js:440 | ホーム・地図・設定・一時停止・負け | hapI | なし |  |
| home.js:441 | ホーム・地図・設定・一時停止・負け | hapI | 画面の揺れ |  |
| home.js:441 | ホーム・地図・設定・一時停止・負け | hapI | 標準 |  |
| home.js:441 | ホーム・地図・設定・一時停止・負け | hapI | 弱め |  |
| home.js:441 | ホーム・地図・設定・一時停止・負け | hapI | なし |  |
| home.js:442 | ホーム・地図・設定・一時停止・負け | hapI | 頭上のゲージ | 分岐 |
| home.js:442 | ホーム・地図・設定・一時停止・負け | hapI | 体力のバー | 分岐 |
| home.js:442 | ホーム・地図・設定・一時停止・負け | hapI | 頭上のバー | 分岐 |
| home.js:442 | ホーム・地図・設定・一時停止・負け | hapI | 表示 | 分岐 |
| home.js:442 | ホーム・地図・設定・一時停止・負け | hapI | 非表示 | 分岐 |
| home.js:443 | ホーム・地図・設定・一時停止・負け | hapI | 操作 | 分岐 |
| home.js:444 | ホーム・地図・設定・一時停止・負け | hapI | 振動 | 分岐 |
| home.js:444 | ホーム・地図・設定・一時停止・負け | hapI | 入 | 分岐 |
| home.js:444 | ホーム・地図・設定・一時停止・負け | hapI | 切 | 分岐 |
| home.js:444 | ホーム・地図・設定・一時停止・負け | hapI | 端末によっては震えません。 | 分岐 |
| home.js:444 | ホーム・地図・設定・一時停止・負け | hapI | ブラウザでは、対応している端末でだけ震えます（iPhone は iOS 18 以降）。 | 分岐 |
| home.js:446 | ホーム・地図・設定・一時停止・負け | hapI | もう一度押すと消えます。 | 分岐 |
| home.js:446 | ホーム・地図・設定・一時停止・負け | hapI | もう一度「消す」を押すと消えます。 | 分岐 |
| home.js:447 | ホーム・地図・設定・一時停止・負け | hapI | 消す |  |
| home.js:449 | ホーム・地図・設定・一時停止・負け | hapI | クリアの記録 | 分岐 |
| home.js:449 | ホーム・地図・設定・一時停止・負け | hapI | クリアの記録を消す | 分岐 |
| home.js:449 | ホーム・地図・設定・一時停止・負け | hapI | 進行を消す | 分岐 |
| home.js:449 | ホーム・地図・設定・一時停止・負け | hapI | 覚えた技も消えます。 | 分岐 |
| home.js:449 | ホーム・地図・設定・一時停止・負け | hapI | クリアの記録と覚えた技を、すべて消します。 | 分岐 |
| home.js:449 | ホーム・地図・設定・一時停止・負け | hapI | Lv・玉鋼・刀は残ります。 | 分岐 |
| home.js:453 | ホーム・地図・設定・一時停止・負け | hapI | 開く |  |
| home.js:454 | ホーム・地図・設定・一時停止・負け | hapI | その他 | 分岐 |
| home.js:454 | ホーム・地図・設定・一時停止・負け | hapI | 記録 | 分岐 |
| home.js:455 | ホーム・地図・設定・一時停止・負け | hapI | クレジット |  |
| home.js:455 | ホーム・地図・設定・一時停止・負け | hapI | 見る |  |
| home.js:456 | ホーム・地図・設定・一時停止・負け | hapI | エンディング | 分岐 |
| home.js:456 | ホーム・地図・設定・一時停止・負け | hapI | 終幕 | 分岐 |
| home.js:456 | ホーム・地図・設定・一時停止・負け | hapI | 見る | 分岐 |
| home.js:457 | ホーム・地図・設定・一時停止・負け | hapI | プライバシーポリシー | 分岐 |
| home.js:458 | ホーム・地図・設定・一時停止・負け | hapI | 風切 1.0.0 |  |
| home.js:467 | ホーム・地図・設定・一時停止・負け | openLegal | 許諾の全文 |  |
| home.js:467 | ホーム・地図・設定・一時停止・負け | openLegal | 戻る |  |
| home.js:468 | ホーム・地図・設定・一時停止・負け | openLegal | 読み込んでいます |  |
| home.js:469 | ホーム・地図・設定・一時停止・負け | openLegal | 許諾の文を読み込めませんでした。 |  |
| home.js:469 | ホーム・地図・設定・一時停止・負け | openLegal | 許諾の文を読み込めませんでした。通信のできる所で、もう一度開いてください。 |  |
| home.js:472 | ホーム・地図・設定・一時停止・負け | cred | 全文 |  |
| home.js:474 | ホーム・地図・設定・一時停止・負け | openCredits | クレジット |  |
| home.js:476 | ホーム・地図・設定・一時停止・負け | openCredits | 風切 KAZEKIRI |  |
| home.js:477 | ホーム・地図・設定・一時停止・負け | openCredits | 制作 |  |
| home.js:478 | ホーム・地図・設定・一時停止・負け | openCredits | 書体 |  |
| home.js:479 | ホーム・地図・設定・一時停止・負け | openCredits | 書体 |  |
| home.js:479 | ホーム・地図・設定・一時停止・負け | openCredits | Copyright 2022 The Zen Kaku Gothic Project Authors. SIL Open Font License 1.1。 二つの書体とも、使用する文字だけを抜き出して収録しています。 |  |
| home.js:481 | ホーム・地図・設定・一時停止・負け | openCredits | 3D モデル | 分岐 |
| home.js:481 | ホーム・地図・設定・一時停止・負け | openCredits | 人物の表示 | 分岐 |
| home.js:482 | ホーム・地図・設定・一時停止・負け | openCredits | 画像 | 分岐 |
| home.js:482 | ホーム・地図・設定・一時停止・負け | openCredits | 画像の読み込み | 分岐 |
| home.js:482 | ホーム・地図・設定・一時停止・負け | openCredits | KTX2 の画像を端末に合う形へ変換するのに使用しています。 | 分岐 |
| home.js:483 | ホーム・地図・設定・一時停止・負け | openCredits | 画像 | 分岐 |
| home.js:483 | ホーム・地図・設定・一時停止・負け | openCredits | 画像の読み込み | 分岐 |
| home.js:483 | ホーム・地図・設定・一時停止・負け | openCredits | Copyright (c) 2020 Don McCurdy. MIT License。Zstandard の部分は Copyright (c) 2016-present, Yann Collet, Facebook, Inc. BSD License。 | 分岐 |
| home.js:484 | ホーム・地図・設定・一時停止・負け | openCredits | 画像 | 分岐 |
| home.js:484 | ホーム・地図・設定・一時停止・負け | openCredits | 画像の読み込み | 分岐 |
| home.js:485 | ホーム・地図・設定・一時停止・負け | openCredits | アプリ | 分岐 |
| home.js:485 | ホーム・地図・設定・一時停止・負け | openCredits | アプリの土台 | 分岐 |
| home.js:485 | ホーム・地図・設定・一時停止・負け | openCredits | Copyright (c) 2017-present Drifty Co. MIT License。保存の部品（@capacitor/preferences）と触覚の部品（@capacitor/haptics。許諾の文は preferences と同じ）は Copyright 2020-present Ionic. M | 分岐 |
| home.js:486 | ホーム・地図・設定・一時停止・負け | openCredits | App 内課金 |  |
| home.js:486 | ホーム・地図・設定・一時停止・負け | openCredits | MIT License。配布元は j3k0/cordova-plugin-purchase です。 |  |
| home.js:487 | ホーム・地図・設定・一時停止・負け | openCredits | 人物のモデル |  |
| home.js:487 | ホーム・地図・設定・一時停止・負け | openCredits | VRoid AvatarSample A・B・C |  |
| home.js:487 | ホーム・地図・設定・一時停止・負け | openCredits | © pixiv Inc. VRoid のサンプルモデルの利用条件に沿って使用しています（https://vroid.pixiv.help/hc/ja/articles/4402394424089）。形と色はプログラムで作り替えています。 |  |
| home.js:488 | ホーム・地図・設定・一時停止・負け | openCredits | 音 曲と効果音 読み込んでいます |  |
| home.js:496 | ホーム・地図・設定・一時停止・負け | openCredits | 曲と効果音は録音素材を使わず、すべてプログラムで鳴らしています。 |  |
| home.js:497 | ホーム・地図・設定・一時停止・負け | openCredits | 曲は、長さと音量を加工して使っています。 |  |
| home.js:498 | ホーム・地図・設定・一時停止・負け | openCredits | 曲と効果音は録音素材を使わず、すべてプログラムで鳴らしています。 |  |
| home.js:506 | ホーム・地図・設定・一時停止・負け | pause | 一時停止 |  |
| home.js:512 | ホーム・地図・設定・一時停止・負け | pause | 戦目 | 分岐 |
| home.js:512 | ホーム・地図・設定・一時停止・負け | pause | 層目 | 分岐 |
| home.js:512 | ホーム・地図・設定・一時停止・負け | pause | 戦目 | 分岐 |
| home.js:513 | ホーム・地図・設定・一時停止・負け | pause | / 11 戦目 | 分岐 |
| home.js:513 | ホーム・地図・設定・一時停止・負け | pause | ボス戦 | 分岐 |
| home.js:513 | ホーム・地図・設定・一時停止・負け | pause | ボスまであと | 分岐 |
| home.js:513 | ホーム・地図・設定・一時停止・負け | pause | 戦 | 分岐 |
| home.js:515 | ホーム・地図・設定・一時停止・負け | resume | つづける |  |
| home.js:517 | ホーム・地図・設定・一時停止・負け | resume | 戦目からやり直す | 分岐 |
| home.js:517 | ホーム・地図・設定・一時停止・負け | resume | 層目からやり直す | 分岐 |
| home.js:517 | ホーム・地図・設定・一時停止・負け | resume | 1 層目からやり直す | 分岐 |
| home.js:517 | ホーム・地図・設定・一時停止・負け | resume | やり直す | 分岐 |
| home.js:517 | ホーム・地図・設定・一時停止・負け | resume | 1 戦目からやり直す | 分岐 |
| home.js:517 | ホーム・地図・設定・一時停止・負け | resume | ステージの初めからやり直す | 分岐 |
| home.js:522 | ホーム・地図・設定・一時停止・負け | resume | ホームへ |  |
| home.js:523 | ホーム・地図・設定・一時停止・負け | resume | 設定 |  |
| home.js:524 | ホーム・地図・設定・一時停止・負け | resume | 技 | 分岐 |
| home.js:524 | ホーム・地図・設定・一時停止・負け | resume | 操作 | 分岐 |
| home.js:524 | ホーム・地図・設定・一時停止・負け | resume | 操作の説明 | 分岐 |
| home.js:541 | ホーム・地図・設定・一時停止・負け | exitShow | ホームへ |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 一 |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 二 |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 三 |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 四 |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 五 |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 六 |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 七 |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 八 |  |
| home.js:566 | ホーム・地図・設定・一時停止・負け | kan | 九 |  |
| home.js:567 | ホーム・地図・設定・一時停止・負け | four | 千 |  |
| home.js:567 | ホーム・地図・設定・一時停止・負け | four | 百 |  |
| home.js:567 | ホーム・地図・設定・一時停止・負け | four | 十 |  |
| home.js:568 | ホーム・地図・設定・一時停止・負け | four | 万 |  |
| home.js:586 | ホーム・地図・設定・一時停止・負け | lose | 敗北 |  |
| home.js:588 | ホーム・地図・設定・一時停止・負け | row | 最高 |  |
| home.js:590 | ホーム・地図・設定・一時停止・負け | row | 戦目 |  |
| home.js:590 | ホーム・地図・設定・一時停止・負け | row | / 11 戦目 |  |
| home.js:591 | ホーム・地図・設定・一時停止・負け | row | 最高 | 分岐 |
| home.js:591 | ホーム・地図・設定・一時停止・負け | row | 戦目 | 分岐 |
| home.js:591 | ホーム・地図・設定・一時停止・負け | row | 層目 | 分岐 |
| home.js:591 | ホーム・地図・設定・一時停止・負け | row | 最高 | 分岐 |
| home.js:591 | ホーム・地図・設定・一時停止・負け | row | 到達 | 分岐 |
| home.js:591 | ホーム・地図・設定・一時停止・負け | row | 層 | 分岐 |
| home.js:592 | ホーム・地図・設定・一時停止・負け | row | 最高 | 分岐 |
| home.js:592 | ホーム・地図・設定・一時停止・負け | row | 戦目 | 分岐 |
| home.js:592 | ホーム・地図・設定・一時停止・負け | row | ボス戦で負けました | 分岐 |
| home.js:592 | ホーム・地図・設定・一時停止・負け | row | ボスまであと | 分岐 |
| home.js:592 | ホーム・地図・設定・一時停止・負け | row | 戦 | 分岐 |
| home.js:592 | ホーム・地図・設定・一時停止・負け | row | 最高 | 分岐 |
| home.js:592 | ホーム・地図・設定・一時停止・負け | row | 戦目 | 分岐 |
| home.js:594 | ホーム・地図・設定・一時停止・負け | row | 弾いた回数 | 分岐 |
| home.js:594 | ホーム・地図・設定・一時停止・負け | row | 回 | 分岐 |
| home.js:594 | ホーム・地図・設定・一時停止・負け | row | うち、一拍 | 分岐 |
| home.js:594 | ホーム・地図・設定・一時停止・負け | row | 回 | 分岐 |
| home.js:594 | ホーム・地図・設定・一時停止・負け | row | 倒した相手 | 分岐 |
| home.js:594 | ホーム・地図・設定・一時停止・負け | row | 人 | 分岐 |
| home.js:594 | ホーム・地図・設定・一時停止・負け | row | 滑った距離 | 分岐 |
| home.js:597 | ホーム・地図・設定・一時停止・負け | row | もう一度 | 分岐 |
| home.js:597 | ホーム・地図・設定・一時停止・負け | row | 戦目から | 分岐 |
| home.js:597 | ホーム・地図・設定・一時停止・負け | row | 層目から | 分岐 |
| home.js:597 | ホーム・地図・設定・一時停止・負け | row | 1 戦目から | 分岐 |
| home.js:600 | ホーム・地図・設定・一時停止・負け | row | 続ける × |  |
| home.js:600 | ホーム・地図・設定・一時停止・負け | row | 続きの品を 1 つ使って、この戦いから続ける。残り |  |
| home.js:604 | ホーム・地図・設定・一時停止・負け | row | 練習 | 分岐 |
| home.js:604 | ホーム・地図・設定・一時停止・負け | row | 修練 | 分岐 |
| home.js:605 | ホーム・地図・設定・一時停止・負け | row | ホームへ |  |
| home.js:670 | ホーム・地図・設定・一時停止・負け | rotInit | 縦に持ってください | 分岐 |
| home.js:670 | ホーム・地図・設定・一時停止・負け | rotInit | 縦に持って、続きへ | 分岐 |
| iap.js:21 | 購入 |  | 購入を取り消しました |  |
| iap.js:22 | 購入 |  | 購入の承認を待っています。承認されると玉鋼が届きます |  |
| iap.js:23 | 購入 |  | インターネットに接続できません。接続してから、もう一度お試しください |  |
| iap.js:24 | 購入 |  | 購入できませんでした。もう一度お試しください |  |
| iap.js:25 | 購入 |  | いまは購入できません。しばらくしてから、もう一度お試しください |  |
| iap.js:26 | 購入 |  | 購入の手続きの途中です |  |
| iap.js:27 | 購入 |  | この品は購入できません |  |
| iap.js:28 | 購入 |  | 準備中 |  |
| iap.js:47 | 購入 | saveLedger | 台帳を書けない |  |
| iap.js:56 | 購入 | drain | 付与 |  |
| iap.js:56 | 購入 | drain | R.meta が無いので、次の起動まで取引を残す |  |
| iap.js:66 | 購入 | deliver | R.cont が無い |  |
| iap.js:66 | 購入 | deliver | 付与 |  |
| iap.js:86 | 購入 | onTx | 取引の中身が合わない（残す） |  |
| iap.js:109 | 購入 | load | 品の読み込み |  |
| iap.js:151 | 購入 | price | 立ち上げ |  |
| icons.js:29 | 印の名 | wrap | 玉鋼 |  |
| icons.js:29 | 印の名 | wrap | 経験値・Lv |  |
| icons.js:29 | 印の名 | wrap | 威力 |  |
| icons.js:29 | 印の名 | wrap | 体力 |  |
| icons.js:29 | 印の名 | wrap | 崩されにくさ |  |
| icons.js:29 | 印の名 | wrap | 研ぎ |  |
| icons.js:29 | 印の名 | wrap | 選び札 |  |
| icons.js:29 | 印の名 | wrap | 続きの品 |  |
| icons.js:29 | 印の名 | wrap | 戦目 |  |
| main.js:118 | 遊びの中・幕 | showProg | 人物を読み込んでいます… |  |
| main.js:118 | 遊びの中・幕 | showProg | （保存した写しから） |  |
| main.js:137 | 遊びの中・幕 | getVRMAny | VRM の写しが無い |  |
| main.js:179 | 遊びの中・幕 | boot | 夕方の道を描いています… |  |
| main.js:213 | 遊びの中・幕 | renderShadow | 人物を読み込めませんでした。代役で始めます |  |
| main.js:215 | 遊びの中・幕 | renderShadow | 人物を整えています… |  |
| main.js:847 | 遊びの中・幕 | keep | 次の戦いを用意しています… |  |
| main.js:882 | 遊びの中・幕 | loop | 最悪 |  |
| main.js:882 | 遊びの中・幕 | loop | ms 画質 |  |
| main.js:882 | 遊びの中・幕 | loop | （自動） |  |
| main.js:882 | 遊びの中・幕 | loop | n描画 |  |
| main.js:882 | 遊びの中・幕 | loop | 三角形 |  |
| main.js:882 | 遊びの中・幕 | loop | n絵 |  |
| main.js:882 | 遊びの中・幕 | loop | +空 |  |
| main.js:882 | 遊びの中・幕 | loop | +影 |  |
| main.js:882 | 遊びの中・幕 | loop | +人物 |  |
| main.js:882 | 遊びの中・幕 | loop | MB 描画先 |  |
| meta.js:16 | 結果・成長・店 | LB | Lv 最大 | 分岐 |
| meta.js:16 | 結果・成長・店 | LB | Lv は最大です | 分岐 |
| meta.js:16 | 結果・成長・店 | LB | 鍛冶場へ | 分岐 |
| meta.js:16 | 結果・成長・店 | LB | 鍛冶場で打つ | 分岐 |
| meta.js:147 | 結果・成長・店 | pct | 一 |  |
| meta.js:147 | 結果・成長・店 | pct | 二 |  |
| meta.js:147 | 結果・成長・店 | pct | 三 |  |
| meta.js:147 | 結果・成長・店 | pct | 四 |  |
| meta.js:147 | 結果・成長・店 | pct | 五 |  |
| meta.js:167 | 結果・成長・店 | tamaNext | あと |  |
| meta.js:167 | 結果・成長・店 | tamaNext | で一振り打てます |  |
| meta.js:167 | 結果・成長・店 | tamaNext | 一振り打てます。あと |  |
| meta.js:167 | 結果・成長・店 | tamaNext | で十振り打てます |  |
| meta.js:167 | 結果・成長・店 | tamaNext | 十振り打てます |  |
| meta.js:168 | 結果・成長・店 | statTxt | 命と構え |  |
| meta.js:176 | 結果・成長・店 | stDraw | 次の Lv まで 経験値 |  |
| meta.js:180 | 結果・成長・店 | stDraw | 玉鋼 |  |
| meta.js:180 | 結果・成長・店 | stDraw | 玉鋼を買う |  |
| meta.js:196 | 結果・成長・店 | hudEnsure | Lv 玉鋼 |  |
| meta.js:217 | 結果・成長・店 | result | クリア | 分岐 |
| meta.js:217 | 結果・成長・店 | result | エンドレス | 分岐 |
| meta.js:217 | 結果・成長・店 | result | ステージ | 分岐 |
| meta.js:217 | 結果・成長・店 | result | 第 | 分岐 |
| meta.js:217 | 結果・成長・店 | result | ステージ | 分岐 |
| meta.js:217 | 結果・成長・店 | result | 初回 | 分岐 |
| meta.js:218 | 結果・成長・店 | result | 経験値 +0 |  |
| meta.js:219 | 結果・成長・店 | result | 玉鋼 |  |
| meta.js:223 | 結果・成長・店 | result | 経験値 |  |
| meta.js:223 | 結果・成長・店 | result | 玉鋼 |  |
| meta.js:224 | 結果・成長・店 | result | 玉鋼 |  |
| meta.js:225 | 結果・成長・店 | result | 経験値 | 分岐 |
| meta.js:227 | 結果・成長・店 | result | 命（体力）と構え（崩されにくさ）は、Lv が上がるたびに少しずつ強くなります。 | 分岐 |
| meta.js:240 | 結果・成長・店 | q | 次の Lv まで | 分岐 |
| meta.js:255 | 結果・成長・店 | resTick | 次の Lv まで | 分岐 |
| meta.js:260 | 結果・成長・店 | resTick | 次の Lv まで | 分岐 |
| meta.js:275 | 結果・成長・店 | goRing | ホームへ |  |
| meta.js:276 | 結果・成長・店 | goRing | 次のステージへ |  |
| meta.js:277 | 結果・成長・店 | goRing | エンドレスへ |  |
| meta.js:278 | 結果・成長・店 | goRing | ホームへ |  |
| meta.js:279 | 結果・成長・店 | goRing | ホームへ |  |
| meta.js:279 | 結果・成長・店 | goRing | ホームへ |  |
| meta.js:282 | 結果・成長・店 | goRing | ホームへ |  |
| meta.js:283 | 結果・成長・店 | goRing | ホームへ |  |
| meta.js:306 | 結果・成長・店 | afterHome | 鍛冶場 |  |
| meta.js:315 | 結果・成長・店 | packsOf | 回打てる |  |
| meta.js:316 | 結果・成長・店 | packsOf | 一振り |  |
| meta.js:316 | 結果・成長・店 | packsOf | 回分 |  |
| meta.js:317 | 結果・成長・店 | packsOf | 十振り |  |
| meta.js:317 | 結果・成長・店 | packsOf | 回 |  |
| meta.js:317 | 結果・成長・店 | packsOf | と一振り |  |
| meta.js:317 | 結果・成長・店 | packsOf | 回 |  |
| meta.js:317 | 結果・成長・店 | packsOf | ぶん |  |
| meta.js:317 | 結果・成長・店 | packsOf | 一振り |  |
| meta.js:317 | 結果・成長・店 | packsOf | 回ぶん |  |
| meta.js:321 | 結果・成長・店 | priceOf | 玉鋼を買う |  |
| meta.js:321 | 結果・成長・店 | priceOf | 戻る |  |
| meta.js:324 | 結果・成長・店 | priceOf | 持っている玉鋼 | 分岐 |
| meta.js:325 | 結果・成長・店 | spentDraw | 今月使った額 ¥ | 分岐 |
| meta.js:325 | 結果・成長・店 | spentDraw | 今月この端末で使った額 ¥ | 分岐 |
| meta.js:326 | 結果・成長・店 | spentDraw | 開発者モード：購入を試せます。支払いは発生しません。 |  |
| meta.js:326 | 結果・成長・店 | spentDraw | 購入は準備中です。 |  |
| meta.js:331 | 結果・成長・店 | spentDraw | 玉鋼 |  |
| meta.js:332 | 結果・成長・店 | spentDraw | うちおまけ | 分岐 |
| meta.js:332 | 結果・成長・店 | spentDraw | （おまけ + | 分岐 |
| meta.js:332 | 結果・成長・店 | spentDraw | を含む） | 分岐 |
| meta.js:338 | 結果・成長・店 | spentDraw | 処理中 | 分岐 |
| meta.js:338 | 結果・成長・店 | spentDraw | 確かめています | 分岐 |
| meta.js:340 | 結果・成長・店 | spentDraw | 受け取りました | 分岐 |
| meta.js:340 | 結果・成長・店 | spentDraw | 玉鋼 + | 分岐 |
| meta.js:340 | 結果・成長・店 | spentDraw | 玉鋼 | 分岐 |
| meta.js:342 | 結果・成長・店 | step | 購入できませんでした。 |  |
| meta.js:345 | 結果・成長・店 | priceDraw | 買う | 分岐 |
| meta.js:345 | 結果・成長・店 | priceDraw | 読み込み中 | 分岐 |
| meta.js:345 | 結果・成長・店 | priceDraw | 値段を確かめています | 分岐 |
| meta.js:349 | 結果・成長・店 | f | 買った玉鋼に期限はありません。 | 分岐 |
| stage5.js:152 | 終幕 | side | 0.5 ? pow(texture2D(uRideSky, uv).rgb, vec3(2.2)) * 4.0 : uRideNavy; float k = clamp(uRideDawn * 3.1 - max(d.y, 0.0) * 1.4, 0.0, 1.0); return mix(uRideNavy, c,  |  |
| stages.js:44 | ステージの名 | Y | 凪の坂 |  |
| stages.js:71 | ステージの名 | N | 西日の通り |  |
| stages.js:95 | ステージの名 | N | 灯の消える街 |  |
| stages.js:120 | ステージの名 | N | 河川敷と鉄橋 |  |
| stages.js:146 | ステージの名 | M | 防波堤と灯台 |  |
| stages.js:211 | ステージの名 | ringDef | 環 |  |
| stages.js:260 | ステージの名 | noteClear | 修練 |  |
| swords.js:16 | 刀の表（名・能力・由来） | clamp | 侍刀 |  |
| swords.js:16 | 刀の表（名・能力・由来） | clamp | さむらいがたな |  |
| swords.js:17 | 刀の表（名・能力・由来） | clamp | 名刀 |  |
| swords.js:17 | 刀の表（名・能力・由来） | clamp | めいとう |  |
| swords.js:18 | 刀の表（名・能力・由来） | clamp | 宝刀 |  |
| swords.js:18 | 刀の表（名・能力・由来） | clamp | ほうとう |  |
| swords.js:19 | 刀の表（名・能力・由来） | clamp | 国宝刀 |  |
| swords.js:19 | 刀の表（名・能力・由来） | clamp | こくほうとう |  |
| swords.js:20 | 刀の表（名・能力・由来） | clamp | 神器刀 |  |
| swords.js:20 | 刀の表（名・能力・由来） | clamp | じんぎとう |  |
| swords.js:26 | 刀の表（名・能力・由来） | pc | 体勢 | 分岐 |
| swords.js:26 | 刀の表（名・能力・由来） | pc | 構え | 分岐 |
| swords.js:28 | 刀の表（名・能力・由来） | pc | 倒した時の玉鋼 | 分岐 |
| swords.js:28 | 刀の表（名・能力・由来） | pc | 玉鋼の取り分 | 分岐 |
| swords.js:28 | 刀の表（名・能力・由来） | pc | 相手を倒すたびに、玉鋼が | 分岐 |
| swords.js:28 | 刀の表（名・能力・由来） | pc | 多く入ります | 分岐 |
| swords.js:29 | 刀の表（名・能力・由来） | pc | 受ける傷 | 分岐 |
| swords.js:29 | 刀の表（名・能力・由来） | pc | 傷が浅い | 分岐 |
| swords.js:29 | 刀の表（名・能力・由来） | pc | 斬られた時の傷が | 分岐 |
| swords.js:29 | 刀の表（名・能力・由来） | pc | % 浅くなります | 分岐 |
| swords.js:30 | 刀の表（名・能力・由来） | pc | 弾きやすい |  |
| swords.js:30 | 刀の表（名・能力・由来） | pc | 弾きやすくなります（受け付ける時間 ＋ |  |
| swords.js:30 | 刀の表（名・能力・由来） | pc | %。一拍の時間は変わりません） |  |
| swords.js:31 | 刀の表（名・能力・由来） | pc | 弾きの崩し |  |
| swords.js:31 | 刀の表（名・能力・由来） | pc | 弾いた時に、相手の |  |
| swords.js:31 | 刀の表（名・能力・由来） | pc | を |  |
| swords.js:31 | 刀の表（名・能力・由来） | pc | % 多く崩します |  |
| swords.js:32 | 刀の表（名・能力・由来） | pc | 仕掛けの崩し | 分岐 |
| swords.js:32 | 刀の表（名・能力・由来） | pc | 斬りの崩し | 分岐 |
| swords.js:32 | 刀の表（名・能力・由来） | pc | 自分から斬った時 | 分岐 |
| swords.js:32 | 刀の表（名・能力・由来） | pc | ふつうの斬りで | 分岐 |
| swords.js:32 | 刀の表（名・能力・由来） | pc | 、相手の | 分岐 |
| swords.js:32 | 刀の表（名・能力・由来） | pc | を | 分岐 |
| swords.js:32 | 刀の表（名・能力・由来） | pc | % 多く崩します | 分岐 |
| swords.js:33 | 刀の表（名・能力・由来） | pc | 斬りの崩し | 分岐 |
| swords.js:33 | 刀の表（名・能力・由来） | pc | 反撃の崩し | 分岐 |
| swords.js:33 | 刀の表（名・能力・由来） | pc | 弾いた後の斬り | 分岐 |
| swords.js:33 | 刀の表（名・能力・由来） | pc | 弾いた後の反撃 | 分岐 |
| swords.js:33 | 刀の表（名・能力・由来） | pc | で、相手の | 分岐 |
| swords.js:33 | 刀の表（名・能力・由来） | pc | を | 分岐 |
| swords.js:33 | 刀の表（名・能力・由来） | pc | % 多く崩します | 分岐 |
| swords.js:34 | 刀の表（名・能力・由来） | pc | 技の崩し |  |
| swords.js:34 | 刀の表（名・能力・由来） | pc | 技（回り斬り・風乗り・崩し切り・居合切り）で、相手の |  |
| swords.js:34 | 刀の表（名・能力・由来） | pc | を |  |
| swords.js:34 | 刀の表（名・能力・由来） | pc | % 多く崩します |  |
| swords.js:35 | 刀の表（名・能力・由来） | pc | 弾くと体力が戻る | 分岐 |
| swords.js:35 | 刀の表（名・能力・由来） | pc | 弾くと命が戻る | 分岐 |
| swords.js:35 | 刀の表（名・能力・由来） | pc | 弾くたびに命が | 分岐 |
| swords.js:35 | 刀の表（名・能力・由来） | pc | 戻ります（一拍なら | 分岐 |
| swords.js:40 | 刀の表（名・能力・由来） | pc | 倒した時の玉鋼 ＋ | 分岐 |
| swords.js:40 | 刀の表（名・能力・由来） | pc | 玉鋼の取り分 ＋ | 分岐 |
| swords.js:40 | 刀の表（名・能力・由来） | pc | （倒すたび） | 分岐 |
| swords.js:40 | 刀の表（名・能力・由来） | pc | 受ける傷 | 分岐 |
| swords.js:40 | 刀の表（名・能力・由来） | pc | 傷が浅い | 分岐 |
| swords.js:40 | 刀の表（名・能力・由来） | pc | 弾きやすい ＋ | 分岐 |
| swords.js:40 | 刀の表（名・能力・由来） | pc | 弾きやすい（受け付ける時間 ＋ | 分岐 |
| swords.js:40 | 刀の表（名・能力・由来） | pc | 弾きの崩し ＋ | 分岐 |
| swords.js:41 | 刀の表（名・能力・由来） | cut | 仕掛けの崩し | 分岐 |
| swords.js:41 | 刀の表（名・能力・由来） | cut | 斬りの崩し | 分岐 |
| swords.js:41 | 刀の表（名・能力・由来） | cut | 斬りの崩し | 分岐 |
| swords.js:41 | 刀の表（名・能力・由来） | cut | 反撃の崩し | 分岐 |
| swords.js:41 | 刀の表（名・能力・由来） | cut | 技の崩し ＋ | 分岐 |
| swords.js:41 | 刀の表（名・能力・由来） | cut | 弾くと体力が戻る ＋ | 分岐 |
| swords.js:41 | 刀の表（名・能力・由来） | cut | 弾くと命が戻る ＋ | 分岐 |
| swords.js:50 | 刀の表（名・能力・由来） | L | 無銘 |  |
| swords.js:50 | 刀の表（名・能力・由来） | L | むめい |  |
| swords.js:50 | 刀の表（名・能力・由来） | L | 銘が刻まれていない、数打ちの刀です。最初から腰に差しています。 |  |
| swords.js:51 | 刀の表（名・能力・由来） | L | 鉄拵 |  |
| swords.js:51 | 刀の表（名・能力・由来） | L | てつごしらえ |  |
| swords.js:51 | 刀の表（名・能力・由来） | L | 鍔も柄頭も鉄で拵えてあります。飾りは無く、そのぶん頑丈です。 |  |
| swords.js:52 | 刀の表（名・能力・由来） | L | 黒鞘 |  |
| swords.js:52 | 刀の表（名・能力・由来） | L | くろざや |  |
| swords.js:52 | 刀の表（名・能力・由来） | L | 黒漆を塗った鞘に納めた刀です。夜道で目立たないので、町の見回りが好んで差しました。 |  |
| swords.js:53 | 刀の表（名・能力・由来） | L | 朱鞘 |  |
| swords.js:53 | 刀の表（名・能力・由来） | L | しゅざや |  |
| swords.js:53 | 刀の表（名・能力・由来） | L | 鞘を朱で塗った刀です。遠くからでも持ち主が分かります。 |  |
| swords.js:54 | 刀の表（名・能力・由来） | L | 直刃 |  |
| swords.js:54 | 刀の表（名・能力・由来） | L | すぐは |  |
| swords.js:54 | 刀の表（名・能力・由来） | L | 刃文が切先までまっすぐ通っています。焼きにむらの無い、素直な出来です。 |  |
| swords.js:55 | 刀の表（名・能力・由来） | L | 乱刃 |  |
| swords.js:55 | 刀の表（名・能力・由来） | L | みだれば |  |
| swords.js:55 | 刀の表（名・能力・由来） | L | 刃文が大きく波打っています。焼き入れの水が荒れた日に打たれました。 |  |
| swords.js:56 | 刀の表（名・能力・由来） | L | 木枯 |  |
| swords.js:56 | 刀の表（名・能力・由来） | L | こがらし |  |
| swords.js:56 | 刀の表（名・能力・由来） | L | 冬のはじめに木の葉を落とす北風から、銘を取りました。 |  |
| swords.js:57 | 刀の表（名・能力・由来） | L | 野分 |  |
| swords.js:57 | 刀の表（名・能力・由来） | L | のわき |  |
| swords.js:57 | 刀の表（名・能力・由来） | L | 秋の大風が過ぎた翌朝に仕上がった刀です。柄巻は松葉の色です。 |  |
| swords.js:59 | 刀の表（名・能力・由来） | L | 時雨 |  |
| swords.js:59 | 刀の表（名・能力・由来） | L | しぐれ |  |
| swords.js:59 | 刀の表（名・能力・由来） | L | 刃文のきわに細かい粒が散り、雨の跡のように見えます。 |  |
| swords.js:60 | 刀の表（名・能力・由来） | L | 陽炎 |  |
| swords.js:60 | 刀の表（名・能力・由来） | L | かげろう |  |
| swords.js:60 | 刀の表（名・能力・由来） | L | 地鉄にわずかに赤みがあり、光の下では揺らいで見えます。 |  |
| swords.js:61 | 刀の表（名・能力・由来） | L | 疾風 |  |
| swords.js:61 | 刀の表（名・能力・由来） | L | はやて |  |
| swords.js:61 | 刀の表（名・能力・由来） | L | 身幅を細く打った、軽い刀です。 |  |
| swords.js:62 | 刀の表（名・能力・由来） | L | 月影 |  |
| swords.js:62 | 刀の表（名・能力・由来） | L | つきかげ |  |
| swords.js:62 | 刀の表（名・能力・由来） | L | 地鉄が青白く、月明かりの下でよく光ります。 |  |
| swords.js:63 | 刀の表（名・能力・由来） | L | 夕立 |  |
| swords.js:63 | 刀の表（名・能力・由来） | L | ゆうだち |  |
| swords.js:63 | 刀の表（名・能力・由来） | L | 夏の夕方の通り雨から銘を取りました。鞘は雨に濡れた瓦の色です。 |  |
| swords.js:64 | 刀の表（名・能力・由来） | L | 雪折 |  |
| swords.js:64 | 刀の表（名・能力・由来） | L | ゆきおれ |  |
| swords.js:64 | 刀の表（名・能力・由来） | L | 重ねを厚く打った、重い刀です。受けても刃がこぼれにくい作りです。 |  |
| swords.js:65 | 刀の表（名・能力・由来） | L | 鴉羽 |  |
| swords.js:65 | 刀の表（名・能力・由来） | L | からすば |  |
| swords.js:65 | 刀の表（名・能力・由来） | L | 地鉄が黒く、光を当てると鴉の羽のように青く返ります。 |  |
| swords.js:66 | 刀の表（名・能力・由来） | L | 紅葉 |  |
| swords.js:66 | 刀の表（名・能力・由来） | L | もみじ |  |
| swords.js:66 | 刀の表（名・能力・由来） | L | 鍔に紅葉の葉の透かしを入れた、華やかな拵えです。 |  |
| swords.js:68 | 刀の表（名・能力・由来） | L | 凪 |  |
| swords.js:68 | 刀の表（名・能力・由来） | L | なぎ |  |
| swords.js:68 | 刀の表（名・能力・由来） | L | 主人公と同じ名の刀です。刃文がまっすぐ静かに通っています。 |  |
| swords.js:69 | 刀の表（名・能力・由来） | L | 颯 |  |
| swords.js:69 | 刀の表（名・能力・由来） | L | さつ |  |
| swords.js:69 | 刀の表（名・能力・由来） | L | 柄巻を青磁の色で巻いています。抜くと、風を切る短い音がします。 |  |
| swords.js:70 | 刀の表（名・能力・由来） | L | 朧 |  |
| swords.js:70 | 刀の表（名・能力・由来） | L | おぼろ |  |
| swords.js:70 | 刀の表（名・能力・由来） | L | 刃文の境がぼやけていて、霞んだ月のように見えます。 |  |
| swords.js:71 | 刀の表（名・能力・由来） | L | 篝 |  |
| swords.js:71 | 刀の表（名・能力・由来） | L | かがり |  |
| swords.js:71 | 刀の表（名・能力・由来） | L | 地鉄に火の色が残っています。夜の篝火の前で打たれました。 |  |
| swords.js:72 | 刀の表（名・能力・由来） | L | 澪 |  |
| swords.js:72 | 刀の表（名・能力・由来） | L | みお |  |
| swords.js:72 | 刀の表（名・能力・由来） | L | 刃文が水の流れのように長くうねっています。 |  |
| swords.js:73 | 刀の表（名・能力・由来） | L | 霞 |  |
| swords.js:73 | 刀の表（名・能力・由来） | L | かすみ |  |
| swords.js:73 | 刀の表（名・能力・由来） | L | 地鉄のあちこちに白い焼きが散る、皆焼（ひたつら）の刀です。 |  |
| swords.js:75 | 刀の表（名・能力・由来） | L | 國崩し |  |
| swords.js:75 | 刀の表（名・能力・由来） | L | くにくずし |  |
| swords.js:75 | 刀の表（名・能力・由来） | L | ある国の城門を一太刀で割ったと伝わっています。金の鞘に、黒い割れの筋が走っています。 |  |
| swords.js:76 | 刀の表（名・能力・由来） | L | 山断ち |  |
| swords.js:76 | 刀の表（名・能力・由来） | L | やまだち |  |
| swords.js:76 | 刀の表（名・能力・由来） | L | 身幅が広く、刃文が山の連なりのような形をしています。緑の鞘に、銀の山並みを描いています。 |  |
| swords.js:77 | 刀の表（名・能力・由来） | L | 海鳴り |  |
| swords.js:77 | 刀の表（名・能力・由来） | L | うみなり |  |
| swords.js:77 | 刀の表（名・能力・由来） | L | 弾くと、波に似た低い鳴りが残ります。海の色の鞘に、白い波を描いています。 |  |
| swords.js:78 | 刀の表（名・能力・由来） | L | 鬼哭 |  |
| swords.js:78 | 刀の表（名・能力・由来） | L | きこく |  |
| swords.js:78 | 刀の表（名・能力・由来） | L | 振ると、すすり泣くような風の音がします。灰の鞘に、朱の鬼の目が描かれています。 |  |
| swords.js:79 | 刀の表（名・能力・由来） | L | 星落とし |  |
| swords.js:79 | 刀の表（名・能力・由来） | L | ほしおとし |  |
| swords.js:79 | 刀の表（名・能力・由来） | L | 地鉄に星のような白い粒が散っています。紺の鞘に、銀の星と流れ星を描いています。 |  |
| swords.js:80 | 刀の表（名・能力・由来） | L | 嵐呼び |  |
| swords.js:80 | 刀の表（名・能力・由来） | L | あらしよび |  |
| swords.js:80 | 刀の表（名・能力・由来） | L | 抜くたびに空が荒れたので、長く蔵に納められていました。鞘に金の稲妻が走ります。 |  |
| swords.js:81 | 刀の表（名・能力・由来） | L | 月喰み |  |
| swords.js:81 | 刀の表（名・能力・由来） | L | つきはみ |  |
| swords.js:81 | 刀の表（名・能力・由来） | L | 拵えは黒で、鞘に欠けた月が一つだけ描かれています。柄巻は月の色です。 |  |
| swords.js:82 | 刀の表（名・能力・由来） | L | 百鬼斬り |  |
| swords.js:82 | 刀の表（名・能力・由来） | L | ひゃっきぎり |  |
| swords.js:82 | 刀の表（名・能力・由来） | L | 一夜で百の鬼を斬ったという話が残っています。鞘は金の粒で埋め尽くされています。 |  |
| swords.js:83 | 刀の表（名・能力・由来） | L | 地鳴らし |  |
| swords.js:83 | 刀の表（名・能力・由来） | L | じならし |  |
| swords.js:83 | 刀の表（名・能力・由来） | L | 刀身が長く重い刀です。振り下ろすと地面まで鳴ります。赤土の色の鞘に、地割れの筋があります。 |  |
| swords.js:84 | 刀の表（名・能力・由来） | L | 夜叉丸 |  |
| swords.js:84 | 刀の表（名・能力・由来） | L | やしゃまる |  |
| swords.js:84 | 刀の表（名・能力・由来） | L | 反りが深く、刃文が丁子の花のように重なっています。臙脂の鞘に、金の炎を描いています。 |  |
| swords.js:86 | 刀の表（名・能力・由来） | L | 叢雲 |  |
| swords.js:86 | 刀の表（名・能力・由来） | L | むらくも |  |
| swords.js:86 | 刀の表（名・能力・由来） | L | 三種の神器の剣になぞらえた一振りです。抜くと雲が集まると言われています。 |  |
| swords.js:87 | 刀の表（名・能力・由来） | L | 八咫 |  |
| swords.js:87 | 刀の表（名・能力・由来） | L | やた |  |
| swords.js:87 | 刀の表（名・能力・由来） | L | 三種の神器の鏡になぞらえた一振りです。地鉄が鏡のように光を返します。 |  |
| swords.js:88 | 刀の表（名・能力・由来） | L | 八尺瓊 |  |
| swords.js:88 | 刀の表（名・能力・由来） | L | やさかに |  |
| swords.js:88 | 刀の表（名・能力・由来） | L | 三種の神器の勾玉になぞらえた一振りです。鍔と柄巻が玉の緑です。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 無銘 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 銘の無い、量産の刀です。最初から腰に差しています。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 直刃 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刃文が切先までまっすぐ通った、素直な出来の刀です。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 乱刃 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刃文が大きく波打った、荒々しい見た目の刀です。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 野分 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 秋の大風（野分）が過ぎた翌朝に仕上がった刀です。柄巻は松葉の色です。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 陽炎 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身にわずかに赤みがあり、光の下では揺らいで見えます。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 疾風 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身を細く打った、軽い刀です。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 月影 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身が青白く、月明かりの下でよく光ります。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 雪折 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身を厚く打った、重い刀です。受けても刃が欠けにくい作りです。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 鴉羽 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身が黒く、光を当てると鴉の羽のように青く光ります。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 篝 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身に火の色が残っています。夜、篝火の前で打たれました。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 霞 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身のあちこちに白い模様が散り、霞がかかったように見えます。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 山断ち |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身が広く、刃文が山の連なりの形をしています。緑の鞘に、銀の山並みを描いています。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 星落とし |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 刀身に星のような白い粒が散っています。紺の鞘に、銀の星と流れ星を描いています。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 月喰み |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 鞘も柄も黒で、鞘に欠けた月が一つだけ描かれています。柄巻は月の色です。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 夜叉丸 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 反りが深く、刃文が花びらのように重なっています。臙脂の鞘に、金の炎を描いています。 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 八咫 |  |
| swords.js:92 | 刀の表（名・能力・由来） | L | 三種の神器の鏡になぞらえた一振りです。刀身が鏡のように光を返します。 |  |
| swords.js:93 | 刀の表（名・能力・由来） | L | 鉄拵 |  |
| swords.js:93 | 刀の表（名・能力・由来） | L | 鍔も柄の端も鉄の、飾りの無い刀です。そのぶん頑丈です。 |  |
| swords.js:93 | 刀の表（名・能力・由来） | L | 無銘 |  |
| swords.js:93 | 刀の表（名・能力・由来） | L | 作者の名が刻まれていない、量産の刀です。最初から腰に差しています。 |  |
| swords.js:94 | 刀の表（名・能力・由来） | L | 刃文のきわに |  |
| swords.js:94 | 刀の表（名・能力・由来） | L | 刃の模様に |  |
| swords.js:94 | 刀の表（名・能力・由来） | L | 刃の模様 |  |
| swords.js:94 | 刀の表（名・能力・由来） | L | 柄巻を青磁の色で |  |
| swords.js:94 | 刀の表（名・能力・由来） | L | 柄を薄い青緑で |  |
| swords.js:94 | 刀の表（名・能力・由来） | L | 柄 |  |
| swords.js:94 | 刀の表（名・能力・由来） | L | 玉の緑 |  |
| swords.js:94 | 刀の表（名・能力・由来） | L | 勾玉の緑 |  |
| ui.js:77 | 遊びの中の字 | ring | ,.94);pointer-events:auto;z-index:30} @media (orientation:landscape) and (max-height:500px){#ui .rot{display:flex}} @keyframes uiBreath{0%,100%{opacity:.5}50%{o |  |
| ui.js:102 | 遊びの中の字 | draw | 一時停止 |  |
| ui.js:118 | 遊びの中の字 | onRot | 風切 KAZEKIRI |  |
| ui.js:136 | 遊びの中の字 | dropShim | 風切 KAZEKIRI |  |
