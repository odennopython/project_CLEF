cd /tmp/claude-0/s/678062605581/scratchpad/w2
G="const K=g.R.cam,V=K.position.constructor,W=g.W;const S=async(x,z,yaw,pp,k,R)=>{await W.eco;g.tideNow(0);await g.at(x,z,yaw,50,pp);g.P.hp=1e6;W.bury?.('t',x+Math.sin(yaw)*4,z+Math.cos(yaw)*4,R,k);for(let i=0;i<3;i++)g.R.render(g.P.pos,.5);return [W.saltAt(x,z).toFixed(3),W.ecoA.map(a=>a[Math.round((z+2560)/4)*1281+Math.round((x+2560)/4)])]};"
X="-1147,2072,Math.PI,.25"; Y="-420,1395,2.9,.25"
LIVE=1 EXT=1 node shot.cjs 852 393 ${PX}1 "$G return S($X,0,14)" ${PX}2 "$G return S($X,.35,14)" ${PX}3 "$G return S($X,.7,14)" ${PX}4 "$G return S($X,1,14)" ${PX}5 "$G return S($Y,.3,9)" 2>&1 | grep -a "^${PX}\|rror" | cut -c1-260
cd t; ffmpeg -loglevel error -y -i ${PX}1.png -i ${PX}2.png -i ${PX}3.png -i ${PX}5.png -filter_complex "xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0" -q:v 3 ${PX}S.jpg
