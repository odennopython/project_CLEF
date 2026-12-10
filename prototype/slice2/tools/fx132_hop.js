// 跳ねる役の 1 粒を追う帯（docs/132 §17）：弾きの当たりから 2 コマおきに撮り、最初の跳ねる役の着地の所を中心に切り出して横に並べる。
//   node tools/fx132_hop.js <出力.jpg> [足す query] [コマ数=36] [切り出しの大きさ CSS px=200]
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const [OUT, ADD = '', NF = '36', BOX = '200'] = process.argv.slice(2);
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&fresh&q=high&noteach${ADD ? '&' + ADD : ''}`);
  const r = await p.evaluate(async ([NF]) => { const L = window.__slice, cv = L.renderer.domElement; let hit = -1; L.R.bus.on('k', (e) => { if (e && e.type === 'parry' && hit < 0) hit = 0; });
    for (let i = 0; i < 60 * 60 && hit < 0; i++) L.tick(1 / 60, false); if (hit < 0) return { miss: 1 };
    const sp = L.fx2 && L.fx2.sp, out = []; let at = null;
    const snd = []; let sn = (sp && sp.stat.snd) || 0; const chk = (fr) => { const v = (sp && sp.stat.snd) || 0; if (v > sn) { for (let k = sn; k < v; k++) snd.push(fr); sn = v; } };   // 跳ねの音が鳴ったコマ（当たりからのコマ番号）
    for (let f = 0; f < NF; f++) { L.tick(1 / 60, false); chk(f * 2 + 1); L.tick(1 / 60, true); chk(f * 2 + 2);
      let c = null; if (sp && sp.hopT > -9) { const g = sp.hopAt.clone().addScaledVector(sp.hopD, 0.25); const w = L.ride.localToWorld(g).project(L.camera); c = [(w.x + 1) / 2 * 390, (1 - w.y) / 2 * 844]; if (!at) at = c; }   // 追う 1 粒の着地の辺りを、コマごとに投影し直す（カメラが動くので）
      out.push([cv.toDataURL('image/png'), c]); }
    return { out, at, stat: sp && sp.stat, snd }; }, [+NF]);
  if (r.miss) { console.log('no parry'); await b.close(); return; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hop')); const cs = r.out.map((x) => x[1] || r.at || [260, 560]); const files = r.out.map(([d], i) => { const f = path.join(dir, `f${String(i).padStart(2, '0')}.png`); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); return f; });
  const at = r.at || [260, 560], B = +BOX;
  execFileSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw
import json
fs=sys.argv[3:]; cs=json.loads(sys.argv[1]); B=${B}
def cr(f,c):
    x0=int(max(0,min(390-B,c[0]-B*0.5))); y0=int(max(0,min(844-B,c[1]-B*0.7))); return Image.open(f).convert('RGB').crop((x0,y0,x0+B,y0+B)).resize((160,160),Image.LANCZOS)
ims=[cr(f,c) for f,c in zip(fs,cs)]
cols=9; rows=(len(ims)+cols-1)//cols; sh=Image.new('RGB',(cols*164,rows*164+4),(20,16,40)); d=ImageDraw.Draw(sh)
for i,im in enumerate(ims): sh.paste(im,((i%cols)*164,(i//cols)*164)); d.text(((i%cols)*164+3,(i//cols)*164+3),str(i*2+1),fill=(255,230,150))
sh.save('${OUT}',quality=90)`, JSON.stringify(cs), '0', ...files]);
  console.log(JSON.stringify({ at, snd: r.snd, stat: r.stat, errs: errs.slice(0, 3) })); await b.close(); })();
