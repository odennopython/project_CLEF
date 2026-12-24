cd /tmp/claude-0/s/678062605581/scratchpad/w2
EY=";const b=new Float32Array(4);return 0"
node shot.cjs 800 450 g1 "g.tideNow(0);await g.at(-1148,1975,2.4,40)" g2 "await g.at(-60,150,Math.PI,40,.1)" g3 "await g.at(-60,560,Math.PI,40,0)" g4 "await g.at(-1720,600,2.9,40,.05)" g5 "await g.at(1660,120,2.6,40)" g6 "await g.at(-380,-1600,2.2,40,0)" g7 "await g.at(330,-900,1.5,40,0)" g8 "await g.at(-1150,1886,Math.PI,40)" g9 "await g.at(-430,1400,Math.PI*.93,40,0)" 2>&1 | grep -v "warning.*GL Driver\|error Fai\|foes\|quad"
ffmpeg -loglevel error -y $(for i in 1 2 3 4 5 6 7 8 9; do echo -i t/g$i.png; done) -filter_complex "xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h1|w0_h0+h1|w0+w1_h0+h1,scale=2000:-1" t/G.jpg
