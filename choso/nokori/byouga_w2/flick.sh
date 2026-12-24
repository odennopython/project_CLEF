cd /tmp/claude-0/s/678062605581/scratchpad/w2; J=$(cat flick.js)
for m in NOSTAGE=1 X=1; do env $m LIVE=1 EXT=1 node shot.cjs 852 393 s0 "g.tideNow(0);let z=2160;while(z<2230&&g.W.raw(-1153,z)>.35)z+=.5;await g.at(-1153,z,2.6,60,.3);$J" s1 "await g.at(-1148,2075,2.8,60,.2);$J" s2 "await g.at(-430,1400,2.9,60,.2);$J" 2>&1 | grep -a "^s[0-9]\|ERR" | sed "s/^/$m /"; cp t/s0.png t/s0_$m.png; done
ffmpeg -loglevel error -y -i t/s0_NOSTAGE=1.png -i t/s0_X=1.png -filter_complex vstack t/S.jpg
