# js_q に全部の書き換えを当てて hm/js へ（組まない早い道）
cd /tmp/claude-0/s/678062605581/scratchpad/omoi; rm -rf js_u; cp -r js_q js_u; { grep -o "python3 [^;]* js_t" tsukuru.sh | sed 's/js_t/js_u/'; grep -q ateru50 tsukuru.sh || echo "python3 ateru50.py js_u"; } > pl.txt; while read l; do $l >/dev/null || echo NG "$l"; done < pl.txt; rm -rf hm/js; cp -rL js_u hm/js; python3 nana_ireru.py hm
