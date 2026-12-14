// icons.js（docs/01 2026-12-10・docs/03 UI の柱：遊びの外の概念に印）：概念の印を一か所で定める。各画面はここから読む（R.icons.svg(名)）。
//   語彙：24 の升目、線 1.7・端と角は丸、面は 1 つの印に 1 か所まで（16〜20px でも形が残るように）。色は currentColor（玉鋼は金、刀の物は段の色、ほかは白か淡い色＝置く側の CSS で決める）。
//   自前の形だけ。絵文字・既存の作品の印・外部のアイコン集は使わない。
(function () {
  const R = (window.RIDE = window.RIDE || {});
  const W = 1.7;
  const wrap = (body) => `<svg class="kzi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${W}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const F = 'fill="currentColor" stroke="none"', SOFT = 'fill="currentColor" fill-opacity=".28"';
  const BODY = {
    // 玉鋼：不揃いな面の鋼の塊（割れた面の稜線。上の面の鈍い照りだけ薄く塗る）
    tama: `<path d="M3.2 14.4 5.6 8 10.8 4.8l6.4 1 3.6 5.6-2.4 6.4-7 2.6-5.6-1.6z"/><path d="M5.6 8 10.8 4.8l6.4 1-2.8 4.6-6.4.9z" ${SOFT}/><path d="M8 11.3 6.8 18.8M14.4 10.4l4 6.6M8 11.3l6.4-.9"/>`,
    // 経験値と Lv：昇る印（上へ重なる二つの山。上の山を塗る）
    grow: `<path d="M5 19.5 12 13l7 6.5"/><path d="M5 12.3 12 5.5l7 6.8-2.4 0L12 8.1l-4.6 4.2z" ${F}/>`,
    // 威力：鍔のある真っ直ぐな刀身 1 本と、切っ先の先の衝撃の線（打つ力）。戦目の交わる 2 本とは本数で分ける
    pow: `<path d="M6.8 15 17 4.8l2.6-.8-.8 2.6L9 16.8z" ${F}/><path d="M4.6 14.2l5.2 5.2"/><path d="M3.4 20.6l3.1-3.1"/><path d="M20.6 9.2l2 .6M14.8 3.4l-.6-2M21.6 2.4 20 4"/>`,
    // 体力：ハート（線の語彙に合わせ、少し角を立てる）
    life: `<path d="M12 20 4.6 12.6C2.8 10.8 3 7.7 5.1 6.3c2-1.3 4.5-.8 5.8 1.1L12 8.7l1.1-1.3c1.3-1.9 3.8-2.4 5.8-1.1 2.1 1.4 2.3 4.5.5 6.3z" ${SOFT}/>`,
    // 崩されにくさ：起き上がり小法師（底が重く丸い姿。底の重みを塗る）
    guard: `<circle cx="12" cy="5.8" r="2.7"/><path d="M8.6 9.4C6.2 10.8 4.8 13.2 4.8 15.4c0 3 3.2 5.2 7.2 5.2s7.2-2.2 7.2-5.2c0-2.2-1.4-4.6-3.8-6"/><path d="M4.9 15h14.2c-.3 3.3-3.4 5.6-7.1 5.6S5.2 18.3 4.9 15z" ${F}/><path d="M2.6 19.2c.4 1 .9 1.8 1.6 2.4M21.4 19.2c-.4 1-.9 1.8-1.6 2.4"/>`,
    // 研ぎ：砥石と、その上を引く刃
    togi: `<rect x="3.4" y="14.2" width="17.2" height="5.6" rx="1.4" ${SOFT}/><path d="M6 11.6 18.6 6.2"/><path d="M9.2 4.4l.8 1.8M13.4 3.4v1.9" />`,
    // 選び札（国宝・神器の確定）：上の尖った木札と、確かな一つ（菱）。色は段の色
    card: `<path d="M12 2.8 18 6.6v13.6H6V6.6z" ${SOFT}/><circle cx="12" cy="7.2" r="1.2" ${F}/><path d="M12 11.4l2.6 3-2.6 3-2.6-3z" ${F}/>`,
    // 復活の札（docs/134・docs/01 2026-12-11）：縦長のお札に、消えずに残る炎。負けたその戦いから再開する
    cont: `<path d="M7.4 4.2h9.2v16.4H7.4z" ${SOFT}/><path d="M10.2 4.2 12 2.4l1.8 1.8"/><path d="M12 7.4c.6 1.9 2.7 3.2 2.7 5.7a2.7 2.7 0 0 1-5.4 0c0-1.3.6-2.1 1.3-2.7.1 1 .5 1.5 1.1 1.8-.3-1.6-.2-3.3.3-4.8z" ${F}/><path d="M9.8 17.6h4.4"/>`,
    // 戦目：交わる二本の刀（一つの戦い）
    fight: `<path d="M4.4 4.4 16.6 16.6M19.6 4.4 7.4 16.6"/><path d="M14.6 18.6l4-4M5.4 14.6l4 4"/><circle cx="12" cy="12" r="1.6" ${F}/>`,
  };
  const NAME = { tama: '玉鋼', grow: '経験値・Lv', pow: '威力', life: '体力', guard: '崩されにくさ', togi: '研ぎ', card: '確定券', cont: '復活の札', fight: '戦目' };
  // 置く側の既定の色（CSS の color で上書きしてよい）。玉鋼は金、刀の物（威力・研ぎ・札）は段の色を置く側で、ほかは淡い白
  const TONE = { tama: 'var(--gold,#f0c870)', grow: 'var(--t1,#f4eee2)', pow: 'var(--t1,#f4eee2)', life: 'var(--t1,#f4eee2)', guard: 'var(--t1,#f4eee2)', togi: 'var(--t1,#f4eee2)', card: '#ff3d4e', cont: '#ffb070', fight: 'var(--t1,#f4eee2)' };
  const svg = (k) => (BODY[k] ? wrap(BODY[k]) : '');
  const ON = typeof location === 'undefined' || new URLSearchParams(location.search).get('ui4') !== '0';   // ?ui4=0 で前の見た目（印を置かない）
  // 数の前に置く形：<span class="ki ki-名">印</span>。名を添える時（初めて出る所）は lab を渡す
  const tag = (k, lab, cls) => (ON && BODY[k] ? `<span class="ki ki-${k}${cls ? ' ' + cls : ''}" role="img" aria-label="${NAME[k]}">${svg(k)}${lab ? `<span class="kl">${lab}</span>` : ''}</span>` : '');
  if (ON && typeof document !== 'undefined') document.documentElement.classList.add('u4');
  try { if (new URLSearchParams(location.search).get('a11y') === '0') document.documentElement.classList.add('a11y0'); } catch (e) { /* 無くても進む */ }   // A6 アクセシビリティ（docs/132 §30、css/vis.css の末尾）を ?a11y=0 で外す   // 見た目の直し（docs/136）を ?ui4=0 で外せるように
  R.icons = { svg, tag, on: ON, names: Object.keys(BODY), NAME, TONE, W };
})();
