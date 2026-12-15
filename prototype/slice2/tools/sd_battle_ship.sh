#!/bin/bash
# sd_battle_ship.sh（音の担当 SD、docs/170 §16.6）：選ばれたテンポで、遊びの中の曲を入れる。
#   bash tools/sd_battle_ship.sh <BPM>    （VSCO 2 CE の置き場は VU・VK で替えられる）
#   作る物：assets/audio/bgm/battle.m4a（48 小節ちょうどのループ、AAC 128kbps、大きさは今の boss.m4a に合わせる）
#           docs/shots/sound/battle/stems_<BPM>/{still,drive,melody,hits}.mp3（段のステム 4 本、同じ長さ・同じ頭）
#   この後に手で：js/audio.js の MUSIC に battle: { bpm: <BPM>, off: 0.0, loop: true } を足す（足すとボス戦で鳴る。?battle=0 で前）、swlist、licenses.json
set -e
BPM=${1:?BPM}; HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$HERE/..; VU=${VU:-/home/user/sgossner/vsco-used}; VK=${VK:-/home/user/sgossner/vsco-keys}
TMP=$(mktemp -d); SHIP=1 python3 -I "$HERE/sd_battle.py" "$VU" "$VK" "$TMP" "$BPM" >/dev/null
I=$(ffmpeg -nostats -i "$ROOT/assets/audio/bgm/boss.m4a" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
I0=$(ffmpeg -nostats -i "$TMP/battle_A_${BPM}_loop.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(python3 -c "print(round($I-($I0),2))")
ffmpeg -v error -y -i "$TMP/battle_A_${BPM}_loop.wav" -af "volume=${G}dB,alimiter=limit=0.7:attack=1:release=50:level=false" -c:a aac -b:a 128k -movflags +faststart "$ROOT/assets/audio/bgm/battle.m4a"
SD=$ROOT/../../docs/shots/sound/battle/stems_$BPM; mkdir -p "$SD"
for k in still drive melody hits; do ffmpeg -v error -y -i "$TMP/battle_A_${BPM}_stems/$k.wav" -af "volume=${G}dB" -c:a libmp3lame -b:a 160k "$SD/$k.mp3"; done
echo "boss I=$I  loop I0=$I0  gain=${G}dB"; ffmpeg -nostats -i "$ROOT/assets/audio/bgm/battle.m4a" -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$ROOT/assets/audio/bgm/battle.m4a"; rm -rf "$TMP"
