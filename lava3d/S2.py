import bpy, math, random
from mathutils import Vector
from common import *

FRAMES = 300


def mixmat(name, c1, c2, axis_z_lo, axis_z_hi, emit=0.15):
    """Red body with a white band between z_lo and z_hi (object coords)."""
    m, nt, out = node_mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    a = nt.nodes.new('ShaderNodeMath'); a.operation = 'GREATER_THAN'; a.inputs[1].default_value = axis_z_lo
    b = nt.nodes.new('ShaderNodeMath'); b.operation = 'LESS_THAN'; b.inputs[1].default_value = axis_z_hi
    nt.links.new(sep.outputs[2], a.inputs[0]); nt.links.new(sep.outputs[2], b.inputs[0])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    nt.links.new(a.outputs[0], mul.inputs[0]); nt.links.new(b.outputs[0], mul.inputs[1])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(mul.outputs[0], mix.inputs['Factor'])
    mix.inputs['A'].default_value = (*c1, 1); mix.inputs['B'].default_value = (*c2, 1)
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    nt.links.new(mix.outputs['Result'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = emit
    p.inputs['Roughness'].default_value = 0.35
    nt.links.new(p.outputs[0], out.inputs[0])
    return m


def sel(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def heli_pos(f):
    """helicopter root location/rotation over time"""
    if f <= 55:
        return Vector((0, 0, 0)), (0, 0, 0)
    if f <= 190:
        t = ease((f - 55) / 135)
        return Vector((0.5 * t, -1.0 * t, 8.5 * t)), (math.radians(-4 * t), math.radians(3 * t), math.radians(-10 * t))
    t = ease((f - 190) / 110)
    # bank toward camera (camera is at -y), nose turns toward camera, rises
    return (Vector((0.5 - 1.5 * t, -1.0 - 3.5 * t, 8.5 + 2.0 * t)),
            (math.radians(-4 - 10 * t), math.radians(3 + 18 * t), math.radians(-10 - 70 * t)))


def build():
    sc = reset()
    sc.frame_start, sc.frame_end = 1, FRAMES
    random.seed(7)
    # night sky world gradient
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (0.3, 0.07, 0.02, 1)
    ramp.color_ramp.elements[1].position = 0.22; ramp.color_ramp.elements[1].color = (0.006, 0.01, 0.04, 1)
    nt.links.new(sep.outputs[2], ramp.inputs[0]); nt.links.new(ramp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 0.6
    # ---- materials
    concrete = toon_mat('concrete', (0.22, 0.23, 0.27), emit=0.0, rough=0.85, spec=0.2)
    padmat = toon_mat('pad', (0.12, 0.12, 0.14), emit=0.0, rough=0.8)
    yellow = toon_mat('yellow', (0.95, 0.72, 0.05), emit=0.25, rough=0.6)
    metal = toon_mat('metal', (0.5, 0.52, 0.56), emit=0.02, rough=0.4, spec=0.6)
    redm = toon_mat('redlight', (1, 0.05, 0.05), emit=8)
    # ---- roof
    box('roof', (0, 0, -0.25), (34, 30, 0.5), concrete)
    box('roofwall', (0, 0, -8), (34.4, 30.4, 15), toon_mat('facade', (0.6, 0.55, 0.48), emit=0.02))
    cyl('pad', (0, 0, 0.01), 6.2, 0.04, padmat, 96)
    bpy.ops.mesh.primitive_torus_add(major_radius=5.4, minor_radius=0.22, location=(0, 0, 0.03))
    ring = bpy.context.active_object; ring.scale.z = 0.08; ring.data.materials.append(yellow)
    for loc, size in [((-1.5, 0, 0.04), (0.6, 4.6, 0.04)), ((1.5, 0, 0.04), (0.6, 4.6, 0.04)), ((0, 0, 0.04), (2.6, 0.6, 0.04))]:
        box('H', loc, size, yellow)
    # railings
    for side in (-1, 1):
        for i in range(18):
            x = -16 + i * 1.9
            cyl(f'rp{side}{i}', (x, side * 14.6, 0.6), 0.05, 1.2, metal, 8)
        o = cyl(f'rr{side}', (0, side * 14.6, 1.2), 0.06, 32, metal, 8, rot=(0, math.pi / 2, 0))
    # AC units + vents
    for i, (x, y) in enumerate([(-14.5, -3), (-13.5, 3.5), (13.5, -9), (12.5, 6), (-12, 8)]):
        b = box(f'ac{i}', (x, y, 0.8), (2.2, 1.6, 1.6), metal, bevel=0.06)
        add_outline(b, 0.03)
        cyl(f'fan{i}', (x, y, 1.62), 0.55, 0.05, padmat, 24)
    # beacon lights at corners
    for i, (x, y) in enumerate([(-16.5, -14.5), (16.5, -14.5), (-16.5, 14.5), (16.5, 14.5)]):
        cyl(f'pole{i}', (x, y, 1.5), 0.06, 3, metal, 8)
        s = uvsphere(f'beacon{i}', 0.16, 12, 6); s.location = (x, y, 3.1); s.data.materials.append(redm)
    # ---- ocean far
    oc = toon_mat('ocean', (0.01, 0.03, 0.07), emit=0.0, rough=0.08, spec=0.8)
    box('ocean', (0, 120, -30), (600, 400, 1), oc)
    # ---- volcano
    bpy.ops.mesh.primitive_cone_add(radius1=95, radius2=10, depth=95, vertices=128, location=(12, 105, 10))
    vol = bpy.context.active_object; vol.name = 'volcano'
    sub = vol.modifiers.new('sub', 'SUBSURF'); sub.subdivision_type = 'SIMPLE'; sub.levels = 2; sub.render_levels = 3
    vt = bpy.data.textures.new('voln', 'CLOUDS'); vt.noise_scale = 6
    dd = vol.modifiers.new('d', 'DISPLACE'); dd.texture = vt; dd.strength = 6
    m, nt, out = node_mat('volcano')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.08, 0.08, 0.02)
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    n = nt.nodes.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = 3.5
    n.inputs['Detail'].default_value = 3
    nt.links.new(mp.outputs[0], n.inputs['Vector'])
    tv = nt.nodes.new('ShaderNodeValue'); tv.name = 'TIME'
    nt.links.new(tv.outputs[0], n.inputs['W'])
    band = nt.nodes.new('ShaderNodeMapRange'); band.inputs['From Min'].default_value = 0.62
    band.inputs['From Max'].default_value = 0.68
    nt.links.new(n.outputs['Fac'], band.inputs['Value'])
    sepz = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sepz.inputs[0])
    hz = nt.nodes.new('ShaderNodeMapRange'); hz.inputs['From Min'].default_value = -40; hz.inputs['From Max'].default_value = 47
    nt.links.new(sepz.outputs[2], hz.inputs['Value'])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    nt.links.new(band.outputs[0], mul.inputs[0]); nt.links.new(hz.outputs[0], mul.inputs[1])
    rock = nt.nodes.new('ShaderNodeBsdfPrincipled')
    rock.inputs['Base Color'].default_value = (0.05, 0.035, 0.03, 1); rock.inputs['Roughness'].default_value = 0.9
    emv = nt.nodes.new('ShaderNodeEmission'); emv.inputs[0].default_value = (1.0, 0.35, 0.03, 1)
    ems = nt.nodes.new('ShaderNodeMath'); ems.operation = 'MULTIPLY'; ems.inputs[1].default_value = 12
    nt.links.new(mul.outputs[0], ems.inputs[0]); nt.links.new(ems.outputs[0], emv.inputs[1])
    add = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(rock.outputs[0], add.inputs[0]); nt.links.new(emv.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs[0])
    vol.data.materials.append(m)
    tv.outputs[0].default_value = 0; tv.outputs[0].keyframe_insert('default_value', frame=1)
    tv.outputs[0].default_value = 0.6; tv.outputs[0].keyframe_insert('default_value', frame=FRAMES)
    set_interp(m.node_tree)
    crater = cyl('crater', (12, 105, 54.5), 10.0, 0.5, emit_mat('craterglow', (1, 0.42, 0.05), 12), 48)
    point_light('craterL', (12, 105, 66), 6.0e5, (1, 0.4, 0.08), 8)
    point_light('craterL2', (12, 80, 30), 1.5e5, (1, 0.35, 0.06), 10)
    # smoke plume: dark lumpy spheres rising
    smoke = toon_mat('smoke', (0.025, 0.022, 0.025), emit=0.0, rough=1.0, spec=0.0)
    st = bpy.data.textures.new('smk', 'CLOUDS'); st.noise_scale = 0.8
    for i in range(16):
        s = uvsphere(f'smoke{i}', 1.0, 32, 16)
        dm = s.modifiers.new('d', 'DISPLACE'); dm.texture = st; dm.strength = 0.6
        s.data.materials.append(smoke)
        x0 = 12 + random.uniform(-9, 9); y0 = 108 + random.uniform(-6, 6)
        z0 = 62 + i * 5.5
        r0 = 7 + i * 1.6
        s.location = (x0, y0, z0); s.scale = (r0,) * 3
        s.keyframe_insert('location', frame=1); s.keyframe_insert('scale', frame=1)
        s.location = (x0 + random.uniform(-6, 6), y0, z0 + 14); s.scale = (r0 * 1.25,) * 3
        s.keyframe_insert('location', frame=FRAMES); s.keyframe_insert('scale', frame=FRAMES)
        set_interp(s)
    # flying glowing rocks
    rockm = lava_mat('rockglow', strength=10, scale=4)
    key_time(rockm, 1, FRAMES, 0.02)
    for i in range(36):
        bpy.ops.mesh.primitive_ico_sphere_add(radius=random.uniform(0.6, 1.6), subdivisions=2)
        r = bpy.context.active_object; r.data.materials.append(rockm)
        t0 = random.randint(-60, FRAMES - 20)
        vx, vy = random.uniform(-0.9, 0.9), random.uniform(-0.9, 0.2)
        vz = random.uniform(1.6, 2.6)
        for k in range(0, 101, 5):
            f = t0 + k
            tt = k / 30.0 * 1.2
            r.location = (12 + vx * k * 0.6, 105 + vy * k * 0.6, 57 + vz * k * 0.6 - 0.5 * 1.1 * (k * 0.6) ** 2 * 0.05)
            r.rotation_euler = (k * 0.2, k * 0.13, 0)
            r.keyframe_insert('location', frame=f); r.keyframe_insert('rotation_euler', frame=f)
    # ---- lava creeping over the far roof edge (toward volcano)
    lm = lava_mat('roflava', strength=5.0, scale=0.5)
    key_time(lm, 1, FRAMES, 0.015)
    # alpha mask front: object y vs animated front + noise
    nt = lm.node_tree
    outn = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    shader_in = outn.inputs[0].links[0].from_socket
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sp.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6
    nt.links.new(tc.outputs['Generated'], nz.inputs['Vector'])
    front = nt.nodes.new('ShaderNodeValue'); front.name = 'FRONT'
    s1 = nt.nodes.new('ShaderNodeMath'); s1.operation = 'MULTIPLY_ADD'; s1.inputs[1].default_value = 0.12
    nt.links.new(nz.outputs['Fac'], s1.inputs[0]); nt.links.new(front.outputs[0], s1.inputs[2])
    gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'
    nt.links.new(sp.outputs[1], gt.inputs[0]); nt.links.new(s1.outputs[0], gt.inputs[1])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(gt.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(shader_in, mx.inputs[2])
    nt.links.new(mx.outputs[0], outn.inputs[0])
    front.outputs[0].default_value = 0.92; front.outputs[0].keyframe_insert('default_value', frame=1)
    front.outputs[0].default_value = 0.2; front.outputs[0].keyframe_insert('default_value', frame=FRAMES)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=120, y_subdivisions=60, size=1, location=(0, 10.5, 0.12))
    lp = bpy.context.active_object; lp.name = 'rooflava'; lp.scale = (34, 9, 1)
    lp.data.materials.append(lm)
    lt = bpy.data.textures.new('rl', 'CLOUDS'); lt.noise_scale = 0.6
    ld = lp.modifiers.new('d', 'DISPLACE'); ld.texture = lt; ld.strength = 0.25
    # lava falling over the edge (sheet on facade)
    box('lavaedge', (0, 15.25, -3), (34, 0.3, 6.5), lm)
    for i, x in enumerate((-10, 0, 10)):
        L = point_light(f'rlL{i}', (x, 12.5, 1.5), 4000, (1, 0.35, 0.05), 2)
        L.location.y = 14; L.keyframe_insert('location', frame=1)
        L.location.y = 10.5; L.keyframe_insert('location', frame=FRAMES)
    # ---- NZ statue at the far edge, lava reaching it
    nzb = Ball('nz', 0.5, None, name='nzstatue')
    nzb.key(1, (-5.5, 11.2, 0.5), (math.radians(-6), 0, math.radians(180 + 20)))
    nzb.key(FRAMES, (-5.5, 11.2, 0.38))
    v = nzb.mat.node_tree.nodes['STONE'].outputs[0]; v.default_value = 1.0
    sm = toon_mat('eyestone', (0.6, 0.58, 0.55), emit=0.05, rough=0.8)
    for e in nzb.eyes:
        e.data = e.data.copy(); e.data.materials[0] = sm
        e.scale = (1.05, 0.42, 0.1)
    for p in nzb.pupils:
        p.hide_render = True
    point_light('nzL', (-4.5, 9.5, 2.2), 180, (1, 0.9, 0.8), 0.5)
    # ---- helicopter
    heli = bpy.data.objects.new('heli', None); bpy.context.collection.objects.link(heli)
    body_m = mixmat('helibody', (0.82, 0.04, 0.05), (0.96, 0.96, 0.96), -0.25, 0.12)
    white = toon_mat('heliwhite', (0.95, 0.95, 0.95), emit=0.15)
    glass = toon_mat('glass', (0.05, 0.12, 0.22), emit=0.05, rough=0.05, spec=1.0)
    dark = toon_mat('helidark', (0.06, 0.06, 0.07), emit=0.0, rough=0.5)
    interior = toon_mat('interior', (0.2, 0.2, 0.22), emit=0.05, rough=0.8)
    body = uvsphere('helibody', 1.0, 64, 32)
    body.scale = (2.9, 1.35, 1.35)
    body.location = (0, 0, 2.6)
    body.data.materials.append(body_m)
    sol = body.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.06; sol.offset = -1
    door = box('doorcut', (0.25, -1.4, 2.45), (3.0, 1.6, 1.85))
    door.hide_render = True; door.hide_viewport = True
    bo = body.modifiers.new('door', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = door
    add_outline(body, 0.05)
    body.parent = heli
    # interior floor + back wall
    fl = box('cabfloor', (0.2, 0, 1.75), (3.6, 1.7, 0.1), interior); fl.parent = heli
    cock = uvsphere('cockpit', 1.0, 48, 24); cock.scale = (1.3, 1.2, 1.05); cock.location = (2.1, 0, 2.95)
    cock.data.materials.append(glass); cock.parent = heli; add_outline(cock, 0.04)
    # tail boom
    bpy.ops.mesh.primitive_cone_add(radius1=0.55, radius2=0.22, depth=5.2, vertices=32, location=(-5.0, 0, 2.95), rotation=(0, -math.pi / 2, 0))
    tail = bpy.context.active_object; tail.data.materials.append(body_m); bpy.ops.object.shade_smooth()
    add_outline(tail, 0.04); tail.parent = heli
    fin = box('fin', (-7.4, 0, 3.6), (0.9, 0.12, 1.5), white, bevel=0.05); fin.rotation_euler = (0, math.radians(-18), 0)
    add_outline(fin, 0.03); fin.parent = heli
    stab = box('stab', (-6.9, 0, 3.0), (0.7, 1.8, 0.1), white, bevel=0.03); add_outline(stab, 0.03); stab.parent = heli
    # tail rotor
    tr_ = bpy.data.objects.new('tailrotor', None); bpy.context.collection.objects.link(tr_)
    tr_.location = (-7.5, 0.2, 3.7); tr_.parent = heli
    for a in range(2):
        bl = box(f'trb{a}', (0, 0, 0), (0.12, 0.04, 1.3), dark); bl.rotation_euler = (0, a * math.pi / 2, 0); bl.parent = tr_
    tr_.rotation_euler = (0, 0, 0); tr_.keyframe_insert('rotation_euler', frame=1)
    tr_.rotation_euler = (0, FRAMES * 1.9, 0); tr_.keyframe_insert('rotation_euler', frame=FRAMES)
    set_interp(tr_)
    # skids
    for s in (-1, 1):
        sk = cyl(f'skid{s}', (0.3, s * 1.15, 0.12), 0.09, 5.2, dark, 16, rot=(0, math.pi / 2, 0)); sk.parent = heli
        add_outline(sk, 0.02)
        for x in (-1.0, 1.4):
            st_ = cyl(f'strut{s}{x}', (x, s * 1.0, 0.75), 0.06, 1.3, dark, 12, rot=(s * math.radians(-14), 0, 0)); st_.parent = heli
    # main rotor
    mast = cyl('mast', (0, 0, 4.2), 0.14, 0.7, dark, 16); mast.parent = heli
    rot = bpy.data.objects.new('rotor', None); bpy.context.collection.objects.link(rot)
    rot.location = (0, 0, 4.55); rot.parent = heli
    hub = cyl('hub', (0, 0, 0), 0.3, 0.2, dark, 24); hub.parent = rot
    for a in range(4):
        bl = box(f'blade{a}', (0, 0, 0), (5.6, 0.32, 0.05), dark)
        bl.location = (math.cos(a * math.pi / 2) * 2.8, math.sin(a * math.pi / 2) * 2.8, 0)
        bl.rotation_euler = (0, 0, a * math.pi / 2)
        bl.parent = rot
    rot.rotation_euler = (0, 0, 0); rot.keyframe_insert('rotation_euler', frame=1)
    rot.rotation_euler = (0, 0, FRAMES * 1.05); rot.keyframe_insert('rotation_euler', frame=FRAMES)
    set_interp(rot)
    # beacon on heli
    hb = uvsphere('helibeacon', 0.12, 12, 6); hb.location = (-1.0, 0, 3.95); hb.data.materials.append(redm); hb.parent = heli
    # countryballs inside (visible through open door on -y side)
    R = 0.36
    crew = [('us', 'cowboy', -1.05, -0.35, 1.95), ('in', None, -0.25, -0.45, 1.95), ('id', None, 0.55, -0.4, 1.95),
            ('br', None, 1.3, -0.3, 1.95), ('mx', 'sombrero', -0.7, 0.35, 2.25), ('gb', 'tophat', 0.1, 0.4, 2.25),
            ('ca', None, 0.9, 0.35, 2.25), ('au', None, 1.55, 0.45, 2.25)]
    cballs = []
    for i, (code, hat, x, y, z) in enumerate(crew):
        b = Ball(code, R, hat, name=code + 'h')
        b.root.parent = heli
        b.key(1, (x, y, z), (0, 0, math.radians(-8 + random.uniform(-10, 10))))
        b.look(1, random.uniform(-0.5, 0.5), 0.2, small=True)
        # little bounces / excitement after liftoff
        for f in range(70, FRAMES, 24):
            b.key(f + i * 2, (x, y, z))
            b.key(f + 6 + i * 2, (x, y, z + 0.12))
            b.key(f + 12 + i * 2, (x, y, z))
        b.look(150, random.uniform(-0.3, 0.3), -0.5, small=False)  # look down at the lava
        b.look(230, 0, 0.1, small=False)
        for bf in (60 + i * 7, 190 + i * 5):
            b.blink(bf)
        cballs.append(b)
    # animate helicopter root
    for f in list(range(1, FRAMES + 1, 5)) + [FRAMES]:
        loc, rotv = heli_pos(f)
        # idle shake on pad
        if f < 55:
            loc = loc + Vector((0, 0, 0.02 * math.sin(f * 1.3)))
        heli.location = loc; heli.rotation_euler = rotv
        heli.keyframe_insert('location', frame=f); heli.keyframe_insert('rotation_euler', frame=f)
    # ---- lights
    area_light('moon', (-30, -30, 40), (math.radians(40), 0, math.radians(-45)), 20, 4000, (0.55, 0.65, 1.0))
    area_light('fillcam', (-6, -20, 8), (math.radians(75), 0, math.radians(-20)), 10, 1800, (0.9, 0.85, 1.0))
    inl = point_light('cabinL', (0, 0, 0), 60, (1, 0.95, 0.85), 0.3); inl.parent = heli; inl.location = (0.2, -0.6, 2.9)
    spot = point_light('helilight', (0, 0, 0), 600, (1, 0.9, 0.75), 0.6)
    spot.parent = heli; spot.location = (0.5, -2.5, 2.8)
    # ---- camera: low angle, orbit + rise following the helicopter
    cam, tgt = camera((-11, -11, 1.0), (0, 0, 2.5), lens=24)
    cam.data.dof.use_dof = True; cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = 8
    for f in list(range(1, FRAMES + 1, 10)) + [FRAMES]:
        t = (f - 1) / (FRAMES - 1)
        ang = math.radians(-135 + 50 * ease(t))
        rad = 16
        loc, _ = heli_pos(f)
        cam.location = (math.cos(ang) * rad, math.sin(ang) * rad, 1.2 + 11.0 * ease(t))
        tgt.location = loc + Vector((0, 0, 2.6))
        cam.keyframe_insert('location', frame=f); tgt.keyframe_insert('location', frame=f)
    return sc
