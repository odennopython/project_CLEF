cd /tmp/claude-0/s/678062605581/scratchpad/foes/aaa2; while ! grep -q "^FIN" ../fin.out; do sleep 2; done
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do /home/user/project_CLEF/choso/tools/light.sh node tools/check_ikidomari.mjs $i/12 > ../ck_a2/iki_$i.log 2>&1; echo "$i rc=$? $(tail -2 ../ck_a2/iki_$i.log | tr '\n' ' ' | cut -c1-260)"; done; echo IKIEND
