#!/bin/bash
# 土地から区割りまで、順に作り直す
cd "$(dirname "$0")"; PY=${PY:-../../ven/bin/python}; for f in outer land merge climb niwa; do echo "== $f"; $PY $f.py || exit 1; done
