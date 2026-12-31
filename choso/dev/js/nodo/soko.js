// 裂け目の底、東西の谷に居る者（docs/104）：海が抜けた底で、残った物を拾って暮らす。書き方は shio/itonami.js の KAKO と同じ。場所は katachi/shio/oki_ba.js で選んだ
import { kumiOku } from '../shio/itonami.js';
const SOKO = [
  ['kugi', 449.4, -778.9, 0, ['axe', -1.2, .5, 'chop', { mat: 'wood' }], ['resident', 1.1, .8, 'loot'], ['resident', .2, -1.4, 'loot']] /* 船の板を割り、釘を拾う */,
  ['iki', 503, -837.5, 0, [/* 仮 ama */ 'netter', -1.4, .3], ['resident', 1.0, -.5, 'sit']] /* 潜る者と、数える者 */,
  ['tsuna', 562, -883.5, 0, ['resident', 0, 0, 'march', { michi: [[-13, 4], [13, -4]], id: 'nodo_tsuna', prop: 'lantern' }], ['spear', 0, 0, 'march', { michi: [[-13, 4], [13, -4]], with: 'nodo_tsuna', back: 2.2 }], ['axe', 0, 0, 'march', { michi: [[-13, 4], [13, -4]], with: 'nodo_tsuna', back: 4.4 }]] /* 灯の後ろを、離れずに歩く三人 */,
  ['kinoko', 612.3, -898.2, 0, ['axe', -1.2, .4, 'sleep'], ['resident', 1.1, -.3, 'sleep']],
  ['ikari', 665.2, -895.1, 0, ['resident', -1.2, .7, 'dig', { prop: 'spade' }], ['resident', 1.2, .5, 'dig', { prop: 'spade' }], ['spear', 0, -1.6, 'watch', { a: -1.6 }]] /* 埋まった錨を掘る */,
  ['kara', 728.5, -895.1, 0, ['axe', -1.0, .6, 'chop'], [/* 仮 ama */ 'netter', 1.6, .2], ['resident', -.1, -1.4, 'loot']] /* 殻を割って、中身を取る */,
  ['ninau', 797, -889, 0, ['resident', 0, 0, 'march', { michi: [[-11, 1], [11, -1]], id: 'nodo_ninau', prop: 'futon' }], ['resident', 0, 0, 'march', { michi: [[-11, 1], [11, -1]], with: 'nodo_ninau', back: 2.4, prop: 'futon' }]],
  ['wa', 858, -886, 0, ['axe', -1.3, .7, 'sit'], ['resident', 1.3, .6, 'sit'], [/* 仮 ama */ 'netter', 0, -1.7]],
  ['tsumu', 1039.4, -892.4, 0, ['resident', -1.0, .3, 'cairn'], ['spear', 1.1, -.4, 'watch', { a: 1.6 }]],
  ['ami', 1115, -952, 0, ['resident', -1.2, .4, 'loot'], [/* 仮 ama */ 'netter', 1.4, .5], ['axe', 0, -1.5, 'sit']],
  ['hashi', 1177, -961.6, 0, ['axe', -1.0, .3, 'chop'], ['resident', 1.0, -.4, 'dig', { prop: 'spade' }]] ];
export const soko = W => kumiOku(W, SOKO, 'n_', 'sake', 3);
