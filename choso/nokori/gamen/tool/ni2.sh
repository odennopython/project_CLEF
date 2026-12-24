#!/bin/bash
cd /tmp/claude-0/s/678062605581/scratchpad/gamen; rm -f ga/p_*; for k in ${KS:-ato mae}; do node tool/seishi.cjs p_$k.html ga/p_$k.png > ga/p_$k.log 2>&1; done
