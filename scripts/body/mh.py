"""Wczytywanie siatki i celów MakeHuman (dane MPFB2, licencja CC0) oraz prosty rasteryzator."""
import gzip, json, os
import numpy as np

ROOT = os.environ.get('MPFB', '/tmp/mh/anny/anny/data/mpfb2')

def load_obj():
    v, vt, faces, uvf = [], [], [], []
    grp = ''; groups = {}
    for l in open(f'{ROOT}/3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': grp = p[1]
        elif p[0] == 'f':
            q = [x.split('/') for x in p[1:]]
            groups.setdefault(grp, []).append(len(faces))
            faces.append([int(x[0]) - 1 for x in q]); uvf.append([int(x[1]) - 1 for x in q])
    return np.array(v), np.array(vt), faces, uvf, groups

def target(path, n=19158):
    d = np.zeros((n, 3))
    with gzip.open(f'{ROOT}/targets/{path}.target.gz', 'rt') as f:
        for l in f:
            if l[0] == '#' or not l.strip(): continue
            p = l.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
    return d

def raster(P, tris, W, H, attrs, bg=0):
    """P: (n,3) w pikselach + głębia (większa = bliżej). attrs: (n,k). Zwraca obraz (H,W,k), głębię i numer trójkąta."""
    out = np.full((H, W, attrs.shape[1]), bg, np.float32); Z = np.full((H, W), -1e9, np.float32); T = np.full((H, W), -1, np.int32)
    for i, t in enumerate(tris):
        a, b, c = P[t]
        x0, x1 = max(0, int(np.floor(min(a[0], b[0], c[0]) - .5))), min(W - 1, int(np.ceil(max(a[0], b[0], c[0]))))
        y0, y1 = max(0, int(np.floor(min(a[1], b[1], c[1]) - .5))), min(H - 1, int(np.ceil(max(a[1], b[1], c[1]))))
        if x1 < x0 or y1 < y0: continue
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d
        v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d
        m = (u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0001)
        if not m.any(): continue
        z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])
        m &= z > Z[y0:y1 + 1, x0:x1 + 1]
        if not m.any(): continue
        w = np.stack([1 - u - v, u, v], -1)[m]
        Z[y0:y1 + 1, x0:x1 + 1][m] = z[m]; T[y0:y1 + 1, x0:x1 + 1][m] = i
        out[y0:y1 + 1, x0:x1 + 1][m] = w @ attrs[t]
    return out, Z, T

def normals(V, tris):
    n = np.zeros_like(V); f = np.cross(V[tris[:, 1]] - V[tris[:, 0]], V[tris[:, 2]] - V[tris[:, 0]])
    for k in range(3): np.add.at(n, tris[:, k], f)
    return n / np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True))

def triangulate(faces):
    out = []
    for f in faces:
        for k in range(1, len(f) - 1): out.append([f[0], f[k], f[k + 1]])
    return np.array(out)

def _shot(a):
    V, tris, size, scale, cx, cy, view = a
    N = normals(V, tris); X = {'f': V[:, 0], 'b': -V[:, 0], 's': -V[:, 2], 'q': V[:, 0] * .7 - V[:, 2] * .7}[view]
    D = {'f': V[:, 2], 'b': -V[:, 2], 's': V[:, 0], 'q': V[:, 2] * .7 + V[:, 0] * .7}[view]
    Ld = {'f': (.35, .5, .75), 'b': (-.35, .5, -.75), 's': (.75, .5, .35), 'q': (.8, .5, .3)}[view]
    P = np.stack([size[0] / 2 + (X - cx) * scale, size[1] / 2 - (V[:, 1] - cy) * scale, D], 1)
    o, z, _ = raster(P, tris, size[0], size[1], N)
    return (np.clip(np.clip(o @ np.array(Ld), 0, 1) ** 1.2 * .95 + .08 * (z > -1e8), 0, 1) * 255).astype('uint8')

def shots(jobs):
    from multiprocessing import Pool
    with Pool(4) as p: return p.map(_shot, jobs, chunksize=1)
