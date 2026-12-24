cd /home/user/project_CLEF/choso; B=$1; M=$2; shift 2
for p in "$@"; do for k in 1 2 3; do HEAVY_MAX=290 tools/heavy.sh node tools/check_stage.cjs $B --part $p --out $M >> $M.log 2>&1; [ $? = 75 ] || break; done; done
