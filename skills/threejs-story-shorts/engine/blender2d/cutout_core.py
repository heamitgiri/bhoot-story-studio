"""Shared Blender 5.3+ Grease Pencil v3 2D Cutout Character Core.

Enforces studio & Playbook architecture:
- Modular separate GP objects per movable limb/body part (ZERO armature weight painting).
- Layer order: (JointLine -> Fills -> Shadow -> Lines), all `use_lights = False`, `stroke_depth_order = '2D'`.
- Fills use `hide_stroke = True` and unique `fill_id != 0` per stroke (no even-odd XOR holes).
- Shadow layers use `MULTIPLY` masked strictly by `Fills`.
- Seamless circular-socket joints (`r_cap_tuck = r_joint - stroke_radius`) for 0..135 deg clean bends.
- Preflight QC via `bx_gp.report`, `bx_gp.verdict`, and `bx_gp.draw_order`.
"""

import math
import os
import sys
import bpy
from mathutils import Vector

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if _THIS_DIR not in sys.path:
    sys.path.insert(0, _THIS_DIR)
try:
    import bx_gp as G
except ImportError:
    KIT_BX_DIR = "/Users/amitkumar/blender2d/blender2d_cutout_kit/github_references/scenario-blender-grease-pencil/scripts"
    if os.path.isdir(KIT_BX_DIR) and KIT_BX_DIR not in sys.path:
        sys.path.append(KIT_BX_DIR)
    import bx_gp as G


def srgb(hex_str, alpha=1.0):
    """Convert '#RRGGBB' sRGB hex string to scene-linear RGBA tuple."""
    h = hex_str.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in rgb]
    return (lin[0], lin[1], lin[2], alpha)


def smooth_path(ctrl, samples=6, closed=False):
    """Centripetal Catmull-Rom spline sampler in XZ plane (zero angular facets)."""
    pts_in = [Vector((x, 0.0, z)) for (x, z) in ctrl]
    if len(pts_in) < 3:
        return [(p.x, p.z) for p in pts_in]
    if closed:
        pts = [pts_in[-1]] + pts_in + [pts_in[0], pts_in[1]]
        segs = len(pts_in)
    else:
        pts = [2 * pts_in[0] - pts_in[1]] + pts_in + [2 * pts_in[-1] - pts_in[-2]]
        segs = len(pts_in) - 1
    out = []
    for i in range(segs):
        p0, p1, p2, p3 = pts[i], pts[i + 1], pts[i + 2], pts[i + 3]
        t0 = 0.0
        t1 = t0 + max((p1 - p0).length ** 0.5, 1e-6)
        t2 = t1 + max((p2 - p1).length ** 0.5, 1e-6)
        t3 = t2 + max((p3 - p2).length ** 0.5, 1e-6)
        for k in range(samples):
            t = t1 + (t2 - t1) * k / samples
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            v = (t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2
            out.append((v.x, v.z))
    if not closed:
        out.append((pts_in[-1].x, pts_in[-1].z))
    return out


def oval_xz(cx, cz, rx, rz=None, n=28, a0=0.0, a1=2 * math.pi):
    """Build closed/arc ellipse polyline in XZ."""
    if rz is None:
        rz = rx
    full = abs(abs(a1 - a0) - 2 * math.pi) < 1e-4
    pts = []
    for i in range(n):
        t = i / float(n if full else max(1, n - 1))
        a = a0 + t * (a1 - a0)
        pts.append((cx + rx * math.cos(a), cz + rz * math.sin(a)))
    return pts


def new_gp_part(name, world_xyz, world_pos_map, layers=("Fills", "Shadow", "Lines"),
                parent=None, shadow_opacity=0.28):
    """Create a modular GP object at exact `world_xyz` using clean local parent offsets."""
    gp = bpy.data.grease_pencils.new(name)
    ob = bpy.data.objects.new(name, gp)
    bpy.context.scene.collection.objects.link(ob)
    world_pos_map[ob.name] = Vector(world_xyz)
    if parent is not None:
        ob.parent = parent
        ob.location = Vector(world_xyz) - world_pos_map[parent.name]
    else:
        ob.location = Vector(world_xyz)
    gp.stroke_depth_order = '2D'
    for lyr_name in layers:
        lay = gp.layers.new(lyr_name, set_active=False)
        lay.use_lights = False
    if "Shadow" in layers and "Fills" in layers:
        sh = gp.layers["Shadow"]
        sh.blend_mode = 'MULTIPLY'
        sh.opacity = shadow_opacity
        sh.use_masks = True
        sh.mask_layers.add(gp.layers["Fills"])
    return ob


def add_mat(ob, name, stroke=None, fill=None):
    """Get-or-create GP material paint bucket and attach to object."""
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        bpy.data.materials.create_gpencil_data(m)
        g = m.grease_pencil
        g.color = srgb(stroke) if stroke else (0, 0, 0, 1)
        g.fill_color = srgb(fill) if fill else (1, 1, 1, 1)
    mats = ob.data.materials
    for i, x in enumerate(mats):
        if x == m:
            return i
    mats.append(m)
    return len(mats) - 1


def get_drw(ob, layer_name, frame=1):
    """Get or create frame drawing on layer."""
    lay = ob.data.layers[layer_name]
    for f in lay.frames:
        if f.frame_number == frame:
            return f.drawing
    return lay.frames.new(frame).drawing


def draw_shape(drw, pts_xz, mat_idx, fill_id=None, y=0.0):
    """Add filled-only GP shape (`hide_stroke=True`, unique `fill_id != 0`)."""
    drw.add_strokes([len(pts_xz)])
    s = drw.strokes[-1]
    s.material_index = mat_idx
    s.cyclic = True
    s.fill_id = fill_id if fill_id is not None else len(drw.strokes)
    s.hide_stroke = True
    for p, (x, z) in zip(s.points, pts_xz):
        p.position = (x, y, z)
        p.radius = 0.008
        p.opacity = 1.0
    drw.tag_positions_changed()
    return s


def draw_line(drw, pts_xz, mat_idx, radius=0.009, cyclic=False, y=0.0, taper=None):
    """Add crisp ink stroke (`fill_id = 0`, `hide_stroke = False`)."""
    drw.add_strokes([len(pts_xz)])
    s = drw.strokes[-1]
    s.material_index = mat_idx
    s.cyclic = cyclic
    s.fill_id = 0
    s.hide_stroke = False
    n = len(pts_xz)
    for i, (p, (x, z)) in enumerate(zip(s.points, pts_xz)):
        p.position = (x, y, z)
        k = taper(i, n) if taper else 1.0
        p.radius = radius * k
        p.opacity = 1.0
    drw.tag_positions_changed()
    return s


def build_tapered_limb_pair(
    world_pos_map,
    prefix,
    side,
    sgn,
    p_top,
    p_mid,
    p_bot,
    parent_top,
    r_top,
    r_mid,
    r_bot,
    y_upper,
    y_lower,
    skin_hex,
    ink_hex,
    shade_hex,
    stroke_r=0.0085,
    upper_name="UpperArm",
    lower_name="Forearm",
    lower_shadow=True,
    upper_in_front=True,
):
    """Create a seamless circular-socket limb pair (`UpperArm+Forearm` or `Thigh+Shin`).

    Uses `r_cap_tuck = r_mid - stroke_r` on the top segment's distal joint cap and puts
    `JointLine` BELOW `Fills` on the bottom segment so both 0 deg straight and 65..135 deg
    bent bends read cleanly with zero notches or bamboo bars.
    """
    up_obj = new_gp_part(
        f"{prefix}_{upper_name}_{side}",
        (p_top[0], y_upper, p_top[2]),
        world_pos_map,
        layers=("Fills", "Shadow", "Lines"),
        parent=parent_top,
    )
    m_ink = add_mat(up_obj, f"{prefix}_Ink", stroke=ink_hex)
    m_skin = add_mat(up_obj, f"{prefix}_Skin", fill=skin_hex)
    m_shd = add_mat(up_obj, f"{prefix}_Shadow_Cool", fill=shade_hex)

    dx1 = p_mid[0] - p_top[0]
    dz1 = p_mid[2] - p_top[2]
    l1 = max(1e-5, math.hypot(dx1, dz1))
    ux1, uz1 = dx1 / l1, dz1 / l1
    nx1, nz1 = -uz1, ux1

    cap_r = max(0.004, r_mid - stroke_r)
    if upper_in_front:
        draw_shape(get_drw(up_obj, "Fills"), oval_xz(dx1, dz1, cap_r, cap_r, 20), m_skin, fill_id=1)
    else:
        draw_shape(get_drw(up_obj, "Fills"), oval_xz(dx1, dz1, r_mid, r_mid, 20), m_skin, fill_id=1)
    shaft1 = [
        (nx1 * r_top, nz1 * r_top),
        (dx1 + nx1 * r_mid, dz1 + nz1 * r_mid),
        (dx1 - nx1 * r_mid, dz1 - nz1 * r_mid),
        (-nx1 * r_top, -nz1 * r_top),
    ]
    draw_shape(get_drw(up_obj, "Fills"), shaft1, m_skin, fill_id=2)
    # Subtle side rim cel shadow clipped by Fills
    draw_shape(
        get_drw(up_obj, "Shadow"),
        [
            (dx1 * 0.05 + nx1 * (r_top * 0.25), dz1 * 0.05 + nz1 * (r_top * 0.25)),
            (dx1 + nx1 * (r_mid + 0.04), dz1 + nz1 * (r_mid + 0.04)),
            (dx1 - nx1 * (r_mid * 0.15), dz1 - nz1 * (r_mid * 0.15)),
            (nx1 * (r_top * 0.35), nz1 * (r_top * 0.35)),
        ],
        m_shd,
    )
    draw_line(
        get_drw(up_obj, "Lines"),
        [(nx1 * r_top, nz1 * r_top), (dx1 + nx1 * r_mid, dz1 + nz1 * r_mid)],
        m_ink,
        stroke_r,
    )
    draw_line(
        get_drw(up_obj, "Lines"),
        [(-nx1 * r_top, -nz1 * r_top), (dx1 - nx1 * r_mid, dz1 - nz1 * r_mid)],
        m_ink,
        stroke_r,
    )

    lo_layers = ("JointLine", "Fills", "Shadow", "Lines") if lower_shadow else ("JointLine", "Fills", "Lines")
    lo_obj = new_gp_part(
        f"{prefix}_{lower_name}_{side}",
        (p_mid[0], y_lower, p_mid[2]),
        world_pos_map,
        layers=lo_layers,
        parent=up_obj,
    )
    m_ink = add_mat(lo_obj, f"{prefix}_Ink", stroke=ink_hex)
    m_skin = add_mat(lo_obj, f"{prefix}_Skin", fill=skin_hex)
    if lower_shadow:
        m_shd = add_mat(lo_obj, f"{prefix}_Shadow_Cool", fill=shade_hex)

    dx2 = p_bot[0] - p_mid[0]
    dz2 = p_bot[2] - p_mid[2]
    l2 = max(1e-5, math.hypot(dx2, dz2))
    ux2, uz2 = dx2 / l2, dz2 / l2
    nx2, nz2 = -uz2, ux2

    mid_circle = oval_xz(0.0, 0.0, r_mid, r_mid, 20)
    bot_cap_r = max(0.004, r_bot - stroke_r)
    draw_line(get_drw(lo_obj, "JointLine"), mid_circle, m_ink, stroke_r, cyclic=True)
    draw_shape(get_drw(lo_obj, "Fills"), mid_circle, m_skin, fill_id=1)
    draw_shape(get_drw(lo_obj, "Fills"), oval_xz(dx2, dz2, bot_cap_r, bot_cap_r, 18), m_skin, fill_id=2)
    shaft2 = [
        (nx2 * r_mid, nz2 * r_mid),
        (dx2 + nx2 * r_bot, dz2 + nz2 * r_bot),
        (dx2 - nx2 * r_bot, dz2 - nz2 * r_bot),
        (-nx2 * r_mid, -nz2 * r_mid),
    ]
    draw_shape(get_drw(lo_obj, "Fills"), shaft2, m_skin, fill_id=3)
    if lower_shadow:
        draw_shape(
            get_drw(lo_obj, "Shadow"),
            [
                (nx2 * (r_mid * 0.30), nz2 * (r_mid * 0.30)),
                (dx2 + nx2 * (r_bot + 0.04), dz2 + nz2 * (r_bot + 0.04)),
                (dx2 - nx2 * (r_bot * 0.10), dz2 - nz2 * (r_bot * 0.10)),
                (0.0, 0.0),
            ],
            m_shd,
        )
    draw_line(
        get_drw(lo_obj, "Lines"),
        [(nx2 * r_mid, nz2 * r_mid), (dx2 + nx2 * r_bot, dz2 + nz2 * r_bot)],
        m_ink,
        stroke_r,
    )
    draw_line(
        get_drw(lo_obj, "Lines"),
        [(-nx2 * r_mid, -nz2 * r_mid), (dx2 - nx2 * r_bot, dz2 - nz2 * r_bot)],
        m_ink,
        stroke_r,
    )
    return up_obj, lo_obj


def configure_2d_stage(ortho_scale=2.95, cam_z=1.02, res=(680, 1020), film_transparent=True):
    """Configure standard flat unlit EEVEE 2D stage with Standard view transform."""
    sc = bpy.context.scene
    cd = bpy.data.cameras.get("Cam2D")
    if cd is None:
        cd = bpy.data.cameras.new("Cam2D")
    cd.type = 'ORTHO'
    cd.ortho_scale = ortho_scale
    cam = bpy.data.objects.get("Cam2D")
    if cam is None:
        cam = bpy.data.objects.new("Cam2D", cd)
        sc.collection.objects.link(cam)
    cam.location = (0.0, -6.0, cam_z)
    cam.rotation_euler = (math.radians(90), 0.0, 0.0)
    sc.camera = cam

    sc.render.engine = 'BLENDER_EEVEE'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.film_transparent = film_transparent
    sc.grease_pencil_settings.aa_samples = 8
    sc.render.resolution_x = res[0]
    sc.render.resolution_y = res[1]
    sc.render.resolution_percentage = 100
    sc.render.image_settings.media_type = 'IMAGE'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA' if film_transparent else 'RGB'
    return sc, cam, cd


def _pt_in_poly(px, pz, poly):
    inside = False
    n = len(poly)
    for i in range(n):
        x1, z1 = poly[i]
        x2, z2 = poly[(i + 1) % n]
        if (z1 > pz) != (z2 > pz):
            x_int = x1 + (pz - z1) * (x2 - x1) / (z2 - z1 + 1e-12)
            if px < x_int:
                inside = not inside
    return inside


def _pt_seg_dist(px, pz, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az
    len2 = dx * dx + dz * dz
    if len2 <= 1e-12:
        return math.hypot(px - ax, pz - az)
    t = max(0.0, min(1.0, ((px - ax) * dx + (pz - az) * dz) / len2))
    return math.hypot(px - (ax + t * dx), pz - (az + t * dz))


def ink_perimeter_qc(gp_objects, max_gap_m=0.016):
    """Ensure sealed garments/limbs (Torso, Skirt, Shorts, Sleeve, Foot) have 100% continuous
    outer black ink coverage on every frame so raising arms/legs NEVER exposes bare
    un-inked fills at armpits, shoulders, waists, or hems.
    """
    strict_tokens = ("_Torso", "_Skirt", "_Shorts", "_Dress", "_Coat", "_Shirt", "_Sleeve", "_Foot")
    fails = []
    for ob in gp_objects:
        if not any(tok in ob.name for tok in strict_tokens):
            continue
        layers = ob.data.layers
        if "Fills" not in layers or "Lines" not in layers:
            continue
        fills_lay = layers["Fills"]
        lines_lay = layers["Lines"]
        line_frames = {f.frame_number: f.drawing for f in lines_lay.frames}
        joint_frames = {f.frame_number: f.drawing for f in layers["JointLine"].frames} if "JointLine" in layers else {}

        for ff in fills_lay.frames:
            fnum = ff.frame_number
            ln_drw = line_frames.get(fnum)
            if ln_drw is None:
                cand = [k for k in line_frames if k <= fnum]
                if cand:
                    ln_drw = line_frames[max(cand)]
            jn_drw = joint_frames.get(fnum)
            if jn_drw is None and joint_frames:
                cand_j = [k for k in joint_frames if k <= fnum]
                if cand_j:
                    jn_drw = joint_frames[max(cand_j)]
            segs = []
            for drw in (ln_drw, jn_drw):
                if drw is None:
                    continue
                for st in drw.strokes:
                    pts = [(p.position.x, p.position.z) for p in st.points]
                    for i in range(len(pts) - 1):
                        segs.append((pts[i], pts[i + 1]))
                    if st.cyclic and len(pts) > 2:
                        segs.append((pts[-1], pts[0]))
            if not segs:
                fails.append((ob.name, f"frame {fnum}: no Lines segments covering Fills"))
                continue
            polys = [[(p.position.x, p.position.z) for p in st.points] for st in ff.drawing.strokes]
            for si, pts in enumerate(polys):
                worst = 0.0
                worst_pt = None
                for (px, pz) in pts:
                    buried = False
                    for oj, opoly in enumerate(polys):
                        if oj != si and len(opoly) >= 3 and _pt_in_poly(px, pz, opoly):
                            eb = min(
                                _pt_seg_dist(px, pz, opoly[k][0], opoly[k][1],
                                             opoly[(k + 1) % len(opoly)][0], opoly[(k + 1) % len(opoly)][1])
                                for k in range(len(opoly))
                            )
                            if eb >= 0.004:
                                buried = True
                                break
                    if buried:
                        continue
                    dmin = min(_pt_seg_dist(px, pz, a[0], a[1], b[0], b[1]) for (a, b) in segs)
                    if dmin > worst:
                        worst = dmin
                        worst_pt = (round(px, 3), round(pz, 3))
                if worst > max_gap_m:
                    fails.append((
                        ob.name,
                        f"frame {fnum} fill#{si} un-inked boundary gap {worst*1000:.1f}mm at {worst_pt} (max {max_gap_m*1000:.0f}mm)"
                    ))
    if fails:
        raise RuntimeError(f"PERIMETER INK QC FAILED (exposed fill edges): {fails}")


def floating_line_qc(gp_objects, max_overhang_m=0.008):
    """Catch stray/floating Lines vertices that hang outside Fills shapes (e.g. eyebrow hooks over shoulders)."""
    body_tokens = ("_Torso", "_Skirt", "_Shorts", "_Dress", "_Coat", "_Shirt", "_Sleeve",
                   "_UpperArm", "_Forearm", "_Thigh", "_Shin", "_Hand", "_Foot")
    fails = []
    for ob in gp_objects:
        if not any(tok in ob.name for tok in body_tokens):
            continue
        layers = ob.data.layers
        if "Fills" not in layers or "Lines" not in layers:
            continue
        fill_frames = {f.frame_number: f.drawing for f in layers["Fills"].frames}
        for lf in layers["Lines"].frames:
            fnum = lf.frame_number
            f_drw = fill_frames.get(fnum)
            if f_drw is None:
                cand = [k for k in fill_frames if k <= fnum]
                if cand:
                    f_drw = fill_frames[max(cand)]
            if f_drw is None or len(f_drw.strokes) == 0:
                continue
            polys = [[(p.position.x, p.position.z) for p in st.points] for st in f_drw.strokes]
            segs = []
            for poly in polys:
                for i in range(len(poly)):
                    segs.append((poly[i], poly[(i + 1) % len(poly)]))
            for si, st in enumerate(lf.drawing.strokes):
                worst = 0.0
                worst_pt = None
                for p in st.points:
                    px, pz = p.position.x, p.position.z
                    if any(len(poly) >= 3 and _pt_in_poly(px, pz, poly) for poly in polys):
                        continue
                    dmin = min(_pt_seg_dist(px, pz, a[0], a[1], b[0], b[1]) for (a, b) in segs)
                    if dmin > worst:
                        worst = dmin
                        worst_pt = (round(px, 3), round(pz, 3))
                if worst > max_overhang_m:
                    fails.append((
                        ob.name,
                        f"frame {fnum} line#{si} floating outside Fills by {worst*1000:.1f}mm at {worst_pt} (max {max_overhang_m*1000:.0f}mm)"
                    ))
    if fails:
        raise RuntimeError(f"FLOATING LINE QC FAILED (ink overhang outside fills): {fails}")


def shoulder_bridge_depth_qc(gp_objects):
    """Ensure every character with *_Sleeve_* in front of *_Torso includes a *_ShoulderBridge
    object whose object-origin Y is strictly in front of Sleeves (so arms never look pasted on chest)
    and behind Head, with drawings covering every Torso frame.
    """
    by_name = {ob.name: ob for ob in gp_objects}
    prefixes = sorted({n[:-6] for n in by_name if n.endswith("_Torso")})
    fails = []
    for pfx in prefixes:
        torso = by_name[f"{pfx}_Torso"]
        slvs = [by_name[n] for n in (f"{pfx}_Sleeve_L", f"{pfx}_Sleeve_R") if n in by_name]
        if not slvs:
            continue
        ty = torso.matrix_world.translation.y
        in_front = [s for s in slvs if s.matrix_world.translation.y < ty - 0.005]
        if not in_front:
            continue
        bridge = by_name.get(f"{pfx}_ShoulderBridge")
        if bridge is None:
            fails.append((pfx, "missing *_ShoulderBridge GP object (sleeves sit in front of Torso and will paste over chest)"))
            continue
        by = bridge.matrix_world.translation.y
        min_sy = min(s.matrix_world.translation.y for s in in_front)
        if by > min_sy - 0.010:
            fails.append((bridge.name, f"object origin Y={by:.3f} must be <= min Sleeve Y - 0.010 ({min_sy - 0.010:.3f})"))
        head = by_name.get(f"{pfx}_Head")
        if head is not None:
            hy = head.matrix_world.translation.y
            if hy > by - 0.010:
                fails.append((head.name, f"Head origin Y={hy:.3f} must be <= ShoulderBridge Y - 0.010 ({by - 0.010:.3f})"))
        torso_frames = {f.frame_number for f in torso.data.layers["Fills"].frames}
        bridge_frames = {f.frame_number for f in bridge.data.layers["Fills"].frames}
        missing_f = sorted(torso_frames - bridge_frames)
        if missing_f:
            fails.append((bridge.name, f"missing ShoulderBridge drawings for Torso frames {missing_f}"))
    if fails:
        raise RuntimeError(f"SHOULDER BRIDGE DEPTH QC FAILED: {fails}")


def shoe_overlap_qc(gp_objects):
    """Ensure *_Foot_* upper and sole fills share a clean seam without deep overlap (> 2mm interior
    overlap causes curved double-lens gaps or triangulation holes on shoes in EEVEE).
    """
    fails = []
    for ob in gp_objects:
        if "_Foot" not in ob.name or "Fills" not in ob.data.layers:
            continue
        for ff in ob.data.layers["Fills"].frames:
            polys = [[(p.position.x, p.position.z) for p in st.points] for st in ff.drawing.strokes]
            if len(polys) < 2:
                continue
            for si, pts in enumerate(polys):
                for (px, pz) in pts:
                    for oj, opoly in enumerate(polys):
                        if oj != si and len(opoly) >= 3 and _pt_in_poly(px, pz, opoly):
                            eb = min(
                                _pt_seg_dist(px, pz, opoly[k][0], opoly[k][1],
                                             opoly[(k + 1) % len(opoly)][0], opoly[(k + 1) % len(opoly)][1])
                                for k in range(len(opoly))
                            )
                            if eb > 0.002:
                                fails.append((ob.name, f"frame {ff.frame_number} overlapping shoe fills {eb*1000:.1f}mm"))
    for f in range(1):
        pass
    if fails:
        raise RuntimeError(f"SHOE OVERLAP QC FAILED (curved lens/fill hole risk): {fails}")


def _seg_dir(a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dz)
    if L < 1e-6:
        return (0.0, 0.0), 0.0
    return (dx / L, dz / L), L


def _stroke_world_segs(ob, st):
    """Return list of (p0_xz, p1_xz, unit_dir, length) in world XZ for a GP stroke."""
    pts = []
    mw = ob.matrix_world
    for p in st.points:
        wp = mw @ Vector((p.position.x, p.position.y, p.position.z))
        pts.append((wp.x, wp.z))
    segs = []
    for i in range(len(pts) - 1):
        d, L = _seg_dir(pts[i], pts[i + 1])
        if L > 1e-4:
            segs.append((pts[i], pts[i + 1], d, L))
    if st.cyclic and len(pts) > 2:
        d, L = _seg_dir(pts[-1], pts[0])
        if L > 1e-4:
            segs.append((pts[-1], pts[0], d, L))
    return pts, segs


def _parallel_overlap_run(segs_a, segs_b, parallel_min_m, parallel_max_m):
    """Compute cumulative nearly-parallel run length & minimum gap between two segment lists."""
    run_len = 0.0
    min_gap = 999.0
    for (a0, a1, da, la) in segs_a:
        mx = (a0[0] + a1[0]) * 0.5
        mz = (a0[1] + a1[1]) * 0.5
        for (b0, b1, db, lb) in segs_b:
            if abs(da[0] * db[0] + da[1] * db[1]) < 0.88:
                continue
            dist = _pt_seg_dist(mx, mz, b0[0], b0[1], b1[0], b1[1])
            if parallel_min_m <= dist <= parallel_max_m:
                run_len += la
                min_gap = min(min_gap, dist)
                break
    return run_len, min_gap


def double_line_qc(gp_objects, parallel_min_m=0.0005, parallel_max_m=0.011, min_run_m=0.016):
    """Catch 'two-lining' (same-layer, cross-Sub-layer like Belt vs Shorts, AND ShoulderBridge vs Torso).

    Architectural solution:
    - Overlapping sub-shapes MUST use paired occlusion sub-layers or a single shared outer silhouette.
    - *_ShoulderBridge MUST tuck strictly inside Torso's outer edge with ZERO duplicate top Lines stroke.
    """
    skip_tokens = ("_Head", "_UpperArm", "_Forearm", "_Thigh", "_Shin", "_Hand", "_Foot")
    strict_tokens = ("Prop_", "Bra", "_Sofa", "Basket", "Shirt", "_Skirt", "_Shorts", "_Sleeve", "_Torso")
    fails = []
    for ob in gp_objects:
        is_strict = any(t in ob.name for t in strict_tokens)
        if not is_strict and any(t in ob.name for t in skip_tokens):
            continue
        layers = ob.data.layers
        is_prop_strict = any(t in ob.name for t in ("Prop_", "Bra", "_Sofa", "Basket"))
        is_cross_layer_strict = any(t in ob.name for t in ("Prop_", "Bra", "_Sofa", "Basket", "_Shorts", "_Skirt", "_Sleeve", "_Foot"))
        # Map frame_number -> list of (layer_name, stroke_idx, cyclic, segs) across ALL *Lines layers
        by_frame = {}
        for lname in list(layers.keys()):
            if "Lines" not in lname:
                continue
            lay = layers[lname]
            for lf in lay.frames:
                lst = by_frame.setdefault(lf.frame_number, [])
                for si, st in enumerate(lf.drawing.strokes):
                    _, segs = _stroke_world_segs(ob, st)
                    lst.append((lname, si, st.cyclic, segs))

        for fn, entries in by_frame.items():
            for i in range(len(entries)):
                la, si, cyc_a, segs_a = entries[i]
                for j in range(i + 1, len(entries)):
                    lb, sj, cyc_b, segs_b = entries[j]
                    same_layer = (la == lb)
                    if same_layer:
                        if not is_prop_strict and not (cyc_a and cyc_b):
                            continue
                    else:
                        is_trim = any(tok in la or tok in lb for tok in ("Buckle", "Pocket", "Btn", "Button"))
                        if is_trim or not is_cross_layer_strict or not (cyc_a and cyc_b):
                            continue
                    run_len, min_gap = _parallel_overlap_run(segs_a, segs_b, parallel_min_m, parallel_max_m)
                    if run_len >= min_run_m:
                        fails.append((
                            ob.name,
                            f"layer '{la}' vs '{lb}' fr {fn}: TWO-LINING between stroke#{si} & stroke#{sj} "
                            f"({min_gap*1000:.1f}mm apart over {run_len*1000:.1f}mm run — unify outer line or occlude cleanly!)"
                        ))

    # Cross-object check: *_ShoulderBridge 'Lines' vs matching *_Torso 'Lines'
    bridges = [o for o in gp_objects if "_ShoulderBridge" in o.name and "Lines" in o.data.layers]
    torsos = [o for o in gp_objects if "_Torso" in o.name and "Lines" in o.data.layers]
    for br in bridges:
        prefix = br.name.split("_ShoulderBridge")[0]
        matching_torsos = [t for t in torsos if t.name.startswith(prefix)] or torsos[:1]
        if not matching_torsos:
            continue
        tor = matching_torsos[0]
        br_frames = {lf.frame_number: lf for lf in br.data.layers["Lines"].frames}
        tor_frames = {lf.frame_number: lf for lf in tor.data.layers["Lines"].frames}
        for fn, b_lf in br_frames.items():
            t_lf = tor_frames.get(fn) or tor_frames.get(1)
            if not t_lf:
                continue
            t_segs_list = [_stroke_world_segs(tor, st)[1] for st in t_lf.drawing.strokes]
            for bi, bst in enumerate(b_lf.drawing.strokes):
                _, b_segs = _stroke_world_segs(br, bst)
                for ti, t_segs in enumerate(t_segs_list):
                    run_len, min_gap = _parallel_overlap_run(b_segs, t_segs, 0.0004, parallel_max_m)
                    if run_len >= 0.015:
                        fails.append((
                            br.name,
                            f"fr {fn}: DOUBLE SHOULDER LINE vs {tor.name} ({min_gap*1000:.1f}mm apart over {run_len*1000:.1f}mm — tuck ShoulderBridge Fills inside Torso & omit duplicate shoulder stroke!)"
                        ))
    if fails:
        raise RuntimeError(f"DOUBLE-LINE (TWO-LINING) QC FAILED: {fails}")


def belt_shorts_alignment_qc(gp_objects, max_overhang_m=0.0015):
    """Fail if any Sub*_Belt fill/line overhangs outside main _Shorts/_Skirt Fills perimeter."""
    fails = []
    for ob in gp_objects:
        if "_Shorts" not in ob.name and "_Skirt" not in ob.name:
            continue
        layers = ob.data.layers
        if "Fills" not in layers:
            continue
        base_frames = {ff.frame_number: ff for ff in layers["Fills"].frames}
        belt_layers = [ln for ln in layers.keys() if "Belt" in ln and ("Fills" in ln or "Lines" in ln)]
        for bln in belt_layers:
            for bf in layers[bln].frames:
                base_ff = base_frames.get(bf.frame_number) or base_frames.get(1)
                if not base_ff:
                    continue
                b_polys = []
                b_segs = []
                for bst in base_ff.drawing.strokes:
                    pts = [(p.position.x, p.position.z) for p in bst.points]
                    if len(pts) >= 3:
                        b_polys.append(pts)
                        for i in range(len(pts)):
                            b_segs.append((pts[i], pts[(i + 1) % len(pts)]))
                if not b_polys:
                    continue
                for si, st in enumerate(bf.drawing.strokes):
                    worst = 0.0
                    worst_pt = None
                    for p in st.points:
                        px, pz = p.position.x, p.position.z
                        if any(_pt_in_poly(px, pz, bp) for bp in b_polys):
                            continue
                        d = min(_pt_seg_dist(px, pz, a[0], a[1], b[0], b[1]) for (a, b) in b_segs)
                        if d > worst:
                            worst = d
                            worst_pt = (round(px, 3), round(pz, 3))
                    if worst > max_overhang_m:
                        fails.append((
                            ob.name,
                            f"{bln} fr {bf.frame_number} stroke#{si}: belt corner overhangs outside Shorts edge by {worst*1000:.1f}mm at {worst_pt}"
                        ))
    if fails:
        raise RuntimeError(f"BELT SHORTS ALIGNMENT QC FAILED: {fails}")


def open_tip_overhang_qc(gp_objects, min_bury_m=0.004):
    """Fail if an open (cyclic=False) Torso/Shorts/Skirt line crosses INTO a covering Fill and leaves a stray unjoined tip inside it."""
    fails = []
    for ob in gp_objects:
        if "_Torso" not in ob.name and "_Shorts" not in ob.name and "_Skirt" not in ob.name:
            continue
        layers = ob.data.layers
        fill_lnames = [ln for ln in layers.keys() if "Fills" in ln]
        line_lnames = [ln for ln in layers.keys() if "Lines" in ln]
        if not fill_lnames or not line_lnames:
            continue
        all_frames = sorted({f.frame_number for ln in line_lnames for f in layers[ln].frames})
        for fn in all_frames:
            # Collect fill polygons by layer name for this frame
            fill_polys = []
            for fln in fill_lnames:
                ff = next((fr for fr in layers[fln].frames if fr.frame_number == fn), None)
                if not ff:
                    continue
                for st in ff.drawing.strokes:
                    pts = [(p.position.x, p.position.z) for p in st.points]
                    if len(pts) >= 3:
                        segs = [(pts[i], pts[(i + 1) % len(pts)]) for i in range(len(pts))]
                        fill_polys.append((fln, pts, segs))
            if not fill_polys:
                continue
            for lln in line_lnames:
                lf = next((fr for fr in layers[lln].frames if fr.frame_number == fn), None)
                if not lf:
                    continue
                for si, st in enumerate(lf.drawing.strokes):
                    if st.cyclic or len(st.points) < 2:
                        continue
                    s_pts = [(p.position.x, p.position.z) for p in st.points]
                    for tip_name, tip in (("start", s_pts[0]), ("end", s_pts[-1])):
                        for fln, fpts, fsegs in fill_polys:
                            if not _pt_in_poly(tip[0], tip[1], fpts):
                                continue
                            # Only flag if the stroke actually extends meaningfully OUTSIDE this fill (>= 4mm) before stabbing into it
                            has_outside = any(
                                (not _pt_in_poly(q[0], q[1], fpts))
                                and min(_pt_seg_dist(q[0], q[1], a[0], a[1], b[0], b[1]) for (a, b) in fsegs) >= 0.004
                                for q in s_pts
                            )
                            if not has_outside:
                                continue
                            depth = min(_pt_seg_dist(tip[0], tip[1], a[0], a[1], b[0], b[1]) for (a, b) in fsegs)
                            if depth >= min_bury_m:
                                fails.append((
                                    ob.name,
                                    f"{lln} fr {fn} open stroke#{si} {tip_name}: stray unjoined black tip pokes {depth*1000:.1f}mm inside {fln} at ({tip[0]:.3f}, {tip[1]:.3f})"
                                ))
    if fails:
        raise RuntimeError(f"OPEN TIP OVERHANG QC FAILED: {fails}")


def partition_polygon_by_fn(pts, eval_fn, seam_fn=None, n_seam=18):
    """Split a clean closed polygon into (pos_poly, neg_poly, seam_line) along `eval_fn(x, z) == 0`.

    Guarantees 0.000mm corner overhang and 0 double corner lines for Belts, Rolled Cuffs, and trim bands.
    """
    n = len(pts)
    vals = [eval_fn(p[0], p[1]) for p in pts]
    pos_flags = [v >= 0.0 for v in vals]
    enter_idx = next((i for i in range(n) if not pos_flags[(i - 1) % n] and pos_flags[i]), None)
    if enter_idx is None:
        return list(pts), [], []

    def cross_pt(i0, i1):
        v0, v1 = vals[i0], vals[i1]
        p0, p1 = pts[i0], pts[i1]
        t = 0.5 if abs(v0 - v1) < 1e-9 else max(0.0, min(1.0, v0 / (v0 - v1)))
        return (p0[0] + t * (p1[0] - p0[0]), p0[1] + t * (p1[1] - p0[1]))

    c_enter = cross_pt((enter_idx - 1) % n, enter_idx)
    pos_chain = [c_enter]
    i = enter_idx
    steps = 0
    while pos_flags[i] and steps < n:
        pos_chain.append(pts[i])
        i = (i + 1) % n
        steps += 1
    c_exit = cross_pt((i - 1) % n, i)
    pos_chain.append(c_exit)

    neg_chain = [c_exit]
    steps = 0
    while (not pos_flags[i]) and steps < n:
        neg_chain.append(pts[i])
        i = (i + 1) % n
        steps += 1
    neg_chain.append(c_enter)

    if seam_fn is not None:
        seam_rl = [
            seam_fn(c_exit[0] + (c_enter[0] - c_exit[0]) * (k / float(n_seam)),
                    c_exit[1] + (c_enter[1] - c_exit[1]) * (k / float(n_seam)))
            for k in range(1, n_seam)
        ]
    else:
        seam_rl = [
            (c_exit[0] + (c_enter[0] - c_exit[0]) * (k / float(n_seam)),
             c_exit[1] + (c_enter[1] - c_exit[1]) * (k / float(n_seam)))
            for k in range(1, n_seam)
        ]
    pos_poly = pos_chain + seam_rl
    neg_poly = neg_chain + list(reversed(seam_rl))
    seam_line = [c_exit] + seam_rl + [c_enter]
    return pos_poly, neg_poly, seam_line


def add_occluded_subpart(ob, sub_idx, name_tag, pts_xz, fill_mat, ink_mat, radius=0.0036, frame=1, fill_id=1):
    """Draw a sub-part on its OWN paired Fill+Line sub-layers (`SubXX_<tag>_Fills` + `SubXX_<tag>_Lines`).

    Higher `sub_idx` sits strictly IN FRONT of lower layers in GP stack so upper sub-parts cleanly
    occlude buried inner lines of lower sub-parts — mathematically eliminating 'two-lining'!
    """
    f_lname = f"Sub{sub_idx:02d}_{name_tag}_Fills"
    l_lname = f"Sub{sub_idx:02d}_{name_tag}_Lines"
    for ln in (f_lname, l_lname):
        if ln not in ob.data.layers:
            lay = ob.data.layers.new(ln, set_active=False)
            lay.use_lights = False
    draw_shape(get_drw(ob, f_lname, frame), pts_xz, fill_mat, fill_id=fill_id)
    draw_line(get_drw(ob, l_lname, frame), pts_xz, ink_mat, radius, cyclic=True)
    return f_lname, l_lname


def limb_joint_continuity_qc(arm_ob):
    """Verify Y=0 joints stay physically continuous without dangling gaps across Arm-Raise & Couch-Sit stress tests."""
    sc = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    # Save original pose & restore cleanly after stress test
    saved = {pb.name: tuple(pb.rotation_euler) for pb in arm_ob.pose.bones}
    fails = []
    # Check key parent-child GP sockets align closely to their bone heads at rest & bent poses
    pb_map = arm_ob.pose.bones
    pairs = [
        ("upper_arm.L", "forearm.L"), ("forearm.L", "hand.L"),
        ("upper_arm.R", "forearm.R"), ("forearm.R", "hand.R"),
        ("thigh.L", "shin.L"), ("shin.L", "foot.L"),
        ("thigh.R", "shin.R"), ("shin.R", "foot.R"),
    ]
    stress_poses = {
        "rest": {},
        "arm_raise": {"upper_arm.L": -105, "forearm.L": -22, "upper_arm.R": 52, "forearm.R": 64},
        "sit": {"thigh.L": -84, "shin.L": 82, "thigh.R": -84, "shin.R": 82},
    }
    try:
        for pname, rot_map in stress_poses.items():
            for bname, pbone in pb_map.items():
                pbone.rotation_euler = (0.0, 0.0, math.radians(rot_map.get(bname, 0.0)))
            deps.update()
            ae = arm_ob.evaluated_get(deps)
            for p_b, c_b in pairs:
                if p_b not in ae.pose.bones or c_b not in ae.pose.bones:
                    continue
                p_tail = ae.matrix_world @ ae.pose.bones[p_b].tail
                c_head = ae.matrix_world @ ae.pose.bones[c_b].head
                gap = (p_tail - c_head).length
                if gap > 0.005:
                    fails.append((arm_ob.name, f"{pname}: bone joint {p_b}->{c_b} split {gap*1000:.1f}mm"))
    finally:
        for bname, rot in saved.items():
            pb_map[bname].rotation_euler = rot
        deps.update()
    if fails:
        raise RuntimeError(f"LIMB JOINT CONTINUITY QC FAILED: {fails}")


def floor_and_prop_contact_qc(rigs, floor_z=0.0, prop_grips=None, shadow_obs=None, max_foot_gap=0.018, max_prop_gap=0.045):
    """Block floating characters, missing ground contact shadows, and floating held props."""
    deps = bpy.context.evaluated_depsgraph_get()
    deps.update()
    fails = []
    for rig in rigs:
        foot_zs = []
        for ch in rig.children:
            if ch.type == 'GREASEPENCIL' and "_Foot_" in ch.name and not ch.hide_render:
                ce = ch.evaluated_get(deps)
                for lay in ce.data.layers:
                    if not lay.frames:
                        continue
                    for fr in lay.frames:
                        for st in fr.drawing.strokes:
                            for pt in st.points:
                                wz = (ce.matrix_world @ pt.position).z
                                foot_zs.append(wz)
        if foot_zs:
            min_z = min(foot_zs)
            if abs(min_z - floor_z) > max_foot_gap:
                fails.append((rig.name, f"foot lowest Z={min_z:.3f}m floats/sinks vs floor_z={floor_z:.3f}m"))
    if shadow_obs is not None:
        for rig in rigs:
            has_sh = any((not s.hide_render) for s in shadow_obs)
            if not has_sh:
                fails.append((rig.name, "missing visible ground contact shadow (`characters look floating!`)"))
                break
    if prop_grips:
        for prop_ob, grip_rig, bone_name in prop_grips:
            if prop_ob.hide_render:
                continue
            pe = prop_ob.evaluated_get(deps)
            ge = grip_rig.evaluated_get(deps)
            grip_pt = ge.matrix_world @ ge.pose.bones[bone_name].tail
            prop_pt = pe.matrix_world.translation
            # Check 2D screen-plane (X, Z) proximity between prop grip/vertices and target hand palm!
            min_d = math.hypot(prop_pt.x - grip_pt.x, prop_pt.z - grip_pt.z)
            for lay in pe.data.layers:
                if not lay.frames:
                    continue
                for fr in lay.frames:
                    for st in fr.drawing.strokes:
                        for pt in st.points:
                            wp = pe.matrix_world @ pt.position
                            d = math.hypot(wp.x - grip_pt.x, wp.z - grip_pt.z)
                            if d < min_d:
                                min_d = d
            if min_d > max_prop_gap:
                fails.append((prop_ob.name, f"prop floating {min_d*1000:.1f}mm away from {grip_rig.name}:{bone_name}!"))
    if fails:
        raise RuntimeError(f"FLOOR & PROP CONTACT QC FAILED (floating character/prop): {fails}")


def _world_y_at_frame(ob, layer_name, fnum):
    """Compute world Y coordinate of first stroke point on `(layer_name, fnum)` (supports per-frame Y shifts)."""
    lay = ob.data.layers.get(layer_name)
    if lay is None or not lay.frames:
        return ob.matrix_world.translation.y
    by_f = {f.frame_number: f.drawing for f in lay.frames}
    drw = by_f.get(fnum)
    if drw is None:
        cands = [k for k in by_f if k <= fnum]
        drw = by_f[max(cands)] if cands else lay.frames[0].drawing
    if drw and len(drw.strokes) > 0 and len(drw.strokes[0].points) > 0:
        return (ob.matrix_world @ drw.strokes[0].points[0].position).y
    return ob.matrix_world.translation.y


def neck_collar_seam_qc(gp_objects):
    """Block horizontal black lines cutting across Torso V-neck / collar openings (`NeckV` chord bug)."""
    by_name = {ob.name: ob for ob in gp_objects}
    fails = []
    for ob in gp_objects:
        if not ob.name.endswith("_Torso"):
            continue
        pfx = ob.name[:-6]
        has_neck = f"{pfx}_Neck" in by_name
        layers = ob.data.layers
        # 1. Catch any Sub*_Neck*_Lines drawing a closed horizontal bar across the neck hole
        for lname in list(layers.keys()):
            if "Neck" in lname and "Lines" in lname:
                for lf in layers[lname].frames:
                    for si, st in enumerate(lf.drawing.strokes):
                        pts = [(p.position.x, p.position.z) for p in st.points]
                        if len(pts) < 2:
                            continue
                        z_max = max(p[1] for p in pts)
                        segs = [(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
                        if st.cyclic:
                            segs.append((pts[-1], pts[0]))
                        for a, b in segs:
                            if abs(a[1] - b[1]) <= 0.008 and abs(a[0] - b[0]) >= 0.045 and min(a[1], b[1]) >= z_max - 0.012:
                                fails.append((ob.name, f"fr {lf.frame_number} {lname}#{si}: horizontal black bar across collar neck opening!"))
        # 2. If Torso connects to a Neck, ensure Torso's outer neck rim dips (no straight horizontal top wall over skin hole)
        if has_neck and "Fills" in layers and "Lines" in layers:
            fill_frames = {f.frame_number: f.drawing for f in layers["Fills"].frames}
            for lf in layers["Lines"].frames:
                f_drw = fill_frames.get(lf.frame_number) or next(iter(fill_frames.values()), None)
                if not f_drw or not len(f_drw.strokes):
                    continue
                f_zs = [p.position.z for st in f_drw.strokes for p in st.points]
                z_top = max(f_zs)
                for si, st in enumerate(lf.drawing.strokes):
                    pts = [(p.position.x, p.position.z) for p in st.points]
                    if len(pts) < 3:
                        continue
                    segs = [(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
                    if st.cyclic:
                        segs.append((pts[-1], pts[0]))
                    flat_mid_run = 0.0
                    for a, b in segs:
                        mx = 0.5 * (a[0] + b[0])
                        mz = 0.5 * (a[1] + b[1])
                        if abs(mx) <= 0.055 and mz >= z_top - 0.025 and abs(a[1] - b[1]) <= 0.005:
                            flat_mid_run += abs(a[0] - b[0])
                    if flat_mid_run >= 0.055 and not any("Col" in k for k in layers.keys()):
                        fails.append((ob.name, f"fr {lf.frame_number} Lines#{si}: flat closed wall ({flat_mid_run*1000:.0f}mm) blocking Neck V-opening!"))
    if fails:
        raise RuntimeError(f"NECK COLLAR SEAM QC FAILED: {fails}")


def auto_patch_ink_qc(gp_objects):
    """Verify Auto-Patch 360° closed `_Ink` objects cover ALL limbs + hands strictly BEHIND `_Fill` layers."""
    by_name = {ob.name: ob for ob in gp_objects}
    prefixes = sorted({n[:-6] for n in by_name if n.endswith("_Torso")})
    limb_tokens = ("_UpperArm_", "_Forearm_", "_Thigh_", "_Shin_", "_Hand_")
    fails = []
    for pfx in prefixes:
        has_autopatch = any(n.startswith(f"{pfx}_") and n.endswith("_Ink") for n in by_name)
        if not has_autopatch:
            continue
        limbs = [ob for n, ob in by_name.items() if n.startswith(f"{pfx}_") and any(t in n for t in limb_tokens) and not n.endswith("_Ink")]
        for ob in limbs:
            ink_ob = by_name.get(f"{ob.name}_Ink")
            if ink_ob is None:
                fails.append((ob.name, f"missing `{ob.name}_Ink` Auto-Patch outline (round caps risk bald spots when moving!)"))
                continue
            if "Lines" not in ink_ob.data.layers or not ink_ob.data.layers["Lines"].frames:
                fails.append((ink_ob.name, "missing `Lines` frames on Auto-Patch `_Ink` object"))
                continue
            for lf in ink_ob.data.layers["Lines"].frames:
                if len(lf.drawing.strokes) == 0:
                    fails.append((ink_ob.name, f"frame {lf.frame_number}: empty Auto-Patch ink frame"))
                for si, st in enumerate(lf.drawing.strokes):
                    if not st.cyclic:
                        fails.append((ink_ob.name, f"frame {lf.frame_number} stroke#{si}: Auto-Patch `_Ink` MUST be `cyclic=True` (360° closed)!"))
            if "Fills" in ob.data.layers:
                for ff in ob.data.layers["Fills"].frames:
                    fn = ff.frame_number
                    y_fill = _world_y_at_frame(ob, "Fills", fn)
                    y_ink = _world_y_at_frame(ink_ob, "Lines", fn)
                    if y_ink < y_fill + 0.002:
                        fails.append((ob.name, f"frame {fn}: `{ink_ob.name}` Y={y_ink:.4f} must be >= `{ob.name}` Y={y_fill:.4f} + 0.002 (behind Fill!)"))
    if fails:
        raise RuntimeError(f"AUTO-PATCH INK QC FAILED: {fails}")


def ear_head_merge_qc(gp_objects):
    """Catch vertical face outline strokes slicing straight across separate ear fills (`broken ear seam`)."""
    fails = []
    for ob in gp_objects:
        if not ob.name.endswith("_Head"):
            continue
        layers = ob.data.layers
        if "Fills" not in layers or "Lines" not in layers:
            continue
        line_frames = {f.frame_number: f.drawing for f in layers["Lines"].frames}
        for ff in layers["Fills"].frames:
            fnum = ff.frame_number
            polys = [[(p.position.x, p.position.z) for p in st.points] for st in ff.drawing.strokes]
            if len(polys) < 2:
                continue
            ln_drw = line_frames.get(fnum)
            if not ln_drw:
                continue
            # Identify largest face polygon vs smaller ear polygons that protrude laterally
            areas = []
            for pts in polys:
                xs = [p[0] for p in pts]; zs = [p[1] for p in pts]
                areas.append(((max(xs) - min(xs)) * (max(zs) - min(zs)), min(xs), max(xs), min(zs), max(zs)))
            face_idx = max(range(len(areas)), key=lambda i: areas[i][0])
            _, fx0, fx1, fz0, fz1 = areas[face_idx]
            face_lines = [st for st in ln_drw.strokes if st.cyclic and len(st.points) >= 8]
            for ei, (area, ex0, ex1, ez0, ez1) in enumerate(areas):
                if ei == face_idx or area > areas[face_idx][0] * 0.25:
                    continue
                # Check if ear sits within cheek z-band AND overlaps face edge horizontally while a closed face stroke cuts across ear
                if ez0 > fz0 + 0.04 and ez1 < fz1 - 0.04 and (ex0 < fx0 or ex1 > fx1):
                    mid_x = 0.5 * (max(ex0, fx0) + min(ex1, fx1))
                    for st in face_lines:
                        pts = [(p.position.x, p.position.z) for p in st.points]
                        hits = [p for p in pts if (ex0 + 0.008 <= p[0] <= ex1 - 0.008) and (ez0 + 0.012 <= p[1] <= ez1 - 0.012)]
                        if hits:
                            fails.append((ob.name, f"frame {fnum}: face outline slices vertically across separate ear#{ei} (merge ear cleanly into head contour!)"))
                            break
    if fails:
        raise RuntimeError(f"EAR HEAD MERGE QC FAILED: {fails}")


def ankle_cuff_qc(gp_objects, min_lead_m=0.004):
    """Ensure every character's `*_Foot_*` stays strictly closer (`-Y`) than `*_Shin_*` on all frames."""
    by_name = {ob.name: ob for ob in gp_objects}
    prefixes = sorted({n[:-7] for n in by_name if n.endswith("_Foot_L") or n.endswith("_Foot_R")})
    fails = []
    for pfx in prefixes:
        for side in ("L", "R"):
            sh = by_name.get(f"{pfx}_Shin_{side}")
            ft = by_name.get(f"{pfx}_Foot_{side}")
            if not sh or not ft or "Fills" not in sh.data.layers or "Fills" not in ft.data.layers:
                continue
            for ff in sh.data.layers["Fills"].frames:
                fn = ff.frame_number
                y_sh = _world_y_at_frame(sh, "Fills", fn)
                y_ft = _world_y_at_frame(ft, "Fills", fn)
                if y_ft > y_sh - min_lead_m:
                    fails.append((ft.name, f"frame {fn}: foot Y={y_ft:.4f} >= shin Y={y_sh:.4f} - {min_lead_m:.4f} (shin pastes over shoe!)"))
    if fails:
        raise RuntimeError(f"ANKLE CUFF QC FAILED: {fails}")


def shoulder_bridge_perimeter_qc(gp_objects, max_gap_m=0.008):
    """Block un-inked bald `*_ShoulderBridge` polygon spikes poking outside `*_Torso` silhouette."""
    by_name = {ob.name: ob for ob in gp_objects}
    prefixes = sorted({n[:-15] for n in by_name if n.endswith("_ShoulderBridge")})
    fails = []
    for pfx in prefixes:
        bridge = by_name.get(f"{pfx}_ShoulderBridge")
        torso = by_name.get(f"{pfx}_Torso")
        if not bridge or not torso or "Fills" not in bridge.data.layers or "Fills" not in torso.data.layers:
            continue
        t_fill_layers = [ln for ln in torso.data.layers.keys() if ln == "Fills" or ("Fills" in ln and "Btn" not in ln)]
        t_line_layers = [ln for ln in torso.data.layers.keys() if ln == "Lines" or "Lines" in ln]
        b_lines = {f.frame_number: f.drawing for f in bridge.data.layers["Lines"].frames} if "Lines" in bridge.data.layers else {}
        for bf in bridge.data.layers["Fills"].frames:
            fn = bf.frame_number
            t_polys = []
            for tfl in t_fill_layers:
                fr = next((f for f in torso.data.layers[tfl].frames if f.frame_number == fn), None)
                if fr is None and torso.data.layers[tfl].frames:
                    fr = torso.data.layers[tfl].frames[0]
                if fr:
                    for st in fr.drawing.strokes:
                        t_polys.append([(p.position.x, p.position.z) for p in st.points])
            if not t_polys:
                continue
            t_segs = [(poly[i], poly[(i + 1) % len(poly)]) for poly in t_polys for i in range(len(poly))]
            segs = []
            line_drws = [b_lines.get(fn)]
            for tll in t_line_layers:
                fr = next((f for f in torso.data.layers[tll].frames if f.frame_number == fn), None)
                if fr:
                    line_drws.append(fr.drawing)
            for drw in line_drws:
                if not drw:
                    continue
                for st in drw.strokes:
                    pts = [(p.position.x, p.position.z) for p in st.points]
                    for i in range(len(pts) - 1):
                        segs.append((pts[i], pts[i + 1]))
                    if st.cyclic and len(pts) > 2:
                        segs.append((pts[-1], pts[0]))
            for si, st in enumerate(bf.drawing.strokes):
                worst = 0.0
                worst_pt = None
                for p in st.points:
                    px, pz = p.position.x, p.position.z
                    # If point is cleanly inside Torso Fills or within 3mm of Torso boundary, it is tucked safely
                    in_torso = any(len(tp) >= 3 and _pt_in_poly(px, pz, tp) for tp in t_polys)
                    if in_torso:
                        continue
                    d_torso = min(_pt_seg_dist(px, pz, a[0], a[1], b[0], b[1]) for (a, b) in t_segs) if t_segs else 999.0
                    if d_torso <= 0.004:
                        continue
                    d_ink = min(_pt_seg_dist(px, pz, a[0], a[1], b[0], b[1]) for (a, b) in segs) if segs else 999.0
                    if d_ink > worst:
                        worst = d_ink
                        worst_pt = (round(px, 3), round(pz, 3))
                if worst > max_gap_m:
                    fails.append((bridge.name, f"frame {fn} fill#{si}: bald un-inked ShoulderBridge spike {worst*1000:.1f}mm outside Torso at {worst_pt}"))
    if fails:
        raise RuntimeError(f"SHOULDER BRIDGE PERIMETER QC FAILED: {fails}")


def run_verdict_qc(gp_objects, check_double_lines=True):
    """Run bx_gp report/verdict, perimeter ink, floating-line, double-line, shoe-seam, bridge, neck, auto-patch, ear, ankle & shoulder-perimeter gates."""
    bad = []
    for ob in gp_objects:
        rep = G.report(ob)
        v = G.verdict(rep)
        print(f"[GP QC] {ob.name}: {v}")
        if rep["issues"]:
            bad.append((ob.name, rep["issues"]))
    order = G.draw_order(gp_objects)
    print("[GP DRAW ORDER front->back]:", order)
    if bad:
        raise RuntimeError(f"GP QC FAILED on {len(bad)} objects: {bad}")
    ink_perimeter_qc(gp_objects)
    print("[PERIMETER INK QC]: PASS (0 exposed fill gaps)")
    floating_line_qc(gp_objects)
    print("[FLOATING LINE QC]: PASS (0 strokes hanging outside fills)")
    if check_double_lines:
        double_line_qc(gp_objects)
        print("[DOUBLE LINE QC]: PASS (0 parallel two-lining seam or ShoulderBridge overlap artifacts)")
    belt_shorts_alignment_qc(gp_objects)
    print("[BELT SHORTS ALIGNMENT QC]: PASS (0 overhanging belt corners outside Shorts silhouette)")
    open_tip_overhang_qc(gp_objects)
    print("[OPEN TIP OVERHANG QC]: PASS (0 stray black line tips poking into covering fills)")
    shoe_overlap_qc(gp_objects)
    print("[SHOE SEAM QC]: PASS (0 overlapping sole/upper polygons)")
    shoulder_bridge_depth_qc(gp_objects)
    print("[SHOULDER BRIDGE QC]: PASS (object-level Y ordering & all frames synced)")
    shoulder_bridge_perimeter_qc(gp_objects)
    print("[SHOULDER BRIDGE PERIMETER QC]: PASS (0 bald ShoulderBridge spikes outside Torso)")
    neck_collar_seam_qc(gp_objects)
    print("[NECK COLLAR SEAM QC]: PASS (0 horizontal black bars cutting neck/collar)")
    auto_patch_ink_qc(gp_objects)
    print("[AUTO-PATCH INK QC]: PASS (all limbs & hands 360-deg cyclic ink strictly behind fills)")
    ear_head_merge_qc(gp_objects)
    print("[EAR HEAD MERGE QC]: PASS (0 vertical jaw outlines slicing across ears)")
    ankle_cuff_qc(gp_objects)
    print("[ANKLE CUFF QC]: PASS (all shoes sit cleanly in front of shins across frames)")


def rig_bone_plane_qc(arm_ob):
    """Verify Y=0 flat armature discipline & strict bone-parented cutout linking (ZERO GP weight deformation)."""
    fails = []
    for b in arm_ob.data.bones:
        if abs(b.head_local.y) > 1e-4 or abs(b.tail_local.y) > 1e-4:
            fails.append((b.name, f"non-flat Y ({b.head_local.y:.4f} -> {b.tail_local.y:.4f})"))
    for ch in arm_ob.children:
        if ch.type == 'GREASEPENCIL':
            if ch.parent_type != 'BONE' or not ch.parent_bone:
                fails.append((ch.name, f"parent_type={ch.parent_type}, parent_bone={ch.parent_bone} (must be BONE)"))
            if any(m.type == 'ARMATURE' for m in ch.modifiers):
                fails.append((ch.name, "forbidden ARMATURE modifier on 2D cutout GP object"))
    if fails:
        raise RuntimeError(f"RIG BONE PLANE QC FAILED: {fails}")
    # Enforce 1:1 Sleeve-to-UpperArm axis lock + circular-socket pivot alignment + movable Skirt bone!
    slv_fails = []
    by_name = {ch.name: ch for ch in arm_ob.children if ch.type == 'GREASEPENCIL'}
    for side in ("L", "R"):
        slv_name = f"sleeve.{side}"
        ua_name = f"upper_arm.{side}"
        if slv_name in arm_ob.pose.bones and ua_name in arm_ob.pose.bones:
            pb_s = arm_ob.pose.bones[slv_name]
            is_child = (pb_s.parent and pb_s.parent.name == ua_name)
            has_full_cr = any(
                c.type == 'COPY_ROTATION' and c.subtarget == ua_name and c.influence >= 0.95
                for c in pb_s.constraints
            )
            if not (is_child or has_full_cr):
                slv_fails.append((slv_name, "sleeve rotation must track upper_arm >= 0.95 (lag causes arm to poke out sleeve side wall!)"))
            slv_gp = next((o for n, o in by_name.items() if n.endswith(f"_Sleeve_{side}")), None)
            ua_gp = next((o for n, o in by_name.items() if n.endswith(f"_UpperArm_{side}")), None)
            if slv_gp and ua_gp:
                slv_pos = slv_gp.matrix_world.translation
                ua_pos = ua_gp.matrix_world.translation
                b_ua = arm_ob.data.bones[ua_name]
                if math.hypot(slv_pos.x - b_ua.head_local.x, slv_pos.z - b_ua.head_local.z) > 0.004:
                    slv_fails.append((slv_gp.name, f"Sleeve pivot ({slv_pos.x:.3f},{slv_pos.z:.3f}) != UpperArm pivot ({b_ua.head_local.x:.3f},{b_ua.head_local.z:.3f}) (must share circular shoulder socket!)"))
                if math.hypot(ua_pos.x - b_ua.head_local.x, ua_pos.z - b_ua.head_local.z) > 0.004:
                    slv_fails.append((ua_gp.name, "UpperArm origin drifted from upper_arm bone head!"))
    for nm, ob in by_name.items():
        if nm.endswith("_Skirt"):
            if ob.parent_bone != "skirt" or "skirt" not in arm_ob.data.bones:
                slv_fails.append((nm, f"Skirt must be BONE-parented to dedicated 'skirt' bone (got {ob.parent_bone}) so knees never clip in squat/sit!"))
    if slv_fails:
        raise RuntimeError(f"RIG SLEEVE / SKIRT QC FAILED: {slv_fails}")
    limb_joint_continuity_qc(arm_ob)
    print(f"[RIG PLANE + JOINT + SLEEVE + SKIRT QC]: PASS ({arm_ob.name}: all bones Y=0, {len(arm_ob.children)} BONE-parented, 0 joint/sleeve splits)")


def _active_gp_world_polys(ob, deps, layer_name="Fills"):
    """Return active frame polygons for GP object in evaluated world (X, Z) coords + mean world Y."""
    if not ob or ob.type != 'GREASEPENCIL' or layer_name not in ob.data.layers:
        return [], 0.0
    lay = ob.data.layers[layer_name]
    if not lay.frames:
        return [], ob.evaluated_get(deps).matrix_world.translation.y
    target_fn = bpy.context.scene.frame_current
    for m in ob.modifiers:
        if m.type == 'GREASE_PENCIL_TIME' and m.mode == 'FIX':
            target_fn = int(round(m.offset))
            break
    fr = next((f for f in lay.frames if f.frame_number == target_fn), None)
    if fr is None:
        fr = next((f for f in lay.frames if f.frame_number <= target_fn), lay.frames[0])
    mw = ob.evaluated_get(deps).matrix_world
    polys = []
    ys = []
    for st in fr.drawing.strokes:
        pts = []
        for p in st.points:
            wp = mw @ p.position
            pts.append((wp.x, wp.z))
            ys.append(wp.y)
        if len(pts) >= 3:
            polys.append(pts)
    mean_y = sum(ys) / len(ys) if ys else mw.translation.y
    return polys, mean_y


def _poly_x_span_at_z(polys, z_val):
    """Collect horizontal intersection spans across GP polygons at slice Z = z_val."""
    xs = []
    for poly in polys:
        n = len(poly)
        for i in range(n):
            ax, az = poly[i]
            bx, bz = poly[(i + 1) % n]
            if (az <= z_val < bz) or (bz <= z_val < az):
                t = (z_val - az) / (bz - az)
                xs.append(ax + t * (bx - ax))
    return sorted(xs)


def garment_limb_exit_qc(arm_ob, frames=None):
    """Pose-aware multi-frame Blender QC catching:
    1) Thigh/Leg popping out through Shorts or Skirt SIDE WALL instead of bottom cuff opening (`deep squat / walk`),
    2) UpperArm poking outside Sleeve side wall,
    3) Un-inked ShoulderBridge sitting in front of / clipping across raised Forearms or Hands.
    """
    sc = bpy.context.scene
    orig_frame = sc.frame_current
    check_frames = list(frames) if frames is not None else [orig_frame]
    by_name = {ch.name: ch for ch in arm_ob.children if ch.type == 'GREASEPENCIL'}
    prefixes = sorted({n[:-6] for n in by_name if n.endswith("_Torso")})
    fails = []

    try:
        for fn in check_frames:
            if frames is not None:
                sc.frame_set(int(fn))
            bpy.context.view_layer.update()
            deps = bpy.context.evaluated_depsgraph_get()

            for pfx in prefixes:
                # 1. Shorts / Skirt vs Thigh_L & Thigh_R side-wall burst check
                garment_ob = by_name.get(f"{pfx}_Shorts") or by_name.get(f"{pfx}_Skirt")
                if garment_ob is not None:
                    g_polys, _ = _active_gp_world_polys(garment_ob, deps, "Fills")
                    g_pts = [pt for poly in g_polys for pt in poly]
                    if g_pts:
                        g_zbot = min(p[1] for p in g_pts)
                        g_ztop = max(p[1] for p in g_pts)
                        g_mid_x = 0.5 * (min(p[0] for p in g_pts) + max(p[0] for p in g_pts))
                        # Only inspect lower leg-cuff wall zone cleanly above cuff bottom (`g_zbot + 0.012`) & below belt (`g_ztop - 0.055`)
                        for side in ("L", "R"):
                            th_ob = by_name.get(f"{pfx}_Thigh_{side}")
                            if th_ob is None:
                                continue
                            th_polys, _ = _active_gp_world_polys(th_ob, deps, "Fills")
                            th_pts = [pt for poly in th_polys for pt in poly]
                            if not th_pts:
                                continue
                            # Determine leg-side hem bottom height when Shorts has left/right leg cuffs
                            side_g_pts = [p for p in g_pts if (p[0] >= g_mid_x - 0.02 if side == "L" else p[0] <= g_mid_x + 0.02)]
                            side_zbot = min((p[1] for p in side_g_pts), default=g_zbot)
                            hip_z = max(p[1] for p in th_pts)
                            # Sample slice Z levels strictly inside shorts/skirt wall band `[side_zbot + 0.012 .. min(hip_z - 0.010, g_ztop - 0.055)]`
                            z_lo = side_zbot + 0.012
                            z_hi = min(hip_z - 0.010, g_ztop - 0.055)
                            if z_hi <= z_lo + 0.008:
                                continue
                            bad_max = 0.0
                            bad_z = None
                            for k in range(5):
                                zs = z_lo + (z_hi - z_lo) * (k / 4.0)
                                g_xs = _poly_x_span_at_z(g_polys, zs)
                                t_xs = _poly_x_span_at_z(th_polys, zs)
                                if not g_xs or not t_xs:
                                    continue
                                g_min, g_max = g_xs[0], g_xs[-1]
                                t_min, t_max = t_xs[0], t_xs[-1]
                                # Thigh MUST NOT cross beyond outermost garment side wall while still >=12mm above bottom cuff!
                                if t_max > g_max + 0.004 and t_min < g_max - 0.002:
                                    protrude = t_max - g_max
                                    if protrude > bad_max:
                                        bad_max, bad_z = protrude, zs
                                if t_min < g_min - 0.004 and t_max > g_min + 0.002:
                                    protrude = g_min - t_min
                                    if protrude > bad_max:
                                        bad_max, bad_z = protrude, zs
                            if bad_max > 0.004:
                                fails.append((
                                    th_ob.name,
                                    f"frame {fn}: thigh pops {bad_max*1000:.1f}mm out of {garment_ob.name} SIDE WALL at Z={bad_z:.3f}m (> cuff hem Z={side_zbot:.3f}m)!",
                                ))

                # 2. Sleeve vs UpperArm side-wall exit check (along evaluated sleeve bone axis)
                for side in ("L", "R"):
                    sl_ob = by_name.get(f"{pfx}_Sleeve_{side}")
                    ua_ob = by_name.get(f"{pfx}_UpperArm_{side}")
                    pb_sl = arm_ob.pose.bones.get(f"sleeve.{side}")
                    if sl_ob and ua_ob and pb_sl:
                        sl_polys, _ = _active_gp_world_polys(sl_ob, deps, "Fills")
                        ua_polys, _ = _active_gp_world_polys(ua_ob, deps, "Fills")
                        mw_arm = arm_ob.matrix_world
                        sh_head = mw_arm @ pb_sl.head
                        sh_tail = mw_arm @ pb_sl.tail
                        vx, vz = sh_tail.x - sh_head.x, sh_tail.z - sh_head.z
                        vlen = max(1e-5, math.hypot(vx, vz))
                        ux, uz = vx / vlen, vz / vlen
                        nx, nz = -uz, ux
                        # Transform Sleeve & UpperArm into sleeve-aligned (perp, along) coordinates
                        sl_loc = [[((px - sh_head.x) * nx + (pz - sh_head.z) * nz,
                                    (px - sh_head.x) * ux + (pz - sh_head.z) * uz) for (px, pz) in poly] for poly in sl_polys]
                        ua_loc = [[((px - sh_head.x) * nx + (pz - sh_head.z) * nz,
                                    (px - sh_head.x) * ux + (pz - sh_head.z) * uz) for (px, pz) in poly] for poly in ua_polys]
                        sl_all_d = [d for poly in sl_loc for (_, d) in poly]
                        if sl_all_d:
                            cuff_d = max(sl_all_d)
                            for d_frac in (0.35, 0.55, 0.72):
                                ds = cuff_d * d_frac
                                s_span = _poly_x_span_at_z(sl_loc, ds)
                                u_span = _poly_x_span_at_z(ua_loc, ds)
                                if s_span and u_span:
                                    if u_span[0] < s_span[0] - 0.004 or u_span[-1] > s_span[-1] + 0.004:
                                        ov = max(s_span[0] - u_span[0], u_span[-1] - s_span[-1])
                                        fails.append((
                                            ua_ob.name,
                                            f"frame {fn}: UpperArm bursts {ov*1000:.1f}mm outside {sl_ob.name} side wall at {int(d_frac*100)}% sleeve length!",
                                        ))
                                        break

                # 3. ShoulderBridge overlapping foreground Forearm / Hand check
                br_ob = by_name.get(f"{pfx}_ShoulderBridge")
                if br_ob:
                    br_polys, br_y = _active_gp_world_polys(br_ob, deps, "Fills")
                    for side in ("L", "R"):
                        fa_ob = by_name.get(f"{pfx}_Forearm_{side}")
                        if fa_ob:
                            fa_polys, fa_y = _active_gp_world_polys(fa_ob, deps, "Fills")
                            # If Forearm is tucked behind ShoulderBridge (br_y < fa_y - 0.001) AND overlaps in (X,Z)
                            # ONLY flag when Forearm is NOT resting vertically behind torso (`check front-arm cross-chest/chin poses`)
                            if br_y < fa_y - 0.001 and arm_ob.pose.bones.get(f"nudge_arm.{side}"):
                                # Only skip deliberate background far-arm nudged behind torso (`world y > 0`)
                                if fa_y < 0.0:
                                    hit = any(
                                        _pt_in_poly(px, pz, bp)
                                        for poly in fa_polys for (px, pz) in poly
                                        for bp in br_polys
                                    )
                                    if hit:
                                        fails.append((
                                            fa_ob.name,
                                            f"frame {fn}: un-inked {br_ob.name} (Y={br_y:.3f}) clips in front of active {fa_ob.name} (Y={fa_y:.3f})!",
                                        ))
    finally:
        if frames is not None:
            sc.frame_set(orig_frame)

    if fails:
        raise RuntimeError(f"GARMENT LIMB EXIT QC FAILED: {fails}")
    print(f"[GARMENT LIMB EXIT QC]: PASS ({arm_ob.name}: {len(check_frames)} pose/frames verified — 0 shorts/sleeve side bursts or ShoulderBridge arm clips)")


def comedy_physics_qc(torso_ob, require_split_shirt=False, min_belly_width=0.38):
    """Enforce Section 6 Concept Exaggeration & Garment-Failure physics on funny characters (e.g. Fat Dad)."""
    if not torso_ob or "Fills" not in torso_ob.data.layers:
        raise RuntimeError("COMEDY PHYSICS QC FAILED: missing Torso Fills layer")
    fails = []
    shirt_fill_layers = [ln for ln in torso_ob.data.layers.keys() if ln == "Fills" or ("Shirt" in ln and "Fills" in ln)]
    for ff in torso_ob.data.layers["Fills"].frames:
        fn = ff.frame_number
        all_strokes = []
        shirt_strokes = 0
        for ln in shirt_fill_layers:
            fr = next((f for f in torso_ob.data.layers[ln].frames if f.frame_number == fn), None)
            if not fr:
                continue
            all_strokes.extend(fr.drawing.strokes)
            if ln == "Fills":
                # Exclude pure skin belly_base when counting straining shirt panels if paired Sub*_Shirt* layers exist
                if len(shirt_fill_layers) == 1:
                    shirt_strokes += len(fr.drawing.strokes)
            else:
                shirt_strokes += len(fr.drawing.strokes)
        xs = [p.position.x for st in all_strokes for p in st.points]
        if not xs:
            continue
        w = max(xs) - min(xs)
        if w < min_belly_width:
            fails.append((torso_ob.name, f"frame {fn} torso width {w:.3f}m < min_belly_width {min_belly_width:.3f}m (not exaggerated enough!)"))
        if require_split_shirt and shirt_strokes < 2:
            fails.append((torso_ob.name, f"frame {fn} needs >= 2 straining shirt panels (`comedyPhysicsQC`), found {shirt_strokes}"))
    if fails:
        raise RuntimeError(f"COMEDY PHYSICS QC FAILED: {fails}")
    print(f"[COMEDY PHYSICS QC]: PASS ({torso_ob.name}, min_width>={min_belly_width:.2f}m, split_shirt={require_split_shirt})")


def female_bust_qc(torso_ob, min_front_bust_extra=0.055, min_3q_proj=0.035):
    """Fail if a female character's Torso lacks readable bust projection + interior under-bust contour curves."""
    if not torso_ob or "Fills" not in torso_ob.data.layers or "Lines" not in torso_ob.data.layers:
        raise RuntimeError("FEMALE BUST QC FAILED: missing Torso Fills/Lines layers")
    fails = []
    line_frames = {f.frame_number: f.drawing for f in torso_ob.data.layers["Lines"].frames}
    for ff in torso_ob.data.layers["Fills"].frames:
        fn = ff.frame_number
        pts = [(p.position.x, p.position.z) for st in ff.drawing.strokes for p in st.points]
        if not pts:
            continue
        z_min = min(p[1] for p in pts)
        z_max = max(p[1] for p in pts)
        h = max(1e-4, z_max - z_min)
        bust_pts = [p for p in pts if z_min + 0.42 * h <= p[1] <= z_min + 0.72 * h]
        waist_pts = [p for p in pts if z_min + 0.10 * h <= p[1] <= z_min + 0.36 * h]
        upper_pts = [p for p in pts if z_min + 0.74 * h <= p[1] <= z_min + 0.88 * h]
        if not bust_pts or not waist_pts or not upper_pts:
            continue
        if fn == 1:
            w_bust = max(p[0] for p in bust_pts) - min(p[0] for p in bust_pts)
            w_waist = max(p[0] for p in waist_pts) - min(p[0] for p in waist_pts)
            if (w_bust - w_waist) < min_front_bust_extra:
                fails.append((torso_ob.name, f"frame 1 front bust width {w_bust:.3f}m vs waist {w_waist:.3f}m (< +{min_front_bust_extra:.3f}m — flat chest!)"))
        elif fn in (2, 3):
            # Facing chest projection (`+X` in 3/4R fn=2, `-X` in 3/4L fn=3)
            if fn == 2:
                bx, wx, ux = max(p[0] for p in bust_pts), max(p[0] for p in waist_pts), max(p[0] for p in upper_pts)
                proj_w, proj_u = bx - wx, bx - ux
            else:
                bx, wx, ux = min(p[0] for p in bust_pts), min(p[0] for p in waist_pts), min(p[0] for p in upper_pts)
                proj_w, proj_u = wx - bx, ux - bx
            if proj_w < min_3q_proj or proj_u < min_3q_proj * 0.7:
                fails.append((torso_ob.name, f"frame {fn} 3/4 bust forward projection vs waist={proj_w*1000:.1f}mm / upper={proj_u*1000:.1f}mm (< {min_3q_proj*1000:.0f}mm — flat chest!)"))

        # Check interior under-bust contour stroke (`cyclic=False`, horizontal span >= 0.042m inside bust band)
        ldr = line_frames.get(fn)
        cup_arcs = 0
        if ldr:
            for st in ldr.strokes:
                if st.cyclic or len(st.points) < 3:
                    continue
                spts = [(p.position.x, p.position.z) for p in st.points]
                sz_mid = sum(p[1] for p in spts) / len(spts)
                dx_span = max(p[0] for p in spts) - min(p[0] for p in spts)
                if z_min + 0.30 * h <= sz_mid <= z_min + 0.68 * h and dx_span >= 0.042:
                    cup_arcs += 1
        req_arcs = 2 if fn == 1 else 1
        if cup_arcs < req_arcs:
            fails.append((torso_ob.name, f"frame {fn} needs >= {req_arcs} interior bust/under-bust contour arc(s) (`dx >= 42mm`), found {cup_arcs}"))
    if fails:
        raise RuntimeError(f"FEMALE BUST QC FAILED: {fails}")
    print(f"[FEMALE BUST QC]: PASS ({torso_ob.name}: front/3-4 bust projection & under-bust contours readable)")


def tgm_snap_pose(key_fn, state_dict, frame_start, snap_len=3, overshoot=0.14, **target):
    """Apply TGM Viral Shorts 2-3 frame pose snap with overshoot + settle (no 20-frame slow arm drift)."""
    prev = dict(state_dict["pose"])
    key_fn(frame_start, **prev)
    full = dict(prev)
    full.update(target)
    over = dict(full)
    for k in ("torso_d", "head_d", "ua_L", "fa_L", "hd_L", "ua_R", "fa_R", "hd_R"):
        if k in full and k in prev:
            over[k] = full[k] + (full[k] - prev[k]) * overshoot
    key_fn(frame_start + snap_len, **over)
    key_fn(frame_start + snap_len + 2, **full)
    state_dict["pose"] = full
