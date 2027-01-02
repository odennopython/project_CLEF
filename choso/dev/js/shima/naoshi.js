// 始まりの島と最初の土地：焼いた置き場の一覧（index.json）に、後から当てる直し。stream.js が一覧を読んだ直後に一度だけ呼ぶ
export function shimaNaosu(idx) {
  // 底掘りの坑夫頭：四つの穴が、坑の底（17m）から上の段（31m）までの崖にまたがり、平らな所に立つ人には出てこなかった（docs/115-shio-nushi.md の二つ目）。坑の底の平らな所へ 5m ずらす。四つの穴の高さの差 .2m、品から 3m
  { const s = idx.sites.find(s => s.id === 'sake_koyomi'), d = s?.foes?.find(f => f.k === 'boss_sake_horiko'); if (d) { Object.assign(d, { x: 35, z: 13, a: 3.61, y: -14.1 }); if (s.arena) Object.assign(s.arena, { x: 35, z: 13 }); } }
  // 石段の途中の鐘：村（水見の塔）から頂まで高さ 100m の間に鐘が無く、吊り橋の手前で落ちた人がふもとへ二度戻された（六人目の初見）。踊り場の南へ寄せ、道の線から柱まで 1m 空ける
  if (!idx.bells.some(b => b.id === 'kane_shima')) idx.bells.push({ id: 'kane_shima', x: -1141.4, y: 38.8, z: 1967.2, a: 3.142, name: '石段', region: '弔鐘の島', site: 'kane_shima' });
  // 最初の土地の湖のまわり：笑い骨からわだちの果てまでの 624m に鐘が無く、その間の葦原で二度死んだ人が、五度とも笑い骨へ戻された（七人目の初見）。道のりの真ん中 304m、道の 5m 脇の平らな所（測りは te/kane_basho.js）。名は仮
  if (!idx.bells.some(b => b.id === 'kane_ashiguchi')) idx.bells.push({ id: 'kane_ashiguchi', x: -1238.3, y: 3.38, z: 1196.3, a: -.66, name: '葦の口', region: idx.bells.find(b => b.id === 'kane_81')?.region ?? '', site: 'kane_ashiguchi' });
  // 葦の土地から水鏡の双騎士へ：「音無しの射場」から kane_80 までの 420m に鐘が無く、三度死んだ（docs/117 T-15）。道のり 274m、道の 4m 脇（測りは te/kane_basho.js）
  if (!idx.bells.some(b => b.id === 'ashi_k_nakaba')) idx.bells.push({ id: 'ashi_k_nakaba', x: -936.4, y: 4.25, z: 161.2, a: 1.74, name: '葦の切れ目', region: idx.bells.find(b => b.id === 'ashi_k_fukurou')?.region ?? '', site: 'ashi_k_nakaba' });
  // 溺れ都の崖を登り切った所：「手振り市」から「水盤広場」まで、線の上で 605m 鐘が無く、崖を 50m 登った後に倒れると全部戻された（docs/117 T-22）。道のり 359m、線の 7m 脇の、石畳の縁
  if (!idx.bells.some(b => b.id === 'oto_b_nakaba')) idx.bells.push({ id: 'oto_b_nakaba', x: -266.9, y: 138.65, z: 261.5, a: .62, name: '草の棚', region: idx.bells.find(b => b.id === 'oto_b_m3')?.region ?? '', site: 'oto_b_nakaba' });
  // 藍染め町から海呑みの主まで：線の上で 1,500m 鐘が無く、主の 80m 手前で倒れて全部戻された（docs/117 T-23）。道のり 596m と 1,168m、線の 4m 脇
  for (const [id, x, y, z, a, name, tonari] of [['oto_b_kudari', -326.5, 62.62, -377.8, 2.36, '石工の通い道', 'oto_b_w1'], ['sake_b_soko', -237, 20.58, -699, 1.57, '霧汲み場', 'sake_himegaki']]) if (!idx.bells.some(b => b.id === id)) idx.bells.push({ id, x, y, z, a, name, region: idx.bells.find(b => b.id === tonari)?.region ?? '', site: id });
  // 主から主への光の線で、700m より長く鐘の無かった所（docs/117 T-23）。来た道と行く先の両方が見える平らな所を、測って選んだ（te/kane_e.js）。土地の名は、いちばん近い鐘から
  for (const [id, x, y, z, a, name] of [['n_saka', 398.9, 63.26, -363.8, .24, '振り返りの丘'], ['n_tatara', 834.5, 20.84, -456.9, .84, '丸岩の丘'], ['n_kita', 290, 29.35, 553, 0, '日陰谷'], ['n_hama', -41.1, 2.85, 1036.7, -.12, 'ひび割れ浜'], ['n_kubo', 1088.6, 28.67, -1424.3, -2.36, '凪の底'], ['n_higashi', 733.7, 5.26, 396.7, 3.04, '枯れ草の岸'], ['n_one', -336.4, 86.09, 483.4, .79, '軒見上げ'], ['n_shio', 1376.3, 29, 1001.2, 2.52, '角石の段'], ['n_nishi', -581, 16.31, -379, 3.14, '湖の西'], ['n_kishi', 1007.2, 4.49, 1439.1, 2.55, '見通しの岸'], ['n_mine', 685, 21.69, 887, 3.14, '浜見の背']]) if (!idx.bells.some(b => b.id === id)) { let t = null, m = 1e9; for (const b of idx.bells) { const d = Math.hypot(b.x - x, b.z - z); if (b.z > -2400 && d < m) { m = d; t = b; } } idx.bells.push({ id, x, y, z, a, name, region: t?.region ?? '', site: id }); }
  // 聴罪の母の正面の扉：桟橋の鐘のすぐ先なのに「反対側から施錠」で、脇の 1m をすり抜けた人だけが入れた。正面から押して開く（導きの光がここを通る。docs/112 九人目）
  const to = idx.gates?.find(g => g.id === 'ashi_miya_g5'); if (to?.open === 'inside') to.open = 'osu';
  // 聴罪の母の場：始まりの一打を見せる綱（lords.js の wake）。主の横 7.5m、南の扉から入って来る人から 15m 離れた脇。前は人と主の間に在り、綱へ向けた一打が人への一打と見分けられなかった（docs/119 §38）
  { const m = idx.sites.find(s => s.id === 'ashi_miya')?.mech; if (m && !m.some(q => q.id === 'ashi_miya_ito0')) m.push({ id: 'ashi_miya_ito0', type: 'sound', mat: 'string', use: 'touch', x: -98.5, z: -30.9, a: .9, r: 2.0, gain: 4, futo: 2.4 }); }
  // 主な道の真ん中に居た強敵二人（命 3,000 余り）を、道から外す。姿は道から見え、挑みたい人だけが挑める（docs/117 本土、docs/119 §15。先は te/noke.js が本物の地形で探した）。戦いの場も一緒に動かす
  for (const [id, k, x, z] of [['oto_r_m2', 'boss_oto_hakarite', -434, 318], ['oto_some', 'boss_oto_kamaban', -616, 202], ['ashi_b_nure', 'boss_ashi_nure', -1212, 604]]) { const s = idx.sites.find(s => s.id === id), f = s?.foes?.find(f => f.k === k); if (!f || f.nao9) continue; f.nao9 = 1; const dx = x - s.x - f.x, dz = z - s.z - f.z; f.x += dx; f.z += dz; if (s.arena && !s.arena.abs) { s.arena.x = (s.arena.x ?? 0) + dx; s.arena.z = (s.arena.z ?? 0) + dz; } }
  // 霜の柱守は尾根の狭い所に居て、脇に退ける平らな所が無い。走り抜けた人を長く追わない
  { const s = idx.sites.find(s => s.id === 'shimo_hobashira'); if (s) s.yose = { ...(s.yose ?? {}), leash: 16 }; }
  const S = id => idx.sites.find(s => s.id === id), f = S('shima_flat')?.foes?.[4];
  // 干潟の水夫：天幕と荷車の間に居て、どの向きからも隠れていた。道の側、木挽きの馬のそばへ 3.7m 出し、来る人へ体を向ける（docs/112）
  if (f?.who?.id === 'hama_suifu' && !f.nao9) { f.nao9 = 1; f.x = 21.2; f.z = 34.2; f.a = .95; if (f.job) f.job.at = [21.2, 34.2, .95]; }
  // 潮待ちの丘の火守：頭の橙が、火と天幕に紛れた。火から 3.9m 離し、尾根の縁に、登って来る側から見て空を背に座らせる
  const h = S('shima_shiomachi')?.foes?.[0]; if (h?.k === 'spear' && !h.nao9) { h.nao9 = 1; h.x = 7.8; h.z = 2.3; h.a = .78; }
}
/** 大聖堂の門の前の谷に渡した板 [部品, x, y, z, 向き, 大きさ, 傾き, 傾き]：鐘「頂の水盤」から門へまっすぐ走ると、縁から落ちた（docs/117-tooshi の T-8）。六枚は鐘から門への線の上、三枚は門の前の縁 */
export const ITA = [['iwa_dan_ita', -1141.50, 102.88, 1904.01, 0.613, 1.6, 0, 0], ['iwa_dan_ita', -1142.32, 103.04, 1902.85, 0.613, 1.6, 0, 0], ['iwa_dan_ita', -1143.14, 103.20, 1901.68, 0.613, 1.6, 0, 0], ['iwa_dan_ita', -1143.96, 103.36, 1900.52, 0.613, 1.6, 0, 0], ['iwa_dan_ita', -1144.78, 103.52, 1899.35, 0.613, 1.6, 0, 0], ['iwa_dan_ita', -1145.60, 103.68, 1898.19, 0.613, 1.6, 0, 0], ['iwa_dan_ita', -1148.30, 103.50, 1899.15, 0.03, 1.6, 0, 0], ['iwa_dan_ita', -1151.50, 103.46, 1899.15, -0.05, 1.6, 0, 0], ['iwa_dan_ita', -1154.60, 103.42, 1899.15, 0.04, 1.6, 0, 0],
  /* 村の石段の灯：一軒目の前から見える石段は二つ。上へ続くのは石橋を渡った左だけで、十二人目は 41 手迷い、上の段からも東の木橋へ逸れて落ちた。橋の先・踊り場・折れ口に、次の一つが見えるように三本（道の線から 1.3〜1.9m） */
  ['lantern_post', -1139.0, 18.60, 1979.2, .6, .95, 0, 0], ['lantern_post', -1139.2, 23.48, 1967.4, .5, .95, 0, 0], ['lantern_post', -1135.5, 29.98, 1957.6, 3.5, .95, 0, 0]];
/** 島の北の縁から飛んで降りる浜：初めての本土の一歩目。降りる筋（長さ 150m、左右 45m）では、犬は離れた二頭まで。一人で立つ者を組へ増やさず、さすらいの群れも来ない（docs/119 §8） */
export function hamaNuku(W) {
  const naka = W.hama9 = (x, z) => { const t = Math.max(1500, Math.min(1650, z)); return Math.hypot(x + 1110, z - t) < 45; }; let n = 0;
  for (const s of W.sites) { if (!naka(s.x, s.z)) continue; s.kumi = 1; let k = 0; if (s.foes?.some(f => f.k === 'hound')) s.foes = s.foes.filter(f => f.k !== 'hound' || f.who || !k++ && n++ < 2); }
}
/** 鐘は息をつく所：埋め草の敵は、鐘から 13m より近くに置かない（武器を持って仕事をする者は 20m）。22m までの者は、鐘へ背を向けて立たせる。前は、起き上がって 3 秒以内に気づかれて休めない鐘が在った（docs/117 T-20、te/kane_teki.js） */
export function kaneAke(W) { for (const s of W.sites) if (/^(ume|kata|kib)_/.test(s.id) && s.foes?.length) { const L = W.bells.filter(b => Math.hypot(b.x - s.x, b.z - s.z) < 90); if (!L.length) continue; s.foes = s.foes.filter(f => { if (f.who || /^boss/.test(f.k)) return true; let d = 99, b = null; for (const q of L) { const h = Math.hypot(q.x - s.x - (f.x ?? 0), q.z - s.z - (f.z ?? 0)); if (h < d) { d = h; b = q; } } if (d < 13) return false; if (f.path?.some(q => L.some(b => Math.hypot(b.x - s.x - q[0], b.z - s.z - q[1]) < 16))) { const p = f.path.filter(q => L.every(b => Math.hypot(b.x - s.x - q[0], b.z - s.z - q[1]) >= 16)); if (p.length > 1) f.path = p; else delete f.path; } /* 見回りの道も、鐘から 16m の内へは入れない */ if (d < 22 && !f.job) f.a = Math.atan2(s.x + (f.x ?? 0) - b.x, s.z + (f.z ?? 0) - b.z); return d >= 20 || !f.job || f.k === 'resident'; /* 仕事の者は、向きを替えると手もとの物と食い違うので、武器を持つ者だけ 20m まで空ける */ }); } }
/** 音無しの射場 → 葦の切れ目（熟練者の通しで六度倒れた 224m、docs/117 本土）：終わりの 80m に三つの群れ 20 人が重なり、走り抜けると十人が同時に気づいた。ここだけ、組へ増やさず、弔い女を道の脇へ退ける（docs/119 §16、測りは te/michi_mure.js） */
export function mureAke(W) {
  const T = { kata_ashi_3: [], iwa_ashi_100: [], ume_ashi_r363: [], ume_oto_320: [], ume_oto_y69: [3, -17], ume_oto_80: [] };
  for (const s of W.sites) { const t = T[s.id]; if (!t) continue; s.kumi = 1; if (t.length) for (const f of s.foes ?? []) { const x = s.x + f.x + t[0], z = s.z + f.z + t[1]; if (Math.abs(W.raw(x, z) - W.raw(s.x + f.x, s.z + f.z)) < 3 && W.raw(x, z) > W.waterLevel(x, z) + .25) { f.x += t[0]; f.z += t[1]; } } }
}
/** まわりの拠点より二段強かった、名の無い拠点（docs/119 §18、測りは te/dan_tobi.js）。同じ見た目の兵が、隣の 2〜3 倍の命を持っていた。一段上までにする */
const DAN9 = { iwa_ashi_3: 3, iwa_ashi_6: 3, hashi_shio_0: 2, hashi_shio_3: 2, iwa_shio_0: 2, iwa_shio_3: 2, iwa_shio_13: 2, iwa_shio_26: 2, iwa_shio_28: 2, michi_shio_18: 2, michi_shio_48: 2, michi_shio_54: 2, michi_shio_65: 2, michi_shio_68: 2, michi_shio_76: 2, michi_shio_79: 2, michi_shio_81: 2, michi_shio_82: 2, michi_shio_92: 2, michi_shio_161: 2, michi_shio_162: 2 };
export const danNarasu = W => { for (const s of W.sites) if (DAN9[s.id] && s.level > DAN9[s.id]) s.level = DAN9[s.id]; };
/** 初めの一時間の出会い（docs/123 §③）：数は増やさず、立つ所・向き・種だけを替える。[拠点, 番号, 元の種（違えば触らない）, x, z, 向き, 足す物] */
const ICHIJI = [
  // 石段の銛打ち：曲がり角の 2m 先に座っていて、投げる前に終わった。石段の上から、登って来る人へ投げ下ろす
  ['shima_nanzan', 4, 'hs_moriuchi', -1098.6, 1904, 0],
  // 普請の土手：吊り荷の真下に集まり、来る人へ背を向けて石を割る。赤い布の結び目を打てば、荷は下の者へ落ちる
  ['ashi_dote', 0, 'hound', -1325.9, 1188.3, -1.57, { k: 'axe', role: '石を割る', mimi: .7 }], ['ashi_dote', 2, 'hound', -1325.8, 1189.8, -1.57, { k: 'axe', role: '石を割る', mimi: .7 }], ['ashi_dote', 3, 'elite', -1331, 1186.2, -1.57, { mimi: .7 }], ['ashi_dote', 1, 'axe', -1310, 1191.5, -1.5, { mimi: .7 }], ['ashi_dote', 5, 'hs_minomusha', -1324.6, 1189.9, -1.57, { mimi: .7 }],
  // 葦口の門：根の男が道の真ん中（命 722）で、脇を抜けられなかった。脇へ 8m。大男は、門を出る者だけを数えている＝入って来る人へ背を向ける。籠の者は、離れると跳んで来る者に
  ['ashi_kuchi', 1, 'rootman', -1511, 1067, 1.6], ['ashi_kuchi', 6, 'elite', -1505, 1043, -2.35], ['ashi_kuchi', 4, 'axe', -1479.5, 1086.5, 1.6, { k: 'hs_ashigakure', k0: 'axe' }],
  // 葦口の射手：「梁の上から」の役書きなのに、地面に居た。道の北の土手の上（道より 3m 高い）へ
  ['ashi_kuchi', 3, 'archer', -1483, 1096.5, 3.0],
  // 峠の荷運び：道から 18m 脇の上に居て、会わなかった。道より 6m 高い斜面から射る
  ['ume_ashi_y59', 0, 'resident', -1752, 632, -1.94, { k: 'archer' }],
  // 後ろから：通り過ぎた人を追う（arasoi.js の ato9）。茶屋の残飯をあさる犬・葦の道の犬・塔の下の灯の犬
  ['ashi_fuchi', 6, 'hound', -1526, 1040, .6, { ato: 1 }], ['ume_ashi_y105', 1, 'hound', -1617, 318, .9, { ato: 1 }], ['ume_ashi_y105', 0, 'hound', -1611.8, 321.8, .4, { ato: 1 }] /* 二頭とも：片方が正面から来ると、後ろからの一頭が起きなかった */, ['ume_oto_83', 0, 'lanternhound', -662, 74, 2.8, { ato: 1 }],
  // 犬の組が 54m おきに二度続いた（双騎士への道 895・949m）：二つめは、離れると跳んで来る者に
  ['ume_ashi_y45', 1, 'hound', -1553.6, 326.7, 1.2, { k: 'hs_ashigakure', k0: 'axe' }],
  // 塩の道の見回り：囲いを破った犬二頭が、噛み付いている（arasoi.js の te9。近づくまで始まらない）
  ['ume_shio_y211', 2, 'hound', -1204, 1291, 1.1, { te9: 'kimari' }], ['ume_shio_y211', 3, 'hound', -1203, 1299, 2.2, { te9: 'kimari' }] ];
export function ichijikan(W) { let n = 0; for (const [id, i, k, x, z, a, o] of ICHIJI) { const s = W.sites.find(s => s.id === id), d = s?.foes?.[i]; if (!d || d.ij9 || d.k !== k || d.who) continue; d.ij9 = 1; d.x = x - s.x; d.z = z - s.z; d.a = a; delete d.path; if (d.job?.at || d.job?.path) delete d.job; delete d.y; if (o) Object.assign(d, o); n++; } { /* 灰と赤土の土地の、名の在る一人（二十二人には数えない。docs/120-tana §16） */ const d = W.sites.find(s => s.id === 'ume_kuro_19')?.foes?.[1]; if (d?.k === 'resident' && d.job?.k === 'haul' && !d.who) d.who = { id: 'na_nawate', see: '荷を引くもの', who: '荷役', name: 'ナワテ', kazu0: 1 }; } { const s = W.sites.find(s => s.id === 'ashi_dote'), m = s?.mech?.find(m => m.type === 'tsuri'); if (m) { m.kimari = [-1325, 1189, .6]; s.kk9 = 1; } } const c = W.sites.find(s => s.id === 'shima_mura')?.foes?.find(f => f.k === 'mura_chichi'); if (c) c.mimi = .45; /* 戸を打つ父は、槌の音で耳が遠い。庭へ入った人にだけ気づく：井戸の母と 12m のうちに続けて、背後から気づいていた */ return W.ij9 = n; }
