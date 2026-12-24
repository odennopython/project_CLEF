import subprocess
def ck(p,s):
    r=subprocess.run(['node','--check','--input-type=module'],input=s,text=True,capture_output=True); assert r.returncode==0,r.stderr[-600:]; open(p,'w').write(s)
def ed(p,L):
    s=open(p).read()
    for a,b in L:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    ck(p,s)
s=open('game/js/kara.js').read(); i=s.index("/** 殻のある間の受け方"); j=s.index("export const CRUST")
s=s[:i]+"""/** 殻のある間の受け方：攻めている最中は塩の殻が刃を弾く（四割）。技を出し切って気を取られた隙（gap）と、膝を崩した時は深く入る。押し合いでは終わらず、隙を覚えるほど短くなる
 *  弾く：硬い音・火花・塩の欠片。血は出ず、剣が跳ね返って次の手が遅れる ／ 深い：鈍い音・多い血・体が大きくよろめく */
export const crust = (f, r, ctx, gap) => {
  if (!r || f.dead) return r; const P = ctx.P, crit = P.cn === 'crit', deep = gap || f.open || f.c?.open, at = r.at ?? f.body.wp('chest', v()); if (deep && !crit) { f.lur8 = ctx.T; const d = v().set(f.pos.x - P.pos.x, .2, f.pos.z - P.pos.z).normalize(); ctx.ichor?.(at, d, 22); ctx.A.play?.('v_soldier/hurt', { p: f.body.wp('head', v()), dB: 1, r: (f.vo ?? 1) * .9 }); }
  if (f.bare) return r; const k = crit ? CRUST.crit : deep ? CRUST.gap : CRUST.hard; if (deep || crit) return { ...r, dm: r.dm * k };
  ctx.spark?.(at, 16); ctx.A.play?.('impact/metal_hammer', { p: at.clone(), dB: 3, r: 1.45 }); ctx.A.play?.('world/salt_spike', { p: at.clone(), dB: -5, r: 1.35 }); for (let i = 0; i < 12; i++) ctx.FX.add(at, { x: (Math.random() - .5) * 3, y: Math.random() * 2.2, z: (Math.random() - .5) * 3 }, [.74, .72, .66, .9], .010 + Math.random() * .018, .6, -7); if (P.c?.hit && !P.c.heavy) f.rec8 = 1; return { ...r, dm: r.dm * k, ps: 0, blocked: 1 };
};
/** 毎コマ：弾かれた剣を跳ね返す（刃の判定が終わった次のコマに） */
export const recoil = (f, ctx) => { if (!f.rec8) return; f.rec8 = 0; const P = ctx.P; if (P.c?.hit && !P.dead) P.play('wall'); };
/** 深く入った時の、体のよろめき（技の動きに重ねる） */
export const stagger = (f, ctx) => { const l0 = f.layer; f.layer = p => { l0?.(p); const u = (ctx.T - (f.lur8 ?? -9)) / .42; if (u >= 0 && u < 1) { const k = Math.sin(Math.pow(u, .55) * Math.PI); p[5] += .34 * k; p[1] -= .05 * k; p[4] += .30 * k; p[26] += .30 * k; } }; };
"""+s[j:]
ck('game/js/kara.js',s)
imp="import { crust, landed } from './kara.js';"; new="import { crust, landed, recoil, stagger } from './kara.js';"; ds="const ds = f.dispose;"
ed('game/js/chichi.js',[(imp,new),(ds,"stagger(f, ctx); "+ds),
("f.hush = 0; landed(f, P, /^cj_ear/);","f.hush = 0; recoil(f, ctx); if (f.ear1) landed(f, P, /^cj_ear/); if (/^cj_ear/.test(f.cn)) f.ear1 = 1; else if (f.aggro && !f.bare) { f.t08 ??= T; if (!f.ear1 && T - f.t08 > 5 && (!c || !c.drag && f.t > (c.hit?.[1] ?? 9) + .1)) { f.comb = []; f.play('cj_ear'); } } /* 初めの一度は、当てても当てなくても六秒ほどで必ず耳を向ける（法則に気づく機会） */"),
("if (!f.fl.a) { f.fl.a = 1; answer(T);","if (!f.fl.a) { f.fl.a = 1; answer(T, REPLY + .45); play(ctx, 'work/plank_give', v().copy(D.p).setY(D.y + .3), { dB: 5, r: 1.25, ref: 7, max: 32, occ: 0 }); play(ctx, 'world/creak', v().copy(D.p).setY(D.y + .3), { dB: 1, r: 1.5, ref: 7, max: 32, occ: 0, delay: .12 }); /* 戸の内側で、床板が鳴る。父はその音に振り向く */"),
])
ed('game/js/haha.js',[(imp,new),(ds,"stagger(f, ctx); "+ds),("f.hush = 0; landed(f, P, /^hh_ring/);","f.hush = 0; recoil(f, ctx); landed(f, P, /^hh_ring/);")])
ed('game/js/people.js',[(imp,new),(ds,"stagger(f, ctx); "+ds),("f.hush = 0; landed(f, P, /^kn_fit$/);","f.hush = 0; recoil(f, ctx); landed(f, P, /^kn_fit$/);")])
s=open('game/js/moves_life.js').read(); i=s.index("  cj_ear: cj(["); j=s.index("  // 散らされた山を手探りする",i)
s=s[:i]+"""  //  音に打たれて体が起き（0〜.22秒）、槌を下げ、左手を高く上げて耳に当て、戸の側へ大きく傾く。隙は .45秒から
  cj_ear: cj([{ t: .20, yaw: -.10, tw: -.12, ln: -.16, hy: .0, hh: .55, hp: -.32, R: [-.36, -.36, .02], B: [-.1, -.7, .3], L: [.40, .02, .22], e: 'q' }, { t: .34 }, { t: .58, yaw: .16, tw: .24, ln: .34, hy: -.12, hh: .95, hp: .08, R: [-.30, -.42, .06], B: [0, -.8, .4], L: [.20, .24, .10], e: 'io' }, { t: 1.50, ln: .38, hh: 1.0, e: 'io' }, { t: 1.70, L: [.24, .08, .22], hh: .4, ln: .20 }, rest(a, 2.05)], { open: [.45, 1.70], ear: [.50, 1.66] }),
  cj_ear2: cj([{ t: .20, yaw: -.10, tw: -.12, ln: -.16, hy: .0, hh: .55, hp: -.32, R: [-.36, -.36, .02], B: [-.1, -.7, .3], L: [.40, .02, .22], e: 'q' }, { t: .34 }, { t: .58, yaw: .16, tw: .24, ln: .34, hy: -.12, hh: .95, hp: .08, R: [-.30, -.42, .06], B: [0, -.8, .4], L: [.20, .24, .10], e: 'io' }, { t: 1.50, ln: .36, hh: 1.0, e: 'io' }, { t: 2.1, L: [.24, -.40, .10], hp: .30, hh: .5, e: 'io' }, { t: 2.5, L: [.20, -.44, .14] }, { t: 2.95, L: [.18, .22, .12], hp: .04, hh: 1.0, ln: .36, e: 'io' }, { t: 3.40, ln: .37 }, { t: 3.60, L: [.24, .08, .22], hh: .4, ln: .20 }, rest(a, 3.95)], { open: [.45, 3.55], ear: [.50, 3.50] }),
"""+s[j:]
ck('game/js/moves_life.js',s)
