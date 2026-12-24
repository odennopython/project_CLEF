cd /tmp/claude-0/s/678062605581/scratchpad/w2
G="const a=async()=>{g.tideNow(0);await g.at(-1136,2064,2.2,50,.2);g.P.hp=1e6;const m=g.W.t.mesh.material;window.O??=m.onBeforeCompile;window.V=(k,f)=>{m.onBeforeCompile=(s,r)=>{window.O.call(m,s,r);const b=s.fragmentShader;s.fragmentShader=f(b);if(s.fragmentShader===b)console.error('変わらない '+k)};m.customProgramCacheKey=()=>'dbg'+k;m.needsUpdate=true};return a};await a();const fin=()=>{for(let i=0;i<3;i++)g.R.render(g.P.pos,.5);return 1};"
SP="reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.1));"
LIVE=1 EXT=1 node shot.cjs 960 443 vn "$G return fin()" vb "$G g.at;await g.at(-1153,2160,2.6,50,.3);return fin()" 2>&1 | grep -a "^v[0-9b]\|rror" | cut -c1-200
