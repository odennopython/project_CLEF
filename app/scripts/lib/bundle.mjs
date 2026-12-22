// アプリの包みだけで、本体の module（www/js/main.js から辿れる物）を束ねる（docs/127 §8.37）。
//   capacitor:// の取りの往復を減らす。Web 版（prototype/slice2）と開発の道具は束ねない（今のまま）。
//   束ねた物は元と同じ www/js/ に置く（import.meta.url から作る道＝Worker などが変わらない）。動的 import は別の塊。普通の script（core.js など）は束ねない。
//   注釈と空白を除く（日本語の注釈を読まない分、解析が軽い）。名前は縮めない（関数の名を使う所があっても同じに動く）。
//   esbuild が無い所・KZ_NOBUNDLE=1 では束ねずに返す（写しは前のまま）。
import fs from 'node:fs';
import path from 'node:path';
export async function bundleWww(WWW) {
  if (process.env.KZ_NOBUNDLE === '1') return { skipped: 'KZ_NOBUNDLE=1' };
  let esbuild = null; try { esbuild = await import('esbuild'); } catch (e) { return { skipped: 'esbuild が無い（npm install で入る）' }; }
  const IX = path.join(WWW, 'index.html'); let ix = fs.readFileSync(IX, 'utf8');
  const TAG = '<script type="module" src="js/main.js"></script>'; if (!ix.includes(TAG)) throw new Error('index.html に main.js の module の行が無い（束ねられない）');
  const im = JSON.parse((ix.match(/<script type="importmap">([\s\S]*?)<\/script>/) || [])[1] || '{"imports":{}}').imports;
  const plug = { name: 'importmap', setup(b) { b.onResolve({ filter: /^[^./]/ }, (a) => { const s = a.path; if (im[s]) return { path: path.join(WWW, im[s]) };
    const p = Object.keys(im).filter((k) => k.endsWith('/') && s.startsWith(k)).sort((x, y) => y.length - x.length)[0]; return p ? { path: path.join(WWW, im[p], s.slice(p.length)) } : null; }); } };
  const r = await esbuild.build({ entryPoints: [path.join(WWW, 'js', 'main.js')], bundle: true, format: 'esm', splitting: true, outdir: path.join(WWW, 'js'), entryNames: '[name].b', chunkNames: 'b_[name]_[hash]',
    plugins: [plug], minifyWhitespace: true, minifySyntax: false, minifyIdentifiers: false, legalComments: 'none', charset: 'utf8', target: 'es2020', write: true, metafile: true, logLevel: 'warning' });
  ix = ix.replace(TAG, '<script type="module" src="js/main.b.js"></script>'); fs.writeFileSync(IX, ix);
  const outs = Object.entries(r.metafile.outputs).map(([k, v]) => [path.relative(WWW, k).split(path.sep).join('/'), v.bytes]);
  return { files: outs.length, bytes: outs.reduce((a, [, b]) => a + b, 0), inputs: Object.keys(r.metafile.inputs).length, outs: outs.map(([k]) => k) };
}
