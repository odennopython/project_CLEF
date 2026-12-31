// GPU の絵の内訳（大きさと形式ごと）。引数 x z（HEN に te/kioku_hen.js を渡す）
async ([x, z]) => { await TE.go(+x, +z); for (let i = 0; i < 200; i++) { TE.g.step(1 / 60); if (i % 10 === 0) TE.g.R.render(TE.P.pos, 1 / 60); await TE.nap(10); } return JSON.stringify(GPU9()) + '\n' + GPU9L(); }
