// 野の褒美：名のある所の箱（番号は並びの順、_u は仕掛けを解いた時）。中身は [種, 番号か数]。その土地の仕事の道具が、その土地の箱に入る
export const HOUBI = {
  yakitou_u: ['w', 'no_hinomi'], ooyane: [['w', 'no_oohari']], ooyane_u: ['stone', 4], ooyane2_u: ['stone', 3], ooyane3_u: ['stone', 3], aizome: [['y', 'no_kasa_y']], hikaeshi: [['w', 'no_tate_do']], konahiki: [['w', 'no_oogama']], hizamichi: [['w', 'no_kagekui']],
  narihora: [['w', 'no_narizuchi']], kuronuno: [['y', 'no_kuro_y']], ishikiri: [['w', 'no_wari']], shimodan_u: ['w', 'no_kazakiri'], nagisa: [['w', 'no_tate_kasa']] };
/** 鎖で地上へ落とした岩の箱（0〜2） */
export const OCHIH = [['w', 'no_makigusari'], ['stone', 5], ['f', 3]];
