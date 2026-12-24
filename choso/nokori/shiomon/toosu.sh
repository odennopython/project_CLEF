cd /tmp/claude-0/s/678062605581/scratchpad/tomo;HONPEN=$PWD/T15/game nice -n 5 timeout 300 node b13s/toushi.mjs --kiroku $PWD/shiomon/michi.json 2>/dev/null | tail -${1:-2}
python3 - <<'P'
import json
M=json.load(open('/tmp/claude-0/s/678062605581/scratchpad/tomo/shiomon/michi.json'))['MM']
print(' '.join(f'({q[1]:.0f},{q[3]:.0f}|{q[2]:.1f})' for q in M if -920<q[1]<-750 and 1500<q[3]<1700))
P
