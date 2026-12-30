// 型を替えた入れ物の見張り（検査の時だけ、頁の中で掛ける。本番の js には入れない）：Mabara を添え字で読んだら、小物の束（Tane）に無い欄を読んだら、読んだ所つきで MIHARI9 に残し、console.error で知らせる
//  使う側：await p.evaluate(fs.readFileSync(__dirname + '/miharu.js', 'utf8'))。最後に MIHARI9 が空でなければ不合格（shiki_ok.cjs・araku.cjs）
(() => {
  const g = window.__g, W = g.W, L = window.MIHARI9 = []; const kakeru = (C, na, ng) => { if (!C || C.prototype.miharu9) return; C.prototype.miharu9 = 1; const moto = Object.getPrototypeOf(C.prototype); Object.setPrototypeOf(C.prototype, new Proxy(moto ?? {}, { get(t, k, r) { if (typeof k === 'string' && ng.test(k)) { const s = na + '[' + k + '] ' + (new Error().stack.split('\n').find((q, i) => i > 1 && !/miharu|<anonymous>:\d+:\d+\)?$/.test(q)) ?? '').trim().slice(0, 160), key = s.replace(/\[[^\]]*\]/, ''); if (!L.some(q => q.key === key)) { L.push({ key, s }); console.error('古い読み方 ' + s); } } return Reflect.get(t, k, r); } })); };
  // w：升（props.js）と束を見分ける。h5・sc・occ：見える物を選ぶ側が後から付ける
  kakeru(W.path?.constructor, 'Mabara', /^(-?\d+(\.\d+)?|NaN|undefined|Infinity)$/); kakeru(W.tiles?.tiles.find(t => t.B.length)?.B[0].constructor, 'Tane', /^(?!T$|hl$|small$|one$|w$|h5$|sc$|occ$|constructor$|toJSON$|then$|isVector3$|isObject3D$)[a-zA-Z]\w*$|^\d+$/); return L.length;
})()
