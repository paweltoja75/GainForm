"""Kształty postaci (szczupła i maksymalna) oraz układy współrzędnych do malowania mięśni."""
import functools
from mh import *

v0, vt, faces, uvfaces, groups = load_obj()
T = target
LIMB = [f'{d}/{s}-{p}-muscle-incr' for s in 'lr' for d, p in [('arms', 'upperarm'), ('arms', 'upperarm-shoulder'), ('arms', 'lowerarm'), ('legs', 'upperleg'), ('legs', 'lowerleg')]]

@functools.lru_cache(None)
def bodies(sex='male'):
    base = v0 + T(f'macrodetails/caucasian-{sex}-young')
    U = lambda m, w: T(f'macrodetails/universal-{sex}-young-{m}muscle-{w}weight')
    P = lambda m, w, k: T(f'macrodetails/proportions/{sex}-young-{m}muscle-{w}weight-{k}proportions')
    lean = base + .5 * U('min', 'min') + .5 * U('average', 'average')
    k = 1.0 if sex == 'male' else .62
    big = base + U('max', 'average') + k * (1.25 * sum(T(x) for x in LIMB) + .9 * T('torso/torso-muscle-pectoral-incr') + 1.1 * T('torso/torso-muscle-dorsi-incr') + .5 * T('torso/torso-vshape-incr')) + (.25 * T('buttocks/buttocks-volume-incr'))
    if sex == 'male': big += .5 * P('max', 'average', 'ideal'); lean += .3 * P('min', 'min', 'ideal')
    return lean, big

rig = json.load(open(f'{ROOT}/rigs/standard/rig.game_engine.json')); rig = rig.get('bones', rig)
weights = json.load(open(f'{ROOT}/rigs/standard/weights.game_engine.json'))['weights']

def joint(V, spec):
    s = spec.get('strategy')
    if s == 'CUBE': return V[groups_v[spec['cube_name']]].mean(0)
    if s == 'VERTEX': return V[spec['vertex_index']]
    if s == 'MEAN': return V[spec['vertex_indices']].mean(0)
    raise ValueError(spec)

groups_v = {k: np.unique([i for f in fs for i in faces[f]]) for k, fs in groups.items()}

# ---- układy: x = |x| (lewa strona postaci), kończyny jako (kąt, położenie wzdłuż kości) ----
CH = {'ua': ('upperarm_l', 'lowerarm_l'), 'fa': ('lowerarm_l', 'hand_l'), 'th': ('thigh_l', 'calf_l'), 'ca': ('calf_l', 'foot_l')}

def frame(V, c):
    a, b = (joint(V, rig[k]['head']) for k in CH[c]); L = np.linalg.norm(b - a); ax = (b - a) / L
    f = np.array([0, 0, 1.]); f -= ax * (f @ ax); f /= np.linalg.norm(f)
    s = np.cross(f, ax); s *= np.sign(s[0]) or 1
    return a, L, ax, f, s

def limb(V, c, P, F=None):
    """θ w stopniach: 0 = przód, 90 = na zewnątrz, ±180 = tył, −90 = do środka. t: 0 = staw górny, 1 = dolny."""
    a, L, ax, f, s = F or frame(V, c); d = P - a; t = d @ ax / L
    r = np.hypot(d @ f, d @ s)
    return np.degrees(np.arctan2(d @ s, d @ f)), t, r
