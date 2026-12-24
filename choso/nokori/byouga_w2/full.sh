cd /home/user/project_CLEF/choso; PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python
$PY -W ignore tools/pack_kit.py; $PY tools/pack_world.py; echo EXIT $?; nice node tools/budget.mjs | head -12; nice node tools/budget.mjs shima | head -9
