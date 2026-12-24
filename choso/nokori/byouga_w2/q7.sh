cd /tmp/claude-0/s/678062605581/scratchpad/w2; timeout 60 node textest.cjs; BLANK=1 node memprof.cjs "" | head -2; node memprof.cjs ""; echo ==== 直した物; node memprof.cjs $PWD/stage
