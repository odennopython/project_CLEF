cd /tmp/claude-0/s/678062605581/scratchpad/w2
G="const V=g.R.cam.position.constructor;const N=async(x,z,h,pit,fov=60)=>{g.tideNow(0);await g.at(x,z,0,40,0);const K=g.R.cam;K.fov=fov;K.updateProjectionMatrix();const y=g.W.raw(x,z)+h;K.position.set(x-1.2,y,z+1.6);K.lookAt(x-1.2+.7071*3,y-pit*3,z+1.6-.7071*3);K.updateMatrixWorld();for(let i=0;i<4;i++)g.R.render(new V(x,y,z),.5);return 1};"
LIVE=1 EXT=1 node shot.cjs 900 600 ${PX}1 "$G return N(-1153,2166,2.0,.75)" ${PX}2 "$G return N(-1147,2075,1.9,.8)" 2>&1 | grep -a "^${PX}\|rror" | cut -c1-200
