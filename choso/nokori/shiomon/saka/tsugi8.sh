S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd /home/user/project_CLEF/choso; until grep -q 終わり $S/log_s.txt 2>/dev/null; do sleep 5; done
export HEAVY_PRI=1 HEAVY_MAX=1500; H=tools/heavy.sh
sh(){ $H node $S/shiomon/toru3.cjs $S/$1/game $S/$2 $S/$3 $4 > $S/log_$5.txt 2>&1; }
HEAVY_PRI=2 $H bash $S/saka/n13b.sh > $S/saka/n13b.txt 2>&1 || exit 1
sh V42 tsuta/ga/k tsuta/v_k.json 1,2,3 k
sh V42 yuki/ga/b yuki/v.json 1,2,4 y2
