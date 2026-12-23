// lang_en.js（LC、docs/174）：日本語の原文 → 英語。i18n.js が en の時だけ読む。
//   鍵は画面に出る字の一片（タグで区切った単位、前後の空白は除く、中の空白は 1 つに揃える）。{0} {1}…は差し込み（数・名）。英語の側で並びを替えてよい。
//   訳の決まり（docs/174 §3）：短く。ボタンは動詞の Title Case、見出しは名詞、説明は平叙文。「〜しましょう」型・感嘆・飾りの形容は使わない。
//   世界の語（仮。統括の決め待ち）：玉鋼 Tamahagane／研ぎ Polish／威力 Power／飆 Tsumuji／辻 Crossing／層 Depth／授け Boon／嵐の型 Storm／刀の銘・人・場所はローマ字（長音の記号なし）。
//   段：侍刀 Common／名刀 Famed／宝刀 Treasured／国宝刀 Legendary／神器刀 Divine。技：弾き Parry／一拍 Perfect Parry／斬り Cut／一閃 Finisher／回り斬り Flank Cut／風乗り Wind Rush／崩し斬り Break Cut／居合斬り Quickdraw。
window.KZ_EN = {
  // ── 共通 ──
  '閉じる': 'Close', '戻る': 'Back', '開く': 'Open', '表示': 'View', '見る': 'View', 'もう一度': 'Retry', '再試行': 'Retry', 'スキップ': 'Skip', '飛ばす': 'Skip',
  '読み込んでいます': 'Loading', '読み込み中': 'Loading', '処理中': 'Processing', '確かめています': 'Checking', '値段を確かめています': 'Checking price',
  '準備中': 'Coming soon', 'ホーム': 'Home', 'ホームへ': 'Home', '設定': 'Settings', '一時停止': 'Pause', 'クリア': 'Clear', '（クリア）': '(Cleared)',
  '未解放': 'Locked', 'まだ開いていません': 'Not unlocked yet', '・': ' · ', '：': ': ', '／': ' / ', '＋': '+', '＋1': '+1', '＋2': '+2', '初': 'NEW', '新': 'NEW', '確定': 'Guaranteed',
  '風切 KAZEKIRI': 'KAZAKIRI', '風切 KAZAKIRI': 'KAZAKIRI',   // ロゴの読み上げ（aria-label）。見える字の「風切」は KZ_EN_KEEP で残す
  '主人公': 'Hero', 'ナギ': 'Nagi', '体力': 'HP', '命': 'Extra Life', '経験値': 'XP', '経験値・Lv': 'XP · Lv', '崩されにくさ': 'Poise',
  '玉鋼': 'Tamahagane', '玉鋼 {0}': 'Tamahagane {0}', '玉鋼 ＋{0}': 'Tamahagane +{0}', '研ぎ': 'Polish', '研ぎ ＋{0}': 'Polish +{0}', '威力': 'Power', '威力 {0}': 'Power {0}', '威力 ＋{0}': 'Power +{0}', '威力 ＋{1}': 'Power +{1}',
  '刀': 'Swords', '鍛冶場': 'Forge', '鍛冶場へ': 'Forge', '修練': 'Training', '技': 'Skills', '操作': 'Controls', '練習': 'Practice',
  '飆': 'TSUMUJI', '飆（つむじ）': 'TSUMUJI', 'つむじ': '', '飆へ': 'Tsumuji', '辻': 'Crossing', '層': 'Depth',
  '音が鳴ります': 'Sound on', '縦に持ってください': 'Hold your phone upright', '縦に持って、続きへ': 'Hold upright to continue',

  // ── ステージの名と時（home.js SCENE） ──
  'ステージ': 'Stage', 'ステージ {0}': 'Stage {0}', 'ステージ {0} {1}': 'Stage {0}: {1}', '第': 'Stage', 'ステージ選択': 'Stages', 'このステージへ': 'Go',
  '凪の坂': 'Nagi Slope', '夏の昼': 'Summer noon', '西日の通り': 'Sunset Street', '夕暮れ': 'Dusk', '河川敷と鉄橋': 'Iron Bridge', '宵の口': 'Early evening',
  '灯の消える街': 'Fading Lights', '雨の夜': 'Rainy night', '防波堤と灯台': 'Lighthouse Pier', '夜明け前': 'Before dawn',
  '山の手の石段': 'Hillside Steps', '日の傾く頃': 'Late afternoon', '寺町の屋根': 'Temple Rooftops', '月の夜': 'Moonlit night',
  '影追いの石段': 'Shadow Chase Steps', '甍の道': 'Rooftop Road',

  // ── ホーム ──
  'はじめる': 'Start', 'つづきから': 'Continue', 'ボス戦から': 'From the boss', '{0} 戦目から': 'From fight {0}', '1 戦目から': 'From fight 1', '{0} 層目から': 'From depth {0}',
  'つづきから。{0}、体力 {1}%': 'Continue. {0}, HP {1}%', 'Lv {0}。主人公': 'Lv {0}. Hero', '玉鋼 {0}。玉鋼の購入': 'Tamahagane {0}. Buy Tamahagane', '玉鋼 {0}。玉鋼を買う': 'Tamahagane {0}. Buy Tamahagane',
  '最深 辻 {0}': 'Deepest: Crossing {0}', '最深 辻': 'Deepest: Crossing', '到達': 'Reached', '最高': 'Best', '/ 11 戦目': '/ 11', '最速': 'Fastest',
  '玉鋼は、鍛冶場で刀を打つのに使います。': 'Tamahagane is used to forge swords.', '買う画面は、まだ用意できていません。': 'The store is not ready yet.',
  '開発者モード：': 'Developer mode: ', '開発者モード：{0}（長押しで切り替え）': 'Developer mode: {0} (hold to toggle)', '入': 'On', '切': 'Off', '（長押しで切り替え）': '(hold to toggle)', '開発者モード': 'Developer mode',

  // ── 設定 ──
  '振動': 'Haptics', 'オン': 'On', 'オフ': 'Off', '音と振動': 'Sound & Haptics', '音': 'Sound', '曲': 'Music', '効果音': 'Sound Effects', '画面': 'Display',
  '画質': 'Quality', '自動': 'Auto', '低': 'Low', '中': 'Medium', '高': 'High',
  '一部は次回の起動時に反映されます。': 'Some changes apply on next launch.', '次の起動から変わります。': 'Applies on next launch.', '人物と街の細かさは、次の起動から変わります。': 'Character and town detail changes on next launch.',
  '点滅効果': 'Flashing', '光の点滅': 'Flashing', '標準': 'Normal', '弱め': 'Reduced', 'なし': 'Off', '画面の揺れ': 'Screen Shake',
  'ゲージ表示': 'Gauges', '体力のバー': 'HP Bars', '頭上のバー': 'HP Bars', '非表示': 'Hide',
  '端末によっては震えません。': 'Some devices do not vibrate.', 'ブラウザでは、対応している端末でだけ震えます（iPhone は iOS 18 以降）。': 'In the browser, only supported devices vibrate (iPhone: iOS 18 or later).',
  'もう一度押すと削除します。': 'Tap again to delete.', 'もう一度押すと消えます。': 'Tap again to delete.', 'もう一度「消す」を押すと消えます。': 'Tap Delete again to confirm.',
  '削除する': 'Delete', '消す': 'Delete', 'クリアの記録': 'Clear Records', 'クリアの記録を消す': 'Delete Clear Records', '進行を消す': 'Delete Progress',
  '習得した技も削除されます。': 'Learned skills are also deleted.', '習得した技も削除されます。Lv・玉鋼・刀は残ります。': 'Learned skills are also deleted. Lv, Tamahagane and swords are kept.', '覚えた技も消えます。': 'Learned skills are also deleted.', 'クリアの記録と覚えた技を、すべて消します。': 'Deletes all clear records and learned skills.', 'Lv・玉鋼・刀は残ります。': 'Lv, Tamahagane and swords are kept.',
  '記録を写す（{0} 件）': 'Copy Log ({0})', '写しました。貼り付けて渡してください': 'Copied. Paste it and send it to us.',   // playlog.js の記録を写す釦（QA Q28）
  'その他': 'Other', '記録': 'Records', 'クレジット': 'Credits', 'エンディング': 'Ending', '終幕': 'Ending', '再生する': 'Play', 'プライバシーポリシー': 'Privacy Policy',
  '言語': 'Language', 'English': 'English',

  // ── クレジット ──
  '許諾の全文': 'License', '全文': 'Full Text', '許諾の文を読み込めませんでした。': 'Could not load the license text.', '許諾の文を読み込めませんでした。通信のできる所で、もう一度開いてください。': 'Could not load the license text. Connect to the internet and open it again.',
  '{0} の許諾の全文': '{0} license', '制作': 'Made by', '書体': 'Fonts', '二つの書体とも、使用する文字だけを抜き出して収録しています。': 'Both fonts are subset to the characters used.',
  '3D モデル': '3D Models', '人物の表示': 'Character rendering', '画像': 'Images', '画像の読み込み': 'Image loading', 'KTX2 の画像を端末に合う形へ変換するのに使用しています。': 'Used to convert KTX2 images for this device.',
  'Copyright (c) 2020 Don McCurdy. MIT License。Zstandard の部分は Copyright (c) 2016-present, Yann Collet, Facebook, Inc. BSD License。': 'Copyright (c) 2020 Don McCurdy. MIT License. Zstandard: Copyright (c) 2016-present, Yann Collet, Facebook, Inc. BSD License.',
  'アプリ': 'App', 'アプリの土台': 'App framework',
  'App 内課金': 'In-App Purchase', 'MIT License。配布元は j3k0/cordova-plugin-purchase です。': 'MIT License. Distributed by j3k0/cordova-plugin-purchase.',
  '人物のモデル': 'Character models', 'VRoid AvatarSample A・B・C': 'VRoid AvatarSample A, B, C',
  'VRoid HairSample・千駄ヶ谷渋・桜田史利矢': 'VRoid HairSample, Sendagaya Shibu, Sakurada Fumiriya',
  'VRoid Project が CC0 1.0 で公開したモデルをもとに、髪・瞳・服を作り替えています。': 'Based on models released by VRoid Project under CC0 1.0. Hair, eyes and clothing are our own.',
  '© pixiv Inc. VRoid のサンプルモデルの利用条件に沿って使用しています（https://vroid.pixiv.help/hc/ja/articles/4402394424089）。形と色はプログラムで作り替えています。': '© pixiv Inc. Used under the VRoid sample model terms (https://vroid.pixiv.help/hc/ja/articles/4402394424089). Shapes and colors are modified in code.',
  '曲と効果音': 'Music & Sound', '曲と効果音は録音素材を使わず、すべてプログラムで鳴らしています。': 'All music and sound is generated in code, without recordings.', '曲は、長さと音量を加工して使っています。': 'Music is edited for length and volume.',

  // ── 一時停止 ──
  '戦目': '', '層目': '', '{0} 戦目': 'Fight {0}', '{0} 層目 {1} 戦目': 'Depth {0} · Fight {1}', 'ボス戦': 'Boss', 'ボスまであと': 'Boss in', '戦': '',
  '/ 11 戦目 ボス戦': '/ 11 · Boss', '/ 11 戦目 ボスまであと': '/ 11 · Boss in', '再開する': 'Resume', 'つづける': 'Resume',
  '{0} 戦目からやり直す': 'Restart from Fight {0}', '{0} 層目からやり直す': 'Restart from Depth {0}', '1 層目からやり直す': 'Restart from Depth 1', 'やり直す': 'Restart',
  'ボス戦からやり直す': 'Restart from the Boss', '1 戦目からやり直す': 'Restart from Fight 1', 'ステージの初めからやり直す': 'Restart Stage', '操作の説明': 'Controls',

  // ── 負け ──
  '敗北': 'DEFEAT', 'ボス戦で負けました': 'Lost at the boss', '弾いた回数': 'Parries', 'うち、一拍': 'Perfect parries', '倒した相手': 'Defeated', '人': '', '滑った距離': 'Distance', ' 回': '',
  '最高 {0}': 'Best {0}', '最高 {0} 戦目': 'Best: fight {0}', '最高 到達 {0} 層': 'Deepest: {0}', '最高 {0} 層': 'Deepest: {0}', '層目 最高 到達': ' · Deepest', '層目 最高': ' · Deepest',
  '復活する': 'Revive', '続ける': 'Continue', '無制限': 'unlimited', '枚': '',
  '復活の札を 1 枚使い、この戦いから再開します。残り {0}': 'Use 1 Revive Charm to resume this fight. Left: {0}', '復活の札を 1 枚使い、この戦いから再開します。残り {0} 枚': 'Use 1 Revive Charm to resume this fight. Left: {0}',
  '続きの品を 1 つ使って、この戦いから続ける。残り {0}': 'Use 1 Revive Charm to continue this fight. Left: {0}',

  // ── 起動の失敗（boot.js） ──
  'この端末は WebGL 2 に対応していないため、表示できません。': 'This device does not support WebGL 2.', 'このブラウザでは動作しません。iOS 16.4 以降が必要です。': 'This browser is not supported. iOS 16.4 or later is required.',
  'インターネットに接続されていません。接続してから、もう一度お試しください。': 'No internet connection. Connect and try again.', '読み込めませんでした。': 'Could not load.', '表示が中断されました。': 'Display was interrupted.', '端末の空き容量が足りません。': 'Not enough storage on this device.',

  // ── 読み込み（main.js） ──
  '夕方の道を描いています…': 'Drawing the evening road…', '人物を整えています…': 'Preparing characters…', '次の戦いを用意しています…': 'Preparing the next fight…', '人物を読み込めませんでした。代役で始めます': 'Could not load characters. Starting with stand-ins.',
  '人物を読み込んでいます… {0}MB': 'Loading characters… {0} MB', '人物を読み込んでいます… {0}MB（保存した写しから）': 'Loading characters… {0} MB (from saved copy)', '読み込めませんでした': 'Could not load',

  // ── ホーム画面に追加（a2hs.js） ──
  'ホーム画面に追加': 'Add to Home Screen', '→ ホーム画面に追加': '→ Add to Home Screen', '全画面で遊べます。記録も消えにくくなります。': 'Play full screen, and your records are less likely to be lost.',
  '全画面で遊べて、記録も消えにくくなります。': 'Play full screen, and your records are less likely to be lost.', '全画面で遊べて、記録も消えにくくなります。オフラインでも遊べます。': 'Play full screen, even offline. Your records are less likely to be lost.',
  'から「ホーム画面に追加」を選んでください。': ', then choose Add to Home Screen.',

  // ── 続きの品・購入（cont.js・iap.js） ──
  '復活の札': 'Revive Charm', '続き': 'Revive Charm', '負けた戦いから再開します。1 ステージに 1 回使えます': 'Resume from the fight you lost. Once per stage.', '負けたその戦いから、すぐ続ける（1 ステージに 1 回）': 'Resume from the fight you lost (once per stage).',
  '所持': 'Owned', '所持 {0}': 'Owned {0}', '購入する': 'Buy', '買う': 'Buy', '購入': 'Purchase',
  '購入を取り消しました': 'Purchase canceled', '購入の承認を待っています。承認されると玉鋼が届きます': 'Waiting for approval. Tamahagane arrives once approved.', 'インターネットに接続できません。接続してから、もう一度お試しください': 'No internet connection. Connect and try again.',
  '購入できませんでした。もう一度お試しください': 'Purchase failed. Try again.', 'いまは購入できません。しばらくしてから、もう一度お試しください': 'Purchases are unavailable right now. Try again later.', '購入の手続きの途中です': 'Purchase in progress', 'この品は購入できません': 'This item is not available',

  // ── 結果・成長・店（meta.js） ──
  'Lv 最大': 'Max Lv', 'Lv は最大です': 'Max Lv', '鍛冶場で打つ': 'Forge', '次のステージ': 'Next Stage', '次のステージへ': 'Next Stage',
  '初回クリア': 'First clear', '倒した相手から': 'From defeated foes', '刀の力': 'Sword bonus', '節目の Lv': 'Lv milestone', '層を越えた': 'Depth passed', '最高の層': 'Deepest depth', '辻を越えた': 'Crossing passed', '最深の辻': 'Deepest crossing', '30 層を通した': 'Cleared depth 30',
  'あと {0} で一振り打てます': '{0} more to forge once', '一振り打てます。あと {0} で十振り打てます': 'Enough to forge once. {0} more for x10', '十振り打てます': 'Enough to forge x10',
  'あと {0} で1回打てます': '{0} more to forge once', '1回打てます。あと {0} で10連を打てます': 'Enough to forge once. {0} more for x10', '10連を打てます': 'Enough to forge x10',
  '命と構え {0} → {1}': 'HP & Poise {0} → {1}', '体力と構え {0} → {1}': 'HP & Poise {0} → {1}', '環': 'Ring', '初回': 'First',
  '命（体力）と構え（崩されにくさ）は、Lv が上がるたびに少しずつ強くなります。': 'HP and Poise grow a little with each Lv.', '体力と構えは、Lv が上がるたびに少しずつ強くなります。': 'HP and Poise grow a little with each Lv.',
  '{0}を {1} 枚入手しました': 'Got {1} {0}', '次の Lv まで': 'Next Lv',
  '{0} 回打てる': 'Forges {0}', '一振り {0} 回分': 'Forges {0}', '十振り {0} 回{1}ぶん': 'x10 forge {0}{1}', 'と一振り {0} 回': ' + {0}', '一振り {0} 回ぶん': 'Forges {0}',
  '持っている玉鋼': 'Tamahagane', '今月使った額 ¥{0}': 'Spent this month ¥{0}', '今月この端末で使った額 ¥{0}': 'Spent on this device this month ¥{0}',
  '開発者モード：購入を試せます。支払いは発生しません。': 'Developer mode: test purchases. No payment is made.', 'ブラウザ版はテスト購入（無料）です。支払いは発生しません。': 'Browser version: test purchases (free). No payment is made.',
  'ブラウザ版はテスト購入（無料）です。何回でも購入できます。支払いは発生しません。': 'Browser version: test purchases (free), as many as you like. No payment is made.',
  'うちおまけ {0}': 'incl. {0} bonus', '（おまけ +{0} を含む）': '(incl. +{0} bonus)', '玉鋼の購入': 'Shop', '玉鋼を買う': 'Shop',

  // ── 刀の段と能力（swords.js） ──
  '侍刀': 'Common', '名刀': 'Famed', '宝刀': 'Treasured', '国宝刀': 'Legendary', '神器刀': 'Divine',
  'さむらいがたな': '', 'めいとう': '', 'ほうとう': '', 'こくほうとう': '', 'じんぎとう': '',
  '体勢': 'posture', '構え': 'Stance',
  '撃破時の玉鋼': 'Tamahagane per Kill', '倒した時の玉鋼': 'Tamahagane per Kill', '玉鋼の取り分': 'Tamahagane per Kill', '相手を倒すたびに、玉鋼が {0} 多く入ります': '+{0} Tamahagane for each foe defeated.',
  '被ダメージ': 'Damage Taken', '傷が浅い': 'Damage Taken', '斬られた時の傷が {0}% 浅くなります': 'Take {0}% less damage when hit.',
  '弾きの受付時間': 'Parry Window', '弾きやすい': 'Parry Window', '弾きやすくなります（受け付ける時間 ＋{0}%。一拍の時間は変わりません）': 'Parry window +{0}%. The perfect parry window does not change.',
  '弾きの崩し': 'Parry Break', '弾いた時に、相手の{0}を {1}% 多く崩します': 'Parries break the foe’s {0} {1}% more.',
  '仕掛けの崩し': 'Lead Cut Break', '斬りの崩し': 'Cut Break', '自分から斬った時': 'Cuts you lead with', 'ふつうの斬りで': 'Normal cuts',
  '{0}、相手の{1}を {2}% 多く崩します': '{0} break the foe’s {1} {2}% more.', '反撃の崩し': 'Counter Break', '弾いた後の斬り': 'Cuts after a parry', '弾いた後の反撃': 'Counters after a parry',
  '{0}で、相手の{1}を {2}% 多く崩します': '{0} break the foe’s {1} {2}% more.', '技の崩し': 'Skill Break', '技（回り斬り・風乗り・崩し斬り・居合斬り）で、相手の{0}を {1}% 多く崩します': 'Skills (Flank Cut, Wind Rush, Break Cut, Quickdraw) break the foe’s {0} {1}% more.',
  '弾き時の体力回復': 'Heal on Parry', '弾くと体力が戻る': 'Heal on Parry', '弾くと命が戻る': 'Heal on Parry', '弾くたびに体力が {0} 戻ります（一拍なら {1}）': 'Each parry restores {0} HP ({1} on a perfect parry).',
  '撃破時の玉鋼 ＋{0}': 'Tamahagane per Kill +{0}', '倒した時の玉鋼 ＋{0}': 'Tamahagane per Kill +{0}', '玉鋼の取り分 ＋{0}（倒すたび）': 'Tamahagane per Kill +{0}',
  '弾きの受付時間 ＋{0}%': 'Parry Window +{0}%', '弾きやすい ＋{0}%': 'Parry Window +{0}%', '弾きやすい（受け付ける時間 ＋{0}%）': 'Parry Window +{0}%', '弾きの崩し ＋{0}%': 'Parry Break +{0}%',
  '{0} ＋{1}%': '{0} +{1}%', '{0} −{1}%': '{0} −{1}%', '技の崩し ＋{0}%': 'Skill Break +{0}%', '弾き時の体力回復 ＋{0}': 'Heal on Parry +{0}', '弾くと体力が戻る ＋{0}': 'Heal on Parry +{0}', '弾くと命が戻る ＋{0}': 'Heal on Parry +{0}',
  '1 ステージに {0} 回、倒れてもその場で起き上がります。': '{0} times per stage, get back up when you fall.',   // swords.js の命の説明の型（1・2 は下の言い方）
  '1 ステージに 1 回、倒れてもその場で起き上がります。': 'Once per stage, get back up when you fall.',
  '1 ステージに 2 回、倒れてもその場で起き上がります。': 'Twice per stage, get back up when you fall.',

  // ── 刀の銘（ローマ字）と由来 ──
  '無銘': 'Mumei', '鉄拵': 'Tetsugoshirae', '黒鞘': 'Kurozaya', '朱鞘': 'Shuzaya', '直刃': 'Suguha', '乱刃': 'Midareba', '木枯': 'Kogarashi', '野分': 'Nowaki', '時雨': 'Shigure', '陽炎': 'Kagero',
  '疾風': 'Hayate', '月影': 'Tsukikage', '夕立': 'Yudachi', '雪折': 'Yukiore', '鴉羽': 'Karasuba', '紅葉': 'Momiji', '颯': 'Satsu', '朧': 'Oboro', '篝': 'Kagari', '澪': 'Mio', '霞': 'Kasumi',
  '國崩し': 'Kunikuzushi', '山断ち': 'Yamadachi', '海鳴り': 'Uminari', '鬼哭': 'Kikoku', '星落とし': 'Hoshiotoshi', '嵐呼び': 'Arashiyobi', '月喰み': 'Tsukihami', '百鬼斬り': 'Hyakkigiri', '地鳴らし': 'Jinarashi', '夜叉丸': 'Yashamaru',
  '叢雲': 'Murakumo', '布都御魂': 'Futsunomitama', '迦具土': 'Kagutsuchi',
  'むめい': '', 'てつごしらえ': '', 'くろざや': '', 'しゅざや': '', 'すぐは': '', 'みだれば': '', 'こがらし': '', 'のわき': '', 'しぐれ': '', 'かげろう': '', 'はやて': '', 'つきかげ': '', 'ゆうだち': '', 'ゆきおれ': '', 'からすば': '', 'もみじ': '',
  'なぎ': '', 'さつ': '', 'おぼろ': '', 'かがり': '', 'みお': '', 'かすみ': '', 'くにくずし': '', 'やまだち': '', 'うみなり': '', 'きこく': '', 'ほしおとし': '', 'あらしよび': '', 'つきはみ': '', 'ひゃっきぎり': '', 'じならし': '', 'やしゃまる': '', 'むらくも': '', 'ふつのみたま': '', 'かぐつち': '',
  '銘が刻まれていない、数打ちの刀です。最初から腰に差しています。': 'A mass-made blade with no signature. You start with it.',
  '銘の無い、量産の刀です。最初から腰に差しています。': 'A mass-made blade with no signature. You start with it.',
  '鍔も柄頭も鉄で拵えてあります。飾りは無く、そのぶん頑丈です。': 'Guard and pommel are plain iron. No ornament, and all the sturdier for it.',
  '鍔も柄頭も鉄で作った、飾りの無い刀です。そのぶん頑丈です。': 'Guard and pommel are plain iron. No ornament, and all the sturdier for it.',
  '黒漆を塗った鞘に納めた刀です。夜道で目立たないので、町の見回りが好んで差しました。': 'Kept in a black lacquer sheath. Town watchmen liked it because it does not catch the eye at night.',
  '鞘を朱で塗った刀です。遠くからでも持ち主が分かります。': 'Its sheath is lacquered vermilion. You can tell the owner from far away.',
  '刃文が切先までまっすぐ通っています。焼きにむらの無い、素直な出来です。': 'The temper line runs straight to the tip. Even, honest work.',
  '刃文が切先までまっすぐ通った、素直な出来の刀です。': 'The temper line runs straight to the tip. Even, honest work.',
  '刃文が大きく波打っています。焼き入れの水が荒れた日に打たれました。': 'The temper line waves wildly. It was quenched on a day the water ran rough.',
  '刃文が大きく波打った、荒々しい見た目の刀です。': 'The temper line waves wildly. A rough-looking blade.',
  '冬のはじめに木の葉を落とす北風から、銘を取りました。': 'Named for the north wind that strips the leaves at the start of winter.',
  '秋の大風が過ぎた翌朝に仕上がった刀です。柄巻は松葉の色です。': 'Finished the morning after an autumn gale. The grip is wrapped in pine green.',
  '秋の大風（野分）が過ぎた翌朝に仕上がった刀です。柄巻は松葉の色です。': 'Finished the morning after an autumn gale. The grip is wrapped in pine green.',
  '刃文のきわに細かい粒が散り、雨の跡のように見えます。': 'Fine grains scatter along the temper line like traces of rain.',
  '刃文に細かな粒が散り、時雨の跡のように見えます。': 'Fine grains scatter along the temper line like traces of passing rain.',
  '地鉄にわずかに赤みがあり、光の下では揺らいで見えます。': 'The steel has a faint red tint and seems to shimmer in the light.',
  '刀身にわずかに赤みがあり、光の下では揺らいで見えます。': 'The blade has a faint red tint and seems to shimmer in the light.',
  '身幅を細く打った、軽い刀です。': 'A light blade, forged narrow.', '刀身を細く打った、軽い刀です。': 'A light blade, forged narrow.',
  '地鉄が青白く、月明かりの下でよく光ります。': 'Pale blue steel that shines under the moon.', '刀身が青白く、月明かりの下でよく光ります。': 'A pale blue blade that shines under the moon.',
  '夏の夕方の通り雨から銘を取りました。鞘は雨に濡れた瓦の色です。': 'Named for a summer evening shower. The sheath is the color of wet roof tiles.',
  '重ねを厚く打った、重い刀です。受けても刃がこぼれにくい作りです。': 'A heavy blade, forged thick. The edge holds when it takes a blow.',
  '刀身を厚く打った、重い刀です。受けても刃が欠けにくい作りです。': 'A heavy blade, forged thick. The edge holds when it takes a blow.',
  '地鉄が黒く、光を当てると鴉の羽のように青く返ります。': 'Black steel that flashes blue in the light, like a crow’s wing.',
  '刀身が黒く、光を当てると鴉の羽のように青く光ります。': 'A black blade that flashes blue in the light, like a crow’s wing.',
  '鍔に紅葉の葉の透かしを入れた、華やかな拵えです。': 'A showy mount, with maple leaves cut through the guard.',
  '主人公と同じ名の刀です。刃文がまっすぐ静かに通っています。': 'A blade that shares the hero’s name. Its temper line runs straight and quiet.',
  '柄巻を青磁の色で巻いています。抜くと、風を切る短い音がします。': 'The grip is wrapped in celadon. Drawing it makes a short whistle.',
  '柄巻は青磁の色です。抜くと、風を切る短い音がします。': 'The grip is wrapped in celadon. Drawing it makes a short whistle.',
  '刃文の境がぼやけていて、霞んだ月のように見えます。': 'The temper line is blurred, like a moon behind haze.',
  '地鉄に火の色が残っています。夜の篝火の前で打たれました。': 'The steel keeps the color of fire. It was forged before a night bonfire.',
  '刀身に火の色が残っています。夜、篝火の前で打たれました。': 'The blade keeps the color of fire. It was forged before a night bonfire.',
  '刃文が水の流れのように長くうねっています。': 'The temper line winds long, like flowing water.',
  '地鉄のあちこちに白い焼きが散る、皆焼（ひたつら）の刀です。': 'White tempering is scattered all over the steel.',
  '刀身のあちこちに白い模様が散り、霞がかかったように見えます。': 'White marks are scattered over the blade, as if veiled in mist.',
  'ある国の城門を一太刀で割ったと伝わっています。金の鞘に、黒い割れの筋が走っています。': 'Said to have split a castle gate in one stroke. A black crack runs down its gold sheath.',
  '身幅が広く、刃文が山の連なりのような形をしています。緑の鞘に、銀の山並みを描いています。': 'A wide blade with a temper line like a mountain range. Silver peaks on a green sheath.',
  '刀身が広く、刃文が山の連なりの形をしています。緑の鞘に、銀の山並みを描いています。': 'A wide blade with a temper line like a mountain range. Silver peaks on a green sheath.',
  '弾くと、波に似た低い鳴りが残ります。海の色の鞘に、白い波を描いています。': 'A parry leaves a low hum like the surf. White waves on a sea-blue sheath.',
  '振ると、すすり泣くような風の音がします。灰の鞘に、朱の鬼の目が描かれています。': 'Swing it and the wind sobs. Red demon eyes on a gray sheath.',
  '地鉄に星のような白い粒が散っています。紺の鞘に、銀の星と流れ星を描いています。': 'White grains like stars fleck the steel. Silver stars and a shooting star on a navy sheath.',
  '刀身に星のような白い粒が散っています。紺の鞘に、銀の星と流れ星を描いています。': 'White grains like stars fleck the blade. Silver stars and a shooting star on a navy sheath.',
  '抜くたびに空が荒れたので、長く蔵に納められていました。鞘に金の稲妻が走ります。': 'The sky turned wild whenever it was drawn, so it was locked away for years. Gold lightning runs down the sheath.',
  '拵えは黒で、鞘に欠けた月が一つだけ描かれています。柄巻は月の色です。': 'An all-black mount with a single crescent moon on the sheath. The grip is moon-colored.',
  '鞘も柄も黒で、鞘に欠けた月が一つだけ描かれています。柄巻は月の色です。': 'An all-black mount with a single crescent moon on the sheath. The grip is moon-colored.',
  '一夜で百の鬼を斬ったという話が残っています。鞘は金の粒で埋め尽くされています。': 'Said to have cut down a hundred demons in one night. The sheath is covered in gold dust.',
  '刀身が長く重い刀です。振り下ろすと地面まで鳴ります。赤土の色の鞘に、地割れの筋があります。': 'A long, heavy blade. A downswing makes the ground ring. Red clay sheath with a crack running through it.',
  '反りが深く、刃文が丁子の花のように重なっています。臙脂の鞘に、金の炎を描いています。': 'Deeply curved, with a temper line of layered clove blossoms. Gold flames on a crimson sheath.',
  '反りが深く、刃文が花びらのように重なっています。臙脂の鞘に、金の炎を描いています。': 'Deeply curved, with a temper line of layered petals. Gold flames on a crimson sheath.',
  '天叢雲剣の名を継ぐ刀です。抜くと、まっすぐな風が吹き抜けます。': 'It carries the name of Ame-no-Murakumo. Drawing it sends a straight wind through.',
  '雷の神、建御雷神の剣の名を継ぐ刀です。刃を振るうたびに、雷が走ります。': 'It carries the name of the thunder god Takemikazuchi’s sword. Lightning runs with every swing.',
  '火の神の名を負う刀です。振れば、炎が噴き上がります。': 'It bears the name of the fire god. Swing it and flames burst up.',

  // ── 技（dojo.js） ──
  '弾き': 'Parry', '下にはじく': 'Flick down', '相手の刀が当たる直前に、指を下へはじきます。刀が光ったら合図です。': 'Flick down just before the foe’s blade lands. The blade flashes as your cue.',
  '一拍': 'Perfect Parry', '当たる瞬間に下にはじく': 'Flick down the instant it hits', '刀が当たるちょうどその時に弾くと、一拍になります。相手が大きく崩れます。': 'Parry at the exact moment of impact for a Perfect Parry. The foe staggers hard.',
  '斬り': 'Cut', '弾いた後に上にはじく': 'Flick up after a parry', '弾いた後、相手がのけぞっている間に上へはじくと斬れます。': 'After a parry, flick up while the foe reels to cut.',
  '一閃': 'Finisher', '相手が崩れたら上にはじく': 'Flick up when the foe breaks', '相手の構えが尽きると、動きが止まります。その間に上へはじくと、とどめを刺します。': 'When the foe’s guard runs out, they freeze. Flick up then to finish them.',
  '回り斬り': 'Flank Cut', '弾いた後に左右にはじく': 'Flick left or right after a parry', '弾いた後、相手がのけぞっている間に左右へはじくと、脇へ回り込んで斬ります。正面より大きく削れます。': 'After a parry, flick left or right while the foe reels to cut from the side. Deals more than a front cut.',
  '風乗り': 'Wind Rush', '相手が遠い時に上にはじく': 'Flick up when the foe is far', '相手が離れている時に上へはじくと、板を蹴って一気に詰め、斬ります。': 'Flick up when the foe is far to kick off the board, close in and cut.',
  '崩し斬り': 'Break Cut', '崩し切り': 'Break Cut', '長押し → 下にはじく': 'Hold → flick down',
  '指を止めて置くと居合の構えになります。相手が打ってくる瞬間に下へはじくと、相手の構えを一度に崩します。早すぎると隙ができます。': 'Hold your finger still to take the quickdraw stance. Flick down as the foe strikes to break their guard at once. Too early leaves you open.',
  '居合斬り': 'Quickdraw', '居合切り': 'Quickdraw', '長押し → 上にはじく': 'Hold → flick up',
  '居合の構えから、相手が打ってくる前に上へはじきます。相手は刀で受けるしかなく、その後に斬る間ができます。': 'From the quickdraw stance, flick up before the foe strikes. They can only block, which opens a moment to cut.',
  '刀が光ったら、下にスワイプ': 'When the blade flashes, swipe down', '当たる瞬間に、下にスワイプ': 'Swipe down the instant it hits', '相手が大きく崩れます。': 'The foe staggers hard.',
  '弾いた後に、上にスワイプ': 'After a parry, swipe up', '相手が崩れたら、上にスワイプ': 'When the foe breaks, swipe up', 'とどめを刺します。': 'Finishes the foe.',
  '弾いた後に、左右にスワイプ': 'After a parry, swipe left or right', '回り込んで斬ります。': 'Cuts from the side.', '回り込んで斬ります。正面より大きく削れます。': 'Cuts from the side. Deals more than a front cut.',
  '相手が遠い時に、上にスワイプ': 'When the foe is far, swipe up', '一気に詰めて斬ります。': 'Closes in and cuts.',
  '長押し → 斬られる瞬間に下にスワイプ': 'Hold → swipe down as you are hit', '長押しで構え、打たれる瞬間に下': 'Hold, then swipe down as they strike',
  '相手の体勢を一気に崩します。早すぎると隙ができます。': 'Breaks the foe’s posture at once. Too early leaves you open.', '相手の構えを一度に崩します。早すぎると隙ができます。': 'Breaks the foe’s guard at once. Too early leaves you open.',
  '長押し → 上にスワイプ': 'Hold → swipe up', '長押しで構え、上にスワイプ': 'Hold, then swipe up', '相手に防がせて、隙を作ります。': 'Forces a block and makes an opening.', '相手に受けさせ、斬る間を作ります。': 'Forces a block and makes time to cut.',
  'ステージ {0} クリアで習得': 'Clear Stage {0} to learn', 'ステージ {0} をクリアすると覚えます': 'Clear Stage {0} to learn',
  '見本': 'Demo', '試す': 'Try', '動きを見る': 'Watch', '手本を見る': 'Watch Demo', 'はじく': 'Flick', '指を置いて、すぐに動かします。向きで、出る技が変わります。': 'Touch and move right away. The direction decides the move.',
  '長押し': 'Hold', '指を動かさずに {0} 秒置くと、居合の構えになります。刀の鳴る音が合図です。何もせずに離すと、構えを解きます。': 'Hold still for {0} s to take the quickdraw stance. The blade rings as your cue. Release to drop the stance.',
  '崩し切りを覚えると使えます。': 'Available after learning Break Cut.', '技を習得': 'Skill Learned', '飆が解放されました': 'Tsumuji unlocked', '技を覚えました': 'Skill Learned', '修練で試せます。': 'Try it in Training.', '飆が開きました。': 'Tsumuji unlocked.',
  '成功': 'Success', 'できました': 'Done', '手本': 'Demo',

  // ── 飆（end.js） ──
  '連なり': 'Chain', '一拍が続くほど崩しが深い。ふつうの弾きで途切れる': 'Perfect parries in a row break deeper. A normal parry ends the chain.',
  '風纏い': 'Windcloak', '速いほど、弾いた後の差が長い。遅いと短い': 'The faster you ride, the longer the opening after a parry. Slower is shorter.',
  '見切り返し': 'Read Counter', '見切った直後の一太刀が、崩し斬りほど深い': 'The cut right after a dodge breaks as deep as a Break Cut.',
  '二の太刀': 'Second Stroke', '斬りを弾かれても、1 戦に 1 度だけ受け止める': 'Once per fight, recover when your cut is parried.',
  '居合溜め': 'Charged Draw', '居合の構えを 1 秒置くと崩し斬りが深い。居合斬りは使えない': 'Hold the stance 1 s for a deeper Break Cut. No Quickdraw.',
  '風見': 'Weathervane', '次の辻で足される嵐の型が、先に見える': 'See the storm added at the next crossing.',
  '一太刀': 'One Stroke', '一度斬られたら倒れる。弾きの崩しが 2 倍': 'One hit and you fall. Parry break x2.',
  '無返し': 'No Return', '弾いた後に反撃できない。弾いた後の差が長い': 'No counter after a parry. Longer opening after a parry.',
  '風の帯': 'Wind Band', '追い風と向かい風が組ごとに入れ替わる': 'Tailwind and headwind swap each set.',
  '拍': 'Rhythm', '相手が拍子に乗って打つ': 'Foes strike on a rhythm.', '停電': 'Blackout', '構え合いの間、相手が闇に溶ける': 'Foes fade into the dark while squaring off.',
  '待ち手': 'Ambusher', '組の相手が 1 人増える': 'One more foe per set.', '読み返し': 'Reader', '相手が斬りを受け、癖を読んで返す': 'Foes block your cuts and read your habits.',
  '遅らせ': 'Delay', '相手が溜めを見せてから半拍遅れて打つ': 'Foes wind up, then strike half a beat late.', '堅い構え': 'Firm Guard', '相手の構えが早く戻る。差の中で崩し切る': 'Foes recover guard fast. Break them within the opening.',
  '薄氷': 'Thin Ice', '一拍を 3 回続けると、次の 1 太刀だけ斬られても倒れない': 'After 3 perfect parries in a row, survive the next hit.',
  '納刀': 'Sheathe', '差の中の太刀に、反撃の崩しが乗る': 'Cuts in the opening carry counter break.', '追い風': 'Tailwind', '勢いの段 4 の間、向かい風でも差が縮まない': 'At momentum 4, headwind does not shorten the opening.',
  '段{0}：{1}': 'Lv {0}: {1}', '連なり・{0}': 'Chain {0}', '風纏い・{0}': 'Windcloak {0}', '見切り返し・{0}': 'Read Counter {0}', '二の太刀・{0}': 'Second Stroke {0}', '居合溜め・{0}': 'Charged Draw {0}', '風見・{0}': 'Weathervane {0}', '一太刀・{0}': 'One Stroke {0}', '無返し・{0}': 'No Return {0}', '段': 'Lv',
  '一拍が続く時の崩しが、さらに深い': 'Chained perfect parries break even deeper.', '速い時の差が、さらに長い': 'The opening at speed is even longer.', '見切り返しの一太刀が、さらに深い': 'The read counter breaks even deeper.',
  '受け止めが 1 戦にもう 1 度': 'One more recovery per fight.', '溜めた崩し斬りが、さらに深い': 'Charged Break Cut is even deeper.', '型がもう 1 つ先の辻まで見える': 'See storms one more crossing ahead.',
  '弾きの崩しが、さらに深い（縛りは同じ）': 'Parry break is even deeper (same drawback).', '弾いた後の差が、さらに長い（縛りは同じ）': 'The opening after a parry is even longer (same drawback).',
  'やめる': 'Skip', '取らない': 'Skip', '辻{0}': 'Crossing {0}', '（{0}）': '({0})', '合わせ技': 'Combo', '合わせ技 {0}': 'Combo: {0}',
  '最深まで あと': 'To deepest:', '最深': 'Deepest', '授け（縦切りの 8 枚）': 'Boons (8)', '嵐の型（縦切りの 4 つ）': 'Storms (4)', '誓い': 'Vow',

  // ── 鍛冶場・刀（forge.js ほか） ──
  '装備中': 'Equipped', '使っている刀': 'Equipped', '使用中': 'In use', '{0}＋{1}': '{0}+{1}', '持っている刀': 'Owned',
  '鍛冶場で刀を打つと、ここに並びます。': 'Swords you forge appear here.', 'ステージ 1 をクリアすると、鍛冶場で刀を打てます。': 'Clear Stage 1 to forge swords.', '打った刀は、ここに並びます。': 'Forged swords appear here.',
  '{0}は、まだ 1 振りもありません。': 'No {0} swords yet.', '相手の構えを崩す量': 'How much it breaks a foe’s guard', '今の刀': 'current', '使っている': 'Using ',
  '装備中より {0}': '{0} vs equipped', '今の刀より {0}': '{0} vs current', '使っている{0}より {1}': '{1} vs {0}', '{0}より {1}{2}': '{1}{2} vs {0}',
  '。研ぎは上限です。次からは玉鋼に戻します': '. Polish is maxed. Duplicates become Tamahagane.', '（同じ刀が出ると {0}）': '(duplicate: {0})', '＋{0}': '+{0}', '威力 {1}{2}': 'Power {1}{2}',
  '同じ刀が出ると灯ります': 'Lights up on a duplicate', '重ね': 'Stack', '重ね {0}': 'Stack {0}', '上限': 'Max', '＋{2}': '+{2}',
  '同じ刀が出ると、研がれて威力が上がります': 'A duplicate polishes the blade and raises Power.', 'これより上は研げません。次からは玉鋼に戻ります': 'Cannot be polished further. Duplicates become Tamahagane.',
  '装備する': 'Equip', 'この刀にする': 'Equip',
  '1回打つ': 'Forge x1', '一振り打つ': 'Forge x1', '10連で打つ': 'Forge x10', '十振り打つ': 'Forge x10', 'あと': '', '回': '',
  '国宝刀の確定まで あと': 'Legendary guaranteed in', '神器刀の確定まで あと {0} 回': 'Divine guaranteed in {0}', '・あと {0} 振り': ' · {0} more', '確定の一振りを打てます（{0}{1}）': 'Guaranteed forge ready ({0}{1})',
  '回打つと、確定の一振り（国宝刀）': 'more forges to a guaranteed Legendary', '神器刀の確定の一振りまで、あと {0} 回': 'Guaranteed Divine in {0}',
  '国宝刀はステージ {0} をクリアすると出ます。そこから {1} 回ごとに、確定の一振りを打てます。': 'Legendary swords appear after clearing Stage {0}. From then, every {1} forges gives a guaranteed forge.',
  '「—」の段は、まだ出ません。その割合は侍刀に足してあります。': 'Tiers marked “—” do not appear yet. Their rate is added to Common.',
  '提供割合': 'Rates', '出る割合を見る': 'Rates', '出る割合': 'Rates', '確定券': 'Guarantee Ticket', 'あと {0} 回': '{0} more', '確定で打つ': 'Forge Guaranteed', '確定の一振りを打つ': 'Forge Guaranteed', '玉鋼は要りません': 'No Tamahagane needed',
  '玉鋼が {0} 足りません': 'Need {0} more Tamahagane', '玉鋼があと {0} 足りません': 'Need {0} more Tamahagane',
  '{0}以上 1 振り確定': '1 {0}+ guaranteed', '{0}以上が必ず 1 振り': '1 {0}+ guaranteed', '{0}より上が 1 振り以上出ます': 'At least 1 above {0}',
  '1回ごとの提供割合です。10連の10回目だけ、下の条件で抽選し直すことがあります。': 'Rates per forge. Only the 10th forge of x10 may be redrawn under the condition below.',
  '蓋を開ける・鞘を払うなどの操作は、結果に影響しません。': 'Opening the lid or drawing the blade does not change the result.',
  '一振りごとの割合': 'Rate per forge', '・各 {0}': ' · {0} each', '・ステージ {0} クリアで出ます': ' · after Stage {0}', '{1} 振り{2}': '{1}{2}', '{0} 振り{1}': '{0}{1}',
  'まだ出ない段の割合は、侍刀に足してあります。': 'Rates of tiers not yet available are added to Common.', '{2} 回ごと': 'every {2}', '{0} 回ごと': 'every {0}',
  '国宝刀 {0} 回ごと': 'Legendary every {0}', '神器刀 {0} 回ごと': 'Divine every {0}',
  '{0}回打つごとに確定券が 1 枚たまり、玉鋼なしで国宝刀を 1 振り打てます': 'Every {0} forges earns a Guarantee Ticket: forge 1 Legendary with no Tamahagane', '（神器刀は {0}回ごと）': '(Divine: every {0})',
  'まだ持っていない刀から出ます（全部持っている時は、その段の全部から）。途中で当たりが出ても、回数は戻りません。': 'Picks from swords you do not own yet (or from the whole tier if you own them all). The count does not reset when you get a high tier.',
  '10連': 'x10', '十振り': 'x10', '{0}以上が 1 振り確定です。1〜9回目に{1}以上が出ず、10回目も{2}未満だった場合に限り、10回目を{3}以上の中から次の割合で抽選し直します。': '1 {0}+ is guaranteed. Only if forges 1–9 give no {1}+ and the 10th is below {2}, the 10th is redrawn from {3}+ at these rates.',
  '{0}以上が必ず 1 振り入ります。': '1 {0}+ is guaranteed.', '重複': 'Duplicates', '同じ刀が出た時': 'Duplicates',
  '所持している刀が出ると、研ぎ ＋1 になります。研ぎが上限（＋{0}）の刀は、玉鋼に変換されます（': 'A sword you own gets Polish +1. At max Polish (+{0}) it becomes Tamahagane (',
  '研ぎ ＋1（威力が上がります）。＋{0} の後は玉鋼に戻します（': 'Polish +1 (raises Power). After +{0}, becomes Tamahagane (', '）。': ').',
  '確定の一振り': 'Guaranteed Forge', '打った回数がたまると、玉鋼の要らない「確定の一振り」を打てます。すぐに打たず、取っておけます。回数の数えは、途中で当たりが出ても戻りません。': 'After enough forges you get a Guaranteed Forge that needs no Tamahagane. You can save it. The count does not reset on a high tier.',
  '確定の一振りでは、まだ持っていない国宝刀の中から、同じ割合で 1 振り出ます。国宝刀を全部持っている時は、国宝刀の全部から同じ割合で出て、研ぎになります。': 'A Guaranteed Forge gives 1 Legendary you do not own, at equal rates. If you own them all, it picks from all Legendary swords and becomes Polish.',
  '十振り（玉鋼 {0}）では、最後の一振りの前までに{1}より上が出ていない時だけ、最後の一振りを{2}より上から選び直します。': 'In x10 ({0} Tamahagane), if nothing above {1} appears before the last forge, the last one is redrawn from above {2}.',
  '研がれて、威力が少し上がります（＋{0} まで）。上限の後は、玉鋼に戻します（侍刀 {1}・名刀 {2}・宝刀 {3}・国宝刀 {4}・神器刀 {5}）。': 'Polishes the blade and raises Power a little (up to +{0}). After that, becomes Tamahagane (Common {1}, Famed {2}, Treasured {3}, Legendary {4}, Divine {5}).',
  'もう 10 回': 'Again x10', 'もう十振り打つ': 'Again x10', 'もう 1 回': 'Again x1', 'もう一振り打つ': 'Again x1', 'もう1回': 'Again', '全部開ける': 'Open All', '10 回': 'x10',
  '新しい刀': 'New Sword', '初入手': 'NEW', '振り 打った分が、この一振りになります': ' forged go into this sword', '新しく手に入れました': 'New sword',
  '研ぎは上限です。玉鋼 {0} に戻しました': 'Polish is maxed. Converted to {0} Tamahagane', '研ぎ ＋{0} になりました{1}': 'Polish +{0}{1}', '研ぎ ＋{0} → ＋{1}（威力 {2} → {3}）': 'Polish +{0} → +{1} (Power {2} → {3})',

  // ── 主人公・遊びの中 ──
  '定速会': 'Teisoku-kai', '猫足': 'Nekoashi', '無風': 'Mufu', '大太刀': 'Odachi', '居合': 'Iai', '弓': 'Archer',
  '鈍': 'Dull', '研': 'Honed', '冴': 'Keen', '閃': 'Flash', '凪': 'Nagi',
  // ── 店・続きの品の残り ──
  '受け取りました': 'Received', '購入できませんでした': 'Purchase failed', '購入できませんでした。': 'Purchase failed.', '無料': 'Free', 'テスト購入する': 'Test Buy', 'テスト購入': 'Test Buy', 'アプリ版のみ': 'App only',
  '買った玉鋼に期限はありません。': 'Purchased Tamahagane never expires.', '値段は仮です。': 'Prices are provisional.', 'ステージ 1 をクリアすると開きます': 'Unlocks after clearing Stage 1',
  '振り': '', '玉鋼に戻した分': 'Converted to Tamahagane', '新しい刀 {0}': 'New swords {0}',
  '宝刀 {0}%': 'Treasured {0}%', '国宝刀 {0}%': 'Legendary {0}%', '神器刀 {0}%': 'Divine {0}%', '名刀 {0}%': 'Famed {0}%', '侍刀 {0}%': 'Common {0}%',
  '所持している刀が出ると、研ぎ ＋1 になります。研ぎが上限（＋{0}）の刀は、玉鋼に変換されます（侍刀 {1}・名刀 {2}・宝刀 {3}・国宝刀 {4}・神器刀 {5}）。': 'A sword you own gets Polish +1. At max Polish (+{0}) it becomes Tamahagane (Common {1}, Famed {2}, Treasured {3}, Legendary {4}, Divine {5}).',
  '研ぎ ＋1（威力が上がります）。＋{0} の後は玉鋼に戻します（侍刀 {1}・名刀 {2}・宝刀 {3}・国宝刀 {4}・神器刀 {5}）。': 'Polish +1 (raises Power). After +{0}, becomes Tamahagane (Common {1}, Famed {2}, Treasured {3}, Legendary {4}, Divine {5}).',

  // ── クレジットの音（assets/audio/licenses.json の題。効果音ラボの物） ──
  '{0} — 効果音ラボ — 効果音ラボ 利用規約（商用可・クレジット任意・素材の再配布禁止） — {1}': '{0} — Sound Effect Lab — Sound Effect Lab terms (commercial use OK, credit optional, no redistribution) — {1}',
  'きらーん{0}': 'Sparkle {0}', 'アブラゼミの鳴き声{0}': 'Brown cicada {0}', 'エンマコオロギの鳴き声': 'Field cricket', 'スズメが鳴く朝': 'Sparrows in the morning', 'ドーン': 'Boom',
  'ハシブトガラスの鳴き声': 'Jungle crow', 'ヒグラシの鳴き声': 'Evening cicada', 'ミンミンゼミが鳴く雑木林': 'Cicadas in the woods', '刀で打ち合う{0}': 'Sword clash {0}', '刀で斬る{0}': 'Sword slash {0}',
  '刀の素振り{0}': 'Sword swing {0}', '刀の連続素振り': 'Sword swings', '刀を構える': 'Sword ready', '和太鼓でドドン': 'Taiko double hit', '和太鼓でドン': 'Taiko hit', '大剣で斬る': 'Greatsword slash', '小川': 'Stream',
  '居合抜き{0}': 'Quickdraw {0}', '打撃{0}': 'Hit {0}', '拍子木{0}': 'Wooden clappers {0}', '突風が吹く': 'Gust', '落雷{0}': 'Lightning {0}', '重いパンチ{0}': 'Heavy punch {0}', '鈴を鳴らす': 'Bell', '雨が降る{0}': 'Rain {0}', '風が吹く{0}': 'Wind {0}',

  // ── 負けの画の相手の名（home.js BOSSN と kumi.js TYPES。2026-12-14 の束で画面に出るようになった）：主の名はローマ字、型の名は英訳 ──
  '番太': 'Banta', '招き': 'Maneki', '纏持ち': 'Matoi', '椋': 'Muku', '招きの弟子': 'Maneki’s Apprentice',
  '若衆': 'Youngster', '太鼓打ち': 'Drummer', '十手持ち': 'Constable', '番頭': 'Head Clerk', '子猫': 'Kitten', '屋根走り': 'Roof Runner', '扇': 'Fan', '番傘': 'Umbrella', '鎖鎌': 'Chain Sickle',
  '棹差し': 'Poleman', '連雀': 'Peddler', '燕': 'Swallow', '蓑': 'Straw Cloak', '櫂': 'Oar', '先達': 'Guide', '手元': 'Laborer', '掛矢': 'Mallet', '鳶': 'Firefighter', '梯子': 'Ladder', '縄': 'Rope',
  '若い纏持ち': 'Young Standard-Bearer', '石段番': 'Stair Guard', '鉾持ち': 'Halberdier', '薙刀': 'Naginata', '武者': 'Warrior', '阿': 'A', '吽': 'Un', '宮守の頭': 'Shrine Chief', '抜け殻': 'Husk',
  '鈴の頭': 'Bell Chief', '並び': 'Rank', '長槍': 'Long Spear', '垂れ頭巾': 'Hooded', '大外套': 'Greatcoat', '影の頭': 'Shadow Chief',

  // ── 2026-12-14 の束（P3：購入・表示の頁・iCloud・円の目安） ──
  '（試し遊び）': '(trial)', '{0} 枚': '×{0}', '有償 {0}・無償 {1}': 'Paid {0} · Free {1}', '円': '',
  '約{0}〜{1}円': '≈ ¥{0}–{1}', '約{0}円': '≈ ¥{0}', '約{0}〜{1}': '≈ {0}–{1}', '約{0}': '≈ {0}', '約{0}{1}': '≈ {0}{1}',
  '引き継ぎ': 'iCloud Sync', 'iCloud に保存中': 'Saving to iCloud', 'iCloud に入っていません': 'Not signed in to iCloud', '確かめられません': 'Unavailable',
  'iCloud の保存': 'iCloud Save', '保存する': 'Turn On', 'この端末は iCloud に保存していません': 'This device is not saving to iCloud', 'もう一度押すと、iCloud の保存を削除します。この端末の保存は残ります。': 'Tap again to delete the iCloud save. The save on this device is kept.',   // 束 4（P3、docs/176 §4）：KZ_CLOUD=1 の時だけ出る行。状態は名の下の 1 文なので、短い値（On）をやめて文にした
  '特定商取引法に基づく表記': 'Commercial Disclosure (Japanese only)', '資金決済法に基づく表示': 'Payment Services Notice (Japanese only)', '配信・動画について': 'Streaming & Videos',   // 特商法・資金決済法は日本の法の表示なので頁は日本語のまま（統括 2026-12-14）。「required by Japanese law」まで入れると設定の行が 3 行になった

  // ── 残す（RV、js/share.js：勝った後に、とどめの画を書き出して共有する。札の字は canvas に描く） ──
  '残す': 'Share', 'とどめの画を書き出して共有する': 'Export and share the finishing shot', '画を長押しすると保存できます': 'Press and hold an image to save it', 'でクリア': 'clear time',

  // ── DJ の束の字（技の一覧・解放の知らせ。claude/dj-wazamove・dj-teach） ──
  '相手の体勢を崩します。早すぎると隙ができます。': 'Breaks the foe’s posture. Too early leaves you open.', '飆が開きました': 'Tsumuji unlocked',
  'エンドレス': 'Endless', 'エンドレスへ': 'Endless', 'エンドレスが解放されました': 'Endless unlocked', 'エンドレスが開きました。': 'Endless unlocked.',
  '指を止めて置くと居合の構えになります。相手が打ってくる瞬間に下へはじくと、相手の構えを一度に崩します。早すぎると隙ができます。エンドレスの相手は一撃で倒れます。': 'Hold your finger still to take the quickdraw stance. Flick down as the foe strikes to break their guard at once. Too early leaves you open. Endless foes fall in one hit.',

  // ── 長い文・つなぎの形 ──
  '{0}回打つごとに確定券が 1 枚たまり、玉鋼なしで国宝刀を 1 振り打てます。未所持の刀から同じ割合で選びます。その段の刀をすべて所持している場合は、その段の全部から同じ割合で選び、研ぎ ＋1 になります。途中で国宝刀や神器刀が出ても、回数はリセットされません。': 'Every {0} forges earns a Guarantee Ticket: forge 1 Legendary with no Tamahagane. It picks evenly from swords you do not own. If you own the whole tier, it picks evenly from the tier and gives Polish +1. Getting a Legendary or Divine along the way does not reset the count.',
  '{0}回打つごとに確定券が 1 枚たまり、玉鋼なしで国宝刀を 1 振り打てます（神器刀は {1}回ごと）。未所持の刀から同じ割合で選びます。その段の刀をすべて所持している場合は、その段の全部から同じ割合で選び、研ぎ ＋1 になります。途中で国宝刀や神器刀が出ても、回数はリセットされません。': 'Every {0} forges earns a Guarantee Ticket: forge 1 Legendary with no Tamahagane (Divine: every {1}). It picks evenly from swords you do not own. If you own the whole tier, it picks evenly from the tier and gives Polish +1. Getting a Legendary or Divine along the way does not reset the count.',
  '確定の一振りでは、まだ持っていない国宝刀の中から、同じ割合で 1 振り出ます。国宝刀を全部持っている時は、国宝刀の全部から同じ割合で出て、研ぎになります。神器刀の確定の一振りも同じです。': 'A Guaranteed Forge gives 1 Legendary you do not own, at equal rates. If you own them all, it picks from all Legendary swords and becomes Polish. The Divine Guaranteed Forge works the same way.',
  'Copyright (c) 2017-present Drifty Co. MIT License。保存の部品（@capacitor/preferences）と触覚の部品（@capacitor/haptics。許諾の文は preferences と同じ）は Copyright 2020-present Ionic. MIT License。': 'Copyright (c) 2017-present Drifty Co. MIT License. Storage (@capacitor/preferences) and haptics (@capacitor/haptics, same license text as preferences): Copyright 2020-present Ionic. MIT License.',
  '5 戦ごとに 1 層進みます': 'Every 5 fights is one depth', '次の Lv まで 経験値': 'XP to next Lv',
  '{0} 戦目からやり直す': 'Restart from Fight {0}', '{0} 層目からやり直す': 'Restart from Depth {0}',
  '{0}/ 11 戦目 ボス戦': '{0}/ 11 · Boss', '最高 {0} 戦目': 'Best: fight {0}',
  '{0} 層目 最高 到達 {1} 層': 'Depth {0} · Deepest {1}', '{0} 層目 最高 {1} 層': 'Depth {0} · Deepest {1}', '{0} 層目': 'Depth {0}',
};
// 画面に出ない鍵（記録・開発者の数え・CSS の中の字・判定に使う内部の名）。tools/i18n_check.js が数えない
// 英語でも和文のまま出す字（統括 2026-12-14：ロゴの「風切」は画として残す）。i18n.js は訳さず、抜けとしても数えない。門の道具もこれを除く
window.KZ_EN_KEEP = ['風切'];

window.KZ_EN_SKIP = [
  '記録を写す（', '件）',   // playlog.js の釦は字をつないで作る（つないだ全体「記録を写す（{0} 件）」は上の辞書で訳す）
  '日本語',   // 設定の言語の選ぶ物（data-i18n="keep"）
  '一振り×{0}：', '{0} {1}（{2}%／率 {3}%）', 'n選び札：国宝刀 {0} 枚・神器刀 {1} 枚n十振り×{2}：', '{0}より上の無い十振り {1}',   // forge.js の模擬（開発者の数え）
  '振り下ろし', '台帳を書けない', '付与', 'R.meta が無いので、次の起動まで取引を残す', 'R.cont が無い', '取引の中身が合わない（残す）', '品の読み込み', '立ち上げ', 'VRM の写しが無い', '読めない', '検めに通らない', '（自動）', '（保存した写しから）', 'fps {0} 最悪 {1}ms 画質 {2}{3}n描画 {4} 三角形 {5}n絵 {6}+空{7}+影{8}+人物{9}MB 描画先 {10}MBn{11}×{12} {13}',
  '戦目から', '。主人公', '。玉鋼の購入', '。玉鋼を買う', 'つづきから。', '、体力', '/ 11 戦目{1}', '戦目からやり直す', '層目からやり直す', '最高{0}', '層目{1}', '層目から', '復活の札を 1 枚使い、この戦いから再開します。残り', '続きの品を 1 つ使って、この戦いから続ける。残り',
  '人物を読み込んでいます… {0}{1}MB{2}', '。未所持の刀から同じ割合で選びます。その段の刀をすべて所持している場合は、その段の全部から同じ割合で選び、研ぎ ＋1 になります。途中で国宝刀や神器刀が出ても、回数はリセットされません。',
];
