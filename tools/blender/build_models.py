"""Noël Momo - génération des modèles 3D low-poly du chapitre 7 (La Tournée).

À exécuter dans Blender (testé avec 5.3) : Scripting > Ouvrir > Exécuter,
ou en ligne de commande : blender --background --python build_models.py -- <dossier_sortie>

Conventions (repère Blender) : Z vers le haut, l'avant du modèle regarde +Y, unité = mètre,
origine au sol au centre de l'emprise. À l'export, (x, y, z) Blender -> (x, z, -y) jeu :
le haut devient +Y et l'avant devient -Z, comme dans ciel-libre.

Chaque modèle est exporté en JSON (voir docs/GDD.md) : triangles à facettes, une normale
et une couleur par sommet, Float32 little-endian en base64. Les surfaces lumineuses
(fenêtres, lanternes, étoile) sont regroupées dans un second tampon « glow » à dessiner
avec une émission forte. « anchors » donne des points utiles (bouche de cheminée...).
"""
import bpy, bmesh, math, json, base64, struct, os, sys
from mathutils import Vector, Matrix

OUT = None
if '--' in sys.argv:
    a = sys.argv[sys.argv.index('--') + 1:]
    if a: OUT = a[0]
if OUT is None:
    OUT = globals().get('NM_OUT') or os.path.join(os.path.expanduser('~'), 'Documents', 'noel-momo-blender')
os.makedirs(OUT, exist_ok=True)

# ---------- palette ----------
P = {
    'rouge': (0.80, 0.10, 0.12), 'rouge_f': (0.55, 0.06, 0.08), 'or': (0.98, 0.76, 0.25), 'blanc': (0.95, 0.95, 0.97),
    'neige': (0.92, 0.95, 1.00), 'brun': (0.45, 0.28, 0.16), 'brun_c': (0.66, 0.46, 0.30), 'brun_f': (0.28, 0.17, 0.10),
    'noir': (0.08, 0.08, 0.10), 'peau': (0.95, 0.74, 0.60), 'sapin': (0.10, 0.36, 0.20), 'sapin_c': (0.16, 0.48, 0.26),
    'brique': (0.62, 0.26, 0.20), 'pierre': (0.62, 0.62, 0.66), 'pierre_f': (0.42, 0.43, 0.48), 'bleu': (0.30, 0.45, 0.70),
    'vert': (0.20, 0.55, 0.35), 'creme': (0.93, 0.86, 0.70), 'ardoise': (0.25, 0.28, 0.34), 'tuile': (0.55, 0.20, 0.15),
    'fenetre': (1.00, 0.82, 0.45), 'metal': (0.20, 0.22, 0.26), 'ruban': (0.98, 0.80, 0.20), 'violet': (0.45, 0.25, 0.65),
    'gris_beton': (0.55, 0.55, 0.58), 'bois': (0.55, 0.36, 0.20),
}


class Model:
    """Accumule des pièces dans un bmesh ; chaque face garde sa couleur et son drapeau glow."""
    def __init__(self, name):
        self.name = name; self.bm = bmesh.new(); self.cols = []; self.anchors = {}
        self.col_layer = self.bm.faces.layers.int.new('col'); self.glow_layer = self.bm.faces.layers.int.new('glow')

    def _cid(self, rgb):
        rgb = tuple(round(c, 4) for c in rgb)
        if rgb not in self.cols: self.cols.append(rgb)
        return self.cols.index(rgb)

    def _finish(self, verts, rgb, glow, loc, rot):
        verts = list(verts)
        if rot:
            for axis, ang in rot:
                bmesh.ops.rotate(self.bm, verts=verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(ang), 3, axis))
        bmesh.ops.translate(self.bm, verts=verts, vec=Vector(loc))
        faces = {f for v in verts for f in v.link_faces}
        cid = self._cid(rgb)
        for f in faces:
            f[self.col_layer] = cid; f[self.glow_layer] = 1 if glow else 0
        return verts

    def box(self, loc, size, rgb, glow=False, rot=None, taper=1.0):
        r = bmesh.ops.create_cube(self.bm, size=1.0)
        vs = r['verts']
        for v in vs:
            t = taper if v.co.z > 0 else 1.0
            v.co.x *= size[0] * t; v.co.y *= size[1] * t; v.co.z *= size[2]
        return self._finish(vs, rgb, glow, loc, rot)

    def cyl(self, loc, r1, r2, depth, rgb, seg=8, glow=False, rot=None):
        r = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
        return self._finish(r['verts'], rgb, glow, loc, rot)

    def sphere(self, loc, rad, rgb, seg=8, rings=5, scale=(1, 1, 1), glow=False, rot=None):
        r = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=rings, radius=rad)
        for v in r['verts']:
            v.co.x *= scale[0]; v.co.y *= scale[1]; v.co.z *= scale[2]
        return self._finish(r['verts'], rgb, glow, loc, rot)

    def prism(self, loc, w, d, h, rgb, glow=False, rot=None):
        """Toit à deux pans : largeur w (X), profondeur d (Y), faîtage le long de Y, hauteur h."""
        bm = self.bm; x, y = w / 2, d / 2
        pts = [(-x, -y, 0), (x, -y, 0), (0, -y, h), (-x, y, 0), (x, y, 0), (0, y, h)]
        v = [bm.verts.new(p) for p in pts]
        for f in [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]:
            bm.faces.new([v[i] for i in f])
        return self._finish(v, rgb, glow, loc, rot)

    def anchor(self, name, loc_blender):
        x, y, z = loc_blender; self.anchors[name] = [round(x, 3), round(z, 3), round(-y, 3)]

    def export(self):
        bm = self.bm
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        tri = bmesh.ops.triangulate(bm, faces=bm.faces[:])
        base, glow = bytearray(), bytearray(); nb = ng = 0
        mn = [1e9] * 3; mx = [-1e9] * 3
        for f in bm.faces:
            n = f.normal; rgb = self.cols[f[self.col_layer]]
            nn = (n.x, n.z, -n.y)
            buf = glow if f[self.glow_layer] else base
            for v in f.verts:
                p = (v.co.x, v.co.z, -v.co.y)
                for i in range(3): mn[i] = min(mn[i], p[i]); mx[i] = max(mx[i], p[i])
                buf += struct.pack('<9f', *p, *nn, *rgb)
            if f[self.glow_layer]: ng += 3
            else: nb += 3
        d = {'name': self.name, 'vertexCount': nb, 'stride': 9,
             'layout': 'x y z nx ny nz r g b (float32, little-endian)',
             'bounds': {'min': [round(c, 3) for c in mn], 'max': [round(c, 3) for c in mx]},
             'anchors': self.anchors, 'data': base64.b64encode(bytes(base)).decode('ascii')}
        if ng: d['glow'] = {'vertexCount': ng, 'data': base64.b64encode(bytes(glow)).decode('ascii')}
        with open(os.path.join(OUT, self.name + '.json'), 'w') as fh: json.dump(d, fh, separators=(',', ':'))
        # aperçu dans la scène Blender
        me = bpy.data.meshes.new(self.name); bm.to_mesh(me)
        ob = bpy.data.objects.new(self.name, me); SCENE.collection.objects.link(ob)
        mats = []
        for i, c in enumerate(self.cols):
            m = bpy.data.materials.new(self.name + '_c%d' % i); m.diffuse_color = (*c, 1); mats.append(m); me.materials.append(m)
        for poly, f in zip(me.polygons, bm.faces):
            poly.material_index = f[self.col_layer]
        bm.free()
        return ob, nb // 3 + ng // 3


# =================== MODÈLES ===================
def traineau():
    m = Model('traineau')
    # caisse
    m.box((0, -0.2, 0.75), (1.5, 2.2, 0.7), P['rouge'])
    m.box((0, 0.95, 0.85), (1.5, 0.5, 0.9), P['rouge'], taper=0.85)       # avant relevé
    m.box((0, 1.25, 1.25), (1.3, 0.25, 0.5), P['rouge'], rot=[('X', -25)])  # proue
    m.box((0, -1.25, 1.2), (1.5, 0.25, 1.1), P['rouge_f'])                  # dossier
    for sx in (-1, 1):
        m.box((sx * 0.76, -0.1, 1.12), (0.06, 2.5, 0.08), P['or'])         # liseré doré
    m.box((0, -0.55, 1.05), (1.3, 0.8, 0.12), P['rouge_f'])                 # banquette
    # patins
    for sx in (-1, 1):
        m.box((sx * 0.6, 0, 0.06), (0.1, 3.0, 0.08), P['or'])
        m.cyl((sx * 0.6, 1.55, 0.25), 0.22, 0.22, 0.08, P['or'], seg=8, rot=[('Y', 90)])
        for y in (-0.9, 0.0, 0.9):
            m.box((sx * 0.6, y, 0.25), (0.07, 0.07, 0.4), P['or'])
    # hotte de cadeaux à l'arrière
    m.sphere((0, -1.0, 1.55), 0.55, P['brun_c'], seg=8, rings=6, scale=(1.1, 0.9, 1.0))
    m.box((0.25, -0.85, 2.0), (0.3, 0.3, 0.3), P['vert'], rot=[('Z', 20)])
    m.box((-0.2, -1.05, 2.05), (0.32, 0.32, 0.32), P['bleu'], rot=[('Z', -15)])
    m.box((0.0, -1.2, 2.25), (0.25, 0.25, 0.25), P['violet'])
    # lanterne avant
    m.cyl((0.65, 1.3, 1.5), 0.02, 0.02, 0.4, P['metal'], seg=6)
    m.box((0.65, 1.3, 1.75), (0.14, 0.14, 0.18), P['fenetre'], glow=True)
    m.anchor('siege', (0, -0.55, 1.11)); m.anchor('attelage', (0, 1.6, 0.6)); m.anchor('lancer', (0, -1.0, 1.6))
    return m


def renne(name='renne', nez=P['noir']):
    m = Model(name)
    m.sphere((0, 0, 1.05), 0.45, P['brun'], seg=8, rings=6, scale=(0.75, 1.5, 0.75))   # corps
    m.sphere((0, -0.55, 1.05), 0.2, P['creme'], seg=6, rings=4)                          # queue (arrière)
    m.box((0, 0.55, 1.35), (0.28, 0.3, 0.6), P['brun'], rot=[('X', 30)])                 # cou
    m.box((0, 0.8, 1.68), (0.3, 0.5, 0.3), P['brun_c'])                                   # tête
    m.box((0, 1.08, 1.62), (0.2, 0.15, 0.18), P['brun_c'])                                # museau
    m.sphere((0, 1.17, 1.64), 0.07, nez, seg=6, rings=4, glow=(name == 'rodolphe'))
    for sx in (-1, 1):
        m.box((sx * 0.1, 0.92, 1.77), (0.04, 0.04, 0.04), P['noir'])                      # yeux
        m.box((sx * 0.17, 0.72, 1.85), (0.06, 0.12, 0.16), P['brun'], rot=[('Y', sx * 40)])  # oreilles
        m.cyl((sx * 0.12, 0.75, 2.0), 0.025, 0.02, 0.35, P['brun_c'], seg=5, rot=[('Y', sx * 25)])   # bois
        m.cyl((sx * 0.22, 0.85, 2.12), 0.02, 0.015, 0.22, P['brun_c'], seg=5, rot=[('X', -50)])
        for y in (-0.45, 0.4):
            m.box((sx * 0.18, y, 0.45), (0.1, 0.1, 0.85), P['brun_f'])                    # pattes
            m.box((sx * 0.18, y + 0.02, 0.04), (0.12, 0.14, 0.08), P['noir'])             # sabots
    m.box((0, 0.5, 1.2), (0.36, 0.12, 0.1), P['rouge'], rot=[('X', 30)])                 # collier
    m.sphere((0, 0.6, 1.07), 0.07, P['or'], seg=6, rings=4)                               # grelot
    m.anchor('harnais', (0, 0.0, 1.35))
    return m


def pere_noel():
    m = Model('pere-noel')
    m.box((0, 0, 0.35), (0.7, 0.6, 0.7), P['rouge'], taper=0.85)       # corps
    m.box((0, 0, 0.32), (0.74, 0.62, 0.1), P['noir'])                  # ceinture
    m.box((0, 0.31, 0.32), (0.14, 0.03, 0.12), P['or'])                # boucle
    m.box((0, 0.2, 0.08), (0.62, 0.7, 0.18), P['rouge_f'])             # jambes (assis)
    for sx in (-1, 1):
        m.box((sx * 0.18, 0.52, 0.05), (0.18, 0.22, 0.12), P['noir'])  # bottes
        m.box((sx * 0.42, 0.12, 0.45), (0.16, 0.5, 0.16), P['rouge'], rot=[('X', 20)])   # bras
        m.sphere((sx * 0.42, 0.38, 0.38), 0.08, P['blanc'], seg=6, rings=4)              # gants
    m.sphere((0, 0, 0.92), 0.22, P['peau'], seg=8, rings=6)            # tête
    m.sphere((0, 0.1, 0.8), 0.22, P['blanc'], seg=8, rings=5, scale=(1.0, 0.7, 1.1))  # barbe
    m.sphere((0, 0.2, 0.93), 0.04, P['rouge'], seg=6, rings=4)         # nez
    m.cyl((0, 0, 1.08), 0.24, 0.24, 0.08, P['blanc'], seg=10)          # bord du bonnet
    m.cyl((0, -0.05, 1.28), 0.21, 0.03, 0.4, P['rouge'], seg=8, rot=[('X', -20)])
    m.sphere((0, -0.13, 1.47), 0.07, P['blanc'], seg=6, rings=4)
    return m


def pere_fouettard():
    """Passager du traîneau, assis à côté du Père Noël : manteau brun et noir, barbe noire, chapeau, fagot de brindilles."""
    m = Model('pere-fouettard'); manteau, sombre, barbe, chapeau = (0.36, 0.23, 0.15), (0.20, 0.13, 0.10), (0.10, 0.09, 0.10), (0.15, 0.13, 0.15)
    m.box((0, 0, 0.36), (0.66, 0.56, 0.72), manteau, taper=0.88)        # manteau
    m.box((0, 0.27, 0.40), (0.10, 0.05, 0.56), sombre)                  # boutonnage
    m.box((0, 0, 0.30), (0.70, 0.60, 0.09), P['noir'])                  # ceinture
    m.box((0, 0.30, 0.30), (0.12, 0.03, 0.11), P['metal'])
    m.box((0, 0.2, 0.08), (0.58, 0.7, 0.18), sombre)                    # jambes (assis)
    for sx in (-1, 1):
        m.box((sx * 0.17, 0.54, 0.05), (0.18, 0.24, 0.12), P['noir'])   # bottes
        m.box((sx * 0.40, 0.12, 0.45), (0.15, 0.5, 0.15), manteau, rot=[('X', 20)])
        m.sphere((sx * 0.40, 0.38, 0.38), 0.08, sombre, seg=6, rings=4)   # moufles
    m.box((0, 0, 0.75), (0.52, 0.46, 0.12), P['rouge_f'])               # écharpe (cadeau du Père Noël)
    m.sphere((0, 0, 0.96), 0.21, P['peau'], seg=8, rings=6)
    m.sphere((0, 0.10, 0.84), 0.21, barbe, seg=8, rings=5, scale=(0.95, 0.7, 1.25))
    m.sphere((0, 0.20, 0.97), 0.045, (0.86, 0.55, 0.45), seg=6, rings=4)
    for sx in (-1, 1): m.box((sx * 0.08, 0.195, 1.045), (0.10, 0.04, 0.03), barbe, rot=[('Y', sx * 18)])   # sourcils
    m.cyl((0, 0, 1.12), 0.36, 0.36, 0.05, chapeau, seg=12)              # bord du chapeau
    m.cyl((0, 0, 1.28), 0.22, 0.17, 0.30, chapeau, seg=10)
    m.cyl((0, 0, 1.17), 0.225, 0.22, 0.06, P['rouge_f'], seg=10)        # ruban
    for k in range(5):                                                  # fagot tenu dans la main droite
        m.cyl((0.40 + (k - 2) * 0.025, 0.42, 0.66), 0.014, 0.022, 0.72, P['bois'] if k % 2 else P['brun_f'], seg=4, rot=[('Y', (k - 2) * 5)])
    m.cyl((0.40, 0.42, 0.46), 0.075, 0.075, 0.06, P['ruban'], seg=6)
    return m


def maison(name, w, d, h, mur, toit, cheminee_x, porte=P['vert'], etages=1):
    m = Model(name)
    m.box((0, 0, h / 2), (w, d, h), mur)
    rh = w * 0.45
    m.prism((0, 0, h), w + 0.6, d + 0.6, rh, toit)
    m.prism((0, 0, h + 0.12), w + 0.5, d + 0.5, rh, P['neige'])        # neige sur le toit
    # cheminée sur le pan de toit (le faîtage est le long de Y)
    cx = cheminee_x; roof_z = h + rh * (1 - abs(cx) / ((w + 0.6) / 2))
    ch_top = roof_z + 1.1
    m.box((cx, -d * 0.2, (roof_z - 0.3 + ch_top) / 2), (0.8, 0.8, ch_top - roof_z + 0.3), P['brique'])
    m.box((cx, -d * 0.2, ch_top + 0.05), (0.95, 0.95, 0.12), P['pierre_f'])
    m.box((cx, -d * 0.2, ch_top + 0.12), (0.55, 0.55, 0.04), P['noir'])   # bouche
    m.anchor('cheminee', (cx, -d * 0.2, ch_top + 0.12))
    # porte et fenêtres (façade avant = +Y)
    m.box((0, d / 2 + 0.03, 1.0), (1.0, 0.08, 2.0), porte)
    m.box((0, d / 2 + 0.06, 2.15), (1.2, 0.2, 0.12), P['neige'])
    lv = [1.6 + i * 2.6 for i in range(etages)]
    for z in lv:
        for x in (-w * 0.3, w * 0.3):
            if z == 1.6 and abs(x) < 0.9: continue
            m.box((x, d / 2 + 0.03, z), (0.9, 0.06, 1.0), P['fenetre'], glow=True)
            m.box((x, d / 2 + 0.07, z - 0.55), (1.05, 0.14, 0.1), P['blanc'])
        for y in (-d * 0.25, d * 0.25):
            for sx in (-1, 1):
                m.box((sx * (w / 2 + 0.03), y, z), (0.06, 0.8, 0.9), P['fenetre'], glow=True)
    m.box((0, -d / 2 - 0.03, lv[0]), (0.9, 0.06, 1.0), P['fenetre'], glow=True)
    return m


def immeuble():
    m = Model('immeuble'); w, d, h = 10, 10, 18
    m.box((0, 0, h / 2), (w, d, h), P['pierre'])
    m.box((0, 0, h + 0.3), (w + 0.4, d + 0.4, 0.6), P['pierre_f'])
    m.box((0, 0, h + 0.65), (w, d, 0.1), P['neige'])
    m.box((2.5, -2, h + 1.4), (0.9, 0.9, 1.6), P['brique'])
    m.box((2.5, -2, h + 2.25), (0.6, 0.6, 0.04), P['noir'])
    m.anchor('cheminee', (2.5, -2, h + 2.25))
    m.box((0, d / 2 + 0.03, 1.4), (2.2, 0.1, 2.8), P['ardoise'])
    import random; rnd = random.Random(7)
    for fz in range(1, 6):
        z = 1.5 + fz * 3.0
        for i in range(4):
            x = -3.6 + i * 2.4
            for (px, py, sx, sy) in ((x, d / 2 + 0.03, 1.2, 0.06), (x, -d / 2 - 0.03, 1.2, 0.06), (w / 2 + 0.03, x, 0.06, 1.2), (-w / 2 - 0.03, x, 0.06, 1.2)):
                on = rnd.random() < 0.6
                m.box((px, py, z), (sx, sy, 1.5), P['fenetre'] if on else P['ardoise'], glow=on)
    return m


def eglise():
    m = Model('eglise')
    m.box((0, -3, 4), (8, 14, 8), P['creme'])
    m.prism((0, -3, 8), 9, 14.6, 4.5, P['ardoise'])
    m.prism((0, -3, 8.15), 8.6, 14.4, 4.4, P['neige'])
    m.box((0, 5.5, 7), (4, 4, 14), P['creme'])
    m.box((0, 5.5, 14.3), (4.4, 4.4, 0.6), P['pierre_f'])
    m.cyl((0, 5.5, 18.5), 2.9, 0.05, 8, P['ardoise'], seg=4, rot=[('Z', 45)])
    m.box((0, 5.5, 23.0), (0.15, 0.15, 1.4), P['or']); m.box((0, 5.5, 23.2), (0.8, 0.15, 0.15), P['or'])
    m.cyl((0, 7.52, 11.5), 0.8, 0.8, 0.1, P['blanc'], seg=12, rot=[('X', 90)])   # horloge
    m.box((0, 7.54, 1.8), (1.6, 0.1, 3.4), P['brun_f'])
    for y in (-8, -5, -2, 1):
        for sx in (-1, 1):
            m.box((sx * 4.03, y, 4.5), (0.06, 1.0, 2.6), P['fenetre'], glow=True)
    m.box((-2.5, -9, 9.5), (0.8, 0.8, 2.5), P['pierre_f'])
    m.box((-2.5, -9, 10.78), (0.5, 0.5, 0.04), P['noir'])
    m.anchor('cheminee', (-2.5, -9, 10.78))
    return m


def sapin(name='sapin', s=1.0, deco=False):
    m = Model(name)
    m.cyl((0, 0, 0.5 * s), 0.25 * s, 0.2 * s, 1.0 * s, P['brun'], seg=6)
    for i, (r, z, hh) in enumerate(((2.0, 1.0, 2.6), (1.6, 2.6, 2.3), (1.15, 4.0, 2.0), (0.7, 5.2, 1.6))):
        m.cyl((0, 0, (z + hh / 2) * s), r * s, 0.05 * s, hh * s, P['sapin'] if i % 2 == 0 else P['sapin_c'], seg=7, rot=[('Z', i * 23)])
        m.cyl((0, 0, (z + hh * 0.62) * s), r * 0.55 * s, 0.04 * s, hh * 0.25 * s, P['neige'], seg=7, rot=[('Z', i * 23)])
    if deco:
        import random; rnd = random.Random(3)
        cols = [P['rouge'], P['or'], P['bleu'], P['violet'], P['blanc']]
        for k in range(46):
            z = rnd.uniform(1.3, 6.2); r = max(0.25, 2.1 * (1 - (z - 1.0) / 5.8)) * 0.92
            a = rnd.uniform(0, 6.283)
            m.sphere((math.cos(a) * r * s, math.sin(a) * r * s, z * s), 0.13 * s, cols[k % 5], seg=6, rings=4, glow=(k % 3 == 0))
        m.sphere((0, 0, 7.05 * s), 0.38 * s, P['or'], seg=5, rings=3, scale=(1, 0.4, 1), glow=True)   # étoile
        for k in range(3):
            m.box((rnd.uniform(-1.5, 1.5) * s, rnd.uniform(-1.5, 1.5) * s, 0.3 * s), (0.6 * s, 0.6 * s, 0.6 * s), cols[k], rot=[('Z', k * 30)])
    return m


def cadeau():
    m = Model('cadeau')
    m.box((0, 0, 0.25), (0.5, 0.5, 0.5), P['rouge'])
    m.box((0, 0, 0.25), (0.52, 0.1, 0.52), P['ruban'])
    m.box((0, 0, 0.25), (0.1, 0.52, 0.52), P['ruban'])
    m.sphere((0.07, 0, 0.55), 0.09, P['ruban'], seg=6, rings=4, scale=(1.3, 0.6, 0.7))
    m.sphere((-0.07, 0, 0.55), 0.09, P['ruban'], seg=6, rings=4, scale=(1.3, 0.6, 0.7))
    return m


def lampadaire():
    m = Model('lampadaire')
    m.cyl((0, 0, 0.15), 0.18, 0.14, 0.3, P['metal'], seg=8)
    m.cyl((0, 0, 2.0), 0.06, 0.06, 3.8, P['metal'], seg=6)
    m.box((0, 0, 4.1), (0.4, 0.4, 0.5), P['fenetre'], glow=True, taper=1.2)
    m.cyl((0, 0, 4.45), 0.32, 0.05, 0.25, P['metal'], seg=4, rot=[('Z', 45)])
    m.cyl((0, 0, 3.6), 0.02, 0.02, 0.6, P['rouge'], seg=4, rot=[('X', 90)])
    return m


def montagne(name, pics, seed, rayon=100.0, anneaux=11, segs=30, sapins=16, refuge=None):
    """Montagne low-poly : relief en anneaux (rayon 100), somme de pics (x, y, hauteur, largeur), arêtes rocheuses,
    neige sur les pentes douces et les hauteurs, sapins au pied. refuge = (angle, distance) : petit chalet éclairé."""
    import random
    from mathutils import noise
    m = Model(name); rnd = random.Random(seed); off = Vector((seed * 7.3, seed * 3.1, 0.0))

    def relief(x, y):
        d = math.hypot(x, y) / rayon
        h = 0.0
        for px, py, ph, pw in pics:
            r = math.hypot(x - px, y - py) / pw
            crete = 1 + 0.28 * math.sin(math.atan2(y - py, x - px) * 5 + seed + r * 2.2)     # arêtes et couloirs
            h = max(h, ph * max(0.0, 1 - r / crete) ** 1.25)
        n = noise.noise(Vector((x, y, 0)) * 0.045 + off) * 9 + noise.noise(Vector((x, y, 0)) * 0.11 + off) * 4
        bord = max(0.0, min(1.0, (1 - d) / 0.35))
        return max(0.0, (h + n * (0.35 + h / 90) + 5) * bord)

    grid = []
    for i in range(anneaux + 1):
        r = rayon * (i / anneaux) ** 0.9
        if i == 0:
            grid.append([m.bm.verts.new((0, 0, relief(0, 0)))]); continue
        ring = []
        for k in range(segs):
            a = (k + (0.5 if i % 2 else 0) + rnd.uniform(-0.18, 0.18)) / segs * math.tau
            rr = r * (1 + (rnd.uniform(-0.03, 0.03) if i < anneaux else 0))
            x, y = math.cos(a) * rr, math.sin(a) * rr
            ring.append(m.bm.verts.new((x, y, relief(x, y) if i < anneaux else -8.0)))
        grid.append(ring)
    faces = [m.bm.faces.new((grid[0][0], grid[1][k], grid[1][(k + 1) % segs])) for k in range(segs)]
    for i in range(1, anneaux):
        a, b = grid[i], grid[i + 1]; dec = 1 if i % 2 else 0
        for k in range(segs):
            k1 = (k + 1) % segs
            if dec: tris = ((a[k], b[k], b[k1]), (a[k], b[k1], a[k1]))
            else: tris = ((a[k], b[k], a[k1]), (a[k1], b[k], b[k1]))
            faces += [m.bm.faces.new(t) for t in tris]
    haut = max(p[2] for p in pics)
    roche = [(0.40, 0.42, 0.50), (0.34, 0.36, 0.45), (0.47, 0.48, 0.55)]
    neige = [(0.90, 0.94, 1.00), (0.84, 0.89, 0.98)]
    for f in faces:
        f.normal_update(); z = f.calc_center_median().z; up = abs(f.normal.z)
        limite = haut * (0.50 + 0.16 * noise.noise(f.calc_center_median() * 0.06 + off))      # limite irrégulière des neiges
        enneige = up > 0.70 or (z > limite and up > 0.20) or z < haut * 0.12
        rgb = neige[0 if up > 0.7 else 1] if enneige else roche[rnd.randrange(3)]
        f[m.col_layer] = m._cid(rgb); f[m.glow_layer] = 0
    n = 0; essais = 0
    while n < sapins and essais < 900:
        essais += 1; a = rnd.uniform(0, math.tau); d = rnd.uniform(0.55, 0.86) * rayon; x, y = math.cos(a) * d, math.sin(a) * d; z = relief(x, y)
        if z > haut * 0.26: continue
        t = rnd.uniform(6.0, 10.0); n += 1
        m.cyl((x, y, z + t * 0.45), t * 0.30, 0.05, t, P['sapin'] if n % 2 else P['sapin_c'], seg=5)
        m.cyl((x, y, z + t * 0.80), t * 0.15, 0.03, t * 0.34, P['neige'], seg=5)
    if refuge:
        a, d = refuge; x, y = math.cos(a) * d, math.sin(a) * d; z = relief(x, y); q = [('Z', math.degrees(a) - 90)]
        def pose(dx, dy, dz):
            c, s = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2); return (x + dx * c - dy * s, y + dx * s + dy * c, z + dz)
        m.box(pose(0, 0, 0.5), (9, 7, 7), P['bois'], rot=q); m.prism(pose(0, 0, 4), 11, 9, 4.5, P['neige'], rot=q)
        for sx in (-2.2, 2.2): m.box(pose(sx, 3.55, 1.6), (2.0, 0.2, 2.0), P['fenetre'], glow=True, rot=q)
    return m


MONTAGNES = lambda: [
    montagne('montagne-a', [(0, 0, 118, 88), (-38, 22, 62, 52)], 3),                                    # grand pic
    montagne('montagne-b', [(-30, -6, 92, 66), (32, 10, 104, 64), (0, 34, 50, 55)], 8, refuge=(-1.45, 62)),   # deux sommets et un refuge
    montagne('montagne-c', [(-48, 0, 52, 50), (-8, 8, 74, 60), (40, -6, 58, 56)], 14, sapins=26)]         # longue crête


def build_all():
    # Travaille dans une scène dédiée « NoelMomo » : le reste du fichier ouvert n'est pas touché.
    global SCENE
    SCENE = bpy.data.scenes.get('NoelMomo') or bpy.data.scenes.new('NoelMomo')
    for ob in list(SCENE.collection.objects):
        me = ob.data; bpy.data.objects.remove(ob, do_unlink=True)
        if me is not None and me.users == 0:
            for mt in list(me.materials):
                if mt and mt.users <= 1: bpy.data.materials.remove(mt)
            bpy.data.meshes.remove(me)
    # NM_SEULEMENT = 'montagnes' ou 'passagers' (variable globale) : ne régénère que ces modèles
    seul = globals().get('NM_SEULEMENT')
    models = MONTAGNES() if seul == 'montagnes' else [pere_noel(), pere_fouettard()] if seul == 'passagers' else [traineau(), renne(), renne('rodolphe', P['rouge']), pere_noel(), pere_fouettard(),
              maison('maison-a', 7, 6, 4.0, P['brique'], P['tuile'], 1.6),
              maison('maison-b', 5.5, 6, 6.6, P['bleu'], P['ardoise'], -1.2, P['rouge'], etages=2),
              maison('maison-c', 8, 7, 3.6, P['bois'], P['brun_f'], -2.0, P['vert']),
              immeuble(), eglise(), sapin(), sapin('sapin-geant', 2.6, True), cadeau(), lampadaire()] + MONTAGNES()
    report = {}; x = 0
    for m in models:
        ob, ntri = m.export(); ob.location.x = x; x += 240 if m.name.startswith('montagne') else 14; report[m.name] = ntri
    return report


report = build_all()
result = {'out': OUT, 'triangles': report}
print(result)
