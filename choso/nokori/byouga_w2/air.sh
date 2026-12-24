cd /tmp/claude-0/s/678062605581/scratchpad/w2; cp stage/engine.js eng_air.js
for v in A B A B; do cp eng_air.js stage/engine.js; [ $v = B ] && python3 - <<'P'
p='stage/engine.js';s=open(p).read()
for a,b in (("float cloudSun(vec3 w){ return 1.-.90*cloudAt(w.xz+SUN.xz/SUN.y*(420.-w.y)); }","float cloudSun(vec3 w){ return 1.; }"),("float n1=vn((cameraPosition.xz+r.xz*.55)*.0046+uAir.xy*2.2);","float n1=.5;")):
    assert s.count(a)==1; s=s.replace(a,b)
open(p,'w').write(s)
P
PX=v$v bash bench.sh | cut -c1-60; done; cp eng_air.js stage/engine.js
