// 起動の時に要る高さだけの小さな表を作る：node chikei_oboe.mjs　（chikei_yaki.mjs の後と、riku.js・teki.js の置き場を変えた後に必ず）
//  高さの図（no_taka.bin）は都へ渡る時に読む。それより前に読み込まれる表（拠点・鐘・風・空の岩）が尋ねる所を、ここで実際に読み込んで書き留める
import fs from 'node:fs'; import path from 'node:path'; const J = path.join(import.meta.dirname, '../../js/tenkuu/'), B = globalThis.__OBOE = { u: {}, t: {} };
for (const f of ['riku.js', 'teki.js', ...process.argv.slice(2)]) await import(J + f);
const U = B.u; fs.writeFileSync(J + 'chikei_oboe.js', '// 起動の時に要る高さ（katachi/tenkuu/chikei_oboe.mjs が作る。手で直さない）\nexport const OBOE = ' + JSON.stringify({ u: U, t: B.t }, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v) + ';\n'); console.log('高さ', Object.keys(U).length, '平らな所', Object.keys(B.t).length, (fs.statSync(J + 'chikei_oboe.js').size / 1024).toFixed(1) + 'KB'); process.exit(0);
