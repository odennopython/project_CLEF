# 文が切れる・はみ出す・語の途中で折れる所を、全部の文で測る

1. `bash choso/dev/kumi.sh <project_soul の写し> <形>` → `node choso/dev/katachi/movie/tatsu.cjs <形> 390 664 1 '' 9341` を裏で立てる（390×664 は、立てて持った iPhone の Safari）
2. `node choso/launch/moji/nuku.mjs choso/dev <形>/assets/world/index.json zen.json`、`python3 bun.py choso/dev zen.json > tx.js`
3. `node haba.cjs mochimono.js <画の置き場> 9341`：武器・盾・防具・お守り・持ち物を一つずつ開く
   `cat tx.js chiisai.js > a.js; node haba.cjs a.js <画の置き場> 9341`：拾った札・知らせ・主の名・土地の名・字幕・手もとの札
   `node haba.cjs yasumi.js <画の置き場> 9341`：一時停止と設定を、文字の三つの大きさで
   末尾に幅と高さを足せば、別の画でも測る（`844 390`、`667 375`）。文字の大きさは、先頭に `document.documentElement.style.setProperty('--tz','1.5');document.body.classList.add('moji');` を足す

出る印：画の外・省略・切れ・横にはみ出し・一字の行・詩が折れる・釦に重なる。
