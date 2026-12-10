// P4（docs/130 §2）：修練の技の「動き」を組み立ての時に焼く。node tools/p4_tech_bake.js [技,…]
//   修練の場の見本（?dojo=<技>&dm=watch：木人に向けて技を出して見せる）を 1/60 秒ずつ進め、技が決まった出来事（R.bus 'k'）を拾って、その前 0.9 秒〜後 0.5 秒を 12 コマ／秒で切り出す。
//   主人公と木人の周りだけを正方形に切り、16 コマを横に並べた 1 枚（assets/tech/<技>.webp、1 コマ 160×160）にする。一覧では css の steps() で流す。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.join(SLICE2, 'assets', 'tech'), TMP = path.join(require('os').tmpdir(), 'p4tech'); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const ALL = ['hajiki', 'ippaku', 'kiri', 'issen', 'mawari', 'kazenori', 'kuzushi', 'iaigiri'];
const ONLY = process.argv[2] ? process.argv[2].split(',') : ALL;
const OK = { hajiki: ['parry', 'perfect'], ippaku: ['perfect'], kiri: ['cut'], issen: ['issen'], mawari: ['mawari'], kazenori: ['kazenori'], kuzushi: ['kuzushi'], iaigiri: ['iaigiri'] };
const N = 16, FPS = 12, PRE = 0.9, CLIP = { x: 0, y: 300, width: 390, height: 390 };   // 切り出す所（390×844 の画の中。主人公と木人が入る）
(async () => { const b = await launch();
  for (const id of ONLY) {
    const { p, errs } = await open(b, 390, 844, 1, `q=mid&stage=1&dojo=${id}&dm=watch&autostart=1&seed=7&skills=all`, {});
    await p.addStyleTag({ content: '#ui,#kzDojo,.kz,#hpbar{visibility:hidden!important}' });
    await p.evaluate((ok) => { window.__t = 0; window.__hit = []; window.RIDE.bus.on('k', (ev) => { if (ev && ok.includes(ev.type)) window.__hit.push(window.__t); }); }, OK[id]);   // 進めた回数（1/60 秒）で数える。描いたコマの数（frames）は 6 回に 1 回しか増えない
    // 決まるまで進める（最大 20 秒）。決まったコマを覚え、前 PRE 秒から撮り直すために、もう一度読み直して同じ種で同じ所まで進める
    let at = -1; for (let f = 0; f < 1200 && at < 0; f += 6) { at = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 6; i++) { window.__t++; L.tick(1 / 60, i === 5); } return window.__hit.length ? window.__hit[0] : -1; }); }
    if (at < 0) { console.log(id, 'not hit', errs.length); await p.context().close(); continue; }
    await p.reload(); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 });
    await p.addStyleTag({ content: '#ui,#kzDojo,.kz,#hpbar{visibility:hidden!important}' });
    const start = Math.max(0, at - Math.round(PRE * 60) - Math.round(60 / FPS));
    await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i % 6 === 5 || i === n - 1); }, start);
    const files = [];
    for (let k = 0; k < N; k++) { await p.evaluate((s) => { const L = window.__slice; for (let i = 0; i < s; i++) L.tick(1 / 60, i === s - 1); }, Math.round(60 / FPS)); const f = path.join(TMP, `${id}_${k}.png`); await p.screenshot({ path: f, clip: CLIP }); files.push(f); }
    const py = `from PIL import Image\nfs=${JSON.stringify(files)}\nS=160\ns=Image.new('RGB',(S*len(fs),S))\nfor i,f in enumerate(fs): s.paste(Image.open(f).convert('RGB').resize((S,S),Image.LANCZOS),(i*S,0))\ns.save('${path.join(OUT, id + '.webp')}','WEBP',quality=70)`;
    cp.execFileSync('python3', ['-c', py]); files.forEach((f) => fs.unlinkSync(f));
    console.log(id, 'hit@' + at, 'errs=' + errs.length, fs.statSync(path.join(OUT, id + '.webp')).size + 'B'); await p.context().close(); }
  await b.close(); })();
