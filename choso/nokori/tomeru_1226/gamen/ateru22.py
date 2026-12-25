# ateru22：会った主（小さな主も）の近くの鐘を、仮の戻り所にする。倒れた時に、起きる所を一言で見せる
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tool')); from atemono import Ate
a=Ate(); r=a.r; G='js/game.js'
r(G,"o = f.arena ?? f.pos, k = f.boss && W.bells","o = f.arena ?? f.home ?? f.pos, k = (f.boss || f.chief) && W.bells")
r(G,"S.kari = [k.id, S.kari?.[1] ?? S.bell, o.x, o.z];","S.kari = [k.id, S.kari?.[1] ?? S.bell, o.x, o.z, f.bid];")
# 小さな主（chief）は startFight を通らない。気づかれて32m以内に居たら、会ったとみなす。戦っている主が居る間は、替えない
r(G,"function modosu() {","""function atta() { if (P.dead || boss) return; let c = null, d = 32; for (const f of foes) if (f.chief && !f.dead && f.aggro) { const e = near(f, P); if (e < 32 && f.bid === S.kari?.[4]) return; if (e < d) { d = e; c = f; } } if (c) saisen(c); }
function modosu() {""")
r(G,"{ sitesTick(); itemsTick();","{ sitesTick(); itemsTick(); atta();")
r(G,"if (!S.slain.includes(f.bid)) S.slain.push(f.bid); save(); chiefBar(null);","if (!S.slain.includes(f.bid)) S.slain.push(f.bid); if (S.kari?.[4] === f.bid) modosu(); save(); chiefBar(null);")
r(G,"big('溺没', '', 'dead'); }","big('溺没', okiba(), 'dead'); }")
r(G,"function die() {","""// 起きる所が、最後に跪いた鐘でない時だけ、倒れた画に一言
const okiba = () => kaeri(S, bell(), mizu8).tsumi ? '積んだ石で起きる' : S.kari ? '近くの鐘で起きる' : '';
function die() {""")
a.owari('ateru22')
