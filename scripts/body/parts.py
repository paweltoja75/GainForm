"""Części dokładane do ciała: gładka głowa, oczy, spodenki i buty. Materiały: 1 głowa, 2 oko, 3 spodenki, 4 but."""
import numpy as np
from mh import normals, triangulate

WAIST, HEM = 2.05, -1.25  # wysokość pasa i nogawki na siatce wielkiej postaci

def under(big, bw):
    """Jak nisko pod spodenkami jest punkt ciała: 0 = pas, 1 = koniec nogawki. Poza spodenkami duża liczba."""
    v = (WAIST - big[:, 1]) / (WAIST - HEM)
    leg = bw['thigh'] + bw['pelvis'] + bw['spine'] + bw['calf'] > .5
    return np.where(leg, np.where(v < 0, 9, v), 9)

def wear_v(big, bw):
    """To samo dla cieniowania: poza nogami i miednicą zawsze −0,5, żeby spodenki nie zasłaniały reszty ciała."""
    v = under(big, bw); return np.where(v == 9, -.5, v)

def neck(X, h, bw):
    """Szyja zamiast żuchwy: wszystko, co wystaje pod gładką głową, zwężamy do walca."""
    X = X.copy(); m = (bw['head'] + bw['neck'] > .3) & (X[:, 1] > h[1] - 1.05); c = np.array([0, h[2] - .13])
    k = np.clip((X[:, 1] - h[1] + 1.05) / .25, 0, 1); d = np.hypot(X[:, 0] / .60, (X[:, 2] - c[1]) / .56); s = np.where(d > 1, 1 / np.maximum(d, 1e-6), 1)
    s = np.where(m, 1 + (s - 1) * k, 1); X[:, 0] *= s; X[:, 2] = c[1] + (X[:, 2] - c[1]) * s; return X

def sphere(n=28, m=40):
    a = np.linspace(0, np.pi, n); b = np.linspace(0, 2 * np.pi, m, endpoint=False)
    P = np.array([[np.sin(x) * np.sin(y), np.cos(x), np.sin(x) * np.cos(y)] for x in a for y in b])
    T = [[i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m] for i in range(n - 1) for j in range(m)]
    return P, triangulate(T)

def lap(X, tris, it, fix=None):
    n = len(X); s = np.zeros((n, 1)); e = np.vstack([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]])
    np.add.at(s, e[:, 0], 1)
    for _ in range(it):
        Y = np.zeros_like(X); np.add.at(Y, e[:, 0], X[e[:, 1]]); Y = .5 * X + .5 * Y / np.maximum(1, s)
        if fix is not None: Y[fix] = X[fix]
        X = Y
    return X

def build_parts(ln, bg, J, c):
    B = c['BONES']; ng = c['G'].shape[1]; out = []
    one = lambda n, name: np.tile(np.eye(len(B))[B.index(name)], (n, 1))
    body0 = lambda n: np.tile(np.eye(ng)[0], (n, 1))
    def add(mat, a, b, tris, uv, W, G): out.append(dict(mat=mat, ln=a, bg=b, tris=tris, uv=uv, W=W, G=G, n0=normals(a, tris), n1=normals(b, tris)))
    # ---- głowa: gładkie jajo, u dołu węższe ----
    S, T = sphere()
    egg = lambda P: np.column_stack([P[:, 0] * .86 * (1 + .10 * P[:, 1]), P[:, 1] * 1.14, P[:, 2] * .98 * (1 + .06 * P[:, 1])])
    C = [j['head'] + np.array([0, .34, .10]) for j in J]
    add(1, egg(S) + C[0], egg(S) + C[1], T, np.zeros((len(S), 2)), one(len(S), 'head'), body0(len(S)))
    # ---- oczy: skośne owale przyklejone do głowy, uv = położenie w oku (do mrugania) ----
    r = np.linspace(0, 1, 7); t = np.linspace(0, 2 * np.pi, 28, endpoint=False)
    U = np.array([[x * np.cos(y), x * np.sin(y)] for x in r for y in t]); Q = triangulate([[i * 28 + j, (i + 1) * 28 + j, (i + 1) * 28 + (j + 1) % 28, i * 28 + (j + 1) % 28] for i in range(6) for j in range(28)])
    for s in (1, -1):
        k = np.radians(-13 * s); X, Y = U[:, 0] * .135, U[:, 1] * .245; X, Y = X * np.cos(k) - Y * np.sin(k), X * np.sin(k) + Y * np.cos(k)
        d = np.column_stack([X + s * .29, Y + .06, np.zeros(len(U))]); d[:, 2] = np.sqrt(np.maximum(.05, 1 - (d[:, 0] / .86) ** 2 - (d[:, 1] / 1.14) ** 2))
        E = egg(np.column_stack([d[:, 0] / .86, d[:, 1] / 1.14, d[:, 2]])) * 1.004
        add(2, E + C[0], E + C[1], Q, U * .5 + .5, one(len(E), 'head'), body0(len(E)))
    # ---- spodenki: odsunięta kopia ciała od pasa do połowy uda, luźniejsza ku dołowi ----
    v = under(c['big'], c['bw']); hand = c['bw']['thigh'] + c['bw']['pelvis'] + c['bw']['spine'] + c['bw']['calf'] < .5
    F = [c['faces'][f] for f in c['use'] if all((v[c['faces'][f]] < 1.55) | ((c['big'][c['faces'][f], 1] < WAIST + .95) & (c['big'][c['faces'][f], 1] > 0))) and not any(hand[c['faces'][f]])]
    ids = np.unique(np.concatenate(F)); mp = np.full(c['nv'], -1); mp[ids] = np.arange(len(ids)); T = triangulate([mp[f] for f in F])
    y = c['big'][ids, 1]; vv = (WAIST - y) / (WAIST - HEM); res = []; angs = []
    for X, j in zip((ln, bg), J):
        P = lap(X[ids].copy(), T, 14); N = normals(P, T); w = np.clip((vv - .3) / .9, 0, 1)
        for s in 'lr':
            m = (P[:, 0] > 0) == (s == 'l'); a, b = j['thigh_' + s], j['calf_' + s]; ax = (b - a) / np.linalg.norm(b - a)
            d = P[m] - a; rd = d - (d @ ax)[:, None] * ax; ru = rd / np.maximum(.05, np.linalg.norm(rd, axis=1, keepdims=True))
            P[m] += ru * (.42 * w[m] ** 1.2)[:, None]
            if X is bg: ang = np.degrees(np.arctan2(rd[:, 2], np.abs(rd[:, 0]) * np.sign(rd[:, 0]) * (1 if s == 'l' else -1))); angs.append((m, ang))
        P += N * .10; NB = normals(X, triangulate([c['faces'][f] for f in c['use']]))[ids]
        # materiał nigdy nie przecina uda, które jest pod spodem
        for _ in range(3):
            P += NB * np.maximum(0, .15 - np.einsum('ij,ij->i', P - X[ids], NB))[:, None]; P = lap(P, T, 1)
        P += NB * np.maximum(0, .12 - np.einsum('ij,ij->i', P - X[ids], NB))[:, None]
        P[:, 0] = np.where(np.abs(P[:, 0]) < .02, 0, P[:, 0]); res.append(P)
    vv = (WAIST - res[1][:, 1]) / (WAIST - HEM)  # równy brzeg nogawki i pasa
    u = np.zeros(len(ids))
    for m, a in angs: u[m] = np.clip(a, -90, 90)
    mid = np.abs(res[1][:, 0]) < .8; u[mid] = np.where(u[mid] < 0, -90, 90)  # pasek tylko na zewnątrz uda
    add(3, res[0], res[1], T, np.column_stack([(u + 90) / 180, np.clip((vv + .5) / 2, 0, 1)]), c['Wb'][ids], c['G'][ids]); out[-1]['dome'] = c['dv'][ids]
    # ---- buty: przekroje wzdłuż stopy ----
    #        z od kostki, pół szerokości, wysokość, przesunięcie na zewnątrz
    K = np.array([[-.70, .10, .55, .0], [-.66, .30, .85, .0], [-.52, .40, 1.12, .0], [-.25, .45, 1.30, .0], [.05, .47, 1.34, .0], [.32, .49, 1.18, .01], [.62, .52, .92, .03], [.95, .56, .74, .06], [1.3, .59, .64, .09], [1.6, .56, .57, .10], [1.85, .46, .49, .08], [2.02, .30, .38, .05], [2.09, .10, .26, .03]])
    zz = np.linspace(0, len(K) - 1, 34); K = np.column_stack([np.interp(zz, np.arange(len(K)), K[:, i]) for i in range(4)])
    for i in (1, 2): K[1:-1, i] = np.convolve(K[:, i], [.25, .5, .25], 'valid')
    m = 32; th = np.linspace(0, 2 * np.pi, m, endpoint=False); floor = -8.45
    for s, sg in (('l', 1), ('r', -1)):
        V2 = []
        for j in J:
            a, b = j['foot_' + s], j['ball_' + s]; yaw = np.arctan2(b[0] - a[0], b[2] - a[2]) * .8; P = []
            for z, w, h, off in K:
                for q in th:
                    cx, sy = np.cos(q), np.sin(q); x = np.sign(cx) * abs(cx) ** .75 * w; yy = (np.sign(sy) * abs(sy) ** .7 * .5 + .5) * h
                    x *= 1 - .30 * np.clip((yy - .35) / 1.0, 0, 1); x += off * sg
                    P.append([a[0] + x * np.cos(yaw) + z * np.sin(yaw), floor + yy, a[2] - x * np.sin(yaw) + z * np.cos(yaw)])
            V2.append(np.array(P))
        n = len(K); T = triangulate([[i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k] for i in range(n - 1) for k in range(m)] + [[k for k in range(m)][::-1], [(n - 1) * m + k for k in range(m)]])
        f = np.clip((np.repeat(K[:, 0], m) - 1.0) / .5, 0, 1)[:, None]; W = one(n * m, 'foot_' + s) * (1 - f) + one(n * m, 'ball_' + s) * f
        uv = np.column_stack([(np.repeat(K[:, 0], m) + .7) / 2.8, (V2[1][:, 1] - floor) / 1.4])
        if np.einsum('ij,ij->i', normals(V2[1], T), V2[1] - V2[1].mean(0)).mean() < 0: T = T[:, ::-1]
        add(4, V2[0], V2[1], T, np.clip(uv, 0, 1), W, body0(n * m))
    return out
