import bpy, math, random
from mathutils import Vector
from common import *

FRAMES = 360
D, H, NST, W = 1.0, 0.36, 16, 9.0
TOP = NST * H  # landing height


def tread(k):
    return (k + 1) * H


def lava_level(f):
    return 0.25 + 4.0 * (f / FRAMES)


def build():
    sc = reset()
    sc.frame_start, sc.frame_end = 1, FRAMES
    world((0.02, 0.012, 0.012), 0.4)
    random.seed(4)
    # ---- materials
    marble, nt, out = node_mat('marble')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wave = nt.nodes.new('ShaderNodeTexWave'); wave.inputs['Scale'].default_value = 1.4
    wave.inputs['Distortion'].default_value = 9; wave.inputs['Detail'].default_value = 4
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = 0.5; r.color_ramp.elements[0].color = (0.7, 0.66, 0.6, 1)
    r.color_ramp.elements[1].position = 1.0; r.color_ramp.elements[1].color = (0.33, 0.29, 0.26, 1)
    nt.links.new(wave.outputs['Fac'], r.inputs[0])
    p = nt.nodes.new('ShaderNodeBsdfPrincipled'); p.inputs['Roughness'].default_value = 0.18
    nt.links.new(r.outputs[0], p.inputs['Base Color'])
    nt.links.new(p.outputs[0], out.inputs[0])
    carpet = toon_mat('carpet', (0.32, 0.01, 0.025), emit=0.0, rough=0.9, spec=0.1)
    gold = toon_mat('gold', (0.9, 0.62, 0.18), emit=0.04, rough=0.25, spec=0.9)
    gold.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0.9
    wall = toon_mat('wall', (0.22, 0.05, 0.05), emit=0.0, rough=0.7, spec=0.2)
    cream = toon_mat('cream', (0.92, 0.84, 0.66), emit=0.05, rough=0.6)
    bulb = emit_mat('bulb', (1.0, 0.82, 0.5), 8)
    # ---- stairs
    for k in range(NST):
        box(f'step{k}', (0, (k + 0.5) * D, tread(k) / 2), (W, D, tread(k)), marble, bevel=0.03)
        box(f'carpet{k}', (0, (k + 0.5) * D + 0.02, tread(k) + 0.012), (3.4, D - 0.02, 0.03), carpet)
        box(f'riser{k}', (0, k * D + 0.012, tread(k) - H / 2), (3.4, 0.03, H - 0.02), carpet)
        cyl(f'rod{k}', (0, k * D + 0.06, tread(k) + 0.03), 0.035, 3.6, gold, 12, rot=(0, math.pi / 2, 0))
        for s in (-1, 1):
            cyl(f'post{k}{s}', (s * (W / 2 - 0.25), (k + 0.5) * D, tread(k) + 0.55), 0.06, 1.1, gold, 12)
    # landing + lower floor
    box('landing', (0, NST * D + 10, TOP / 2), (W + 8, 20, TOP), marble)
    box('lobbyfloor', (0, -12, -0.05), (W + 8, 24, 0.1), marble)
    # handrails along slope
    L = math.hypot(NST * D, NST * H)
    ang = math.atan2(NST * H, NST * D)
    for s in (-1, 1):
        o = cyl(f'rail{s}', (s * (W / 2 - 0.25), NST * D / 2, NST * H / 2 + 1.12), 0.09, L, gold, 16)
        o.rotation_euler = (-(math.pi / 2 - ang), 0, 0)
    # walls
    for s in (-1, 1):
        box(f'wall{s}', (s * (W / 2 + 1.2), 6, 6), (0.4, 40, 16), wall)
        box(f'wains{s}', (s * (W / 2 + 0.95), 6, 0.9), (0.15, 40, 1.8), cream)
        for j in range(5):
            y = -2 + j * 5
            z = min(TOP, max(0, y * H / D)) + 3.0
            sp = uvsphere(f'sconce{s}{j}', 0.22, 16, 8)
            sp.location = (s * (W / 2 + 0.85), y, z)
            sp.data.materials.append(bulb)
            point_light(f'sconceL{s}{j}', (s * (W / 2 + 0.5), y, z), 45, (1, 0.75, 0.45), 0.3)
    box('backwall', (0, 30, 8), (W + 8, 0.4, 16), wall)
    # chandeliers
    for j, (y, z) in enumerate([(3, 8.5), (11, 10.5)]):
        tor = bpy.ops.mesh.primitive_torus_add(major_radius=1.2, minor_radius=0.07, location=(0, y, z))
        t = bpy.context.active_object; t.data.materials.append(gold)
        cyl(f'chain{j}', (0, y, z + 2), 0.03, 4, gold, 8)
        for a in range(10):
            th = a / 10 * math.tau
            b = uvsphere(f'cb{j}{a}', 0.11, 12, 6)
            b.location = (math.cos(th) * 1.2, y + math.sin(th) * 1.2, z + 0.18)
            b.data.materials.append(bulb)
        point_light(f'chL{j}', (0, y, z - 0.3), 500, (1, 0.8, 0.55), 1.2)
    # ---- lava
    lm = lava_mat('lava', strength=4.0, scale=0.7)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=160, size=1)
    lava = bpy.context.active_object; lava.name = 'lava'
    lava.scale = (W + 8, 46, 1)
    lava.location = (0, 0, lava_level(1))
    lava.data.materials.append(lm)
    tex = bpy.data.textures.new('lavawave', 'CLOUDS'); tex.noise_scale = 0.9
    disp = lava.modifiers.new('disp', 'DISPLACE'); disp.texture = tex; disp.strength = 0.12
    disp.texture_coords = 'OBJECT'
    dmove = bpy.data.objects.new('dmove', None); bpy.context.collection.objects.link(dmove)
    disp.texture_coords_object = dmove
    dmove.location = (0, 0, 0); dmove.keyframe_insert('location', frame=1)
    dmove.location = (0.6, 3.0, 1.5); dmove.keyframe_insert('location', frame=FRAMES)
    set_interp(dmove)
    for f in (1, FRAMES):
        lava.location.z = lava_level(f); lava.keyframe_insert('location', frame=f)
    set_interp(lava)
    key_time(lm, 1, FRAMES, 0.012)
    # lava glow lights following the front
    for i, x in enumerate((-3, 0, 3)):
        Lg = point_light(f'lavaL{i}', (x, 0, 0), 1500, (1.0, 0.35, 0.05), 1.5)
        for f in (1, FRAMES):
            z = lava_level(f)
            # front y where tread == level
            yf = max(0.0, (z / H) * D)
            Lg.location = (x, yf - 1.0, z + 1.2); Lg.keyframe_insert('location', frame=f)
        set_interp(Lg)
    # bubbles
    bm = emit_mat('bubble', (1.0, 0.55, 0.1), 12)
    for i in range(26):
        b = uvsphere(f'bub{i}', 0.12, 12, 6); b.data.materials.append(bm)
        x = random.uniform(-4, 4)
        f0 = random.randint(1, FRAMES - 30)
        for cyc in range(0, FRAMES, 45):
            ff = (f0 + cyc) % (FRAMES - 20) + 1
            z = lava_level(ff)
            yf = max(0.0, (z / H) * D) - random.uniform(0.6, 4)
            b.location = (x, yf, z); b.scale = (0.01,) * 3
            b.keyframe_insert('location', frame=ff); b.keyframe_insert('scale', frame=ff)
            s = random.uniform(0.8, 1.8); b.scale = (s, s, s * 0.6); b.keyframe_insert('scale', frame=ff + 12)
            b.scale = (0.01,) * 3; b.keyframe_insert('scale', frame=ff + 16)
    # embers particle system
    em_mat = emit_mat('ember', (1.0, 0.6, 0.15), 30)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=0.035, subdivisions=1, location=(0, -50, -50))
    ember = bpy.context.active_object; ember.name = 'ember'; ember.data.materials.append(em_mat)
    ps = lava.modifiers.new('embers', 'PARTICLE_SYSTEM').particle_system
    st = ps.settings
    st.count = 500; st.frame_start = -60; st.frame_end = FRAMES; st.lifetime = 70; st.lifetime_random = 0.5
    st.normal_factor = 2.2; st.factor_random = 0.8; st.effector_weights.gravity = 0.05
    st.render_type = 'OBJECT'; st.instance_object = ember; st.particle_size = 1.0; st.size_random = 0.6
    st.emit_from = 'FACE'; st.use_emit_random = True
    st.physics_type = 'NEWTON'
    # ---- countryballs
    balls = {}
    spec = [  # code, hat, lane x, start step, start frame, period
        ('us', 'cowboy', -1.3, 5, 6, 19), ('in', None, 1.4, 5, 0, 20), ('id', None, -2.5, 4, 10, 19),
        ('br', None, 2.7, 4, 4, 18), ('mx', 'sombrero', 1.9, 3, 14, 19), ('gb', 'tophat', -1.9, 3, 2, 20),
        ('ca', None, -3.3, 3, 8, 19), ('au', None, 3.3, 2, 18, 18), ('ie', None, -2.9, 2, 12, 19),
        ('nz', None, 2.4, 2, 22, 20),
    ]
    R = 0.5
    sweat = toon_mat('sweat', (0.55, 0.85, 1.0), emit=0.4, rough=0.1)
    glance = (205, 238)
    for code, hat, x, s0, f0, P in spec:
        b = Ball(code, R, hat)
        balls[code] = b
        rot = (0, 0, math.pi)
        # path: hops up steps, then across landing toward camera
        k = s0
        y = (k + 0.5) * D
        f = 1
        b.key(1, (x, y, tread(k) + R), rot)
        b.look(1, 0, -0.1, small=True)
        f = f0 + 1
        b.key(f, (x, y, tread(k) + R))
        land_y = NST * D
        while f < FRAMES + 20:
            if k < NST - 1:
                nk = k + 1
                ny = (nk + 0.5) * D
                nz = tread(nk) + R
            else:
                nk = k + 1
                ny = y + 1.25
                nz = TOP + R
            mid = f + P // 2
            b.key(mid, ((x * 1.0), (y + ny) / 2, max(tread(min(k, NST - 1)) + R, nz) + 0.45 + 0.05 * random.random()))
            b.sq(mid - 2, 0.92, 1.1)
            fl = f + P
            b.key(fl, (x, ny, nz))
            b.sq(fl, 1.14, 0.8)
            b.sq(fl + 3, 1.0, 1.0)
            # drift lanes outward near the camera so they exit sideways
            k, y, f = nk, ny, fl
            if ny > 19.0:
                b.root.hide_render = False; b.root.keyframe_insert('hide_render', frame=1)
                for o in [b.root] + list(b.root.children_recursive):
                    o.hide_render = False; o.keyframe_insert('hide_render', frame=fl - 1)
                    o.hide_render = True; o.keyframe_insert('hide_render', frame=fl + 4)
                break
        # glance back toward Chile then forward
        b.root.rotation_euler = rot; b.root.keyframe_insert('rotation_euler', frame=glance[0] - 6)
        side = 0.55 if x < 0.8 else -0.55
        b.root.rotation_euler = (0, 0, math.pi + side); b.root.keyframe_insert('rotation_euler', frame=glance[0] + 4)
        b.root.keyframe_insert('rotation_euler', frame=glance[1] - 6)
        b.root.rotation_euler = rot; b.root.keyframe_insert('rotation_euler', frame=glance[1] + 4)
        b.look(glance[0] - 4, 0, -0.1, small=True)
        b.look(glance[0] + 4, -side * 1.3, -0.35, small=False)
        b.look(glance[1], -side * 1.3, -0.35, small=False)
        b.look(glance[1] + 6, 0, -0.1, small=True)
        for bf in (40 + int(random.random() * 40), 150 + int(random.random() * 40), 290 + int(random.random() * 30)):
            b.blink(bf)
        if code in ('us', 'mx', 'ca', 'ie', 'in'):
            d = uvsphere(f'sweat_{code}', 0.06, 12, 8); d.scale = (0.8, 0.8, 1.3)
            d.data.materials.append(sweat); d.parent = b.squash
            d.location = (0.36, -0.2, 0.32)
            add_outline(d, 0.012)
    # ---- Chile: lags, trips at ~196, tumbles down 3 steps into lava, turns to stone
    cl = Ball('cl', R, None)
    x = 0.0
    k = 3
    cl.key(1, (x, (k + 0.5) * D, tread(k) + R), (0, 0, math.pi))
    cl.look(1, 0, 0.1, small=True)
    f = 40
    cl.key(f, (x, (k + 0.5) * D, tread(k) + R))
    P = 24
    while k < 9:
        nk = k + 1
        cl.key(f + P // 2, (x, (k + 1) * D, tread(nk) + R + 0.4))
        cl.sq(f + P // 2 - 2, 0.93, 1.08)
        cl.key(f + P, (x, (nk + 0.5) * D, tread(nk) + R))
        cl.sq(f + P, 1.12, 0.84); cl.sq(f + P + 3, 1.0, 1.0)
        k, f = nk, f + P
    # trip: starts hop, clips the nose of step 8, falls back
    ft = 196
    cl.key(ft - 6, (x, (9 + 0.5) * D, tread(9) + R), (0, 0, math.pi))
    cl.key(ft, (x, (9 + 0.95) * D, tread(9) + R + 0.25), (math.radians(-25), 0, math.pi))
    cl.look(ft - 2, 0, 0.1, small=True)
    cl.look(ft + 2, 0.3, 0.8, small=False)
    seq = [(8, 4, 0.45), (7, 9, 0.35), (6, 9, 0.25)]
    fcur = ft
    ang = -25
    for st_, dur, hop in seq:
        fcur += dur
        ang -= 120
        cl.key(fcur - dur // 2, (x - 0.1, (st_ + 1.0) * D, tread(st_) + R + hop), (math.radians(ang + 60), 0, math.pi))
        cl.key(fcur, (x - 0.15, (st_ + 0.5) * D, tread(st_) + R), (math.radians(ang), 0, math.pi))
        cl.sq(fcur, 1.15, 0.8); cl.sq(fcur + 2, 1.0, 1.0)
        fcur += 3
    # settle upright-ish on step 4, then sink slightly
    cl.key(fcur + 4, (x - 0.15, 6.5 * D, tread(6) + R - 0.02), (math.radians(-8), 0, math.pi + 0.25))
    cl.key(300, (x - 0.15, 6.5 * D, tread(6) + R - 0.32), (math.radians(-12), 0, math.pi + 0.25))
    cl.key(FRAMES, (x - 0.15, 6.5 * D, tread(6) + R - 0.42), (math.radians(-14), 0, math.pi + 0.25))
    key_stone(cl.mat, 226, 268)
    cl.close_eyes(250)
    # eye whites turn stone too: swap to grey via a second material keyed by visibility
    sm = toon_mat('eyestone', (0.55, 0.53, 0.5), emit=0.05, rough=0.8)
    for e in cl.eyes:
        e.data = e.data.copy()
        e.data.materials[0] = sm
        e.hide_render = False
    # keep white until 240 by using duplicate white eyes hidden after 240
    for e in cl.eyes:
        w = e.copy(); w.data = e.data.copy(); w.data.materials[0] = WHITE
        bpy.context.collection.objects.link(w)
        w.parent = e.parent
        w.matrix_parent_inverse = e.matrix_parent_inverse.copy()
        w.scale = e.scale.copy(); w.scale.x *= 1.01; w.scale.z *= 1.01
        w.hide_render = False; w.keyframe_insert('hide_render', frame=1)
        w.hide_render = True; w.keyframe_insert('hide_render', frame=246)
        for p in cl.pupils:
            pass
    for p in cl.pupils:
        p.hide_render = False; p.keyframe_insert('hide_render', frame=1)
        p.hide_render = True; p.keyframe_insert('hide_render', frame=248)
    balls['cl'] = cl
    sl = point_light('statueL', (x - 0.6, 6.5 * D + 1.6, tread(6) + 2.2), 0, (1.0, 0.85, 0.7), 0.6)
    sl.data.energy = 0; sl.data.keyframe_insert('energy', frame=215)
    sl.data.energy = 260; sl.data.keyframe_insert('energy', frame=235)
    # stone dust puff at transformation
    dust = emit_mat('dust', (0.8, 0.78, 0.74), 1.5)
    for i in range(10):
        d = uvsphere(f'dust{i}', 0.12, 12, 6); d.data.materials.append(dust)
        a = i / 10 * math.tau
        base = Vector((x - 0.15, 6.5 * D, tread(6) + R))
        d.location = base; d.scale = (0.01,) * 3
        d.keyframe_insert('location', frame=226); d.keyframe_insert('scale', frame=226)
        d.location = base + Vector((math.cos(a) * 0.9, math.sin(a) * 0.5, 0.5 + random.random() * 0.5))
        d.scale = (1.4,) * 3
        d.keyframe_insert('location', frame=246); d.keyframe_insert('scale', frame=240)
        d.scale = (0.01,) * 3; d.keyframe_insert('scale', frame=262)
    # ---- lights
    area_light('key', (5, 22, 12), (math.radians(55), 0, math.radians(160)), 8, 700, (1, 0.86, 0.7))
    area_light('fill', (-6, 14, 9), (math.radians(60), 0, math.radians(-150)), 6, 250, (0.6, 0.7, 1.0))
    area_light('rim', (0, -6, 9), (math.radians(-60), 0, 0), 10, 1500, (1.0, 0.45, 0.15))
    # ---- camera: on landing looking down the stairs, slow track back + rise
    cam, tgt = camera((1.2, 18.2, TOP + 2.6), (0, 6.0, 2.2), lens=24)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = tgt
    cam.data.dof.aperture_fstop = 5.6
    chile_y = 6.5 * D
    keys = [(1, (1.2, 17.6, TOP + 2.4), (0, 5.0, 1.6), 24),
            (180, (0.9, 18.4, TOP + 2.6), (0, 6.5, 2.2), 24),
            (200, (0.9, 18.5, TOP + 2.6), (0, 9.6, tread(9) + 0.5), 38),
            (222, (0.8, 18.6, TOP + 2.6), (0, chile_y, tread(6) + 0.4), 52),
            (276, (0.6, 18.8, TOP + 2.7), (0, chile_y, tread(6) + 0.3), 56),
            (300, (0.3, 19.6, TOP + 3.0), (0, 8.0, 3.2), 26),
            (FRAMES, (0.0, 21.5, TOP + 3.4), (0, 10.0, 3.8), 24)]
    for f, cl_, tl, lens in keys:
        cam.location = cl_; cam.keyframe_insert('location', frame=f)
        tgt.location = tl; tgt.keyframe_insert('location', frame=f)
        cam.data.lens = lens; cam.data.keyframe_insert('lens', frame=f)
    return sc
