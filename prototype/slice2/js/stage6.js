// stage6.js：ステージ 6「影追いの石段」（docs/137 §3）。山の手の尾根から石段・擁壁・水路を下って旧町へ。夕の入り、後ろから山の影が下りてくる。
//   まだ作り途中：世界の口（stage_x.js）だけ。stages.js に DEFS[6] が無い間は world.js から呼ばれない。
export const STAGE6X = {
  replaceCity: true,
  build(ctx) { return { stat: { tris: 0 }, attach() {} }; },
};
