# 四ツ銘と防具（docs/67）
import sys,shutil
D=sys.argv[1]; K='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
for f in ('yotsume.js','mei.js','yoroi.js','gaitou.js','kyouteki.js','shizuku.js','renshu.js'): shutil.copy(K+f,D+'/'+f)
R('lords.js',[("import { renshu } from './renshu.js';","import { renshu } from './renshu.js';\nimport { yotsume } from './yotsume.js';"),("  renshu({ E, lord, ctxA }); // 連ねの強敵","  renshu({ E, lord, ctxA }); // 連ねの強敵\n  yotsume({ E, lord, ctxA }); // 四ツ銘")])
R('game.js',[("const g = window.__g = { ","const g = window.__g = { GD9: () => GD?.next(P.pos), st9: { Body, kiseru: kiseru9, nugu: nugu9, GAITOU: GAITOU9, STF: STF9, pose: pose9, ZERO: ZERO9 }, "),("import { narabe4 } from './obiki.js';","import { narabe4 } from './obiki.js';\nimport { narabe5 } from './yotsume.js';\nimport { yaiba } from './mei.js';\nimport { kiseru as kiseru9, nugu as nugu9 } from './yoroi.js';\nimport { GAITOU as GAITOU9 } from './gaitou.js';\nimport { STF as STF9 } from './moves_foes.js';\nimport { pose as pose9, ZERO as ZERO9 } from './char.js';"),("narabe4(W); }","narabe4(W); narabe5(W); }"),
("KT = new Kyouteki({ yobi:","KT = new Kyouteki({ get AS() { return EXT.arms?.S; }, keep: () => EXT.arms?.keepS?.(), yobi:"),
("f.bid === 'boss_ro1' ? 4 : /^boss_ro/","/^boss_(ro1|ya\\d)$/.test(f.bid) ? 4 : /^boss_ro/"),
("KT?.tick(dt, T); FX.step(dt);","KT?.tick(dt, T); if (EXT.arms) yaiba(ctx, EXT.arms.S.mei?.on, EXT.arms.S, dt); FX.step(dt);")])
R('arms.js',[("import { GAITOU } from './gaitou.js';","import { GAITOU } from './gaitou.js';\nimport { ataru } from './mei.js';"),
("uCut: { value: 0 }, uC:","uCut: { value: 0 }, uMei: { value: new THREE.Vector4(0, 0, 0, 0) }, uC:"),
("uniform float uAge,uT,uHeat,uFade,uCut; uniform vec4 uVar;","uniform float uAge,uT,uHeat,uFade,uCut; uniform vec4 uVar,uMei;"),
("       col*=mix(1.,.55,smoothstep(.15,.8,cav)*(1.-ed));","       if(uMei.w>.01){ /* 宿った銘：縁と、刃を昇る筋 */ float bl=smoothstep(.10,.26,vOP.y)*(id<3||id==8||id==15?1.:.30), n3=vn(vec2(vOP.y*11.-uT*2.1,(vOP.x+vOP.z)*46.)), n4=vn(vec2(vOP.y*31.-uT*4.3,(vOP.x-vOP.z)*90.+5.)); aG+=uMei.rgb*uMei.w*bl*(ed*ed*.55+smoothstep(.52,.86,n3*.7+n4*.3)*1.5+.05); }\n       col*=mix(1.,.55,smoothstep(.15,.8,cav)*(1.-ed));"),
("  if (stat('ember')) status(f, 'ember', stat('ember'));","  if (S.mei?.on && !inFx) m *= ataru(S.mei.on, f, dm * m, hv, st, { status, hit: (g, d) => { base = d; hit(g, 1, .4, { hv: 0 }); }, heal, near, later: after, nure: g => (g.arms?.soak ?? 0) > 10 || wetFoe(g) }, C);\n  if (stat('ember')) status(f, 'ember', stat('ember'));")])
R('char.js',[("s.uniforms.uGai = me9 ? uGai : { value: name === 'player' ? new THREE.Vector3(.16, .55, .80) : new THREE.Vector3(1, 1, 1) };","s.uniforms.uGai = me9 ? uGai : this.gai;"),("this.wet = { value: -1 };","this.wet = { value: -1 }; this.gai = { value: name === 'player' ? new THREE.Vector3(.16, .55, .80) : new THREE.Vector3(1, 1, 1) };")])
R('map.js',[("k === 'nagi' ? 19 : 18;","k === 'nagi' ? 19 : k === 'ya' ? 20 : 18;")])
R('yorimichi.js',[("i !== 'hyouchaku_g' && nai(i)","i !== 'hyouchaku_g' && !GAITOU[i].yo && nai(i)")])
R('gear.js',[(".gb{grid-column:1/3;",".gl button .yi{width:118px!important;height:78px!important;left:15px!important;top:-4px!important}.yz{display:block;width:min(100%,250px);height:150px;object-fit:contain;object-position:0 50%;margin-top:2px}.mei h4{margin-top:8px}.ml{display:flex;flex-wrap:wrap;gap:0 6px}.ml button{min-height:44px;min-width:54px;padding:0 10px!important;font-size:17px;letter-spacing:.08em;color:var(--usushio)}.ml button.on{color:var(--c,var(--shio));text-shadow:0 0 12px var(--c,#0000)}#gear .ml button.on:before{left:50%;bottom:2px;margin-left:-4px;transform:rotate(45deg);background:var(--c,var(--akari))}.gb{grid-column:1/3;"),("import { GAITOU, MOTO, uGai } from './gaitou.js';","import { GAITOU, MOTO, uGai } from './gaitou.js';\nimport { kiseru, nugu } from './yoroi.js';\nimport { MEI, JUN, KETSU } from './mei.js';"),
("p?.cape?.m?.material?.color?.setRGB?.(...c); }","p?.cape?.m?.material?.color?.setRGB?.(...c); const y = GAITOU[S.yo]?.yo ?? null; if (p?.body && (p.body.yoId ?? null) !== y) y ? kiseru(p.body, y) : nugu(p.body); }"),
("name: g.name, sub: '外套'","name: g.name, sub: g.yo ? '防具' : '外套'"),("T('y', '外套')","T('y', '防具')"),
("el('small', '', h, '外套'); el('h4', '', Y, '効果');","el('small', '', h, g.yo ? '具足' : '外套'); if (g.yo) { const q = C.P?.body; if (q) { const m = el('img', 'yz', X); m.src = `assets/yoroi/i/${g.yo}.webp`; } } el('h4', '', Y, '効果');"),
("if (Y9) { const c = new THREE9.Color","if (Y9 && x.yo) { b.innerHTML = ''; const m = el('img', 'yi', b); m.loading = 'lazy'; m.src = `assets/yoroi/i/${x.yo}.webp`; } else if (Y9) { const c = new THREE9.Color"),
("  const B = el('div', 'gb', R), a = el('button', '', B, i === S.hand ? '装備中' : '装備'); a.disabled = i === S.hand;","  const M = S.mei; if (M?.own.length) { const p = el('div', 'mei', Y); el('h4', '', p, '銘　どの武器にも宿る'); const L = el('div', 'ml', p); for (const q of ['', ...JUN, 'yon']) { if (q && !M.own.includes(q)) continue; const b = el('button', (M.on || '') === q ? 'on' : '', L, q ? MEI[q].n : 'なし'); if (q) b.style.setProperty('--c', `rgb(${KETSU[q].map(v => Math.min(255, Math.round(90 + v * 110))).join()})`); b.onclick = () => { M.on = q; A.keepS(); C.A.clang?.(.3); draw(1); }; } if (M.on) row(p, MEI[M.on].t); }\n  const B = el('div', 'gb', R), a = el('button', '', B, i === S.hand ? '装備中' : '装備'); a.disabled = i === S.hand;")])
R('foes.js',[("  C = ctx; if (!blocks) return;","  C = ctx; ctx.shot9 ??= addProjectile; if (!blocks) return;"),("import { ","import { inazuma } from './mei.js';\nimport { ",open(D+'/foes.js',encoding='utf8').read().count("import { "))] if 0 else [("o.kind === 'oto' ? [.95, 1.0, .92] : [.62, .74, .76])) } }, 0));","o.kind === 'oto' ? [.95, 1.0, .92] : o.kind === 'rai' ? [1.3, 1.6, 3.0] : [.62, .74, .76])) } }, 0));"),
("sty: { value: o.kind === 'light' ? 3 :","sty: { value: o.kind === 'light' || o.kind === 'rai' ? 3 :"),
("o.kind === 'fire' ? [3, .8, .15, .8] : [.6, .68, .7, .5], .05, .6, -3);","o.kind === 'fire' ? [3, .8, .15, .8] : o.kind === 'rai' ? [3, 3.6, 6, .9] : [.6, .68, .7, .5], .05, .6, -3);"),
("    if (t0 < o.tell && o.t >= o.tell) { if (o.k === 'zone'","    if (t0 < o.tell && o.t >= o.tell && o.kara) return o.t < o.tell + .3; if (t0 < o.tell && o.t >= o.tell && o.kind === 'rai') { inazuma(C, o.p, 16, .9); C.A.play?.('amb/boom', { p: o.p, dB: 4, r: 1.5, max: 80 }); } if (t0 < o.tell && o.t >= o.tell) { if (o.k === 'zone' && o.kind !== 'rai'"),
("!/^(fire|oto|rock|light)$/","!/^(fire|oto|rock|light|rai)$/"),
("blocks.setMatrixAt(n++,","blocks.setColorAt(n, o.kind === 'kori' ? KORI9 : SHIRO9); blocks.setMatrixAt(n++,"),
("if (n) blocks.instanceMatrix.needsUpdate = true; }","if (n) { blocks.instanceMatrix.needsUpdate = true; blocks.instanceColor.needsUpdate = true; } }"),
("const _m = new THREE.Matrix4(),","const KORI9 = new THREE.Color(.50, .72, .95), SHIRO9 = new THREE.Color(1, 1, 1), _m = new THREE.Matrix4(),"),
("blocks.count = 0; blocks.frustumCulled = false;","blocks.setColorAt(0, new THREE.Color(1, 1, 1)); blocks.count = 0; blocks.frustumCulled = false;")])
p=D+'/foes.js'; s=open(p,encoding='utf8').read(); i=s.index('import '); s=s[:i]+"import { inazuma } from './mei.js';\n"+s[i:]; open(p,'w',encoding='utf8').write(s)
