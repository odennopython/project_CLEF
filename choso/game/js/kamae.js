// 構え（docs/38 決め1）：五段ごとに一つ選ぶ。強さでなく、勝ち方が変わる。必ず欠点が付き、鐘でただで選び直せる。
// 数と言葉はここだけに置く。画は mado.js の erabu（docs/37 §9-1）、保存は game.js。S.kamae = [一つ目の枠, 二つ目の枠]
export const KAMAE = {
  uke: { na: '受け', kiki: '弾いた後、重い一撃を出せる間が長い（1.4秒 → 2.4秒）', kake: '転がるたびに、息を1.3倍使う', aite: '兵・騎士・僧に。獣の技は、弾けない' },
  nagare: { na: '流れ', kiki: '転がった直後の一撃が、締めの一撃になる', kake: '受けも弾きもできず、代わりに跳び退く', aite: '巨人と大きな主に。受けられない大技が多い' },
  tame: { na: '溜め', kiki: '溜めの間、打たれても崩れない（倒される大技は別）', kake: '溜めの一撃に、息を1.5倍使う', aite: '犬の群れと、囲んでくる兵に' },
  toma: { na: '遠間', kiki: '刃の先で当てると、威力が1.25倍', kake: '根もとで当てると、威力が0.8倍', aite: '巨人と大きな獣に。人に詰めると、損をする' },
};
export const KAZU = { haji: 1.4, hajiUke: 2.4, korogari: 1.3, tameIki: 1.5, saki: .72, ne: .45, neM: .5, sakiM: .6, sakiBai: 1.25, neBai: .8, tameMade: 60 };
export const DANKAI = [5, 10];            // 構えの数が増える段（合わせた段）。構えを足したら 15・20 を開ける
const KENKA = [['uke', 'nagare']];        // 一緒に付けられない組（弾けない人に、弾きの得は無い）
export const dan = S => { const l = S.lv ?? {}; return (+l.hp || 0) + (+l.st || 0) + (+l.at || 0); };
export const waku = S => DANKAI.filter(n => dan(S) >= n).length;
/** 次に増える段。もう無ければ 0 */
export const tsugi = S => DANKAI.find(n => dan(S) < n) ?? 0;
const kenka = (a, b) => KENKA.some(q => q.includes(a) && q.includes(b) && a !== b);
/** いま付けている構え。並びは枠の順で、無い枠は ''（壊れた保存・段の足りない分・重なり・合わない組は、無い物として読む） */
export const ima = S => { const r = []; for (let i = 0; i < waku(S); i++) { const id = Array.isArray(S.kamae) ? S.kamae[i] : ''; r.push(typeof id === 'string' && Object.hasOwn(KAMAE, id) && !r.includes(id) && !r.some(q => kenka(q, id)) ? id : ''); } return r; };
export const tatsu = (S, id) => S.kamae?.length ? ima(S).includes(id) : false;
/** i 番目の枠に付ける（'' で外す）。付けられなければ false */
export function kimeru(S, i, id) { const L = ima(S); if (!(i in L) || id !== '' && (!Object.hasOwn(KAMAE, id) || L.some((q, k) => k !== i && (q === id || kenka(q, id))))) return false; L[i] = id; S.kamae = L; return true; }
const KAZE = ['一つ目', '二つ目', '三つ目', '四つ目'];
/** 鐘の板の下に並べる札 [字, 枠の番号]。枠が二つあれば二つ */
export const fuda = S => waku(S) < 2 ? [['構え', 0]] : ima(S).map((_, i) => ['構え' + '一二三四'[i], i]);
/** 一つを選ぶ板（mado.js の erabu）へ渡す中身。kime と back は呼ぶ側が足す */
export const ban = (S, i) => { const L = ima(S), aru = waku(S) > i, items = Object.entries(KAMAE).map(([id, k]) => { const o = L.findIndex((q, n) => n !== i && q === id), x = L.some((q, n) => n !== i && q && kenka(q, id)); return { id, t: k.na, kiki: k.kiki, kake: k.kake, sub: k.aite, off: !aru ? `合わせて${DANKAI[i]}段から` : o >= 0 ? KAZE[o] : x ? '合わない' : undefined }; }); if (aru) items.push({ id: '', t: '付けない', kiki: '元のまま' }); return { name: waku(S) > 1 ? `構え・${KAZE[i]}` : '構えを選ぶ', note: '鐘で、いつでも選び直せる', mono: '構え', ok: 'この構えにする', now: aru ? L[i] : undefined, items }; };
/** 刃のどこで当てたか（0 手もと〜1 先）と刃の長さ（m）→ 遠間の構えの倍。根もとは長さの四割五分まで。短い武器でも、手もと 50cm までは根もと（でないと、短い斧はいつも先で当たり、欠点が消える）。先は、手もとから 60cm より遠い所だけ */
export const toma = (r, l = 1.1) => { const n = Math.min(.92, Math.max(KAZU.ne, KAZU.neM / l)); return r < n ? KAZU.neBai : r > KAZU.saki && r * l > KAZU.sakiM ? KAZU.sakiBai : 1; };
