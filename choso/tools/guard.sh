#!/bin/bash
# 写し先が本物を指していたら止まる共通の関数。消す・写す・書く行の「直前」に置く。
#   . /home/user/project_CLEF/choso/tools/guard.sh || exit 1
#   guard rm "$W/game/js" "$W/design"     消す前：その道（途中の近道も含む）が本物の中へ着いたら止まる
#   guard cp "$W/game" "$W/design"        写す・書く前：上に加え、その下にある近道と、本物と実体を共有するファイル（ln -f）でも止まる
# Python や node からは：subprocess.run(['/home/user/project_CLEF/choso/tools/guard.sh','cp',道],check=True)
# 本物の場所は、わざと固定で書く（この道具ごと写した先で動かしても、本物を見分けるため）。guard 自身は何も書かない・消さない。
_GUARD_REAL=/home/user/project_CLEF
_guard_no(){ echo "中止（guard）：$1" >&2; exit 1; }
_guard_in(){ [ "$1" = / ] && return 0; case "$1/" in "$_GUARD_REAL"/*) return 0;; esac; case "$_GUARD_REAL/" in "${1%/}"/*) return 0;; esac; return 1; }   # 本物の中、または本物を含む上の場所
guard(){
  local m=$1 p r l; shift 2>/dev/null; case "$m" in rm|cp) ;; *) _guard_no "使い方は guard rm|cp 道…（今は「$m」）";; esac
  [ $# -gt 0 ] || _guard_no "道が一つも無い（変数が空のおそれ）"
  for p; do
    [ -n "$p" ] || _guard_no "空の道（変数が空のおそれ）"
    # rm は最後の一つが近道なら近道だけが消える。ただし末尾の / や /* が付くと中身が消えるので、区別せずに止める
    r=$(readlink -m -- "$p") || _guard_no "$p を解決できない"
    _guard_in "$r" && _guard_no "$p は本物（$r）に着く"
    [ "$m" = cp ] && [ -d "$r" ] || { [ "$m" = cp ] && [ -f "$r" ] && _guard_same "$r" && _guard_no "$p は本物と実体を共有している"; continue; }
    while IFS= read -r l; do _guard_in "$(readlink -m -- "$l")" && _guard_no "$p の下の $l は本物（$(readlink -m -- "$l")）への近道。写すと本物へ書く"; done < <(find "$r" -type l 2>/dev/null)
    while IFS= read -r l; do _guard_same "$l" && _guard_no "$p の下の $l は本物と実体を共有している（ln でなく cp で写す）"; done < <(find "$r" -type f -links +1 2>/dev/null)
  done; return 0
}
_guard_same(){ [ "$(stat -c %h -- "$1")" -gt 1 ] && [ -n "$(find "$_GUARD_REAL/choso" -xdev -samefile "$1" -print -quit 2>/dev/null)" ]; }
if [ "${BASH_SOURCE[0]}" = "$0" ]; then guard "$@"; fi
