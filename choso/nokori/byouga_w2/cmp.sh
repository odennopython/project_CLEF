# PX=接頭辞 で 6 か所を撮る。環境変数 NOSTAGE=1 なら本番のまま
cd /tmp/claude-0/s/678062605581/scratchpad/w2
G="const a=async(x,z,y,pp,h=0)=>{g.tideNow(h);const t=performance.now();await g.at(x,z,y,50,pp);const o={wait:performance.now()-t|0,prof:g.W.prof};g.P.hp=1e6;for(let i=0;i<3;i++)g.R.render(g.P.pos,.5);return o};"
LIVE=1 EXT=1 node shot.cjs 960 443 title "return 1" ${PX}1 "$G return a(-1147,2072,Math.PI,.08)" ${PX}2 "$G return a(-1154.5,1984.2,1.75,.02)" ${PX}3 "$G return a(-1150,1934,Math.PI,-.05)" ${PX}4 "$G return a(-1150,1886,Math.PI,.1)" ${PX}5 "$G let z=2160;while(z<2230&&g.W.raw(-1153,z)>.35)z+=.5;return a(-1153,z,2.6,.3)" ${PX}6 "$G return a(-1154,1996.1,1.62,.02)" 2>&1 | grep -a "^${PX}[0-9]\|落とした\|総\|rror\|PAGE" | cut -c1-560
cp t/title.png t/${PX}0.png
