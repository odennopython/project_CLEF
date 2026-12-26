# Safari と同じ WebKit で、記憶と落ち方を見る道具（この検査機の WebKitGTK。iPhone そのものではない）
- `su.sh <形> <port> <秒> [?…]`：素の使用量（題名・遊び始め・山・終わり）。`NOAU=1` 音なし、`NOSH=1` 塗りの式なし（su.sh は既に立てている）。
- `mt.c`：確保した一件ごとの持ち主を数える（gcc -O2 -shared -fPIC -o mt.so mt.c -ldl -lpthread）。`wk13.py` の頭で LD_PRELOAD に指す（道は書き直す）。まとめは `mtg.py`・`awaseru.py`。
- `tana.js`：配列を、作った場所ごとに数える（mem_hook.js の後に差し込む）。
- 控えは必ず /dev/shm に置く。置き場が尽きると WebKit は異常終了する。
