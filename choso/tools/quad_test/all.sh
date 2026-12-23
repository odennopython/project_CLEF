# 獣と騎乗の検査をまとめて撮る。 ../heavy.sh bash all.sh [名前...]  出力はこのフォルダの *.jpg と log.txt
cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-$(npm root -g)}
r(){ echo "== $4 $1"; Q=$1 timeout 100 node run.js $2 $3 $4.js; }
for t in ${@:-meas ux gate close ride hound extra}; do case $t in
 meas) r horse 200 150 meas; r hound 200 150 meas;; ux) r horse 200 150 ux;; gate) r horse 640 560 gh; r hound 640 560 gd;; close) r horse 640 560 close2;; ride) r horse 400 330 g1; r horse 400 330 m1; r horse 640 560 m2;; hound) r hound 400 270 d1;; extra) r horse,hound 480 360 x1;; esac; done
