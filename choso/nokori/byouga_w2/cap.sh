cd /tmp/claude-0/s/678062605581/scratchpad/w2
G="const a=async(x,z,y,pp)=>{g.tideNow(0);await g.at(x,z,y,50,pp);g.P.hp=1e6;for(let i=0;i<60;i++){g.W.update(g.P.pos,g.R.cam,.02,g.R.time.value+i);await new Promise(r=>setTimeout(r,60))}for(let i=0;i<3;i++)g.R.render(g.P.pos,.5);return {L:g.W.stats().layers,m:g.W.memory()}};"
LIVE=1 EXT=1 node shot.cjs 960 443 ${PX}2 "$G return a(-1154.5,1984.2,1.75,.02)" ${PX}6 "$G return a(-1154,1996.1,1.62,.02)" 2>&1 | grep -a "^${PX}\|rror" | cut -c1-900
