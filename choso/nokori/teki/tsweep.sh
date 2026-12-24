S=/tmp/claude-0/s/678062605581/scratchpad; cd $S/foes/b4; export HONPEN=$PWD/game; n=$(python3 -c "import json;print(len(json.load(open('$S/shirushi_bin4/design/tomoshi.json'))))"); : > ../r_$2.txt
seq 0 $((n-1)) | xargs -P 2 -I{} bash -c "bash /home/user/project_CLEF/choso/tools/light.sh node tools/jitsuen_t.mjs $S/shirushi_bin4/design/regions $S/shirushi_bin4/design/tomoshi.json {} $1 $3 2>&1 | grep '^{' >> ../r_$2.txt"
echo 終わり >> ../r_$2.txt
