// P4（docs/130 §2）：修練の技の「動き」を組み立ての時に焼く。node tools/p4_tech_bake.js [技,…]   PROBE=1 で撮らずにコマの数だけ出す
//   修練の場の見本（?dojo=<技>&dm=watch）を 1/60 秒ずつ進め、見本の「止め→光の輪→大きな指と尾→技→金の輪」（docs/149 §15）をそのまま切り出す。
//   見本の止めの中は実時間（performance.now）で進むので、焼く時は performance.now と css の動き（document.getAnimations）を 1/60 秒ずつの仮の時計に揃える。
//   画の文字（上の名前・下の戻る／試す・言葉）は隠し、見本の印（指・尾・輪・遠い線・金の輪）だけ残す（文字に頼らない）。
//   止めが始まる 0.25 秒前から 24 コマ（12 コマ／秒＝2 秒）撮り、主人公と木人の周りを正方形に切って横に並べる（assets/tech/<技>.webp、1 コマ 160×160）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.join(SLICE2, 'assets', 'tech'), TMP = path.join(require('os').tmpdir(), 'p4tech' + process.pid); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const ALL = ['hajiki', 'ippaku', 'kiri', 'issen', 'mawari', 'kazenori', 'kuzushi', 'iaigiri'];
const ONLY = process.argv[2] ? process.argv[2].split(',') : ALL;
const OK = { hajiki: ['parry', 'perfect'], ippaku: ['perfect'], kiri: ['cut'], issen: ['issen'], mawari: ['mawari'], kazenori: ['kazenori'], kuzushi: ['kuzushi'], iaigiri: ['iaigiri'] };
const FPS = 12, STEP = 60 / FPS, PRE = 0.25, N = 24, W = 500, CLIP = { x: 0, y: 150, width: 500, height: 500 }   // 竹刀の先の光の輪（画の上 190 前後）から主人公の足（650 前後）までが入るよう、幅 500 の画で 500 角に切る;
const HIDE = '#ui>:not(#kzDojo),#hpbar,.kz,#kzDojo .dj-top,#kzDojo .dj-say,#kzDojo .dj-bar,#kzDojo .dj-lbl{visibility:hidden!important}#kzDojo .dj-cue.dU{top:70%}#kzDojo .dj-cue.dD{top:58%}#kzDojo .dj-cue.dL,#kzDojo .dj-cue.dR{top:66%}';   // 指は、切った正方形の中で走り切るよう、焼く時だけ少し上へ（上へ払う 84%→70%、下へ払う 62%→58%、横へ払う 80%→66%）
// 仮の時計：__vt.on() から後の performance.now は adv() でだけ進む。css の動きも同じ時計で進める（新しく出た動きは 0 から）
const INIT = `(()=>{const pn=performance.now.bind(performance);let V=null;performance.now=()=>V===null?pn():V;
  window.__vt={on(){V=pn();},adv(ms){V+=ms;for(const a of document.getAnimations()){if(a.__v===undefined){a.__v=0;a.pause();a.currentTime=0;}else{a.__v+=ms;a.pause();a.currentTime=a.__v;}}}};})()`;
async function prep(p, id) {
  await p.addStyleTag({ content: HIDE });
  await p.evaluate((ok) => { window.__t = 0; window.__hit = -1; window.__cue = -1; window.__vt.on();
    window.RIDE.bus.on('k', (ev) => { if (ev && ok.includes(ev.type) && window.__hit < 0) window.__hit = window.__t; });
    window.__step = (n, drawLast) => { const L = window.__slice, c = document.querySelector('#kzDojo .dj-cue'); for (let i = 0; i < n; i++) { window.__t++; L.tick(1 / 60, drawLast && i === n - 1); window.RIDE.dojo.world(); window.__vt.adv(1000 / 60); if (window.__cue < 0 && c && c.classList.contains('demo') && c.classList.contains('on')) window.__cue = window.__t; } return [window.__cue, window.__hit]; }; }, OK[id]);
}
(async () => { const b = await launch(); const out = {};
  for (const id of ONLY) {
    const q = `q=mid&stage=1&dojo=${id}&dm=watch&autostart=1&seed=7&skills=all`;
    let { p, errs } = await open(b, W, 844, 1, q, { init: INIT }); await prep(p, id);
    // 1 回目：止めの始まりと、技が決まった所を数える（最大 25 秒）
    let r = [-1, -1]; for (let f = 0; f < 1500 && r[1] < 0; f += 6) r = await p.evaluate(() => window.__step(6, true));
    const [cue, hit] = r; if (hit < 0 || cue < 0 || cue > hit) { console.log(id, 'miss cue=' + cue + ' hit=' + hit, errs.length); await p.context().close(); continue; }
    const s0 = Math.max(0, cue - Math.round(PRE * 60)), s1 = s0 + (N - 1) * STEP;   // 24 コマ＝2 秒で全部そろえる（技が決まってから 0.35〜0.65 秒まで入る）
    if (process.env.PROBE) { console.log(id, 'cue@' + cue, 'hit@' + hit, 'after=' + ((s1 - hit) / 60).toFixed(2) + 's'); await p.context().close(); continue; }
    // 2 回目：読み直して、同じ種・同じ仮の時計で s0 まで進め、STEP ごとに撮る
    await p.reload(); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 }); await prep(p, id);
    await p.evaluate((n) => { for (let i = 0; i < n; i += 6) window.__step(Math.min(6, n - i), true); }, s0);
    const files = [];
    for (let k = 0; k < N; k++) { if (k) await p.evaluate((s) => window.__step(s, true), STEP); else await p.evaluate(() => window.__step(1, true));
      const f = path.join(TMP, `${id}_${k}.png`); await p.screenshot({ path: f, clip: CLIP }); files.push(f); }
    const r2 = await p.evaluate(() => [window.__cue, window.__hit]);
    const py = `from PIL import Image\nfs=${JSON.stringify(files)}\nS=160\ns=Image.new('RGB',(S*len(fs),S))\nfor i,f in enumerate(fs): s.paste(Image.open(f).convert('RGB').resize((S,S),Image.LANCZOS),(i*S,0))\ns.save('${path.join(OUT, id + '.webp')}','WEBP',quality=70)`;
    cp.execFileSync('python3', ['-c', py]); files.forEach((f) => fs.unlinkSync(f)); out[id] = N;
    console.log(id, 'cue@' + cue, 'hit@' + hit, 'replay=' + r2.join('/'), 'frames=' + N, 'errs=' + errs.length, fs.statSync(path.join(OUT, id + '.webp')).size + 'B'); await p.context().close(); }
  if (!process.env.PROBE) console.log('N', JSON.stringify(out));
  await b.close(); })();
