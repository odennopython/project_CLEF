S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd /home/user/project_CLEF/choso; until [ -s $S/yaku18b.txt ] && ! pgrep -f "yaku18.sh .* b" >/dev/null; do sleep 5; done
export HEAVY_PRI=1 HEAVY_MAX=900; H=tools/heavy.sh; HEAVY_PRI=2 $H bash $S/saka/s18.sh > $S/saka/s18.txt 2>&1
sh(){ $H node $S/shiomon/toru3.cjs $S/$1/game $S/$2 $S/$3 $4 > $S/log_$5.txt 2>&1; }
for k in 1 2 3 4; do sh T18 naien/ga18 naien/v.json $k n$k; done
for k in 1 2; do sh T18 wasure/ga18 wasure/v.json $k w$k; done
