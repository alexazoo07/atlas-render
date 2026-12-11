import bpy, math, os, random
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = FPS
    return sc


def setup_render(sc, w, h, samples=48, blur=True):
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        pass
    sc.cycles.max_bounces = 4
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.diffuse_bounces = 1
    sc.cycles.glossy_bounces = 1
    sc.cycles.transmission_bounces = 2
    sc.cycles.volume_bounces = 0
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 100
    sc.render.use_motion_blur = blur
    sc.render.motion_blur_shutter = 0.45
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = -0.35
    sc.view_settings.gamma = 1.0
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.use_persistent_data = True


# ---------------- materials ----------------
def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return m, nt, out


def toon_mat(name, color, emit=0.18, rough=0.45, spec=0.25):
    m, nt, out = node_mat(name)
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    try:
        p.inputs['Specular IOR Level'].default_value = spec
    except Exception:
        pass
    p.inputs['Emission Color'].default_value = (*color, 1)
    p.inputs['Emission Strength'].default_value = emit
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


def emit_mat(name, color, strength):
    m, nt, out = node_mat(name)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*color, 1)
    e.inputs[1].default_value = strength
    nt.links.new(e.outputs[0], out.inputs[0])
    return m


_outline = None


def outline_mat():
    global _outline
    if _outline:
        return _outline
    m, nt, out = node_mat('outline')
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = (0.01, 0.01, 0.012, 1)
    em.inputs[1].default_value = 1.0
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(geo.outputs['Backfacing'], mix.inputs[0])
    nt.links.new(em.outputs[0], mix.inputs[1])
    nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    m.use_backface_culling = False
    _outline = m
    return m


def add_outline(ob, thick=0.035):
    ob.data.materials.append(outline_mat())
    idx = len(ob.data.materials) - 1
    mod = ob.modifiers.new('outline', 'SOLIDIFY')
    mod.thickness = thick
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = idx
    return mod


def stone_flag_mat(name, code):
    """Flag material with a 'stone' input (value node) to blend to cracked grey stone."""
    m, nt, out = node_mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    # u = x*0.75+0.5 (crop sides, flag 4:3 fills height), v = z+0.5 ; ball radius 0.5
    mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'
    mu.inputs[1].default_value = 0.75; mu.inputs[2].default_value = 0.5
    nt.links.new(sep.outputs[0], mu.inputs[0])
    mv = nt.nodes.new('ShaderNodeMath'); mv.operation = 'ADD'
    mv.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs[2], mv.inputs[0])
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(mu.outputs[0], comb.inputs[0]); nt.links.new(mv.outputs[0], comb.inputs[1])
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(os.path.join(HERE, 'flags', code + '.png'), check_existing=True)
    img.extension = 'EXTEND'
    img.interpolation = 'Cubic'
    nt.links.new(comb.outputs[0], img.inputs[0])
    # stone colour: noise grey + crack lines from voronoi distance-to-edge
    noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 9.0
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.55, 0.53, 0.5, 1)
    ramp.color_ramp.elements[1].color = (0.82, 0.8, 0.76, 1)
    nt.links.new(noise.outputs['Fac'], ramp.inputs[0])
    vor = nt.nodes.new('ShaderNodeTexVoronoi'); vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 3.2
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    crk = nt.nodes.new('ShaderNodeMath'); crk.operation = 'LESS_THAN'; crk.inputs[1].default_value = 0.035
    nt.links.new(vor.outputs['Distance'], crk.inputs[0])
    dark = nt.nodes.new('ShaderNodeMix'); dark.data_type = 'RGBA'
    nt.links.new(crk.outputs[0], dark.inputs['Factor'])
    nt.links.new(ramp.outputs[0], dark.inputs['A'])
    dark.inputs['B'].default_value = (0.08, 0.075, 0.07, 1)
    stone = nt.nodes.new('ShaderNodeValue'); stone.name = 'STONE'; stone.outputs[0].default_value = 0.0
    col = nt.nodes.new('ShaderNodeMix'); col.data_type = 'RGBA'
    nt.links.new(stone.outputs[0], col.inputs['Factor'])
    nt.links.new(img.outputs['Color'], col.inputs['A'])
    nt.links.new(dark.outputs['Result'], col.inputs['B'])
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(col.outputs['Result'], p.inputs['Base Color'])
    nt.links.new(col.outputs['Result'], p.inputs['Emission Color'])
    em = nt.nodes.new('ShaderNodeMath'); em.operation = 'MULTIPLY_ADD'
    em.inputs[1].default_value = -0.08; em.inputs[2].default_value = 0.2
    nt.links.new(stone.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], p.inputs['Emission Strength'])
    rg = nt.nodes.new('ShaderNodeMath'); rg.operation = 'MULTIPLY_ADD'
    rg.inputs[1].default_value = 0.5; rg.inputs[2].default_value = 0.4
    nt.links.new(stone.outputs[0], rg.inputs[0])
    nt.links.new(rg.outputs[0], p.inputs['Roughness'])
    try:
        p.inputs['Specular IOR Level'].default_value = 0.3
    except Exception:
        pass
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = 0.02
    bs = nt.nodes.new('ShaderNodeMath'); bs.operation = 'MULTIPLY'
    nt.links.new(stone.outputs[0], bs.inputs[0]); nt.links.new(crk.outputs[0], bs.inputs[1])
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    nt.links.new(bs.outputs[0], inv.inputs[1])
    nt.links.new(inv.outputs[0], bump.inputs['Height'])
    nt.links.new(bump.outputs[0], p.inputs['Normal'])
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


def key_stone(mat, f0, f1):
    v = mat.node_tree.nodes['STONE'].outputs[0]
    v.default_value = 0.0; v.keyframe_insert('default_value', frame=f0)
    v.default_value = 1.0; v.keyframe_insert('default_value', frame=f1)


# ---------------- countryball ----------------
WHITE = None
BLACK = None


def base_mats():
    global WHITE, BLACK
    if WHITE is None:
        WHITE = toon_mat('eyewhite', (0.97, 0.97, 0.97), emit=0.35, rough=0.25)
        BLACK = toon_mat('pupil', (0.01, 0.01, 0.01), emit=0.0, rough=0.15, spec=0.6)
    return WHITE, BLACK


def uvsphere(name, r, seg=48, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=rings)
    ob = bpy.context.active_object
    ob.name = name
    bpy.ops.object.shade_smooth()
    return ob


def make_hat(kind, parent, r):
    objs = []
    if kind == 'cowboy':
        brown = toon_mat('hat_brown', (0.42, 0.24, 0.1), emit=0.12)
        bpy.ops.mesh.primitive_cylinder_add(radius=r * 1.05, depth=r * 0.06, vertices=48)
        brim = bpy.context.active_object
        bpy.ops.mesh.primitive_cylinder_add(radius=r * 0.55, depth=r * 0.55, vertices=48)
        crown = bpy.context.active_object
        crown.location.z = r * 0.27
        crown.scale = (1, 0.85, 1)
        bpy.ops.mesh.primitive_cylinder_add(radius=r * 0.56, depth=r * 0.1, vertices=48)
        band = bpy.context.active_object
        band.location.z = r * 0.06
        band.data.materials.append(toon_mat('hat_band', (0.15, 0.08, 0.03), emit=0.05))
        for o in (brim, crown):
            o.data.materials.append(brown)
        # curl brim edges up via simple deform
        objs = [brim, crown, band]
        off = (0, 0, r * 0.78)
        tilt = (math.radians(-8), 0, 0)
    elif kind == 'sombrero':
        straw = toon_mat('straw', (0.93, 0.78, 0.38), emit=0.15)
        bpy.ops.mesh.primitive_cone_add(radius1=r * 1.5, radius2=r * 0.9, depth=r * 0.12, vertices=64)
        brim = bpy.context.active_object
        bpy.ops.mesh.primitive_cone_add(radius1=r * 0.55, radius2=r * 0.25, depth=r * 0.75, vertices=48)
        crown = bpy.context.active_object
        crown.location.z = r * 0.4
        bpy.ops.mesh.primitive_torus_add(major_radius=r * 0.5, minor_radius=r * 0.05)
        band = bpy.context.active_object
        band.location.z = r * 0.12
        band.data.materials.append(toon_mat('sombrero_band', (0.8, 0.1, 0.12), emit=0.15))
        for o in (brim, crown):
            o.data.materials.append(straw)
        objs = [brim, crown, band]
        off = (0, 0, r * 0.82)
        tilt = (math.radians(-6), 0, 0)
    elif kind == 'tophat':
        blk = toon_mat('tophat', (0.04, 0.04, 0.045), emit=0.02, rough=0.3)
        bpy.ops.mesh.primitive_cylinder_add(radius=r * 0.75, depth=r * 0.05, vertices=48)
        brim = bpy.context.active_object
        bpy.ops.mesh.primitive_cylinder_add(radius=r * 0.48, depth=r * 0.9, vertices=48)
        crown = bpy.context.active_object
        crown.location.z = r * 0.45
        bpy.ops.mesh.primitive_cylinder_add(radius=r * 0.49, depth=r * 0.13, vertices=48)
        band = bpy.context.active_object
        band.location.z = r * 0.1
        band.data.materials.append(toon_mat('tophat_band', (0.6, 0.05, 0.08), emit=0.1))
        for o in (brim, crown):
            o.data.materials.append(blk)
        objs = [brim, crown, band]
        off = (0, 0, r * 0.8)
        tilt = (math.radians(-5), math.radians(6), 0)
    else:
        return None
    for o in objs:
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.shade_smooth()
        add_outline(o, 0.02)
    hat = bpy.data.objects.new(f'hat_{kind}', None)
    bpy.context.collection.objects.link(hat)
    for o in objs:
        o.parent = hat
    hat.parent = parent
    hat.location = off
    hat.rotation_euler = tilt
    return hat


class Ball:
    """Countryball rig: root empty (position/rotation) -> body (squash) -> eyes/pupils/hat.
    Ball front faces local -Y. Radius r (center at root origin)."""

    def __init__(self, code, r=0.5, hat=None, name=None):
        base_mats()
        self.code = code
        self.r = r
        nm = name or code
        self.root = bpy.data.objects.new(f'ball_{nm}', None)
        bpy.context.collection.objects.link(self.root)
        self.squash = bpy.data.objects.new(f'sq_{nm}', None)
        bpy.context.collection.objects.link(self.squash)
        self.squash.parent = self.root
        self.mat = stone_flag_mat(f'flag_{nm}', code)
        body = uvsphere(f'body_{nm}', 0.5, 64, 32)
        body.data.materials.append(self.mat)
        add_outline(body, 0.04)
        body.parent = self.squash
        body.scale = (r / 0.5,) * 3
        self.body = body
        # eyes
        self.eyes = []
        self.pupils = []
        self.lids = []
        for s in (-1, 1):
            ex, ez = s * 0.18 * r / 0.5, 0.07 * r / 0.5
            ey = -math.sqrt(max(0.0, r * r - ex * ex - ez * ez)) - r * 0.01
            eye = uvsphere(f'eye_{nm}_{s}', 0.15 * r / 0.5, 32, 16)
            eye.scale = (1, 0.42, 1.18)
            eye.location = (ex, ey + 0.02 * r, ez)
            eye.data.materials.append(WHITE)
            add_outline(eye, 0.014 * r / 0.5)
            eye.parent = self.squash
            pup = uvsphere(f'pup_{nm}_{s}', 0.065 * r / 0.5, 24, 12)
            pup.scale = (1, 0.45, 1.15)
            pup.data.materials.append(BLACK)
            pup.parent = eye
            pup.location = (0, -0.135 * r / 0.5, 0)
            self.eyes.append(eye)
            self.pupils.append(pup)
        self.hat = make_hat(hat, self.squash, r) if hat else None
        self.stone_mat = None

    # local pupil offset in eye space (x: -1..1 left/right, z: -1..1 down/up)
    def look(self, frame, lx, lz=0.0, small=False):
        for p in self.pupils:
            p.location.x = lx * 0.06 * self.r / 0.5 / 1.0
            p.location.z = lz * 0.06 * self.r / 0.5
            sc = 0.75 if small else 1.0
            p.scale = (sc, 0.45, 1.15 * sc)
            p.keyframe_insert('location', frame=frame)
            p.keyframe_insert('scale', frame=frame)

    def blink(self, frame):
        for e in self.eyes:
            e.scale = (1, 0.42, 1.18); e.keyframe_insert('scale', frame=frame - 2)
            e.scale = (1, 0.42, 0.12); e.keyframe_insert('scale', frame=frame)
            e.scale = (1, 0.42, 1.18); e.keyframe_insert('scale', frame=frame + 3)

    def close_eyes(self, frame):
        for e in self.eyes:
            e.scale = (1, 0.42, 1.18); e.keyframe_insert('scale', frame=frame)
            e.scale = (1.05, 0.42, 0.08); e.keyframe_insert('scale', frame=frame + 10)

    def sq(self, frame, sx, sz):
        self.squash.scale = (sx, sx, sz)
        self.squash.location.z = -(1 - sz) * self.r
        self.squash.keyframe_insert('scale', frame=frame)
        self.squash.keyframe_insert('location', frame=frame)

    def key(self, frame, loc, rot=None):
        self.root.location = loc
        self.root.keyframe_insert('location', frame=frame)
        if rot is not None:
            self.root.rotation_euler = rot
            self.root.keyframe_insert('rotation_euler', frame=frame)


def lava_mat(name='lava', strength=6.0, scale=1.6):
    m, nt, out = node_mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.noise_dimensions = '4D'
    n1.inputs['Scale'].default_value = scale; n1.inputs['Detail'].default_value = 6
    n1.inputs['Roughness'].default_value = 0.6
    nt.links.new(mp.outputs[0], n1.inputs['Vector'])
    w = nt.nodes.new('ShaderNodeValue'); w.name = 'TIME'
    w.outputs[0].default_value = 0
    nt.links.new(w.outputs[0], n1.inputs['W'])
    vor = nt.nodes.new('ShaderNodeTexVoronoi'); vor.voronoi_dimensions = '4D'; vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = scale * 2.2
    nt.links.new(mp.outputs[0], vor.inputs['Vector']); nt.links.new(w.outputs[0], vor.inputs['W'])
    crust = nt.nodes.new('ShaderNodeMath'); crust.operation = 'SMOOTH_MAX'
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 1.5; add.inputs[2].default_value = -0.1
    nt.links.new(n1.outputs['Fac'], add.inputs[0])
    edge = nt.nodes.new('ShaderNodeMath'); edge.operation = 'SUBTRACT'
    nt.links.new(add.outputs[0], edge.inputs[0]); nt.links.new(vor.outputs['Distance'], edge.inputs[1])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    els = ramp.color_ramp.elements
    els[0].position = 0.0; els[0].color = (0.02, 0.005, 0.003, 1)
    els[1].position = 1.0; els[1].color = (1.0, 0.95, 0.5, 1)
    e2 = els.new(0.45); e2.color = (0.35, 0.03, 0.0, 1)
    e3 = els.new(0.7); e3.color = (1.0, 0.32, 0.02, 1)
    nt.links.new(edge.outputs[0], ramp.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(ramp.outputs[0], em.inputs[0])
    st = nt.nodes.new('ShaderNodeMath'); st.operation = 'MULTIPLY'
    st.inputs[1].default_value = strength
    nt.links.new(edge.outputs[0], st.inputs[0])
    st2 = nt.nodes.new('ShaderNodeMath'); st2.operation = 'MAXIMUM'; st2.inputs[1].default_value = 0.05
    nt.links.new(st.outputs[0], st2.inputs[0])
    nt.links.new(st2.outputs[0], em.inputs[1])
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (0.05, 0.02, 0.015, 1)
    p.inputs['Roughness'].default_value = 0.7
    mix = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(p.outputs[0], mix.inputs[0]); nt.links.new(em.outputs[0], mix.inputs[1])
    nt.links.new(mix.outputs[0], out.inputs[0])
    return m


def key_time(mat, f0, f1, speed=0.02):
    v = mat.node_tree.nodes['TIME'].outputs[0]
    v.default_value = f0 * speed; v.keyframe_insert('default_value', frame=f0)
    v.default_value = f1 * speed; v.keyframe_insert('default_value', frame=f1)
    linear(mat.node_tree)


def linear(idblock):
    ad = idblock.animation_data
    if not ad or not ad.action:
        return
    try:
        for fc in ad.action.fcurves:
            for k in fc.keyframe_points:
                k.interpolation = 'LINEAR'
    except Exception:
        # Blender 5 layered actions
        for layer in ad.action.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points:
                            k.interpolation = 'LINEAR'


def all_fcurves(idblock):
    ad = idblock.animation_data
    if not ad or not ad.action:
        return []
    try:
        return list(ad.action.fcurves)
    except Exception:
        res = []
        for layer in ad.action.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    res += list(cb.fcurves)
        return res


def set_interp(idblock, interp='LINEAR'):
    for fc in all_fcurves(idblock):
        for k in fc.keyframe_points:
            k.interpolation = interp


def area_light(name, loc, rot, size, energy, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA')
    l.size = size
    l.energy = energy
    l.color = color
    o = bpy.data.objects.new(name, l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    return o


def point_light(name, loc, energy, color=(1, 1, 1), radius=0.5):
    l = bpy.data.lights.new(name, 'POINT')
    l.energy = energy
    l.color = color
    l.shadow_soft_size = radius
    o = bpy.data.objects.new(name, l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return o


def world(color, strength):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*color, 1)
    bg.inputs[1].default_value = strength


def camera(loc, target, lens=32):
    c = bpy.data.cameras.new('cam')
    c.lens = lens
    o = bpy.data.objects.new('cam', c)
    bpy.context.collection.objects.link(o)
    o.location = loc
    t = bpy.data.objects.new('camtarget', None)
    bpy.context.collection.objects.link(t)
    t.location = target
    tc = o.constraints.new('TRACK_TO')
    tc.target = t
    tc.track_axis = 'TRACK_NEGATIVE_Z'
    tc.up_axis = 'UP_Y'
    bpy.context.scene.camera = o
    return o, t


def box(name, loc, size, mat=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    if bevel:
        m = o.modifiers.new('bev', 'BEVEL'); m.width = bevel; m.segments = 2
    if mat:
        o.data.materials.append(mat)
    return o


def cyl(name, loc, r, d, mat=None, verts=24, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=loc, vertices=verts, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if mat:
        o.data.materials.append(mat)
    return o


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)
