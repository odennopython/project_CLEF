cd /tmp/claude-0/s/678062605581/scratchpad/kemuri
exec 8>/tmp/claude-0/s/678062605581/scratchpad/kemuri/.itsu; flock -n 8 || { echo 既に一本走っている; exit 1; }
for k in "$@"; do OMP_NUM_THREADS=1 nice -n 19 timeout 3000 ./nagare2_b ${k%%:*} ${KS:+p}${KS:-f}${k%%:*}_${k##*:}.raw ${k##*:}; done
