S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd /home/user/project_CLEF/choso
export HEAVY_PRI=1 HEAVY_MAX=1500; H=tools/heavy.sh
sh(){ $H node $S/shiomon/toru3.cjs $S/$1/game $S/$2 $S/$3 $4 > $S/log_$5.txt 2>&1; }
sh T18 naien/ga18 naien/v.json 1,2,3,4 n
until [ -s $S/tsuta/ga/at4_2.jpg ]; do sleep 5; done
HEAVY_PRI=2 $H bash $S/saka/t13.sh > $S/saka/t13.txt 2>&1
sh V42 saka/ga/k13 saka/v.json 6 k13
sh V42 yuki/ga/a yuki/v.json 2,4 y
sh T18 wasure/ga18 wasure/v.json 1,2 w
sh T18 shiomon/ga/n18 shiomon/v_a.json 1,4 s
