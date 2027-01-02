# 計算と描くの並べ方の模型（docs/88 §95）。WebKit の main を読んだ決まりだけで、一コマの間隔を計算する：python3 saki_mokei.py [計算 渡す さばく GPU 枠]
#  さばく係（GPU プロセス）は一列。命令は流れて届くので、渡し始めから動く。目印とコマの終わりは、さばき終わるまで画面側が止まる。出した画が描き終わる（＋枠）まで次の合図は出ない。合図は 16.7ms の刻み
import sys, math
V = 1000 / 60
def mawasu(k, c, d, e, g, w, mejirushi, n=400):
    main = ex = gpu = 0.0; aizu = 0.0; T = []; dasu = None; mae = None  # dasu：まだ画面へ渡していない画の描き終わり
    for i in range(n):
        t = max(aizu, main) if k == 1 else aizu; T.append(t); main = max(main, t); de = None
        def egaku(t0):
            nonlocal ex, gpu, dasu
            a = t0 + d; ex = max(max(ex, t0) + e, a); gpu = max(gpu, ex) + g; dasu = gpu; return a
        if k == 0: main += c; main = egaku(main); main = max(main, ex); de = dasu
        elif k == 2: main = egaku(main); main += c; main = max(main, ex); de = dasu
        else:  # 合図の回では、前の回に描いた画を渡すだけ。計算と描くは、その後
            de = dasu; main = max(main, ex) if dasu else main; main += c; main = egaku(main)
            if mejirushi: main = max(main, ex)
        u = max((de or 0) + w, main if k != 1 else t); aizu = math.ceil((u + .2) / V) * V
    D = [b - a for a, b in zip(T[100:], T[101:])]; return sum(D) / len(D)
P = [tuple(map(float, sys.argv[1:6]))] if len(sys.argv) > 5 else [(10, 4, 12, 8, 4), (10, 4, 12, 16, 4), (10, 4, 12, 24, 4), (10, 4, 12, 34, 4), (20, 8, 20, 24, 4)]
print('計算 渡す さばく GPU 枠 ｜ 前の形  並べる(目印)  並べる  先に描く')
for p in P: print(' '.join(f'{v:4.0f}' for v in p), '｜', '  '.join(f'{mawasu(k, *p, m):6.1f}' for k, m in ((0, 1), (1, 1), (1, 0), (2, 0))))
