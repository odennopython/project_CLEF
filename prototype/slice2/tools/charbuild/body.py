# body.py：素体（体・頭）の形を、寸法の表（PARAM）から距離の場で書く。座標は glTF／VRM 1.0（+Y 上・+Z 正面・+X 左）、m。
# 骨の位置（JOINTS）も同じ表から決める。見本モデルの骨の位置に近づけてある（motion.js の Rig は骨の位置から身長の比 s を出し、
# 手足の目標を s 倍で置く＝骨の配置が見本と大きく違うと、板の上の足や刀の握りがずれる）。
import numpy as np
from sdf import smin, smax, round_cone, sweep, ellipsoid, round_box, loft_y, smooth_table, rot_x, rot_y, rot_z

# ── 寸法（仮の素体。docs/94 の寸法表が来たらここを差し替える）──
PARAM = dict(
    height=1.50,          # 頭頂まで（髪を除く）
    head_h=0.218,         # あご〜頭頂（頭身 ≒ 6.9）
    hip_y=0.86,
    shoulder_y=1.215,
    neck_y=1.245,
    head_y=1.315,         # 頭の骨（首の付け根の上、あごの少し下）
)

J = {}   # 骨の位置（静止＝T 字）。左（+x）だけ書き、右は鏡
def _j():
    P = PARAM
    J.update({
        'hips': (0, P['hip_y'], 0.0), 'spine': (0, 0.94, -0.005), 'chest': (0, 1.04, -0.012), 'upperChest': (0, 1.14, -0.012),
        'neck': (0, P['neck_y'], -0.012), 'head': (0, P['head_y'], -0.004),
        'leftShoulder': (0.022, 1.222, -0.008), 'leftUpperArm': (0.088, 1.216, -0.01), 'leftLowerArm': (0.318, 1.208, -0.012), 'leftHand': (0.545, 1.204, -0.008),
        'leftUpperLeg': (0.074, 0.835, 0.0), 'leftLowerLeg': (0.064, 0.485, 0.004), 'leftFoot': (0.058, 0.095, -0.012), 'leftToes': (0.058, 0.022, 0.095),
        'leftEye': (0.032, 1.395, 0.07),
    })
    # 指（手の甲が上、親指が前＝+z）。付け根から 3 節
    hx, hy, hz = J['leftHand']
    fing = {'Index': (0.028, 0.072), 'Middle': (0.010, 0.080), 'Ring': (-0.008, 0.074), 'Little': (-0.025, 0.060)}
    for nm, (z, L) in fing.items():
        x0 = hx + 0.078; sp = {'Index': 0.08, 'Middle': 0.0, 'Ring': -0.07, 'Little': -0.15}[nm]   # 指先は少し扇に開く
        for k, (seg, f) in enumerate([('Proximal', 0), ('Intermediate', 0.45), ('Distal', 0.75)]):
            J['left' + nm + seg] = (x0 + L * f, hy - 0.002 - 0.006 * f, hz + z + np.sin(sp) * L * f)
    J['leftThumbMetacarpal'] = (hx + 0.012, hy - 0.010, hz + 0.022)
    J['leftThumbProximal'] = (hx + 0.040, hy - 0.014, hz + 0.046)
    J['leftThumbDistal'] = (hx + 0.064, hy - 0.016, hz + 0.062)
    for k in list(J):
        if k.startswith('left'):
            x, y, z = J[k]; J['right' + k[4:]] = (-x, y, z)
_j()
FINGER_TIP = {nm: L for nm, L in {'Index': 0.072, 'Middle': 0.080, 'Ring': 0.074, 'Little': 0.060, 'Thumb': 0.03}.items()}


def V(k):
    return np.array(J[k], float)


# ── 体（首から下）──
TORSO = smooth_table([
    # y,    半幅x, 半奥z, 中心z,  指数
    (0.735, 0.100, 0.072, -0.004, 2.2),
    (0.775, 0.118, 0.082, -0.010, 2.4),
    (0.815, 0.127, 0.084, -0.012, 2.5),   # 腰骨（いちばん広い）
    (0.865, 0.121, 0.078, -0.006, 2.4),
    (0.925, 0.106, 0.070, 0.000, 2.3),
    (0.985, 0.094, 0.066, 0.002, 2.2),    # 胴のくびれ
    (1.040, 0.104, 0.074, 0.000, 2.2),
    (1.095, 0.114, 0.080, -0.004, 2.3),   # 肋の下
    (1.145, 0.118, 0.080, -0.010, 2.5),
    (1.185, 0.112, 0.072, -0.014, 2.7),   # 腋の上
    (1.212, 0.092, 0.060, -0.016, 2.5),
    (1.232, 0.058, 0.046, -0.014, 2.1),   # 僧帽筋の坂
    (1.250, 0.036, 0.038, -0.010, 2.0),   # 首の付け根
], 5)


def _limb_pts(side):
    sx = 1 if side == 'left' else -1
    S = lambda x, y, z, r: (sx * x, y, z, r)
    arm = [S(0.092, 1.212, -0.012, 0.043), S(0.150, 1.211, -0.012, 0.038), S(0.225, 1.209, -0.012, 0.034), S(0.300, 1.208, -0.012, 0.0295),
           S(0.318, 1.208, -0.012, 0.0285), S(0.355, 1.207, -0.010, 0.0305), S(0.430, 1.205, -0.009, 0.0255), S(0.510, 1.204, -0.008, 0.0205), S(0.540, 1.204, -0.008, 0.0195)]
    leg = [S(0.077, 0.820, 0.004, 0.066), S(0.075, 0.740, 0.008, 0.061), S(0.071, 0.640, 0.010, 0.053), S(0.067, 0.545, 0.010, 0.045),
           S(0.065, 0.490, 0.010, 0.0405), S(0.063, 0.440, 0.004, 0.0395), S(0.061, 0.360, -0.002, 0.0375), S(0.059, 0.260, 0.000, 0.029),
           S(0.058, 0.160, -0.004, 0.0235), S(0.058, 0.105, -0.010, 0.022)]
    return arm, leg


def hand_sdf(p, side):
    sx = 1 if side == 'left' else -1
    M = np.diag([sx, 1, 1])
    q = p * np.array([sx, 1, 1])   # 左の形で測る
    hx, hy, hz = J['leftHand']
    d = round_box(q, (hx + 0.040, hy - 0.004, hz + 0.002), (0.040, 0.0125, 0.034), 0.011, rot_y(0.0))
    d = smin(d, ellipsoid(q, (hx + 0.012, hy - 0.002, hz + 0.0), (0.024, 0.016, 0.026)), 0.012)   # 手首の付け根
    for nm in ['Index', 'Middle', 'Ring', 'Little']:
        a = np.array(J['left' + nm + 'Proximal']); b = np.array(J['left' + nm + 'Intermediate']); c = np.array(J['left' + nm + 'Distal'])
        L = FINGER_TIP[nm]; tip = c + (c - b) / np.linalg.norm(c - b) * L * 0.25 + np.array([0, -0.003, 0])
        r0 = 0.0082 if nm != 'Little' else 0.0072
        f = sweep(q, [(*(a - np.array([0.012, 0, 0])), r0 * 1.05), (*a, r0), (*b, r0 * 0.92), (*c, r0 * 0.84), (*tip, r0 * 0.72)], 0.004)
        d = smin(d, f, 0.006)
    t = [np.array(J['leftThumbMetacarpal']), np.array(J['leftThumbProximal']), np.array(J['leftThumbDistal'])]
    tip = t[2] + (t[2] - t[1]) / np.linalg.norm(t[2] - t[1]) * 0.026
    f = sweep(q, [(*t[0], 0.0125), (*t[1], 0.0098), (*t[2], 0.0088), (*tip, 0.0074)], 0.005)
    d = smin(d, f, 0.01)
    return d


def body_sdf(p):
    d = loft_y(p, TORSO)
    # 胸（控えめ）・尻・肩甲骨・鎖骨
    for sx in (1, -1):
        d = smin(d, ellipsoid(p, (sx * 0.046, 1.092, 0.048), (0.044, 0.038, 0.032)), 0.035)
        d = smin(d, ellipsoid(p, (sx * 0.058, 0.800, -0.045), (0.062, 0.066, 0.046)), 0.04)
        d = smin(d, round_cone(p, (sx * 0.012, 1.226, 0.028), (sx * 0.085, 1.222, 0.002), 0.0105, 0.012), 0.025)
    # 首
    d = smin(d, round_cone(p, (0, 1.215, -0.012), (0, 1.335, -0.004), 0.0345, 0.0315), 0.03)
    for side in ('left', 'right'):
        sx = 1 if side == 'left' else -1
        arm, leg = _limb_pts(side)
        a = sweep(p, arm, 0.0)
        a = smin(a, ellipsoid(p, (sx * 0.118, 1.215, -0.010), (0.058, 0.050, 0.048)), 0.03)   # 三角筋
        a = smin(a, ellipsoid(p, (sx * 0.370, 1.207, -0.004), (0.060, 0.030, 0.030)), 0.02)   # 前腕の筋の膨らみ
        a = smin(a, hand_sdf(p, side), 0.012)
        d = smin(d, a, 0.035)
        l = sweep(p, leg, 0.0)
        l = smin(l, ellipsoid(p, (sx * 0.060, 0.385, -0.018), (0.034, 0.075, 0.033)), 0.03)   # ふくらはぎ
        l = smin(l, ellipsoid(p, (sx * 0.080, 0.680, 0.016), (0.044, 0.110, 0.044)), 0.04)   # 腿の前
        # 足（靴の中。形は粗くてよい）
        f = sweep(p, [(sx * 0.058, 0.105, -0.010, 0.024), (sx * 0.058, 0.050, -0.028, 0.030), (sx * 0.058, 0.035, 0.040, 0.030), (sx * 0.058, 0.022, 0.115, 0.020)], 0.02)
        l = smin(l, f, 0.02)
        d = smin(d, l, 0.045 if True else 0)
    # 股の下を少し削る（腿どうしがつながらない）
    d = smax(d, -ellipsoid(p, (0, 0.70, 0.0), (0.012, 0.10, 0.10)), 0.01)
    return d
