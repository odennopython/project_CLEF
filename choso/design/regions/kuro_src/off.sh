cd /home/user/project_CLEF/choso; PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python; K=/tmp/claude-0/s/678062605581/scratchpad/kuro
while pgrep -f tools/build_world.py >/dev/null; do sleep 3; done
$PY tools/build_world.py --map && $PY tools/density.py --map && cp build/density.png $K/density.png && cp build/map.png $K/map.png
$PY tools/audit_world.py; cp build/audit.json $K/audit_off.json; cp build/audit.md $K/audit_off.md
