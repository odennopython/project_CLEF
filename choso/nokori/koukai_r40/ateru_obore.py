import sys
p=sys.argv[1]+'/js/game.js';a=open(p).read()
def r(x,y):
    global a
    assert a.count(x)==1,(a.count(x),x[:50]); a=a.replace(x,y)
r("function die() { if (P.dead) return; P.dead = 1;","function die() { if (P.dead) return; P.obore = P.swim && S.tide && !OW?.lock ? 1 : 0; P.dead = 1;")
r("async function respawn() { mount?.dismiss(1); P.rdr = 0; const b =","async function respawn() { mount?.dismiss(1); P.rdr = 0; const ob = P.obore; P.obore = 0; if (ob && S.tide) { S.tide = 0; W.tide = W.tideTo = LOW; save(); } /* 満ち潮で溺れたら、起きる前に潮を退かせる：満ちたままだと、光に従うたびに同じ深みで溺れ続ける */ const b =")
r("P.nk = 0; P.okT = T + 1.3; $('tip').className = ''; tipT = 0; busy = false;","P.nk = 0; P.okT = T + 1.3; $('tip').className = ''; tipT = 0; busy = false; if (ob) tip('気を失う間に、潮が退いた', 6);")
open(p,'w').write(a)
