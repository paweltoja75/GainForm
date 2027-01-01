"""Buduje postać do aplikacji: siatkę (src/assets/body/*.bin) i tekstury mięśni (*.webp).
Uruchom: MPFB=<katalog danych MPFB2> python3 scripts/body/bake.py   (numpy, scipy, pillow)"""
import struct, sys
from matplotlib.path import Path
from PIL import Image
from scipy import ndimage as ndi, sparse
from scipy.spatial import cKDTree
from shape import *
from muscles import GROUPS, M

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/assets/body'); os.makedirs(OUT, exist_ok=True)
R = int(os.environ.get('RES', 2048))
rng = np.random.default_rng(7)

# ---- siatka: ciało + gałki oczne ----
use = groups['body']
nbody = len(groups['body'])
lean, big = bodies('male')
W = np.zeros((len(v0), len(rig))); bones = list(rig)
for b, ws in weights.items():
    if b in rig:
        for i, w in ws: W[i, bones.index(b)] = w
bw = {k: W[:, [i for i, b in enumerate(bones) if b.startswith(k)]].sum(1) for k in ['upperarm', 'lowerarm', 'thigh', 'calf', 'spine', 'clavicle', 'pelvis', 'neck', 'head', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'foot', 'ball']}

# ---- rozwinięcie UV ----
quads = [(faces[f], uvfaces[f]) for f in use[:nbody]]
tv = np.array([[q[0], q[k], q[k + 1]] for q, _ in quads for k in range(1, len(q) - 1)])
tu = np.array([[q[0], q[k], q[k + 1]] for _, q in quads for k in range(1, len(q) - 1)])
P = np.column_stack([vt[:, 0] * R, (1 - vt[:, 1]) * R, np.zeros(len(vt))])
u2v = np.zeros(len(vt), int); u2v[tu.ravel()] = tv.ravel()
nb = normals(big, tv)
cond = np.column_stack([bw['upperarm'] + bw['clavicle'], bw['lowerarm'], bw['thigh'] + bw['pelvis'], bw['calf'], bw['spine'] + bw['clavicle'] + bw['pelvis'] + bw['neck'] + bw['thigh'] * .8 + bw['upperarm'] * .8, bw['head']])
att = np.column_stack([big, nb, cond])[u2v]
A, Z, Tid = raster(P, tu, R, R, att.astype(np.float32))
mask = Tid >= 0; idx = np.nonzero(mask.ravel())[0]; a = A.reshape(-1, A.shape[2])[idx]
pos = a[:, :3].copy(); pos[:, 0] = np.abs(pos[:, 0]); nz = a[:, 5]; c = a[:, 6:]
print('teksele', len(idx))

def wrap(p, th): return th + 360 * np.round((p - th) / 360)
FR = {k: frame(big, k) for k in CH}
CO = {k: limb(big, k, pos, FR[k]) for k in CH}
RMAX = {'ua': 1.35, 'fa': 1.2, 'th': 2.2, 'ca': 1.4}
CI = {'ua': 0, 'fa': 1, 'th': 2, 'ca': 3}
phi = np.degrees(np.arctan2(pos[:, 0], pos[:, 2] + .1))

def chart(name, poly):
    pc = np.mean([p[0] for p in poly])
    if name in CH:
        th, t, r = CO[name]; ok = (r < RMAX[name]) & (c[:, CI[name]] > .3) & (pos[:, 0] > (.0 if name in ('th', 'ca') else 1.5))
        return wrap(pc, th), t, ok
    ok = (c[:, 4] > .3) & (c[:, 5] < .7)
    if name == 'to': return phi, pos[:, 1], ok & (pos[:, 0] < 2.9)
    return pos[:, 0], pos[:, 1], ok & (nz > -.05 if name == 'f' else nz < .1)

reg = np.zeros(len(idx), np.int32); streak = np.zeros(len(idx), np.float32); along = np.zeros(len(idx), np.float32)
def sm(poly, n=6):
    """Zaokrągla wielokąt (Chaikin), żeby mięśnie nie miały ostrych rogów."""
    q = np.array(poly, float)
    for _ in range(2):
        r = np.roll(q, -1, 0); q = np.stack([.8 * q + .2 * r, .2 * q + .8 * r], 1).reshape(-1, 2)
    return q
for i, (name, g, ch, poly, fib) in enumerate(M, 1):
    x, y, ok = chart(ch, poly)
    m = (reg == 0) & ok; j = np.nonzero(m)[0]
    q = sm(poly); j = j[(x[j] >= q[:, 0].min()) & (x[j] <= q[:, 0].max()) & (y[j] >= q[:, 1].min()) & (y[j] <= q[:, 1].max())]
    j = j[Path(q).contains_points(np.column_stack([x[j], y[j]]))]
    reg[j] = i
    # skala układu na jednostki modelu (1 = 10 cm)
    sx, sy = {'ua': (.011, 2.5), 'fa': (.008, 2.6), 'th': (.016, 4.3), 'ca': (.011, 4.4), 'to': (.026, 1)}.get(ch, (1, 1))
    if fib[0] == 'p':
        dx, dy = (x[j] - fib[1]) * sx, (y[j] - fib[2]) * sy; streak[j] = np.arctan2(dx, dy) * 1.6; along[j] = np.hypot(dx, dy)
    else:
        d = np.array([fib[1] * sx, fib[2] * sy]) if ch in ('to',) else np.array([fib[1], fib[2]], float); d /= np.linalg.norm(d)
        X, Y = x[j] * sx, y[j] * sy; streak[j] = X * d[1] - Y * d[0]; along[j] = X * d[0] + Y * d[1]
print({M[i - 1][0]: int(n) for i, n in enumerate(np.bincount(reg)) if i} if '-v' in sys.argv else (reg > 0).mean())

# małe szczeliny między mięśniami zamykają się, zostaje wąska bruzda
fr = reg == 0
near, who = cKDTree(a[~fr, :3]).query(a[fr, :3], workers=-1, distance_upper_bound=.085)
okc = (np.isfinite(near)) & (c[fr, 5] < .6) & ((c[fr, 1] + c[fr, 0] + c[fr, 2] + c[fr, 3] + c[fr, 4]) > .75)
q = np.nonzero(~fr)[0]; k = np.nonzero(fr)[0][okc]; w_ = q[who[okc]]
reg[k] = reg[w_]; streak[k] = streak[w_]; along[k] = along[w_]

# ---- odległość od brzegu mięśnia (w 3D, więc działa też przez szwy UV) ----
img = np.zeros(R * R, np.int32); img[idx] = reg + 100 * ((a[:, 0] < 0) & (reg > 0)); # prawa strona osobno, żeby była bruzda na środku
img = img.reshape(R, R)
ed = np.zeros((R, R), bool)
for ax in (0, 1):
    d = (np.diff(img, axis=ax) != 0) & (np.diff(mask.astype(int), axis=ax) == 0) & (mask[1:] if ax == 0 else mask[:, 1:])
    if ax == 0: ed[1:] |= d
    else: ed[:, 1:] |= d
e = ed.ravel()[idx]
tree = cKDTree(a[e, :3]); dist = tree.query(a[:, :3], workers=-1, distance_upper_bound=.7)[0]; dist = np.minimum(dist, .7).astype(np.float32)
cav0 = np.clip(dist / .07, 0, 1) ** .8
dist[reg == 0] = 0
mx = np.maximum(.05, ndi.maximum(dist, reg, np.arange(len(M) + 1)))[reg]
RR = np.minimum(mx, .42); u = np.clip(dist / RR, 0, 1)
dome = np.sqrt(np.clip(1 - (1 - u) ** 2, 0, 1)) * RR * .34
# włókna: szum rozciągnięty wzdłuż mięśnia
n1 = ndi.gaussian_filter(rng.standard_normal((4096, 64)), (1.0, 1.2), mode='wrap'); n1 /= n1.std()
def noise(s, l, fs, fl, o): return ndi.map_coordinates(n1, [((s * fs + o * 97.) % 4096), ((l * fl + o * 13.) % 64)], order=1, mode='wrap')
f = noise(streak, along, 20, .9, reg) * .4 + noise(streak, along, 58, 1.1, reg + 50) * .5 + noise(streak, along, 120, 1.8, reg + 90) * .3
fm = np.clip(dist / .06, 0, 1)
height = dome + f * .0058 * fm
cav = cav0
def full(v, bg=0):
    o = np.full(R * R, bg, np.float32); o[idx] = v; o = o.reshape(R, R)
    if R: k = ndi.distance_transform_edt(~mask, return_distances=False, return_indices=True); o = o[k[0], k[1]]
    return o
ind = ndi.distance_transform_edt(~mask, return_distances=False, return_indices=True)
def full(v): o = np.zeros(R * R, np.float32); o[idx] = v; return o.reshape(R, R)[ind[0], ind[1]]
H = full(height)
dPu = [ndi.sobel(full(a[:, k]), 1) / 8 for k in range(3)]; dPv = [ndi.sobel(full(a[:, k]), 0) / 8 for k in range(3)]
lu = np.sqrt(sum(d * d for d in dPu)); lv = np.sqrt(sum(d * d for d in dPv))
lim = np.median(lu[mask]) * 4
def slope(ax, l): return np.where((l > 1e-5) & (l < lim), ndi.sobel(H, ax) / 8 / np.maximum(l, 1e-5), 0)
gu, gv = slope(1, lu), slope(0, lv)
enc = lambda g: np.clip(127.5 + np.clip(g, -1.6, 1.6) / 1.6 * 127, 0, 255).astype('uint8')
fibre = full(f); C = full(cav); 
Image.fromarray(np.dstack([enc(gu), enc(gv), np.clip(255 * C, 0, 255).astype('uint8')])).save(f'{OUT}/normal.webp', quality=88, method=6)
# maska: R = włókna (jasność), G = strój (majtki, a powyżej wysokości 3 góra kobiety), B = ścięgna
def soft(x, w=.02): return np.clip(.5 + x / w * .5, 0, 1)
y, x = pos[:, 1], pos[:, 0]
ftorso = (c[:, 4] > .3)
back = nz < 0
low = np.where(back, .62 - .0 * x, .38 + np.maximum(0, x - .25) * .55); hi = np.where(back, 1.72 + x * .12, 1.42 + x * .32)
short = soft(np.minimum(y - low, hi - y), .03) * (c[:, 2] > .2) * (pos[:, 0] < 2.6)
topm = soft(np.minimum(np.minimum(y - 4.15, np.where(back, 5.35, 5.5 + np.maximum(0, x - .55) * 1.6) - y), 9), .03) * ftorso * (x < 2.25) * (c[:, 1] < .1)
strap = soft(.17 - np.abs(x - 1.15), .03) * ((y > 5.2) & (y < 6.75)) * ftorso
# ścięgna: jasne końce mięśnia, postrzępione wzdłuż włókien
lo = np.array(ndi.labeled_comprehension(along, reg, np.arange(len(M) + 1), lambda v: np.percentile(v, 2) if len(v) else 0, float, 0))
hi_ = np.array(ndi.labeled_comprehension(along, reg, np.arange(len(M) + 1), lambda v: np.percentile(v, 98) if len(v) else 1, float, 1))
al = np.clip((along - lo[reg]) / np.maximum(.01, hi_[reg] - lo[reg]), 0, 1); al = np.abs(al - .5) * 2
tend = np.clip((al + .13 * f - .80) / .22, 0, 1) * (reg > 0)
wear = np.maximum(short * 1.0, np.maximum(topm, strap))
Image.fromarray(np.dstack([np.clip(128 + 42 * fibre, 0, 255).astype('uint8'), (255 * full(wear)).astype('uint8'), (255 * full(tend)).astype('uint8')])).resize((R // 2, R // 2), Image.LANCZOS).save(f'{OUT}/mask.webp', quality=86, method=6)
gid = np.array([0] + [GROUPS.index(m[1]) for m in M])
ids = full(gid[reg]).round().astype('uint8')
Image.fromarray((ids * 16)[::2, ::2]).save(f'{OUT}/groups.png', optimize=True)

# ---- wierzchołki (rozcięte na szwach UV) ----
key, tris, vid, uid = {}, [], [], []
ankle = -7.45  # od tej wysokości w dół zamiast stopy jest but
def keep(f_):
    v = faces[f_]
    return not (all(big[v, 1] < ankle) or (all(big[v, 1] > 7.74) and all(bw['head'][v] > .3)))
for f_ in filter(keep, use):
    q = []
    for vv, uu in zip(faces[f_], uvfaces[f_]):
        k = (vv, uu)
        if k not in key: key[k] = len(vid); vid.append(vv); uid.append(uu)
        q.append(key[k])
    for k in range(1, len(q) - 1): tris.append([q[0], q[k], q[k + 1]])
vid, uid, tris = np.array(vid), np.array(uid), np.array(tris)
allt = triangulate([faces[f_] for f_ in use])
# udział partii w każdym wierzchołku, rozmyty po siatce
nv = len(v0); G = np.zeros((nv, len(GROUPS)))
px = np.clip((P[:, :2]).astype(int), 0, R - 1); uv_used = np.unique(tu)
lab = ids[px[uv_used, 1], px[uv_used, 0]]; G[u2v[uv_used], lab] = 1
dv = np.zeros(nv); dv[u2v[uv_used]] = full(dome)[px[uv_used, 1], px[uv_used, 0]]
E = np.vstack([allt[:, [0, 1]], allt[:, [1, 2]], allt[:, [2, 0]]]); E = np.vstack([E, E[:, ::-1]])
Ad = sparse.csr_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (nv, nv)); Ad.data[:] = 1
L = sparse.diags(1 / np.maximum(1, np.asarray(Ad.sum(1)).ravel())) @ Ad
G[:, 0] *= .12
extrem = sum(bw[k] for k in ['head', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'foot', 'ball']) > .6
G[extrem] = 0; G[extrem, 0] = 1
for _ in range(7): G = .4 * G + .6 * (L @ G)
G[extrem] = 0; G[extrem, 0] = 1
G /= np.maximum(1e-9, G.sum(1, keepdims=True))
def top4(X):
    o = np.argsort(-X, 1)[:, :4]; w = np.take_along_axis(X, o, 1); w /= np.maximum(1e-9, w.sum(1, keepdims=True)); w8 = np.round(w * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    return o.astype('uint8'), w8.astype('uint8')

BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [f'{b}_{s}' for s in 'lr' for b in ['clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb_01', 'thumb_02', 'thumb_03', 'index_01', 'index_02', 'index_03', 'middle_01', 'middle_02', 'middle_03', 'ring_01', 'ring_02', 'ring_03', 'pinky_01', 'pinky_02', 'pinky_03', 'thigh', 'calf', 'foot', 'ball']]
Wb = np.column_stack([W[:, bones.index(b)] for b in BONES]); Wb[:, 0] += W[:, bones.index('Root')] if 'Root' in bones else 0
Wb[Wb.sum(1) == 0, 0] = 1
for _ in range(2): Wb = np.where(extrem[:, None], Wb, .5 * Wb + .5 * (L @ Wb))
SC = 3000
from parts import build_parts, neck, wear_v
def shape_out(sex):
    ln, bg = bodies(sex); ln, bg = ln.copy(), bg.copy()
    # wygładzenie sutków i pępka, żeby skóra nie kłóciła się z mięśniami
    ch = (np.abs(v0[:, 1] - 4.7) < 1.0) & (v0[:, 2] > .4) & (np.abs(v0[:, 0]) < 2) & (bw['upperarm'] < .2)
    nav = (np.abs(big[:, 1] - 2.6) < .35) & (np.abs(big[:, 0]) < .35) & (big[:, 2] > .3)
    for X in (ln, bg):
        for _ in range(12): X[ch | nav] = .5 * X[ch | nav] + .5 * (L @ X)[ch | nav]
    raw = (ln.copy(), bg.copy())
    ln, bg = (neck(X, joint(X, rig['head']['head']), bw) for X in (ln, bg))
    for X in (ln, bg):
        hy = joint(raw[0], rig['head']['head'])[1]; nk = (np.asarray(Ad.sum(1)).ravel() > 0) & (bw['head'] + bw['neck'] > .3) & (X[:, 1] > hy - 1.05) & (X[:, 1] < hy + .2)
        for _ in range(10): X[nk] = .5 * X[nk] + .5 * (L @ X)[nk]
    dd = .6 * dv + .4 * (L @ dv)
    bg += normals(bg, allt) * (dd * 1.05 * (1.0 if sex == 'male' else .45))[:, None]
    n0, n1_ = normals(ln, allt), normals(bg, allt)
    J = [[joint(X, rig[b]['head']) for b in BONES] + [joint(X, rig['hand_' + s]['tail']) for s in 'lr'] for X in (ln, bg)]
    pr = build_parts(ln, bg, [dict(zip(BONES, j)) for j in J], dict(big=big, faces=faces, use=use, bw=bw, Wb=Wb, G=G, dv=dv, raw=raw, eyes=[groups_v[f'helper-{e}-eye'] for e in 'lr'], BONES=BONES, nv=nv))
    cat = lambda a, k: np.vstack([a[vid]] + [p[k] for p in pr])
    o = b''.join([np.round(cat(ln, 'ln') * SC).astype('<i2').tobytes(), np.round(cat(bg, 'bg') * SC).astype('<i2').tobytes(),
        np.round(cat(n0, 'n0') * 127).astype('i1').tobytes(), np.round(cat(n1_, 'n1') * 127).astype('i1').tobytes(), np.array(J, '<f4').tobytes()])
    open(f'{OUT}/{sex}.bin', 'wb').write(o); return pr
shape_out('female'); parts = shape_out('male')
bi, bwt = top4(Wb); gi, gw = top4(G)
UV = [np.clip(vt[uid] * [1, -1] + [0, 1], 0, 1)]; BI, BW, GI, GW = [bi[vid]], [bwt[vid]], [gi[vid]], [gw[vid]]
EX = [np.column_stack([np.clip(dv[vid] / .15, 0, 1), 0 * vid, np.clip((wear_v(big, bw)[vid] + .5) / 2, 0, 1), 0 * vid])]; TR = [tris]; n = len(vid)
for p in parts:
    b4, w4 = top4(p['W']); g4, h4 = top4(p['G']); k = len(p['ln'])
    UV.append(p['uv']); BI.append(b4); BW.append(w4); GI.append(g4); GW.append(h4)
    EX.append(np.column_stack([np.clip(p.get('dome', np.zeros(k)) / .15, 0, 1), np.full(k, p['mat'] * 40 / 255), np.ones(k), np.zeros(k)])); TR.append(p['tris'] + n); n += k
tris = np.vstack(TR); assert n < 65536
open(f'{OUT}/mesh.bin', 'wb').write(b''.join([struct.pack('<II', n, tris.size), np.round(np.vstack(UV) * 65535).astype('<u2').tobytes(),
    *[np.vstack(x).astype('uint8').tobytes() for x in (BI, BW, GI, GW)], np.round(np.vstack(EX) * 255).astype('uint8').tobytes(), tris.astype('<u2').tobytes()]))
par = [BONES.index(rig[b]['parent']) if rig[b]['parent'] in BONES else -1 for b in BONES]
json.dump({'bones': BONES, 'parent': par, 'scale': SC, 'groups': GROUPS}, open(f'{OUT}/rig.json', 'w'))
print('wierzchołki', n, 'trójkąty', len(tris))
