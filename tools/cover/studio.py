"""lux.arcade – Fotostudio für die Spiel-Cover (Blender/Cycles, nur CPU nötig).
Kamera, Licht, Raum und Materialien aller Cover stehen hier; die Objekte stehen in motive.py.
Einheiten: ein Objekt ist etwa 2 bis 3 breit und steht bei (0, 0, 0) auf dem Boden, die Kamera schaut aus -Y."""
import math
import bpy
import bmesh
from mathutils import Matrix, Vector

RAD = math.radians
SCHRIFT = '/usr/share/fonts/truetype/crosextra/Carlito-Regular.ttf'


# ---------- Materialien ----------
def _mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']


def _rauschen(nt, scale, detail=4, verzerrt=0.0, dehnung=(1, 1, 1)):
    k, mp, n = (nt.nodes.new('ShaderNode' + t) for t in ('TexCoord', 'Mapping', 'TexNoise'))
    mp.inputs['Scale'].default_value = dehnung
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Distortion'].default_value = scale, detail, verzerrt
    nt.links.new(k.outputs['Object'], mp.inputs[0])
    nt.links.new(mp.outputs[0], n.inputs['Vector'])
    return n


def _rampe(nt, quelle, *stufen):
    r = nt.nodes.new('ShaderNodeValToRGB')
    e = r.color_ramp.elements
    while len(e) < len(stufen):
        e.new(.5)
    for el, (p, c) in zip(e, stufen):
        el.position, el.color = p, (*c, 1) if len(c) == 3 else c
    nt.links.new(quelle, r.inputs[0])
    return r


def onyx():
    m, nt, b = _mat('Onyx')
    n = _rauschen(nt, 1.6, 6, 1.2, (1, 1, 3))
    nt.links.new(_rampe(nt, n.outputs[0], (.42, (.0022, .002, .0018)), (.72, (.0075, .0068, .006))).outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .07
    b.inputs['IOR'].default_value = 1.55
    b.inputs['Coat Weight'].default_value = .5
    b.inputs['Coat Roughness'].default_value = .03
    return m


def tinte():
    """Mattes Schwarz für Zeichen auf Elfenbein (Onyx würde dort spiegeln und grau wirken)."""
    m, nt, b = _mat('Tinte')
    b.inputs['Base Color'].default_value = (.004, .0037, .0034, 1)
    b.inputs['Roughness'].default_value = .65
    b.inputs['Specular IOR Level'].default_value = .2
    return m


def messing():
    m, nt, b = _mat('Messing')
    b.inputs['Base Color'].default_value = (.84, .60, .29, 1)
    b.inputs['Metallic'].default_value = 1
    n = _rauschen(nt, 22, 3, 0, (1, 1, 9))
    r = nt.nodes.new('ShaderNodeMapRange')
    r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = .17, .29
    nt.links.new(n.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], b.inputs['Roughness'])
    return m


def elfenbein():
    m, nt, b = _mat('Elfenbein')
    n = _rauschen(nt, 2.2, 5, .8, (1, 1, 4))
    nt.links.new(_rampe(nt, n.outputs[0], (.3, (.76, .69, .58)), (.75, (.85, .785, .68))).outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .27
    b.inputs['Subsurface Weight'].default_value = .18
    b.inputs['Subsurface Radius'].default_value = (.09, .06, .035)
    return m


EMAIL = {'smaragd': (.012, .26, .095), 'gruen': (.004, .075, .026), 'rot': (.20, .006, .008), 'blau': (.008, .035, .16), 'nacht': (.006, .016, .06), 'bernstein': (.42, .13, .008), 'violett': (.06, .012, .14)}


def email(farbe):
    m, nt, b = _mat('Email ' + farbe)
    c = EMAIL[farbe]
    n = _rauschen(nt, 5, 4)
    nt.links.new(_rampe(nt, n.outputs[0], (.3, tuple(x * .7 for x in c)), (.8, tuple(x * 1.35 for x in c))).outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .2
    b.inputs['Coat Weight'].default_value = 1
    b.inputs['Coat Roughness'].default_value = .03
    return m


def glas(farbe=(1, 1, 1), rau=0.0, ior=1.45):
    m, nt, b = _mat('Glas')
    b.inputs['Base Color'].default_value = (*farbe, 1)
    b.inputs['Transmission Weight'].default_value = 1
    b.inputs['Roughness'].default_value = rau
    b.inputs['IOR'].default_value = ior
    # Glas wirft keinen Schatten auf seinen Inhalt (sonst bliebe er ohne Kaustik schwarz)
    lp, tr, mix, out = (nt.nodes.new('ShaderNode' + t) for t in ('LightPath', 'BsdfTransparent', 'MixShader', 'OutputMaterial'))
    nt.links.new(lp.outputs['Is Shadow Ray'], mix.inputs[0]); nt.links.new(b.outputs[0], mix.inputs[1]); nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.nodes.remove(nt.nodes['Material Output']); nt.links.new(mix.outputs[0], out.inputs[0])
    return m


def glut(farbe=(1, .55, .2), staerke=6):
    m, nt, b = _mat('Glut')
    b.inputs['Emission Color'].default_value = (*farbe, 1)
    b.inputs['Emission Strength'].default_value = staerke
    return m


# ---------- Bausteine (alle geben das Objekt zurück) ----------
def _neu(name, mesh, mat, ort=(0, 0, 0), dreh=(0, 0, 0), glatt=True):
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = ort, tuple(RAD(a) for a in dreh)
    if mat:
        o.data.materials.append(mat)
    if glatt and hasattr(mesh, 'polygons'):
        mesh.shade_smooth()
    return o


def fase(o, breite=.02, stufen=4, winkel=35):
    b = o.modifiers.new('Fase', 'BEVEL')
    b.width, b.segments, b.limit_method, b.angle_limit, b.harden_normals = breite, stufen, 'ANGLE', RAD(winkel), True
    return o


def _bm(name, bau):
    bm = bmesh.new()
    bau(bm)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def quader(mat, gr, ort=(0, 0, 0), dreh=(0, 0, 0), r=.04, stufen=5):
    me = _bm('Quader', lambda bm: bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((*gr, 1))))
    return fase(_neu('Quader', me, mat, ort, dreh), r, stufen)


def zylinder(mat, r, h, ort=(0, 0, 0), dreh=(0, 0, 0), r2=None, f=.015, n=96):
    me = _bm('Zylinder', lambda bm: bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h))
    o = _neu('Zylinder', me, mat, ort, dreh)
    return fase(o, f, 4) if f else o


def kugel(mat, r, ort=(0, 0, 0), dehn=(1, 1, 1), dreh=(0, 0, 0), n=64):
    me = _bm('Kugel', lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r))
    o = _neu('Kugel', me, mat, ort, dreh)
    o.scale = dehn
    return o


def drehkoerper(mat, profil, ort=(0, 0, 0), dreh=(0, 0, 0), n=128, glaetten=0, f=0):
    """profil: Punkte (Radius, Höhe) von unten nach oben."""
    def bau(bm):
        ringe = [[bm.verts.new((r * math.cos(t), r * math.sin(t), z)) for t in (2 * math.pi * i / n for i in range(n))] if r > 1e-5 else [bm.verts.new((0, 0, z))] for r, z in profil]
        for a, b in zip(ringe, ringe[1:]):
            for i in range(n):
                j = (i + 1) % n
                if len(a) == 1 and len(b) == 1:
                    break
                bm.faces.new([a[0], b[j], b[i]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if glaetten:
        profil = kurve(profil, glaetten)
    o = _neu('Drehkörper', _bm('Drehkörper', bau), mat, ort, dreh)
    if f:
        fase(o, f, 3)
    else:
        o.data.set_sharp_from_angle(angle=RAD(40))
    return o


def kurve(p, stufen=8, zu=False):
    """Catmull-Rom durch die Punkte p (beliebige Dimension)."""
    p = [Vector(q) for q in p]
    n, out = len(p), []
    for i in range(n if zu else n - 1):
        a, b, c, d = (p[(i - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]) if zu else (p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, n - 1)])
        for s in range(stufen):
            t = s / stufen
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not zu:
        out.append(p[-1])
    return [tuple(q) for q in out]


def ring(mat, R, r, ort=(0, 0, 0), dreh=(0, 0, 0), n=128):
    return rohr(mat, [(R * math.cos(t), R * math.sin(t), 0) for t in (2 * math.pi * i / n for i in range(n))], r, ort, dreh, zu=True)


def rohr(mat, punkte, r, ort=(0, 0, 0), dreh=(0, 0, 0), zu=False, radien=None):
    c = bpy.data.curves.new('Rohr', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', r, 10, True
    s = c.splines.new('POLY')
    s.points.add(len(punkte) - 1)
    for i, (q, p) in enumerate(zip(s.points, punkte)):
        q.co = (*p, 1)
        if radien:
            q.radius = radien[i]
    s.use_cyclic_u, s.use_smooth = zu, True
    return _neu('Rohr', c, mat, ort, dreh)


def platte(mat, umriss, dicke, ort=(0, 0, 0), dreh=(0, 0, 0), f=.015, loecher=()):
    """2D-Umriss (x, y) mit Dicke in z, Fase f. loecher: weitere Umrisse."""
    c = bpy.data.curves.new('Platte', 'CURVE')
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = '2D', 'BOTH', max(0, dicke / 2 - f), f, 4
    if f:
        c.offset = -f
    for u in (umriss, *loecher):
        s = c.splines.new('POLY')
        s.points.add(len(u) - 1)
        for q, p in zip(s.points, u):
            q.co = (p[0], p[1], 0, 1)
        s.use_cyclic_u = True
    o = _neu('Platte', c, mat, ort, dreh)
    m = bpy.data.meshes.new_from_object(o)
    bpy.data.objects.remove(o)
    o = _neu('Platte', m, mat, ort, dreh)
    m.materials.clear()
    m.materials.append(mat)
    m.set_sharp_from_angle(angle=RAD(50))
    return o


def text(mat, t, gr, ort=(0, 0, 0), dreh=(0, 0, 0), dicke=.02, f=.004, schrift=None):
    c = bpy.data.curves.new('Text', 'FONT')
    c.body, c.size, c.align_x, c.align_y, c.extrude, c.bevel_depth = t, gr, 'CENTER', 'CENTER', dicke / 2, f
    pfad = schrift or SCHRIFT
    c.font = next((x for x in bpy.data.fonts if bpy.path.abspath(x.filepath) == pfad), None) or bpy.data.fonts.load(pfad)
    return _neu('Text', c, mat, ort, dreh)


def netz(mat, ecken, flaechen, ort=(0, 0, 0), dreh=(0, 0, 0), f=0, unterteilt=0, glatt=True):
    me = bpy.data.meshes.new('Netz')
    me.from_pydata([tuple(v) for v in ecken], [], flaechen)
    me.update()
    o = _neu('Netz', me, mat, ort, dreh, glatt)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if unterteilt:
        s = o.modifiers.new('Glatt', 'SUBSURF')
        s.levels = s.render_levels = unterteilt
    if f:
        fase(o, f, 4, 20)
    return o


def verschmelzen(teile, voxel=.02, glatt=12):
    """Mehrere Teile zu einer weichen Form verbinden (für Figuren)."""
    akt = [bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())) for o in _frisch(teile)]
    bm = bmesh.new()
    for me, o in zip(akt, teile):
        me.transform(o.matrix_world)
        bm.from_mesh(me)
    me = bpy.data.meshes.new('Form')
    bm.to_mesh(me); bm.free()
    mat = teile[0].active_material
    for o in teile:
        bpy.data.objects.remove(o)
    o = _neu('Form', me, mat)
    r = o.modifiers.new('Netz', 'REMESH'); r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', voxel, True
    if glatt:
        s = o.modifiers.new('Weich', 'SMOOTH'); s.factor, s.iterations = .5, glatt
    return o


def _frisch(teile):
    bpy.context.view_layer.update()
    return teile


def abziehen(o, *werkzeuge, loeser='EXACT'):
    for w in werkzeuge:
        b = o.modifiers.new('Aus', 'BOOLEAN')
        b.object, b.operation, b.solver = w, 'DIFFERENCE', loeser
        w.hide_render = True
    ms = list(o.modifiers)
    if ms and any(m.type == 'BEVEL' for m in ms):  # Fase nach dem Ausschneiden
        i = next(i for i, m in enumerate(ms) if m.type == 'BEVEL')
        o.modifiers.move(i, len(ms) - 1)
    return o


def gruppe(teile, ort=(0, 0, 0), dreh=(0, 0, 0), mass=1):
    e = bpy.data.objects.new('Gruppe', None)
    bpy.context.collection.objects.link(e)
    for t in teile:
        t.parent = e
    e.location, e.rotation_euler, e.scale = ort, tuple(RAD(a) for a in dreh), (mass,) * 3
    return e


def rundeck(b, h, r, n=10):
    out = []
    for cx, cy, a in ((b / 2 - r, h / 2 - r, 0), (-b / 2 + r, h / 2 - r, 90), (-b / 2 + r, -h / 2 + r, 180), (b / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(RAD(a + 90 * i / n)), cy + r * math.sin(RAD(a + 90 * i / n))) for i in range(n + 1)]
    return out


def kreis(r, x=0, y=0, n=96):
    return [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def stern(R, r, zacken=5, dreh=90):
    return [((R if i % 2 == 0 else r) * math.cos(RAD(dreh + i * 180 / zacken)), (R if i % 2 == 0 else r) * math.sin(RAD(dreh + i * 180 / zacken))) for i in range(zacken * 2)]


# ---------- Studio ----------
def leeren():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _leuchtwand(name, ort, ziel, b, h, staerke, farbe=(1, .935, .84), weich=1.0):
    """Leuchtwand mit weich auslaufendem Rand; für die Kamera unsichtbar."""
    me = _bm(name, lambda bm: bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5))
    o = _neu(name, me, None, ort, glatt=False)
    o.scale = (b, h, 1)
    o.rotation_euler = (Vector(ziel) - Vector(ort)).to_track_quat('Z', 'Y').to_euler()
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    k, s, out, e = (nt.nodes.new('ShaderNode' + t) for t in ('TexCoord', 'SeparateXYZ', 'OutputMaterial', 'Emission'))
    nt.links.new(k.outputs['Object'], s.inputs[0])
    def rand(ach):
        a, mr = nt.nodes.new('ShaderNodeMath'), nt.nodes.new('ShaderNodeMapRange')
        a.operation = 'ABSOLUTE'; nt.links.new(s.outputs[ach], a.inputs[0])
        mr.interpolation_type = 'SMOOTHERSTEP'
        mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = .5, .5 - .5 * weich
        nt.links.new(a.outputs[0], mr.inputs[0]); return mr.outputs[0]
    p, q = nt.nodes.new('ShaderNodeMath'), nt.nodes.new('ShaderNodeMath')
    p.operation = q.operation = 'MULTIPLY'
    nt.links.new(rand('X'), p.inputs[0]); nt.links.new(rand('Y'), p.inputs[1])
    nt.links.new(p.outputs[0], q.inputs[0]); q.inputs[1].default_value = staerke
    e.inputs[0].default_value = (*farbe, 1)
    nt.links.new(q.outputs[0], e.inputs[1]); nt.links.new(e.outputs[0], out.inputs[0])
    o.data.materials.append(m)
    o.visible_camera = o.visible_shadow = False
    return o


def studio(zoom=1.0, hoehe=15, abstand=10.4, ziel=(0, 0, 1), licht=1.0, fill=1.0, see=1.0, blende=5.0, kante=1.0):
    sc = bpy.context.scene
    # Boden und Rückwand als Hohlkehle
    prof, R = [(-14, 0), (4.2, 0)], 3.2
    prof += [(4.2 + R * math.sin(RAD(a)), R - R * math.cos(RAD(a))) for a in range(6, 91, 6)] + [(4.2 + R, 16)]
    v = [(x, y, z) for y, z in prof for x in (-22, 22)]
    boden = netz(None, v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)])
    m, nt, b = _mat('Boden')
    b.inputs['Base Color'].default_value = (.034, .0343, .0345, 1)
    # Boden seidenmatt, nach oben in eine matte Rückwand auslaufend (sonst spiegeln sich die Leuchten darin)
    g, xyz = nt.nodes.new('ShaderNodeNewGeometry'), nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(g.outputs['Position'], xyz.inputs[0])
    for name, unten, oben in (('Roughness', .33, .9), ('Specular IOR Level', .42, .05)):
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'
        mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = 3.2, 5.6
        mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = unten, oben
        nt.links.new(xyz.outputs['Y'], mr.inputs[0]); nt.links.new(mr.outputs[0], b.inputs[name])
    boden.data.materials.append(m)
    w = bpy.data.worlds.new('Welt'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.021, .0212, .0212, 1)
    _leuchtwand('Haupt', (-4.5, -3.9, 4.5), (0, 0, .9), 3.6, 4.6, 19 * licht)
    _leuchtwand('Kante rechts', (4.9, 3.0, 3.6), (0, 0, 1), 1.5, 4.4, 24 * licht * kante)
    _leuchtwand('Kante links', (-4.2, 3.6, 3.4), (0, 0, 1), .7, 4.2, 14 * licht * kante, (1, .9, .76))
    _leuchtwand('Oben', (.5, 3.6, 5.7), (0, 0, .2), 5.2, 1.9, 11 * licht)
    _leuchtwand('Verlauf rechts', (4.6, -5.2, 2.6), (0, 0, 1), 3.6, 5, 1.5 * fill)
    _leuchtwand('Verlauf links', (-3.4, -6.6, 2.2), (0, 0, 1), 3.6, 5, 1.9 * fill)
    l = bpy.data.lights.new('Lichtsee', 'AREA'); l.energy, l.size, l.color = 85 * see, 4.5, (1, .97, .93)
    lo = bpy.data.objects.new('Lichtsee', l); bpy.context.collection.objects.link(lo)
    lo.visible_glossy = False
    lo.location = (0, 1.6, 5.6); lo.rotation_euler = (Vector((0, 7.2, 2.2)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
    # Kamera
    c = bpy.data.cameras.new('Kamera'); co = bpy.data.objects.new('Kamera', c); bpy.context.collection.objects.link(co)
    z = Vector(ziel); h = RAD(hoehe)
    co.location = z + Vector((0, -abstand * math.cos(h), abstand * math.sin(h)))
    co.rotation_euler = (z - co.location).to_track_quat('-Z', 'Y').to_euler()
    c.lens, c.dof.use_dof, c.dof.focus_distance, c.dof.aperture_fstop = 85 * zoom, True, abstand - .5, blende
    sc.camera = co


def rendern(pfad, groesse=1000, proben=192):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device, cy.samples, cy.use_adaptive_sampling, cy.adaptive_threshold = 'CPU', proben, True, .06
    cy.use_denoising, cy.denoiser = True, 'OPENIMAGEDENOISE'
    cy.max_bounces, cy.glossy_bounces, cy.transmission_bounces, cy.diffuse_bounces = 10, 5, 10, 3
    cy.sample_clamp_indirect, cy.blur_glossy, cy.caustics_reflective, cy.caustics_refractive = 6, .5, False, False
    vs = sc.view_settings
    vs.view_transform, vs.look, vs.exposure = 'AgX', 'AgX - Medium High Contrast', .45
    r = sc.render
    r.resolution_x = r.resolution_y = groesse
    r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.color_depth = 'PNG', 'RGB', '16'
    r.filepath = str(pfad)
    bpy.ops.render.render(write_still=True)
