# bash su.sh <形> <port> <秒> [?…]：素の WebKit で、4秒ごとの使用量
cd $(dirname $0); K=/dev/shm/wk$2; rm -rf $K; mkdir -p $K/c $K/d; XDG_CACHE_HOME=$K/c XDG_DATA_HOME=$K/d NOSH=1 timeout 100 xvfb-run -a /usr/bin/python3.12 ${WK:-wk7.py} $PWD/$1 $3 $2 "$4" 1 > su_$2.txt 2>&1; rm -rf $K 2>/dev/null; echo "$1 $4 $(grep '題名 \|遊び始め\|山' su_$2.txt | sed 's/　//' | tr '\n' ' ') $(grep -c 'ERR\|REJ' su_$2.txt)誤り"
