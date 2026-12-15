// sw.js（docs/78 §47 リリース基盤）：初回の訪問の後は、オフラインでも起動して遊べる。
// キャッシュは 4 つ（名前は kz- で始まる。他は触らない）：
//   kz-shell-<世代>：アプリ本体（index.html・js・manifest・アイコン・meta.json）。世代ごとに丸ごと持つ。遊んでいる間は同じ世代だけを返す（途中で切り替えない）。
//   kz-lib-<版>   ：three・three-vrm・basis（道に版が入る＝中身は変わらない）。入れたら確かめない。
//   kz-assets     ：大きい資産（VRM・KTX2・glb・音）。キャッシュ優先。1 日 1 回、条件付きの要求（ETag）で変わったかだけ確かめ、変わった物だけ入れ替える。
//   kz-meta       ：今の世代（cur）と、次の世代（next）の名前。
// 新しい版：起動ごとにページが「check」を頼む → 本体の全部を条件付きで取り直し、1 つでも変わっていれば次の世代を丸ごと作る（next）。
//   次の起動（＝窓が 1 つも無い状態での読み込み）で next を cur に上げる。ステージの読み直し（窓が残ったままの読み込み）では上げない。
//   sw.js 自体が変わった時（tools/swlist.js が一覧と BUILD を書き換える）も、入れる時に次の世代を作るだけで、切り替えは同じく次の起動。
// 道具：?nosw（boot.js が登録を外して消す。ここでも素通し）、?dev（見つけたらすぐ上げる＝boot.js）、window.__kzsw（state／check／clear）。
// 一覧は tools/swlist.js が下の印の間に書く（手で直さない）。
// <gen>
const BUILD = '6aad2aa69744';
const SHELL = [
  'index.html',
  'shell.html',
  'manifest.webmanifest',
  'js/a2hs.js',
  'js/ambient.js',
  'js/arms.js',
  'js/audio.js',
  'js/bakedpaint.js',
  'js/boot.js',
  'js/budget.js',
  'js/cache.js',
  'js/cam.js',
  'js/chars.js',
  'js/clash.js',
  'js/cloth.js',
  'js/combat.js',
  'js/cont.js',
  'js/core.js',
  'js/dev.js',
  'js/dojo.js',
  'js/dojo_bg.js',
  'js/end.js',
  'js/feel.js',
  'js/foe_arms.js',
  'js/foe_kata.js',
  'js/forge.js',
  'js/forge_lux.js',
  'js/forge_osame.js',
  'js/forge_show.js',
  'js/fx.js',
  'js/fx2.js',
  'js/grade.js',
  'js/grime_px.js',
  'js/grime_worker.js',
  'js/hero.js',
  'js/home.js',
  'js/hpbar.js',
  'js/i18n.js',
  'js/iai.js',
  'js/iap.js',
  'js/icons.js',
  'js/jfx.js',
  'js/kazecue.js',
  'js/ktx2.js',
  'js/kumi.js',
  'js/lang_en.js',
  'js/lod.js',
  'js/look_uni.js',
  'js/main.js',
  'js/mat.js',
  'js/meta.js',
  'js/motion.js',
  'js/nagi.js',
  'js/native.js',
  'js/night.js',
  'js/paint.js',
  'js/paint2.js',
  'js/perf2.js',
  'js/perfhud.js',
  'js/playlog.js',
  'js/post.js',
  'js/present.js',
  'js/revive.js',
  'js/rewind.js',
  'js/ride_wait.js',
  'js/rival_motion.js',
  'js/rivals.js',
  'js/run.js',
  'js/s6paint.js',
  'js/savekeep.js',
  'js/shade.js',
  'js/share.js',
  'js/shell.js',
  'js/signs.js',
  'js/sk_flow.js',
  'js/sk_heavy.js',
  'js/sk_presence.js',
  'js/sk_speed.js',
  'js/sky.js',
  'js/spark2.js',
  'js/speed_ui.js',
  'js/stage1.js',
  'js/stage2.js',
  'js/stage3.js',
  'js/stage4.js',
  'js/stage5.js',
  'js/stage6.js',
  'js/stage7.js',
  'js/stage_x.js',
  'js/stages.js',
  'js/swords.js',
  'js/terrain.js',
  'js/tsuji.js',
  'js/ui.js',
  'js/vrm_combine.js',
  'js/vrm_skiptex.js',
  'js/wear.js',
  'js/wind_state.js',
  'js/world.js',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/og.png',
  'assets/brand/hero_run.webp',
  'assets/brand/icon-mono.svg',
  'assets/brand/icon.svg',
  'assets/brand/logo.svg',
  'assets/fonts/kz-gothic.woff2',
  'assets/fonts/kz-mincho.woff2',
  'assets/map/s1.webp',
  'assets/map/s2.webp',
  'assets/map/s3.webp',
  'assets/map/s4.webp',
  'assets/map/s5.webp',
  'assets/map/s6.webp',
  'assets/map/s7.webp',
  'assets/map/sring.webp',
  'assets/sky/1.webp',
  'assets/sky/2.webp',
  'assets/sky/3.webp',
  'assets/sky/4.webp',
  'assets/sky/5.webp',
  'assets/sky/ring.webp',
  'assets/tech/hajiki.webp',
  'assets/tech/iaigiri.webp',
  'assets/tech/ippaku.webp',
  'assets/tech/issen.webp',
  'assets/tech/kazenori.webp',
  'assets/tech/kiri.webp',
  'assets/tech/kuzushi.webp',
  'assets/tech/mawari.webp',
  'css/cont.css',
  'css/en2.css',
  'css/forge.css',
  'css/lang_en.css',
  'css/map.css',
  'css/meta.css',
  'css/ui.css',
  'css/ui3.css',
  'css/vis.css',
  'assets/legal/licenses.json',
];
const LIB = [
  'vendor/three-vrm@3.6.1/lib/three-vrm.module.min.js',
  'vendor/three@0.187.0/build/three.core.js',
  'vendor/three@0.187.0/build/three.module.js',
  'vendor/three@0.187.0/examples/jsm/libs/basis/basis_transcoder.js',
  'vendor/three@0.187.0/examples/jsm/libs/basis/basis_transcoder.wasm',
  'vendor/three@0.187.0/examples/jsm/libs/ktx-parse.module.js',
  'vendor/three@0.187.0/examples/jsm/libs/zstddec.module.js',
  'vendor/three@0.187.0/examples/jsm/loaders/GLTFLoader.js',
  'vendor/three@0.187.0/examples/jsm/loaders/KTX2Loader.js',
  'vendor/three@0.187.0/examples/jsm/math/ColorSpaces.js',
  'vendor/three@0.187.0/examples/jsm/utils/BufferGeometryUtils.js',
  'vendor/three@0.187.0/examples/jsm/utils/SkeletonUtils.js',
  'vendor/three@0.187.0/examples/jsm/utils/WorkerPool.js',
];
const ASSETS = [
  '../slice/assets/lab_b.glb',
  '../slice/assets/tex/boards.ktx2',
  '../slice/assets/tex/boards_d1.ktx2',
  '../slice/assets/tex/foliage.ktx2',
  '../slice/assets/tex/front0.ktx2',
  '../slice/assets/tex/front0_d1.ktx2',
  '../slice/assets/tex/front1.ktx2',
  '../slice/assets/tex/front1_d1.ktx2',
  '../slice/assets/tex/front2.ktx2',
  '../slice/assets/tex/front2_d1.ktx2',
  '../slice/assets/tex/meta.json',
  '../slice/assets/tex/road.ktx2',
  '../slice/assets/tex/road_d1.ktx2',
  '../slice/assets/tex/sky0.ktx2',
  '../slice/assets/tex/sky1.ktx2',
  'assets/audio/amb/home_semi.mp3',
  'assets/audio/amb/howl.mp3',
  'assets/audio/amb/s1_cicada.mp3',
  'assets/audio/amb/s2_abura.mp3',
  'assets/audio/amb/s2_crowd.mp3',
  'assets/audio/amb/s2_hayashi.mp3',
  'assets/audio/amb/s2_higu.mp3',
  'assets/audio/amb/s3_mushi.mp3',
  'assets/audio/amb/s3_river.mp3',
  'assets/audio/amb/s3_train.mp3',
  'assets/audio/amb/s4_rain.mp3',
  'assets/audio/amb/s4_roof.mp3',
  'assets/audio/amb/s5_dawn.mp3',
  'assets/audio/amb/s5_sea.mp3',
  'assets/audio/amb/s5_storm.mp3',
  'assets/audio/amb/thunder_a.mp3',
  'assets/audio/amb/thunder_b.mp3',
  'assets/audio/amb/town.mp3',
  'assets/audio/amb/wind_soft.mp3',
  'assets/audio/amb/wind_strong.mp3',
  'assets/audio/bgm/boss.m4a',
  'assets/audio/bgm/boss5.m4a',
  'assets/audio/bgm/ending.m4a',
  'assets/audio/bgm/home.m4a',
  'assets/audio/bgm/lose.m4a',
  'assets/audio/bgm/ring.m4a',
  'assets/audio/bgm/s1.m4a',
  'assets/audio/bgm/s2.m4a',
  'assets/audio/bgm/s3.m4a',
  'assets/audio/bgm/s4.m4a',
  'assets/audio/bgm/s5.m4a',
  'assets/audio/bgm/s7.m4a',
  'assets/audio/bgm/win.m4a',
  'assets/audio/ir/ir_alley.mp3',
  'assets/audio/sfx/asai_a.mp3',
  'assets/audio/sfx/asai_b.mp3',
  'assets/audio/sfx/asai_c.mp3',
  'assets/audio/sfx/blocked.mp3',
  'assets/audio/sfx/boss_bell.mp3',
  'assets/audio/sfx/break.mp3',
  'assets/audio/sfx/c1_parry_a.mp3',
  'assets/audio/sfx/c1_parry_b.mp3',
  'assets/audio/sfx/c1_parry_c.mp3',
  'assets/audio/sfx/c1_perfect.mp3',
  'assets/audio/sfx/c1_ukeru.mp3',
  'assets/audio/sfx/c2_parry_a.mp3',
  'assets/audio/sfx/c2_parry_b.mp3',
  'assets/audio/sfx/c2_parry_c.mp3',
  'assets/audio/sfx/c2_perfect.mp3',
  'assets/audio/sfx/c2_ukeru.mp3',
  'assets/audio/sfx/c3_parry_a.mp3',
  'assets/audio/sfx/c3_parry_b.mp3',
  'assets/audio/sfx/c3_parry_c.mp3',
  'assets/audio/sfx/c3_perfect.mp3',
  'assets/audio/sfx/c3_ukeru.mp3',
  'assets/audio/sfx/c4_parry_a.mp3',
  'assets/audio/sfx/c4_parry_b.mp3',
  'assets/audio/sfx/c4_parry_c.mp3',
  'assets/audio/sfx/c4_perfect.mp3',
  'assets/audio/sfx/c5_parry_a.mp3',
  'assets/audio/sfx/c5_parry_b.mp3',
  'assets/audio/sfx/c5_parry_c.mp3',
  'assets/audio/sfx/c5_perfect.mp3',
  'assets/audio/sfx/c6_parry_a.mp3',
  'assets/audio/sfx/c6_parry_b.mp3',
  'assets/audio/sfx/c6_parry_c.mp3',
  'assets/audio/sfx/c6_perfect.mp3',
  'assets/audio/sfx/clank.mp3',
  'assets/audio/sfx/clap.mp3',
  'assets/audio/sfx/clear.mp3',
  'assets/audio/sfx/core.mp3',
  'assets/audio/sfx/counter.mp3',
  'assets/audio/sfx/counter_b.mp3',
  'assets/audio/sfx/counter_c.mp3',
  'assets/audio/sfx/creak.mp3',
  'assets/audio/sfx/crow.mp3',
  'assets/audio/sfx/dodge.mp3',
  'assets/audio/sfx/don.mp3',
  'assets/audio/sfx/down.mp3',
  'assets/audio/sfx/ear_hi.mp3',
  'assets/audio/sfx/ear_lo.mp3',
  'assets/audio/sfx/ear_mid.mp3',
  'assets/audio/sfx/early.mp3',
  'assets/audio/sfx/finisher.mp3',
  'assets/audio/sfx/flap.mp3',
  'assets/audio/sfx/flap_hato_a.mp3',
  'assets/audio/sfx/flap_hato_b.mp3',
  'assets/audio/sfx/flap_hato_c.mp3',
  'assets/audio/sfx/flap_suzume_a.mp3',
  'assets/audio/sfx/flap_suzume_b.mp3',
  'assets/audio/sfx/flap_suzume_c.mp3',
  'assets/audio/sfx/furin.mp3',
  'assets/audio/sfx/furin_noki.mp3',
  'assets/audio/sfx/gapopen.mp3',
  'assets/audio/sfx/glint.mp3',
  'assets/audio/sfx/guard.mp3',
  'assets/audio/sfx/gull.mp3',
  'assets/audio/sfx/gust.mp3',
  'assets/audio/sfx/hit_a.mp3',
  'assets/audio/sfx/hit_b.mp3',
  'assets/audio/sfx/hit_c.mp3',
  'assets/audio/sfx/hurt.mp3',
  'assets/audio/sfx/kakera_ki_a.mp3',
  'assets/audio/sfx/kakera_ki_b.mp3',
  'assets/audio/sfx/kakera_ki_c.mp3',
  'assets/audio/sfx/kakera_te_a.mp3',
  'assets/audio/sfx/kakera_te_b.mp3',
  'assets/audio/sfx/kakera_te_c.mp3',
  'assets/audio/sfx/kaze.mp3',
  'assets/audio/sfx/koiguchi.mp3',
  'assets/audio/sfx/land.mp3',
  'assets/audio/sfx/late.mp3',
  'assets/audio/sfx/maneki.mp3',
  'assets/audio/sfx/mawari_a.mp3',
  'assets/audio/sfx/mawari_b.mp3',
  'assets/audio/sfx/mawari_c.mp3',
  'assets/audio/sfx/mawari_d.mp3',
  'assets/audio/sfx/nearmiss.mp3',
  'assets/audio/sfx/ollie.mp3',
  'assets/audio/sfx/parry_a.mp3',
  'assets/audio/sfx/parry_b.mp3',
  'assets/audio/sfx/parry_c.mp3',
  'assets/audio/sfx/perfect.mp3',
  'assets/audio/sfx/quench.mp3',
  'assets/audio/sfx/rally.mp3',
  'assets/audio/sfx/ret_swell.mp3',
  'assets/audio/sfx/roll.mp3',
  'assets/audio/sfx/skid_a.mp3',
  'assets/audio/sfx/skid_b.mp3',
  'assets/audio/sfx/skid_c.mp3',
  'assets/audio/sfx/slash_a.mp3',
  'assets/audio/sfx/slash_b.mp3',
  'assets/audio/sfx/slash_c.mp3',
  'assets/audio/sfx/tap.mp3',
  'assets/audio/sfx/tell.mp3',
  'assets/audio/sfx/thunk.mp3',
  'assets/audio/sfx/thunk_b.mp3',
  'assets/audio/sfx/thunk_c.mp3',
  'assets/audio/sfx/tier_up.mp3',
  'assets/audio/sfx/ui_back.mp3',
  'assets/audio/sfx/ui_move.mp3',
  'assets/audio/sfx/ui_ok.mp3',
  'assets/audio/sfx/uke.mp3',
  'assets/audio/sfx/ukeru.mp3',
  'assets/audio/sfx/whoosh.mp3',
  'assets/audio/sfx/wind_ret.mp3',
  'assets/audio/theme_c_sources.json',
  'assets/vrm/AvatarSample_A.vrm',
  'assets/vrm/AvatarSample_B.vrm',
  'assets/vrm/AvatarSample_C.vrm',
  'assets/vrm/hull/A.bin',
  'assets/vrm/hull/B.bin',
  'assets/vrm/hull/C.bin',
  'assets/vrm/tex/A/0.ktx2',
  'assets/vrm/tex/A/10.ktx2',
  'assets/vrm/tex/A/11.ktx2',
  'assets/vrm/tex/A/14.ktx2',
  'assets/vrm/tex/A/15.ktx2',
  'assets/vrm/tex/A/17.ktx2',
  'assets/vrm/tex/A/18.ktx2',
  'assets/vrm/tex/A/19.ktx2',
  'assets/vrm/tex/A/20.ktx2',
  'assets/vrm/tex/A/22.ktx2',
  'assets/vrm/tex/A/23.ktx2',
  'assets/vrm/tex/A/24.ktx2',
  'assets/vrm/tex/A/25.ktx2',
  'assets/vrm/tex/A/26.ktx2',
  'assets/vrm/tex/A/4.ktx2',
  'assets/vrm/tex/A/5.ktx2',
  'assets/vrm/tex/A/6.ktx2',
  'assets/vrm/tex/A/7.ktx2',
  'assets/vrm/tex/A/8.ktx2',
  'assets/vrm/tex/A/9.ktx2',
  'assets/vrm/tex/A/tex.json',
  'assets/vrm/tex/B/0.ktx2',
  'assets/vrm/tex/B/10.ktx2',
  'assets/vrm/tex/B/11.ktx2',
  'assets/vrm/tex/B/14.ktx2',
  'assets/vrm/tex/B/15.ktx2',
  'assets/vrm/tex/B/17.ktx2',
  'assets/vrm/tex/B/18.ktx2',
  'assets/vrm/tex/B/19.ktx2',
  'assets/vrm/tex/B/20.ktx2',
  'assets/vrm/tex/B/22.ktx2',
  'assets/vrm/tex/B/23.ktx2',
  'assets/vrm/tex/B/24.ktx2',
  'assets/vrm/tex/B/25.ktx2',
  'assets/vrm/tex/B/26.ktx2',
  'assets/vrm/tex/B/27.ktx2',
  'assets/vrm/tex/B/28.ktx2',
  'assets/vrm/tex/B/4.ktx2',
  'assets/vrm/tex/B/5.ktx2',
  'assets/vrm/tex/B/6.ktx2',
  'assets/vrm/tex/B/7.ktx2',
  'assets/vrm/tex/B/8.ktx2',
  'assets/vrm/tex/B/9.ktx2',
  'assets/vrm/tex/B/tex.json',
  'assets/vrm/tex/C/0.ktx2',
  'assets/vrm/tex/C/10.ktx2',
  'assets/vrm/tex/C/12.ktx2',
  'assets/vrm/tex/C/13.ktx2',
  'assets/vrm/tex/C/14.ktx2',
  'assets/vrm/tex/C/15.ktx2',
  'assets/vrm/tex/C/17.ktx2',
  'assets/vrm/tex/C/18.ktx2',
  'assets/vrm/tex/C/19.ktx2',
  'assets/vrm/tex/C/20.ktx2',
  'assets/vrm/tex/C/22.ktx2',
  'assets/vrm/tex/C/23.ktx2',
  'assets/vrm/tex/C/4.ktx2',
  'assets/vrm/tex/C/5.ktx2',
  'assets/vrm/tex/C/6.ktx2',
  'assets/vrm/tex/C/7.ktx2',
  'assets/vrm/tex/C/8.ktx2',
  'assets/vrm/tex/C/tex.json',
];
const LIB_ID = 'three-vrm@3.6.1+three@0.187.0';
// </gen>
const SW_VER = 1;   // この sw.js の作りの版（キャッシュの置き方を変えたら上げる）
const P = 'kz-', META = P + 'meta', ASSET_C = P + 'assets', LIB_C = P + 'lib-' + LIB_ID;
const DAY = 864e5;
const abs = (u) => new URL(u, self.registration.scope).href;
const SHELL_ABS = new Set(SHELL.map(abs)), LIB_ABS = new Set(LIB.map(abs));
const INDEX = abs('index.html');
const isAsset = (u) => /\.(vrm|ktx2|glb|mp3|m4a|aac|ogg|opus|wav|flac|webm)$/i.test(u.pathname) || /\/assets\/(audio|tex)\//.test(u.pathname);
const isLib = (u) => LIB_ABS.has(u.href) || /\/vendor\/[^/]+@[^/]+\//.test(u.pathname);

let metaP = null;
const readMeta = () => metaP || (metaP = caches.open(META).then((c) => c.match('meta')).then((r) => (r ? r.json() : {})).catch(() => ({})));
async function writeMeta(m) { metaP = Promise.resolve(m); try { await (await caches.open(META)).put('meta', new Response(JSON.stringify(m), { headers: { 'content-type': 'application/json' } })); } catch (e) { /* 書けなくても今は動く */ } }
const newGen = () => P + 'shell-' + Date.now().toString(36) + '-' + BUILD.slice(0, 8);
async function tell(msg) { try { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg); } catch (e) { /* */ } }
async function put(cache, req, res) { try { await cache.put(req, res); return true; } catch (e) { tell({ t: 'quota', url: typeof req === 'string' ? req : req.url, err: String(e && e.name) }); return false; } }

// 本体を全部取って新しい世代に置く（通信で 1 つでも取れなければ作らない＝半端な世代を残さない）
async function buildGen(list) {
  const name = newGen(), c = await caches.open(name);
  try {
    // 一覧にあって配信に無い物（404：一覧を作った後に消えた・まだ push されていない）は飛ばす。それ以外の失敗（通信）は世代を作らない
    const rs = (await Promise.all(list.map(async (u) => { const r = await fetch(u, { cache: 'no-cache' }); if (r.status === 404) return null; if (!r.ok) throw new Error(r.status + ' ' + u); return [u, r]; }))).filter(Boolean);
    for (const [u, r] of rs) if (!(await put(c, u, r))) throw new Error('quota');
    return name;
  } catch (e) { await caches.delete(name); throw e; }
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const lib = await caches.open(LIB_C);
    for (const u of LIB) if (!(await lib.match(u))) { const r = await fetch(u); if (r.ok) await put(lib, u, r); }
    const m = await readMeta(), name = await buildGen(SHELL.map(abs));
    if (m.cur && (await caches.has(m.cur))) { if (m.next && m.next !== name) await caches.delete(m.next); m.next = name; } else m.cur = name;
    m.build = BUILD; m.sw = SW_VER; await writeMeta(m);
    await self.skipWaiting();   // 作りが変わるだけで、返す世代（cur）は変わらない＝遊んでいる途中で中身は替わらない
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const m = await readMeta(), keep = new Set([META, ASSET_C, LIB_C, m.cur, m.next].filter(Boolean));
    for (const k of await caches.keys()) if (k.startsWith(P) && !keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

// 次の世代へ上げる（窓が 1 つも無い起動の時だけ。?dev は boot.js が頼む）
async function promote() {
  const m = await readMeta(); if (!m.next || !(await caches.has(m.next))) return false;
  const old = m.cur; m.cur = m.next; m.next = null; m.promotedAt = Date.now(); await writeMeta(m); if (old) await caches.delete(old); return true;
}
async function coldLaunch(e) {
  try { const ws = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((c) => c.id !== e.resultingClientId); if (!ws.length) await promote(); } catch (er) { /* 上げられなくても今の世代で動く */ }
}
async function shellCache() { const m = await readMeta(); return m.cur ? caches.open(m.cur) : null; }

self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url); if (u.origin !== location.origin) return;   // 外へは出ない（出る物も無い）
  if (u.searchParams.has('nosw') || req.headers.has('range')) return;   // ?nosw と範囲の要求（音の要素など）は素通し
  if (req.mode === 'navigate') {
    if (!u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
    e.respondWith((async () => {
      await coldLaunch(e);
      const c = await shellCache(), hit = c && (await c.match(INDEX));
      if (hit && (u.pathname.endsWith('/') || u.href.split('?')[0] === INDEX)) return hit;
      try { return await fetch(req); } catch (er) { if (hit) return hit; throw er; }
    })());
    return;
  }
  if (isLib(u)) { e.respondWith(cacheFirst(LIB_C, req)); return; }
  if (isAsset(u)) { e.respondWith(cacheFirst(ASSET_C, req)); return; }
  if (SHELL_ABS.has(u.href) || u.pathname.startsWith(new URL(self.registration.scope).pathname)) {
    e.respondWith((async () => {
      const c = await shellCache(), hit = c && (await c.match(req, { ignoreSearch: true }));
      if (hit) return hit;
      const r = await fetch(req); if (r.ok && c && SHELL_ABS.has(u.href)) put(c, u.href, r.clone());   // 一覧にある物だけ足す（一覧に無い本体の部品は毎回取る）
      return r;
    })());
  }
});
async function cacheFirst(name, req) {
  const c = await caches.open(name), hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit;
  const r = await fetch(req); if (r.ok && r.status === 200) put(c, req.url.split('?')[0], r.clone()); return r;
}

// 変わったかどうかを、条件付きの要求で確かめる（304＝同じ。本体を読まない）。検証子が無い時は中身で比べる
async function changed(url, old) {
  const h = {}, et = old && old.headers.get('etag'), lm = old && old.headers.get('last-modified');
  if (et) h['if-none-match'] = et; else if (lm) h['if-modified-since'] = lm;
  const r = await fetch(url, { cache: 'no-store', headers: h });
  if (r.status === 304) return null; if (!r.ok) throw new Error(r.status + ' ' + url);
  if (!old) return r;
  const net = r.headers.get('etag'); if (et && net) return net === et ? null : r;
  const [a, b] = await Promise.all([r.clone().arrayBuffer(), old.clone().arrayBuffer()]);
  if (a.byteLength === b.byteLength) { const x = new Uint8Array(a), y = new Uint8Array(b); let same = true; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) { same = false; break; } if (same) return null; }
  return r;
}
let checking = null;
async function check() {
  const m = await readMeta(); if (!m.cur) return { next: null };
  const c = await caches.open(m.next && (await caches.has(m.next)) ? m.next : m.cur);   // 次の世代が既にあれば、それと比べる（同じなら作り直さない）
  const urls = new Set(SHELL.map(abs)); for (const k of await c.keys()) urls.add(k.url);
  // 消えた部品（404）は次の世代から外す（まだ配信に無い一覧の物は、変わっていない扱い）
  const rs = await Promise.all([...urls].map(async (u) => { const old = await c.match(u); try { return { u, ch: !!(await changed(u, old)) }; } catch (er) { if (/^404 /.test(er.message)) return { u, ch: !!old, gone: true }; throw er; } }));
  const diff = rs.filter((x) => x.ch).length;
  if (diff) { const name = await buildGen(rs.filter((x) => !x.gone).map((x) => x.u)); const m2 = await readMeta(); if (m2.next && m2.next !== name) await caches.delete(m2.next); m2.next = name; m2.foundAt = Date.now(); await writeMeta(m2); }
  // 大きい資産は 1 日 1 回だけ（入っている物を、変わっていれば入れ替える）
  const m3 = await readMeta();
  if (!m3.assetAt || Date.now() - m3.assetAt > DAY) {
    const ac = await caches.open(ASSET_C);
    for (const k of await ac.keys()) { try { const r = await changed(k.url, await ac.match(k)); if (r) await put(ac, k.url, r); } catch (er) { /* 取れなければ今のまま */ } }
    m3.assetAt = Date.now(); await writeMeta(m3);
  }
  return { next: (await readMeta()).next || null, changed: diff, urls: rs.filter((x) => x.ch).slice(0, 8).map((x) => x.u.replace(self.registration.scope, '')) };
}
async function fill() {   // 一覧の大きい資産のうち、まだ無い物を 1 つずつ取る（オフラインで全ステージ遊ぶため）
  const ac = await caches.open(ASSET_C); let n = 0, quota = false;
  for (const u of ASSETS.map(abs)) { if (await ac.match(u)) continue; try { const r = await fetch(u); if (r.ok) { if (await put(ac, u, r)) n++; else { quota = true; break; } } } catch (e) { /* 次の起動で */ } }
  return { added: n, quota };
}
async function state() {
  const m = await readMeta(), out = { build: BUILD, sw: SW_VER, cur: m.cur || null, next: m.next || null, foundAt: m.foundAt || 0, promotedAt: m.promotedAt || 0, caches: {} };
  for (const k of await caches.keys()) if (k.startsWith(P)) { const c = await caches.open(k), ks = await c.keys(); out.caches[k] = ks.length; }
  try { if (self.navigator.storage && navigator.storage.estimate) { const s = await navigator.storage.estimate(); out.usageMB = +(s.usage / 1048576).toFixed(1); out.quotaMB = +(s.quota / 1048576).toFixed(0); } } catch (e) { /* */ }
  return out;
}
self.addEventListener('message', (e) => {
  const d = e.data || {}, port = e.ports && e.ports[0], reply = (v) => { if (port) port.postMessage(v); };
  const run = d.t === 'check' ? (checking || (checking = check().finally(() => { checking = null; })))
    : d.t === 'fill' ? fill() : d.t === 'promote' ? promote().then((p) => ({ promoted: p })) : d.t === 'state' ? state() : null;
  if (!run) return;
  e.waitUntil(run.then(reply, (er) => reply({ error: String(er && er.message) })));
});
