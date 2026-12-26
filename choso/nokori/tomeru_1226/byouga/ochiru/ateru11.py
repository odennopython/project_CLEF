import sys
d=sys.argv[1]
def r(f,L):
    p=d+'/'+f; s=open(p,encoding='utf8').read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
r('world.js',[
 ("      if (c.off || p.y > c.top - (c.rock ? .45 : 0)","      if (c.off || p.y > c.top - (c.rock ? .45 : k ? 0 : .20) /* 足より20cmまでの石や塚は、またぐ。前は10cmでも壁になり、何も無い所で止まるように見えた */"),
 ("    this.tiles = new Tiles(D, this.grid);","    this.tiles = new Tiles(D, this.grid); this.tiles.michi = (x, z) => this.path[Math.round((z + 2560) / 2) * 2561 + Math.round((x + 2560) / 2)] > 25;"),
])
r('engine.js',[
 ("for (const p of rd) p.finally(() => j.w--); Q.push(j); }","for (const p of rd) p.finally(() => j.w--); j.o = o; o.userData.mada = 1; /* まだ映っていない。この間は、この体の攻撃を当てない（game.js の hurtMe） */ Q.push(j); }"),
 ("for (const [m, k] of j.ms) m.layers.mask = k; Q.shift();","for (const [m, k] of j.ms) m.layers.mask = k; j.o.userData.mada = 0; Q.shift();"),
])
r('game.js',[
 ("  if (P.dead || mode !== 'play') return 0; if (P.safe > 0) return 0;","  if (P.dead || mode !== 'play') return 0; if (P.safe > 0) return 0; { const f = foes.find(f => f.pos === from); if (f && (f.body?.root?.userData?.mada || !f.boss && near(f, P) < 4.5 && !mieru(f))) return 0; } /* まだ画に出ていない敵と、壁の向こうの敵の刃は当たらない */"),
])
# 足形をやめる（オーナー、2026-12-26「登ったりする時の足跡みたいなの不自然だからいらない」）
r('kemuri.js',[
 ("  ashiato(p, face, s, soak, sc = 1, beast = 0) {\n","  ashiato() { return; } // 付けない（オーナー、2026-12-26「足跡みたいなの不自然だからいらない」）。戻す時は下の ashiato0 を使う\n  ashiato0(p, face, s, soak, sc = 1, beast = 0) {\n"),
])
r('terrain.js',[("if(fm>.03&&ar<.1){ /* 向きは一帯に一つ","if(false){ /* 地面に描く足跡はやめた（オーナー、2026-12-26）。 向きは一帯に一つ")])
