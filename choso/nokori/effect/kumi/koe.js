// 敵の声が、振りの種類を教える（監査 A59）。技の名の声が無い時は、alert ではなく、同じ種類の振りの声を選ぶ
//  縦に落とす・横に払う・突く・体ごと掴む・投げる／撃つ・地を打つ・唱える の七つ。声の束ごとに、近い物を当てる
//  同じ技はいつも同じ声。束に近い声が二つ以上ある時は、技の名で決めて散らす
const T = {
  soldier: { v: ['s_chop'], h: ['s_wide'], t: ['s_thrust'], b: ['tsukami', 's_thrust'], shoot: ['nage', 's_thrust'], boom: ['ji', 's_chop'], cast: ['ji', 's_wide'] },
  knight: { v: ['k_over'], h: ['k_slash', 'k_follow'], t: ['k_thrust'], b: ['k_bash'], shoot: ['k_thrust'], boom: ['k_over'], cast: ['k_bash'] },
  archer: { v: ['a_stab'], h: ['a_fan'], t: ['a_stab'], b: ['a_stab'], shoot: ['a_shot'], boom: ['a_fan'], cast: ['a_fan'] },
  diver: { v: ['d_rise'], h: ['d_rake'], t: ['d_lunge'], b: ['tsukami', 'd_lunge'], shoot: ['nage', 'd_rise'], boom: ['d_rise'], cast: ['d_rise'] },
  giant: { v: ['g_slam'], h: ['g_sweep', 'g_back'], t: ['tsuki', 'g_throw'], b: ['tsukami', 'g_back'], shoot: ['g_throw'], boom: ['g_stomp', 'g_slam'], cast: ['g_throw'] },
  monk: { v: ['m_staff'], h: ['m_wave'], t: ['m_staff'], b: ['tsukami', 'm_wave'], shoot: ['m_wave'], boom: ['m_ring'], cast: ['m_pool', 'm_ring'] },
  hound: { v: ['tate', 'snap'], h: ['snap'], t: ['bite'], b: ['bite'], shoot: ['howl'], boom: ['bite'], cast: ['howl'] },
  salt: { v: ['bs_slam', 'bs_leap'], h: ['bs_sweep', 'bs_back', 'bs_twin'], t: ['bs_thrust'], b: ['bs_judge'], shoot: ['bs_spikes'], boom: ['bs_stomp', 'bs_slam'], cast: ['bs_tide', 'bs_spikes', 'bs_beam'] },
  oldrek: { v: ['b_slam', 'b_leap'], h: ['b_sweep', 'b_back'], t: ['b_thrust'], b: ['b_back'], shoot: ['b_wave'], boom: ['b_slam', 'b_leap'], cast: ['b_wave'] }
};
// 体の作りごとの組（kara・mushi・hebi・tori・ushi・numa・ki・iwa）は、六つの形の名が同じ：縦＝上がる／横＝長く下がる／突き＝短く二つ／掴み＝吸う息／投げ＝高く刻む／地＝低く震える
const KYOTSU = { v: ['tate'], h: ['yoko'], t: ['tsuki'], b: ['tsukami'], shoot: ['nage'], boom: ['ji'], cast: ['ji'] };
// 足した声が先頭にある時は、散らさずそれを使う（形と意味を一つに結ぶ）
const TASU = /tell_(tate|yoko|tsuki|tsukami|nage|ji)$/;
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
// 向きの印（dir）が無い技は、名と動きから読む。生き物の技は、名が仕草を表している
const NAME = [[/slam|over|chop|drop|smash|stomp|crush|dive|fall|peck|rise|hammer|axe$|knock|pound|bury|leap|pounce/i, 'v'], [/sweep|wide|slash|swing|shear|rake|whip|tail|twin|wild|spin|slap|flick|axe2|scythe|cut|roll|back|lash|^arm/i, 'h'], [/thrust|stab|snip|jab|poke|pike|spear|lunge|rush|charge|bite|snap|gore|ram|horn|dash|spike|lance|pierce|tongue|kick|butt|fist/i, 't'], [/grab|cling|hug|wrap|swallow|gulp|choke|strangle|clasp|push|drag|coil|embrace|snatch|hook|reel|clamp|gnash/i, 'b']];
export function kind(c, cn = '') {
  if (c.shoot || c.throw || c.stone || c.spit) return 'shoot'; if (c.dir) return c.dir; if (c.hit || c.touch) { for (const [r, k] of NAME) if (r.test(cn)) return k; const mv = c.mv; if (mv && Math.abs(mv[2]) > 2.4) return 't'; return c.seg && /L|R/.test(c.seg) ? 'h' : 'v'; } if (c.boom) return 'boom'; return 'cast';
}
/** 鳴らす声の名。has＝その名の素材があるか */
export function tell(k, c, cn, has) {
  const V = 'v_' + k, n = `${V}/tell_${c.act ?? cn}`; if (has(n)) return n; const L = (T[k] ?? KYOTSU)[kind(c, cn)]?.map(q => `${V}/tell_${q}`).filter(has); if (L?.length && TASU.test(L[0])) return L[0]; return L?.length ? L[hash(String(cn)) % L.length] : V + '/alert';
}
/** 二段目の声：向きが違えば、違う声 */
export const tell2 = (k, c, cn, has) => c.dir2 && c.dir2 !== c.dir ? tell(k, { ...c, act: undefined, dir: c.dir2 }, cn + '2', has) : tell(k, c, cn, has);
// 風切りの音は、体の名ではなく、いま手にしている道具で決める
const TOOL = { axe: 'axe', spear: 'spear', pike: 'spear', hammer: 'hammer', mallet: 'hammer', spade: 'spear', gutknife: 'dagger', saw: 'straight', lantern: 'whip', bucket: 'hammer', '': 'dagger' };
export const swingOf = (f, W) => (f.kind === 'elite' || f.def?.own === 'elite' || f.def?.k === 'elite' ? 'great' : f.tool !== undefined ? TOOL[f.tool] : null) ?? W[f.kind] ?? (f.boss ? 'anchor' : 'axe');
