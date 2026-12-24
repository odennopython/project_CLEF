cd /tmp/claude-0/s/678062605581/scratchpad/w2
G="const a=async(x,z,y,pp)=>{g.tideNow(0);await g.at(x,z,y,50,pp);g.P.hp=1e6;for(let i=0;i<3;i++)g.R.render(g.P.pos,.5);return 1};"
LIVE=1 EXT=1 node shot.cjs 960 443 q1 "$G for(const c of g.W.cells.list){c.S0=c.S;c.S=[]}return a(-1154,1994,2.9,.2)" q2 "$G return a(-1136,2064,2.2,.2)" r1 "$G for(const c of g.W.cells.list){c.S=c.S0;c.dirty=1}await a(-1146,2160,1,.2);return a(-1154,1994,2.9,.2)" r2 "$G return a(-1136,2064,2.2,.2)" 2>&1 | grep -a "^[qr][0-9]\|rror" | cut -c1-200
