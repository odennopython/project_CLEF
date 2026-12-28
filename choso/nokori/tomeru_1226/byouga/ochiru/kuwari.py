# 区間ごとの時間を入れた写しを作る：python3 kuwari.py <js の写し>
import sys,re; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b in L: assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
g=open(D+'/game.js',encoding='utf8').read()
g=("globalThis.AC={};globalThis.TL=0;globalThis.TK=n=>{const t=performance.now();if(n)AC[n]=(AC[n]??0)+t-TL;TL=t;};\n")+g if not g.startswith('#') else g
open(D+'/game.js','w',encoding='utf8').write(g)
R('game.js',[
("function step(dt) {\n  T += dt; const rd = dt;","function step(dt) {\n  TK('外'); T += dt; const rd = dt;"),
("mount.collide(foes); if (han === 1) rc9 = rd; else P.cape.step(Math.max(han ? rd + rc9 : rd, .008), T, GR9); for (const f of foes) {","mount.collide(foes); TK('主人公'); if (han === 1) rc9 = rd; else P.cape.step(Math.max(han ? rd + rc9 : rd, .008), T, GR9); TK('外套'); for (const f of foes) {"),
(" ringStep(dt); }\n  FX.on ||= mode === 'play';"," ringStep(dt); }\n  TK('敵'); FX.on ||= mode === 'play';"),
("FX.step(dt); KZ.step(rd);","FX.step(dt); KZ.step(rd); TK('効果');"),
("camera(Math.max(d9, .004)); W.update(P.pos, R.cam, d9, T); }","camera(Math.max(d9, .004)); TK('視点'); W.update(P.pos, R.cam, d9, T); TK('世界'); }"),
("  if (mode === 'play') YB?.step(rd);","  TK('後始末'); if (mode === 'play') YB?.step(rd);"),
("  if (IN.bh) A.bellHold","  TK('さすらい'); if (IN.bh) A.bellHold"),
("  if (han !== 1) { const rg9","  TK('隙'); if (han !== 1) { const rg9"),
("  if (mode === 'play') { makeOne(); WS?.tick(dt);","  TK('画面の文字'); if (mode === 'play') { makeOne(); WS?.tick(dt);"),
("EXT.update?.(dt, ctx);","TK('導きと札'); EXT.update?.(dt, ctx); TK('仕掛けと獣');"),
("if (A.frame) try","TK('装備'); if (A.frame) try"),
("R.render(P.pos, dt); if (mode === 'play' && raw < 2000)","TK('音ほか'); R.render(P.pos, dt); TK('描く残り'); if (mode === 'play' && raw < 2000)"),
])
R('engine.js',[
("    c.updateMatrixWorld(); this._try('映す物を選ぶ', () => this.view?.(c, dt));","    c.updateMatrixWorld(); TK('描く前'); this._try('映す物を選ぶ', () => this.view?.(c, dt)); TK('選ぶ');"),
("(this.crowd ??= new Crowd(this)).tick(c);","(this.crowd ??= new Crowd(this)).tick(c); TK('群れ');"),
("r.render(this.scene, c); this.chou?.modosu(c);","r.render(this.scene, c); TK('本番の描く命令'); this.chou?.modosu(c);"),
("let aoTex = this.white;","TK('体の動き'); let aoTex = this.white;"),
])
R('world.js',[
("v.copy(p);\n    const T_ = (n, f) => this.R._try ? this.R._try(n, f) : f();","v.copy(p); TK('世:区画');\n    const T_ = (n, f) => { this.R._try ? this.R._try(n, f) : f(); TK('世:' + n); };"),
("    { const w = G.uAir.value; w.x -= dt * .032;","    TK('世:数え'); { const w = G.uAir.value; w.x -= dt * .032;"),
("this.life.tick(p, dt, t); this.litter.tick(p, this.tide, ry); this.flora.tick(p, dt, t);","TK('世:x'); this.life.tick(p, dt, t); TK('世:命'); this.litter.tick(p, this.tide, ry); TK('世:落ち物'); this.flora.tick(p, dt, t); TK('世:草');"),
("    const mk = this.mk = glide(this.mk, 11);","    TK('世:霧'); const mk = this.mk = glide(this.mk, 11);"),
("this._farTick(p, dt, q.distanceTo(p) > 60); this._near16(p); q.copy(p); this.t.select(c, -58); this.occl(p); this._occ2(p); this.cull(c); this.cells.see(this.t.fr, p, dt); this.ones.see(this.t.fr, p, dt); this.mids.see(this.t.fr, p, dt); this.flora.see(this.t.fr, c); this.litter.see(this.t.fr); };","TK('選:x'); this._farTick(p, dt, q.distanceTo(p) > 60); this._near16(p); q.copy(p); TK('選:遠景'); this.t.select(c, -58); TK('選:地面'); this.occl(p); TK('選:隠れ'); this._occ2(p); TK('選:隠れ2'); this.cull(c); TK('選:部品'); this.cells.see(this.t.fr, p, dt); this.ones.see(this.t.fr, p, dt); this.mids.see(this.t.fr, p, dt); TK('選:束'); this.flora.see(this.t.fr, c); TK('選:草'); this.litter.see(this.t.fr); TK('選:落ち物'); };"),
])
R("world.js",[("() => { texPump(); texLater(); matTable(this.idx.materials); }","() => { texPump(); TK('送:絵'); texLater(); TK('送:後'); matTable(this.idx.materials); TK('送:表'); }")])
R('crowd.js',[("S.updateMatrix(); S.matrixWorld","TK('群:x'); S.updateMatrix(); S.matrixWorld"),("c.updateMatrixWorld(); this.fr","c.updateMatrixWorld(); TK('群:行列'); this.fr")])
R('game.js',[("nk9===0" ,"")]) if 0 else None
