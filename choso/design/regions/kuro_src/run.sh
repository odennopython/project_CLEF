# 作り直す順番（PY は numpy・scipy・pillow のある python。中間の物は kuro 作業場に置く）
# prep.py（地形の切り抜き）→ gen.py（拠点・道・敵の置き直し）→ gap.py を三回（N=3）→ RX=1 で二回 → clean.py → dump.py（主と敵）→ metrics.py → doc.py
