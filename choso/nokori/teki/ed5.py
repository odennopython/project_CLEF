def load(q):
    global p,s; p=q; s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(p,s.count(a),a[:90]); s=s.replace(a,b)
def save(): open(p,'w').write(s)
load('game/js/jobs.js')
R("const J = f.J = { ...j, K: Kd, eye: j.eye,","const J = f.J = { ...j, K: Kd,")
R("  const DOORS = doors(E.FOES),","""  // ---- 斧・槍・大男の溺れ兵：仕事を書いていない者にも、役目の言葉から仕事を選ぶ（立って待つ者を無くす） ----
  const GUESS = [['sleep', /眠|寝|伏せ|うずくま|倒れ/], ['sit', /座|しゃが|火|鍋|温|膝|酒|飯/], ['dig', /掘|埋|耕|灰の中/], ['chop', /割|切|彫|打|砕|削|叩|研|磨|斧を|石を|像を|大工|木工|鍛/], ['loot', /探|拾|漁|集|数|剥|洗|拭|量|籠|荷|並べ|練|餌|名を/]];
  const guess = d => { const s = d.site ?? { x: 0, z: 0 }, at = [d.x - s.x, d.z - s.z, d.a ?? 0], r = d.role ?? ''; if (d.job) return d.job; if (d.path?.length > 1) return { k: 'march', path: d.path }; const g = GUESS.find(([, q]) => q.test(r)); const k = g?.[0] ?? 'watch'; return { k, at, ...(k === 'chop' && /木|幹|板|舟|船|大工/.test(r) ? { mat: 'wood' } : k === 'chop' && /氷/.test(r) ? { mat: 'ice' } : {}) }; };
  for (const k of ['axe', 'spear', 'elite']) FOES[k] = { ready: () => FOES.resident.ready(), load: () => FOES.resident.load(), state: 'candidate', ai: (...a) => FOES.resident.ai(...a), make(ctx, d) {
    const j = guess(d), big = k === 'elite', f = FOES.resident.make(ctx, { ...d, big, job: j, prop: d.prop ?? (j.k === 'dig' ? 'spade' : j.prop ?? (k === 'spear' ? 'pike' : 'axe')) }), lv = f.max / 72; f.vo = big ? .8 : f.vo; f.hp = f.max = Math.round((big ? 190 : k === 'spear' ? 64 : 72) * lv); f.pz = f.poise = big ? 70 : 26; f.echo = Math.round(f.echo / 38 * (big ? 160 : 38)); if (big) { f.dmg *= 1.35; f.mass = 2.2; } return f; } };
  const DOORS = doors(E.FOES),""")
R("mesh: d.mesh ?? 'soldier', sc: 1, r: .36, h: 1.75,","mesh: d.mesh ?? 'soldier', sc: d.big ? 1.2 : 1, r: .36, h: 1.75,")
save()
