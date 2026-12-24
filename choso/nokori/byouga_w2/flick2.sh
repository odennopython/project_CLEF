cd /tmp/claude-0/s/678062605581/scratchpad/w2; J=$(cat flick.js)
LIVE=1 EXT=1 node shot.cjs 852 393 s0 "g.tideNow(0);let z=2160;while(z<2230&&g.W.raw(-1153,z)>.35)z+=.5;await g.at(-1153,z,2.6,60,.3);$J" s0b "g.R.tier=1;$J" s1 "g.R.tier=2;await g.at(-1148,2075,2.8,60,.2);$J" s2 "await g.at(-430,1400,2.9,60,.2);$J" 2>&1 | grep -a "^s[0-9]\|ERR" | cut -c1-140
ffmpeg -loglevel error -y -i t/s0.png -i t/s0b.png -i t/s1.png -i t/s2.png -filter_complex "xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0" t/S.jpg
