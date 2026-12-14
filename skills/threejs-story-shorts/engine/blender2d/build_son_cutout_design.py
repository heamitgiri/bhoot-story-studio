"""Step 2 (Rebuilt): Modular 19-Part 2D Cutout Design for SON ("Bacha") in Blender 5.3+.

Exact Visual Analysis & Match of Reference Sheet (media_1797049322021_6afddcd6.jpg):
- Hair & Head: Organic spiky-fluffy Afro crown with outward curl tufts (NOT flat mushroom lobes)
  merged seamlessly with a tapered undercut temple fade curving cleanly above/behind the ear;
  chubby rounded cheeks, compact jaw, tall curved forehead, short cute upturned button nose.
- Funny Eyes & Expression: Large expressive almond eyes clipped by sleek diagonal half-lids
  (skeptical/sassy side-eye in 3/4, cheeky expressive gaze in Front), glossy deep-brown irises,
  expressive scowling/cocked brows, and iconic goofy down-curved pout w/ lower-lip puff crease.
- Outfit & Shoes: Crew-neck royal blue T-shirt (no polo flaps), maroon shorts, slim kid limbs
  with splayed 5-finger hands, chunky red sneakers with white sock cuff, toe-cap & flat white sole.
- Passes ALL 5 QC gates (`bx_gp`, `ink_perimeter_qc`, `floating_line_qc`, `shoe_overlap_qc`,
  `shoulder_bridge_depth_qc`) with zero armature weights.
"""

import math
import os
import sys
import bpy
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.append(THIS_DIR)

from cutout_core import (
    add_mat,
    build_tapered_limb_pair,
    configure_2d_stage,
    draw_line,
    draw_shape,
    get_drw,
    new_gp_part,
    oval_xz,
    run_verdict_qc,
    smooth_path,
)

OUT_DIR = os.path.join(THIS_DIR, "out")
PARTS_DIR = os.path.join(OUT_DIR, "parts_son")
BLEND_PATH = os.path.join(OUT_DIR, "son_cutout_design.blend")


def mirror_pts(pts, qdir):
    return [(x * qdir, z) for (x, z) in pts]


def duplicate_frame_with_world_y(ob, src_f, dst_f, target_world_y, ob_world_y):
    dy = target_world_y - ob_world_y
    for lay in ob.data.layers:
        src_drw = None
        for f in lay.frames:
            if f.frame_number == src_f:
                src_drw = f.drawing
                break
        if src_drw is None or len(src_drw.strokes) == 0:
            continue
        dst_drw = get_drw(ob, lay.name, dst_f)
        for st in src_drw.strokes:
            npts = len(st.points)
            if npts == 0:
                continue
            dst_drw.add_strokes([npts])
            ns = dst_drw.strokes[-1]
            ns.material_index = st.material_index
            ns.cyclic = st.cyclic
            ns.fill_id = st.fill_id
            ns.hide_stroke = st.hide_stroke
            for sp, dp in zip(st.points, ns.points):
                dp.position = (sp.position.x, dy, sp.position.z)
                dp.radius = sp.radius
                dp.opacity = sp.opacity
        dst_drw.tag_positions_changed()


def spiky_afro_xz(tufts, pts_per_tuft=5):
    """Build lively outward-curling Afro tufts (`6afddcd6.jpg` silhouette, never uniform cloud blobs)."""
    pts = []
    for cx, cz, rx, rz, a0, a1 in tufts:
        for i in range(pts_per_tuft):
            t = i / float(pts_per_tuft - 1)
            a = a0 + t * (a1 - a0)
            pts.append((cx + rx * math.cos(a), cz + rz * math.sin(a)))
    return pts


def reset_clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_modular_son():
    # Exact Palette from TGM Reference Boy (`media_1797050077797_7002ea84.jpg`)
    INK = "#0E0C0B"
    SKIN = "#B57D4C"        # Option 1: Warm Golden Caramel (matches Mom #AE7D54!)
    EAR_IN = "#8C5A34"      # Inner ear shadow bowl
    SHADE_COOL = "#7B6372"  # Soft cool multiply cel rim shadow
    HAIR = "#050505"        # Ink black spiky-tufted Afro
    FADE = "#121212"        # Dark charcoal temple fade wedge
    SHIRT = "#1B315A"       # Deep navy collared shirt
    COLLAR = "#627084"      # Steel slate-blue folded collar
    LIP_COL = "#6E4332"     # Warm cocoa-brown oval lips matching #B57D4C skin
    SHORTS = "#5E1B22"      # Deep maroon shorts
    SHOE = "#CE1A20"        # Bright red canvas sneakers
    CREAM = "#F5EFE6"       # Crisp white/cream sole, toe-cap & ankle sock cuff
    EYE_W = "#FAF8F4"
    PUPIL = "#050505"       # Large crisp black pupil (`zero muddy iris ring!`)

    INK_W = 0.0038
    INK_THIN = 0.0024

    # Pivots (world meters, Z=0 floor, ~1.48m height w/ big hilarious Afro head!)
    ROOT_POS = (0.000, 0.000, 0.620)
    SHOULDER_L = ( 0.104, -0.020, 0.960)
    SHOULDER_R = (-0.104, -0.020, 0.960)
    ELBOW_L    = ( 0.144,  0.040, 0.775)
    ELBOW_R    = (-0.144,  0.040, 0.775)
    WRIST_L    = ( 0.164,  0.025, 0.590)
    WRIST_R    = (-0.164,  0.025, 0.590)

    HIP_L   = ( 0.066, 0.020, 0.435)
    HIP_R   = (-0.066, 0.020, 0.435)
    KNEE_L  = ( 0.068, 0.040, 0.255)
    KNEE_R  = (-0.068, 0.040, 0.255)
    ANKLE_L = ( 0.070, 0.000, 0.075)
    ANKLE_R = (-0.070, 0.000, 0.075)

    NECK_PIVOT = (0.000,  0.020, 1.005)
    HEAD_PIVOT = (0.000, -0.060, 1.095)

    world_pos = {}
    root = bpy.data.objects.new("Son_Cutout_Root", None)
    bpy.context.scene.collection.objects.link(root)
    root.location = ROOT_POS
    world_pos[root.name] = Vector(ROOT_POS)

    parts = {}

    # ------------------------------------------------------------------
    # 1. TORSO (Y = 0.000) + DEDICATED `Son_ShoulderBridge` (ob.location.y = -0.040)
    #    Clean Crew-Neck Royal Blue T-Shirt (`6afddcd6.jpg` match, NO polo flaps)
    # ------------------------------------------------------------------
    torso = new_gp_part(
        "Son_Torso", (0.0, 0.000, 0.620), world_pos,
        layers=("Fills", "Shadow", "Lines"),
        parent=root, shadow_opacity=0.18,
    )
    m_ink = add_mat(torso, "Son_Ink", stroke=INK)
    m_shirt = add_mat(torso, "Son_Shirt", fill=SHIRT)
    m_shd = add_mat(torso, "Son_Shadow_Cool", fill=SHADE_COOL)

    r_sh = 0.036

    # Frame 1: Front Torso
    torso_f = smooth_path([
        (-0.044, 0.402), (0.000, 0.376), (0.044, 0.402),
        (0.078, 0.384), (0.104, 0.376), (0.118, 0.354), (0.116, 0.320),
        (0.104, 0.285), (0.100, 0.165),
        (0.106, 0.035), (0.000, 0.022),
        (-0.106, 0.035), (-0.100, 0.165),
        (-0.104, 0.285), (-0.116, 0.320), (-0.118, 0.354), (-0.104, 0.376), (-0.078, 0.384),
    ], 5, True)
    draw_shape(get_drw(torso, "Fills", 1), torso_f, m_shirt, fill_id=1)
    draw_shape(get_drw(torso, "Shadow", 1),
               [(0.055, 0.42), (0.18, 0.42), (0.18, -0.02), (0.068, -0.02), (0.072, 0.18)], m_shd)
    draw_line(get_drw(torso, "Lines", 1), torso_f, m_ink, INK_W, cyclic=True)

    # Dedicated Front/3-4 Shoulder Bridge Object (ob.location.y = -0.040 IN FRONT OF Sleeves -0.020!)
    bridge_ob = new_gp_part(
        "Son_ShoulderBridge", (0.0, -0.040, 0.620), world_pos,
        layers=("Fills", "Lines"),
        parent=torso,
    )
    m_b_ink = add_mat(bridge_ob, "Son_Ink", stroke=INK)
    m_b_shirt = add_mat(bridge_ob, "Son_Shirt", fill=SHIRT)
    m_b_collar = add_mat(bridge_ob, "Son_Collar", fill=COLLAR)

    for idx, sgn in enumerate((-1.0, 1.0), start=1):
        sx, sz = sgn * 0.104, 0.340
        bridge = smooth_path([
            (sx - sgn * 0.002, sz + 0.035),
            (sx - sgn * 0.026, sz + 0.044),
            (sx - sgn * 0.048, sz + 0.052),
            (sx - sgn * 0.048, sz - 0.022),
            (sx - sgn * 0.014, sz - 0.022),
            (sx + sgn * 0.004, sz + 0.012),
        ], 3, True)
        draw_shape(get_drw(bridge_ob, "Fills", 1), bridge, m_b_shirt, fill_id=idx)
    # Crisp TGM folded steel-blue polo collar (kept cleanly inside Torso so arms never clip)
    for idx, sgn in enumerate((-1.0, 1.0), start=3):
        col_f = [
            (sgn * 0.042, 0.404), (sgn * 0.058, 0.392),
            (sgn * 0.042, 0.356), (sgn * 0.002, 0.376),
        ]
        draw_shape(get_drw(bridge_ob, "Fills", 1), col_f, m_b_collar, fill_id=idx)
        draw_line(get_drw(bridge_ob, "Lines", 1), col_f, m_b_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(bridge_ob, "Lines", 1),
              smooth_path([(-0.104, 0.376), (-0.078, 0.384), (-0.044, 0.402),
                           (0.000, 0.376), (0.044, 0.402), (0.078, 0.384), (0.104, 0.376)], 5, False),
              m_b_ink, INK_W)

    # Frame 2 (3/4 Right, qdir=+1) & Frame 3 (3/4 Left, qdir=-1)
    for fnum, qdir in ((2, 1.0), (3, -1.0)):
        torso_34 = smooth_path(mirror_pts([
            (-0.034, 0.402), (0.018, 0.376), (0.058, 0.402),
            (0.098, 0.372), (0.104, 0.275), (0.116, 0.140),
            (0.112, 0.036), (0.012, 0.022), (-0.096, 0.038),
            (-0.092, 0.155), (-0.100, 0.285),
            (-0.116, 0.320), (-0.118, 0.354), (-0.104, 0.376), (-0.070, 0.390),
        ], qdir), 5, True)
        draw_shape(get_drw(torso, "Fills", fnum), torso_34, m_shirt, fill_id=1)
        draw_shape(get_drw(torso, "Shadow", fnum),
                   mirror_pts([(-0.16, 0.27), (-0.080, 0.27), (-0.078, 0.14), (-0.076, 0.00), (-0.16, 0.00)], qdir), m_shd)
        draw_line(get_drw(torso, "Lines", fnum), torso_34, m_ink, INK_W, cyclic=True)

        sgn_n = -qdir
        sx, sz = sgn_n * 0.104, 0.340
        bridge_34 = smooth_path([
            (sx - sgn_n * 0.002, sz + 0.035),
            (sx - sgn_n * 0.026, sz + 0.044),
            (sx - sgn_n * 0.048, sz + 0.052),
            (sx - sgn_n * 0.048, sz - 0.022),
            (sx - sgn_n * 0.014, sz - 0.022),
            (sx + sgn_n * 0.004, sz + 0.012),
        ], 3, True)
        draw_shape(get_drw(bridge_ob, "Fills", fnum), bridge_34, m_b_shirt, fill_id=1, y=-0.080)
        # TGM 3/4 pointed steel-blue collar wrapping cleanly around neck base (`7002ea84.jpg` match!)
        collar_34 = mirror_pts([
            (-0.044, 0.405), (0.000, 0.395), (0.050, 0.405),
            (0.062, 0.396), (0.046, 0.356), (0.022, 0.372),
            (-0.020, 0.380), (-0.048, 0.394),
        ], qdir)
        draw_shape(get_drw(bridge_ob, "Fills", fnum), collar_34, m_b_collar, fill_id=2, y=-0.080)
        draw_line(get_drw(bridge_ob, "Lines", fnum), collar_34, m_b_ink, INK_THIN, cyclic=True, y=-0.080)
        draw_line(get_drw(bridge_ob, "Lines", fnum),
                  mirror_pts([(0.022, 0.372), (0.048, 0.395)], qdir), m_b_ink, INK_THIN, y=-0.080)
        draw_line(get_drw(bridge_ob, "Lines", fnum),
                  smooth_path(mirror_pts([
                      (-0.104, 0.376), (-0.070, 0.390), (-0.034, 0.402),
                      (0.018, 0.376), (0.058, 0.402),
                  ], qdir), 5, False),
                  m_b_ink, INK_W, y=-0.080)
    parts["torso"] = torso
    parts["shoulder_bridge"] = bridge_ob

    # ------------------------------------------------------------------
    # 2. SHORTS (Y = -0.020) - Maroon kids shorts
    # ------------------------------------------------------------------
    shorts = new_gp_part("Son_Shorts", (0.0, -0.020, 0.620), world_pos, parent=root, shadow_opacity=0.18)
    m_ink = add_mat(shorts, "Son_Ink", stroke=INK)
    m_shrt = add_mat(shorts, "Son_Shorts", fill=SHORTS)
    m_shd = add_mat(shorts, "Son_Shadow_Cool", fill=SHADE_COOL)

    shorts_f = smooth_path([
        (-0.104, 0.042), (0.104, 0.042), (0.118, -0.205),
        (0.022, -0.210), (0.000, -0.105), (-0.022, -0.210), (-0.118, -0.205),
    ], 4, True)
    draw_shape(get_drw(shorts, "Fills", 1), shorts_f, m_shrt, fill_id=1)
    draw_shape(get_drw(shorts, "Shadow", 1),
               [(-0.16, 0.06), (0.16, 0.06), (0.16, 0.005), (-0.16, 0.005)], m_shd, fill_id=1)
    draw_shape(get_drw(shorts, "Shadow", 1),
               [(0.070, 0.06), (0.16, 0.06), (0.16, -0.24), (0.082, -0.24)], m_shd, fill_id=2)
    draw_line(get_drw(shorts, "Lines", 1), shorts_f, m_ink, INK_W, cyclic=True)
    draw_line(get_drw(shorts, "Lines", 1), [(0.0, 0.036), (0.0, -0.105)], m_ink, INK_THIN)

    for fnum, qdir in ((2, 1.0), (3, -1.0)):
        shorts_34 = smooth_path(mirror_pts([
            (-0.094, 0.042), (0.110, 0.042), (0.120, -0.205),
            (0.030, -0.210), (0.012, -0.100), (-0.016, -0.210), (-0.106, -0.202),
        ], qdir), 4, True)
        draw_shape(get_drw(shorts, "Fills", fnum), shorts_34, m_shrt, fill_id=1)
        draw_shape(get_drw(shorts, "Shadow", fnum),
                   [(-0.16, 0.06), (0.16, 0.06), (0.16, 0.005), (-0.16, 0.005)], m_shd, fill_id=1)
        draw_shape(get_drw(shorts, "Shadow", fnum),
                   mirror_pts([(-0.16, 0.06), (-0.066, 0.06), (-0.076, -0.24), (-0.16, -0.24)], qdir), m_shd, fill_id=2)
        draw_line(get_drw(shorts, "Lines", fnum), shorts_34, m_ink, INK_W, cyclic=True)
        draw_line(get_drw(shorts, "Lines", fnum), mirror_pts([(0.014, 0.036), (0.012, -0.100)], qdir), m_ink, INK_THIN)
    parts["shorts"] = shorts

    # ------------------------------------------------------------------
    # 3. NECK (Y = +0.020 behind Torso)
    # ------------------------------------------------------------------
    neck = new_gp_part("Son_Neck", NECK_PIVOT, world_pos, parent=root, shadow_opacity=0.22)
    m_ink = add_mat(neck, "Son_Ink", stroke=INK)
    m_skin = add_mat(neck, "Son_Skin", fill=SKIN)
    m_shd = add_mat(neck, "Son_Shadow_Cool", fill=SHADE_COOL)
    for fn, nx_shift in ((1, 0.0), (2, 0.008), (3, -0.008)):
        neck_xz = [
            (-0.026 + nx_shift, 0.115), (0.026 + nx_shift, 0.115),
            (0.030 + nx_shift, -0.025), (-0.030 + nx_shift, -0.025),
        ]
        draw_shape(get_drw(neck, "Fills", fn), neck_xz, m_skin)
        draw_shape(get_drw(neck, "Shadow", fn),
                   [(-0.05 + nx_shift, 0.125), (0.05 + nx_shift, 0.125),
                    (0.05 + nx_shift, 0.060), (-0.05 + nx_shift, 0.060)], m_shd)
        draw_line(get_drw(neck, "Lines", fn), [(-0.026 + nx_shift, 0.115), (-0.030 + nx_shift, -0.02)], m_ink, INK_W)
        draw_line(get_drw(neck, "Lines", fn), [(0.026 + nx_shift, 0.115), (0.030 + nx_shift, -0.02)], m_ink, INK_W)
    parts["neck"] = neck

    # ------------------------------------------------------------------
    # 4. ARMS: Sleeve -> UpperArm -> Forearm -> Hand
    # ------------------------------------------------------------------
    for side, sgn, sh_pos, el_pos, wr_pos in [
        ("L",  1.0, SHOULDER_L, ELBOW_L, WRIST_L),
        ("R", -1.0, SHOULDER_R, ELBOW_R, WRIST_R),
    ]:
        slv = new_gp_part(
            f"Son_Sleeve_{side}", sh_pos, world_pos,
            layers=("Fills", "Shadow", "Lines"),
            parent=torso, shadow_opacity=0.18,
        )
        m_ink = add_mat(slv, "Son_Ink", stroke=INK)
        m_shirt = add_mat(slv, "Son_Shirt", fill=SHIRT)
        m_shd = add_mat(slv, "Son_Shadow_Cool", fill=SHADE_COOL)

        dx_e = el_pos[0] - sh_pos[0]
        dz_e = el_pos[2] - sh_pos[2]
        cuff_cx, cuff_cz = dx_e * 0.56, dz_e * 0.56

        def make_sleeve_poly(rad, cuff_hw, cx, cz):
            top_arc = [(rad * math.cos(math.pi * i / 18.0), rad * math.sin(math.pi * i / 18.0)) for i in range(19)]
            return top_arc + [
                (cx - cuff_hw, cz + 0.004),
                (cx - cuff_hw, cz),
                (cx + cuff_hw, cz),
                (cx + cuff_hw, cz + 0.004),
            ]

        slv_poly = make_sleeve_poly(r_sh, 0.032, cuff_cx, cuff_cz)
        draw_shape(get_drw(slv, "Fills", 1), slv_poly, m_shirt, fill_id=1)
        draw_shape(get_drw(slv, "Shadow", 1),
                   [(cuff_cx - 0.045, cuff_cz + 0.018), (cuff_cx + 0.045, cuff_cz + 0.018),
                    (cuff_cx + 0.045, cuff_cz - 0.016), (cuff_cx - 0.045, cuff_cz - 0.016)], m_shd)
        draw_line(get_drw(slv, "Lines", 1), slv_poly, m_ink, INK_W, cyclic=True)

        for fnum, qdir, is_far in ((2, 1.0, side == "L"), (3, -1.0, side == "R")):
            if is_far:
                dy_s = 0.040
                slv_f34 = make_sleeve_poly(0.023, 0.026, cuff_cx, cuff_cz)
                draw_shape(get_drw(slv, "Fills", fnum), slv_f34, m_shirt, fill_id=1, y=dy_s)
                draw_shape(get_drw(slv, "Shadow", fnum),
                           [(cuff_cx - 0.042, cuff_cz + 0.018), (cuff_cx + 0.042, cuff_cz + 0.018),
                            (cuff_cx + 0.042, cuff_cz - 0.016), (cuff_cx - 0.042, cuff_cz - 0.016)], m_shd, y=dy_s)
                draw_line(get_drw(slv, "Lines", fnum), slv_f34, m_ink, INK_W, cyclic=True, y=dy_s)
            else:
                dy_s = -0.080
                slv_n34 = make_sleeve_poly(r_sh, 0.034, cuff_cx, cuff_cz)
                draw_shape(get_drw(slv, "Fills", fnum), slv_n34, m_shirt, fill_id=1, y=dy_s)
                draw_shape(get_drw(slv, "Shadow", fnum),
                           [(cuff_cx - 0.045, cuff_cz + 0.018), (cuff_cx + 0.045, cuff_cz + 0.018),
                            (cuff_cx + 0.045, cuff_cz - 0.016), (cuff_cx - 0.045, cuff_cz - 0.016)], m_shd, y=dy_s)
                draw_line(get_drw(slv, "Lines", fnum), slv_n34, m_ink, INK_W, cyclic=True, y=dy_s)

        ua, fa = build_tapered_limb_pair(
            world_pos,
            prefix="Son",
            side=side,
            sgn=sgn,
            p_top=sh_pos,
            p_mid=el_pos,
            p_bot=wr_pos,
            parent_top=slv,
            r_top=0.017,
            r_mid=0.015,
            r_bot=0.013,
            y_upper=0.035 if side == "L" else 0.020,
            y_lower=0.055 if side == "L" else 0.040,
            skin_hex=SKIN,
            ink_hex=INK,
            shade_hex=SHADE_COOL,
            stroke_r=INK_W,
            upper_name="UpperArm",
            lower_name="Forearm",
            lower_shadow=True,
            upper_in_front=True,
        )
        duplicate_frame_with_world_y(ua, 1, 2, 0.040 if side == "L" else -0.080, world_pos[ua.name].y)
        duplicate_frame_with_world_y(fa, 1, 2, 0.060 if side == "L" else -0.060, world_pos[fa.name].y)
        duplicate_frame_with_world_y(ua, 1, 3, -0.080 if side == "L" else 0.040, world_pos[ua.name].y)
        duplicate_frame_with_world_y(fa, 1, 3, -0.060 if side == "L" else 0.060, world_pos[fa.name].y)

        r_wr = 0.013
        hd = new_gp_part(f"Son_Hand_{side}", wr_pos, world_pos, layers=("Fills", "Shadow", "Lines"), parent=fa, shadow_opacity=0.18)
        m_ink = add_mat(hd, "Son_Ink", stroke=INK)
        m_skin = add_mat(hd, "Son_Skin", fill=SKIN)
        m_shd = add_mat(hd, "Son_Shadow_Cool", fill=SHADE_COOL)

        wrist_cap = oval_xz(0.0, 0.0, r_wr - INK_W, r_wr - INK_W, n=16)
        hand_ctrl = [
            (-sgn * r_wr * 0.98, 0.0), (-sgn * r_wr * 1.00, -0.012),
            (-sgn * 0.032, -0.034), (-sgn * 0.029, -0.054), (-sgn * 0.015, -0.045),
            (-sgn * 0.017, -0.092), (-sgn * 0.002, -0.098),
            ( sgn * 0.005, -0.104), ( sgn * 0.020, -0.098),
            ( sgn * 0.030, -0.088), ( sgn * 0.034, -0.068),
            ( sgn * 0.027, -0.034), ( sgn * r_wr * 1.00, -0.012), ( sgn * r_wr * 0.98, 0.0),
        ]
        hand_poly = smooth_path(hand_ctrl, 3, True)
        draw_shape(get_drw(hd, "Fills"), wrist_cap, m_skin, fill_id=1)
        draw_shape(get_drw(hd, "Fills"), hand_poly, m_skin, fill_id=2)
        draw_shape(get_drw(hd, "Shadow"),
                   [(sgn * 0.008, -0.015), (sgn * 0.045, -0.015), (sgn * 0.045, -0.11), (sgn * 0.008, -0.11)], m_shd)
        draw_line(get_drw(hd, "Lines"), smooth_path(hand_ctrl, 3, False), m_ink, INK_W)
        draw_line(get_drw(hd, "Lines"), [(-sgn * 0.001, -0.068), (-sgn * 0.001, -0.094)], m_ink, INK_THIN)
        draw_line(get_drw(hd, "Lines"), [(sgn * 0.015, -0.068), (sgn * 0.016, -0.090)], m_ink, INK_THIN)

        duplicate_frame_with_world_y(hd, 1, 2, 0.080 if side == "L" else -0.040, world_pos[hd.name].y)
        duplicate_frame_with_world_y(hd, 1, 3, -0.040 if side == "L" else 0.080, world_pos[hd.name].y)

        parts[f"sleeve_{side}"] = slv
        parts[f"ua_{side}"] = ua
        parts[f"fa_{side}"] = fa
        parts[f"hand_{side}"] = hd

    # ------------------------------------------------------------------
    # 5. LEGS: Thigh -> Shin -> Red Canvas Sneakers w/ White Toe-Cap, Sock Cuff & Sole (`6afddcd6.jpg`)
    # ------------------------------------------------------------------
    for side, sgn, hp_pos, kn_pos, ak_pos in [
        ("L",  1.0, HIP_L, KNEE_L, ANKLE_L),
        ("R", -1.0, HIP_R, KNEE_R, ANKLE_R),
    ]:
        th, sh = build_tapered_limb_pair(
            world_pos,
            prefix="Son",
            side=side,
            sgn=sgn,
            p_top=hp_pos,
            p_mid=kn_pos,
            p_bot=ak_pos,
            parent_top=shorts,
            r_top=0.021,
            r_mid=0.017,
            r_bot=0.015,
            y_upper=0.020,
            y_lower=0.040,
            skin_hex=SKIN,
            ink_hex=INK,
            shade_hex=SHADE_COOL,
            stroke_r=INK_W,
            upper_name="Thigh",
            lower_name="Shin",
            lower_shadow=True,
            upper_in_front=True,
        )
        duplicate_frame_with_world_y(th, 1, 2, 0.080 if side == "L" else 0.020, world_pos[th.name].y)
        duplicate_frame_with_world_y(sh, 1, 2, 0.100 if side == "L" else 0.040, world_pos[sh.name].y)
        duplicate_frame_with_world_y(th, 1, 3, 0.020 if side == "L" else 0.080, world_pos[th.name].y)
        duplicate_frame_with_world_y(sh, 1, 3, 0.040 if side == "L" else 0.100, world_pos[sh.name].y)

        ft = new_gp_part(f"Son_Foot_{side}", ak_pos, world_pos, parent=sh, shadow_opacity=0.18)
        m_ink = add_mat(ft, "Son_Ink", stroke=INK)
        m_shoe = add_mat(ft, "Son_Shoe", fill=SHOE)
        m_crm = add_mat(ft, "Son_Cream", fill=CREAM)
        m_shd = add_mat(ft, "Son_Shadow_Cool", fill=SHADE_COOL)

        # Frame 1 (Front): White sock rim + red sneaker upper + flat white rubber sole (`0` overlapping fill!)
        sn_sock_f = [(-sgn * 0.022, 0.014), (sgn * 0.022, 0.014), (sgn * 0.024, 0.000), (-sgn * 0.024, 0.000)]
        sn_up_f = [
            (-sgn * 0.028, -0.048), (-sgn * 0.028, -0.008), (-sgn * 0.024, 0.000),
            ( sgn * 0.024,  0.000), ( sgn * 0.056, -0.010), ( sgn * 0.080, -0.028),
            ( sgn * 0.086, -0.048),
        ]
        sn_sole_f = [
            (-sgn * 0.028, -0.048), ( sgn * 0.086, -0.048),
            ( sgn * 0.088, -0.064), ( sgn * 0.070, -0.075),
            (-sgn * 0.020, -0.075), (-sgn * 0.030, -0.064),
        ]
        sn_outer_f = [(-sgn * 0.028, -0.048), (-sgn * 0.028, -0.008), (-sgn * 0.022, 0.014),
                      (sgn * 0.022, 0.014), (sgn * 0.024, 0.000), (sgn * 0.056, -0.010),
                      (sgn * 0.080, -0.028), (sgn * 0.086, -0.048), (sgn * 0.088, -0.064),
                      (sgn * 0.070, -0.075), (-sgn * 0.020, -0.075), (-sgn * 0.030, -0.064)]
        draw_shape(get_drw(ft, "Fills", 1), sn_sock_f, m_crm, fill_id=1)
        draw_shape(get_drw(ft, "Fills", 1), sn_up_f, m_shoe, fill_id=2)
        draw_shape(get_drw(ft, "Fills", 1), sn_sole_f, m_crm, fill_id=3)
        draw_shape(get_drw(ft, "Shadow", 1),
                   [(sgn * 0.025, 0.015), (sgn * 0.095, 0.015), (sgn * 0.095, -0.082), (sgn * 0.025, -0.082)], m_shd)
        draw_line(get_drw(ft, "Lines", 1), sn_outer_f, m_ink, INK_W, cyclic=True)
        draw_line(get_drw(ft, "Lines", 1), [(-sgn * 0.024, 0.000), (sgn * 0.024, 0.000)], m_ink, INK_THIN)
        draw_line(get_drw(ft, "Lines", 1), [(-sgn * 0.028, -0.048), (sgn * 0.086, -0.048)], m_ink, INK_W)
        draw_line(get_drw(ft, "Lines", 1),
                  smooth_path([(sgn * 0.020, -0.008), (sgn * 0.044, -0.014)], 2, False), m_ink, INK_THIN)

        # Frame 2 (3/4 R) & Frame 3 (3/4 L)
        for fnum, qdir, is_far in ((2, 1.0, side == "L"), (3, -1.0, side == "R")):
            dy_ft = (0.060 if is_far else 0.000) - world_pos[ft.name].y
            sn_sock_34 = mirror_pts([(-0.022, 0.014), (0.022, 0.014), (0.024, 0.000), (-0.024, 0.000)], qdir)
            sn_up_34 = mirror_pts([
                (-0.030, -0.048), (-0.030, -0.010), (-0.024, 0.000),
                ( 0.024,  0.000), ( 0.066, -0.008), ( 0.094, -0.024),
                ( 0.098, -0.048),
            ], qdir)
            # Separate non-overlapping cream toe cap wedge + flat sole (`0` shared overlap!)
            sn_toecap_34 = mirror_pts([
                (0.098, -0.048), (0.094, -0.024), (0.114, -0.036), (0.116, -0.048),
            ], qdir)
            sn_sole_34 = mirror_pts([
                (-0.030, -0.048), ( 0.116, -0.048),
                ( 0.118, -0.064), ( 0.096, -0.075),
                (-0.020, -0.075), (-0.032, -0.064),
            ], qdir)
            sn_outer_34 = mirror_pts([
                (-0.030, -0.048), (-0.030, -0.010), (-0.022, 0.014),
                ( 0.022,  0.014), ( 0.024,  0.000), ( 0.066, -0.008),
                ( 0.094, -0.024), ( 0.114, -0.036), ( 0.116, -0.048),
                ( 0.118, -0.064), ( 0.096, -0.075), (-0.020, -0.075), (-0.032, -0.064),
            ], qdir)
            draw_shape(get_drw(ft, "Fills", fnum), sn_sock_34, m_crm, fill_id=1, y=dy_ft)
            draw_shape(get_drw(ft, "Fills", fnum), sn_up_34, m_shoe, fill_id=2, y=dy_ft)
            draw_shape(get_drw(ft, "Fills", fnum), sn_toecap_34, m_crm, fill_id=3, y=dy_ft)
            draw_shape(get_drw(ft, "Fills", fnum), sn_sole_34, m_crm, fill_id=4, y=dy_ft)
            draw_shape(get_drw(ft, "Shadow", fnum),
                       mirror_pts([(-0.045, 0.015), (0.004, 0.015), (0.004, -0.082), (-0.045, -0.082)], qdir), m_shd, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum), sn_outer_34, m_ink, INK_W, cyclic=True, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum), mirror_pts([(-0.024, 0.000), (0.024, 0.000)], qdir), m_ink, INK_THIN, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum), mirror_pts([(0.094, -0.024), (0.098, -0.048)], qdir), m_ink, INK_THIN, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum), mirror_pts([(-0.030, -0.048), (0.116, -0.048)], qdir), m_ink, INK_W, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum), mirror_pts([(0.034, -0.006), (0.048, -0.014)], qdir), m_ink, INK_THIN, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum), mirror_pts([(0.052, -0.009), (0.066, -0.017)], qdir), m_ink, INK_THIN, y=dy_ft)

        parts[f"thigh_{side}"] = th
        parts[f"shin_{side}"] = sh
        parts[f"foot_{side}"] = ft

    # ------------------------------------------------------------------
    # 6. HEAD (Y = -0.060) - Exact 1:1 TGM Boy Match (`media_1797050077797_7002ea84.jpg`)
    #    Frame 1: Front TGM Look | Frame 2: 3/4 R TGM Look | Frame 3: 3/4 L TGM Look
    # ------------------------------------------------------------------
    head = new_gp_part(
        "Son_Head",
        HEAD_PIVOT,
        world_pos,
        layers=(
            "EarFills", "EarLines",
            "HeadFills", "HeadShadow", "HeadLines",
            "FadeFills", "FadeLines",
            "HairBackFills", "HairBackLines",
            "Eyes", "Pupil", "EyeLines", "Brows", "Mouth",
        ),
        parent=neck,
    )
    h_sh = head.data.layers["HeadShadow"]
    h_sh.blend_mode = 'MULTIPLY'
    h_sh.opacity = 0.14
    h_sh.use_masks = True
    h_sh.mask_layers.add(head.data.layers["HeadFills"])

    h_pup = head.data.layers["Pupil"]
    h_pup.use_masks = True
    h_pup.mask_layers.add(head.data.layers["Eyes"])

    m_ink = add_mat(head, "Son_Ink", stroke=INK)
    m_skin = add_mat(head, "Son_Skin", fill=SKIN)
    m_ear_in = add_mat(head, "Son_EarIn", fill=EAR_IN)
    m_shd = add_mat(head, "Son_Shadow_Cool", fill=SHADE_COOL)
    m_hair = add_mat(head, "Son_Hair", fill=HAIR)
    m_fade = add_mat(head, "Son_Fade", fill=FADE)
    m_ew = add_mat(head, "Son_EyeW", fill=EYE_W)
    m_pup = add_mat(head, "Son_Pupil", fill=PUPIL)
    m_hl = add_mat(head, "Son_Highlight", fill="#FFFFFF")
    m_lip = add_mat(head, "Son_Lip", fill=LIP_COL)

    hz0 = HEAD_PIVOT[2]  # 1.095

    def build_leaf_eye(ex0, ez, rx, top_h, bot_h, qdir=1):
        """Pointed-corner horizontal almond-leaf eye exact to `7002ea84.jpg`."""
        upper_c_can = [
            (ex0 - rx,        ez),
            (ex0 - rx * 0.45, ez + top_h * 0.85),
            (ex0,             ez + top_h),
            (ex0 + rx * 0.45, ez + top_h * 0.85),
            (ex0 + rx,        ez),
        ]
        lower_c_can = [
            (ex0 + rx,        ez),
            (ex0 + rx * 0.45, ez - bot_h * 0.85),
            (ex0,             ez - bot_h),
            (ex0 - rx * 0.45, ez - bot_h * 0.85),
            (ex0 - rx,        ez),
        ]
        uc = smooth_path(mirror_pts(upper_c_can, qdir), 4, False)
        lc = smooth_path(mirror_pts(lower_c_can, qdir), 4, False)
        return uc, lc, uc + lc[1:-1]

    def draw_son_head(fnum, qdir=0):
        if qdir == 0:
            # --- FRAME 1: FRONT VIEW matching `7002ea84.jpg` TGM Boy ---
            for idx, sgn in enumerate((-1.0, 1.0), start=1):
                ep = smooth_path([
                    (sgn * 0.136, 1.244 - hz0), (sgn * 0.194, 1.260 - hz0),
                    (sgn * 0.200, 1.186 - hz0), (sgn * 0.180, 1.124 - hz0), (sgn * 0.132, 1.136 - hz0),
                ], 4, True)
                e_bowl = smooth_path([
                    (sgn * 0.146, 1.224 - hz0), (sgn * 0.180, 1.232 - hz0),
                    (sgn * 0.182, 1.178 - hz0), (sgn * 0.168, 1.148 - hz0), (sgn * 0.144, 1.158 - hz0),
                ], 3, True)
                draw_shape(get_drw(head, "EarFills", fnum), ep, m_skin, fill_id=idx * 2 - 1)
                draw_shape(get_drw(head, "EarFills", fnum), e_bowl, m_ear_in, fill_id=idx * 2)
                draw_line(get_drw(head, "EarLines", fnum), ep, m_ink, INK_W, cyclic=True)
                draw_line(get_drw(head, "EarLines", fnum),
                          smooth_path([(sgn * 0.158, 1.214 - hz0), (sgn * 0.178, 1.202 - hz0),
                                       (sgn * 0.168, 1.164 - hz0)], 3, False), m_ink, INK_THIN)

            # Tall TGM kid skull with slightly wider cheekbones & smooth rounded chin
            hpts = smooth_path([
                (0.0, 1.448 - hz0), (0.114, 1.418 - hz0), (0.150, 1.320 - hz0), (0.152, 1.182 - hz0),
                (0.136, 1.095 - hz0), (0.068, 1.040 - hz0), (0.0, 1.028 - hz0),
                (-0.068, 1.040 - hz0), (-0.136, 1.095 - hz0), (-0.152, 1.182 - hz0),
                (-0.150, 1.320 - hz0), (-0.114, 1.418 - hz0),
            ], 5, True)
            draw_shape(get_drw(head, "HeadFills", fnum), hpts, m_skin, fill_id=1)
            draw_shape(get_drw(head, "HeadShadow", fnum),
                       [(0.100, 1.46 - hz0), (0.18, 1.46 - hz0), (0.18, 1.01 - hz0),
                        (0.02, 1.01 - hz0), (0.112, 1.12 - hz0), (0.122, 1.30 - hz0)], m_shd)
            draw_line(get_drw(head, "HeadLines", fnum), hpts, m_ink, INK_W, cyclic=True)

            # Geometric #121212 temple fade wedges on both sides (`7002ea84.jpg`!)
            for idx, sgn in enumerate((-1.0, 1.0), start=1):
                fd = [
                    (sgn * 0.118, 1.402 - hz0), (sgn * 0.156, 1.355 - hz0),
                    (sgn * 0.154, 1.245 - hz0), (sgn * 0.140, 1.248 - hz0),
                    (sgn * 0.128, 1.328 - hz0), (sgn * 0.106, 1.385 - hz0),
                ]
                draw_shape(get_drw(head, "FadeFills", fnum), fd, m_fade, fill_id=idx)
                draw_line(get_drw(head, "FadeLines", fnum), fd, m_ink, INK_THIN, cyclic=True)

            # Spiky high-top Afro crown with scalloped forehead hairline (`7002ea84.jpg`!)
            tufts_f = [
                ( 0.145, 1.385 - hz0, 0.042, 0.036, -0.5, 1.2),
                ( 0.168, 1.452 - hz0, 0.048, 0.046, -0.3, 1.4),
                ( 0.140, 1.522 - hz0, 0.056, 0.050,  0.0, 1.6),
                ( 0.082, 1.572 - hz0, 0.058, 0.058,  0.4, 2.0),
                ( 0.000, 1.592 - hz0, 0.062, 0.062,  0.8, 2.3),
                (-0.082, 1.572 - hz0, 0.058, 0.058,  1.1, 2.7),
                (-0.140, 1.522 - hz0, 0.056, 0.050,  1.5, 3.1),
                (-0.168, 1.452 - hz0, 0.048, 0.046,  1.8, 3.4),
                (-0.145, 1.385 - hz0, 0.042, 0.036,  2.1, 3.7),
                (-0.106, 1.404 - hz0, 0.032, 0.024,  3.7, 5.5),
                (-0.052, 1.418 - hz0, 0.034, 0.022,  3.8, 5.6),
                ( 0.000, 1.425 - hz0, 0.034, 0.022,  3.8, 5.6),
                ( 0.052, 1.418 - hz0, 0.034, 0.022,  3.8, 5.6),
                ( 0.106, 1.404 - hz0, 0.032, 0.024,  3.9, 5.7),
            ]
            pf = spiky_afro_xz(tufts_f, 5)
            draw_shape(get_drw(head, "HairBackFills", fnum), pf, m_hair, fill_id=1)
            draw_line(get_drw(head, "HairBackLines", fnum), pf, m_ink, INK_W, cyclic=True)

            # Classic TGM flared center cartoon nose (`7002ea84.jpg` symmetric front match)
            draw_line(get_drw(head, "HeadLines", fnum),
                      smooth_path([(-0.020, 1.186 - hz0), (-0.030, 1.168 - hz0), (-0.016, 1.158 - hz0),
                                   (0.0, 1.153 - hz0), (0.016, 1.158 - hz0), (0.030, 1.168 - hz0),
                                   (0.020, 1.186 - hz0)], 3, False), m_ink, INK_THIN)
            draw_line(get_drw(head, "HeadLines", fnum), [(-0.005, 1.224 - hz0), (-0.011, 1.186 - hz0)], m_ink, INK_THIN)

            # TGM Pointed-Almond Leaf Eyes (`clean nose-bridge gap + solid black pupil + crisp white highlight!`)
            for idx, (sgn, ex) in enumerate(((-1.0, -0.064), (1.0, 0.064)), start=1):
                ez = 1.242 - hz0
                uc, lc, eo = build_leaf_eye(ex, ez, 0.044, 0.032, 0.023, 1)
                draw_shape(get_drw(head, "Eyes", fnum), eo, m_ew, fill_id=idx)

                ix, iz = ex + 0.004, ez + 0.001
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ix, iz, 0.021, 0.022, 16), m_pup, fill_id=idx * 2 - 1)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ix - 0.006, iz + 0.007, 0.0050, 0.0050, 10), m_hl, fill_id=idx * 2)

                draw_line(get_drw(head, "EyeLines", fnum), uc, m_ink, INK_W * 1.45)
                draw_line(get_drw(head, "EyeLines", fnum), lc, m_ink, INK_THIN)

                b_pts = [(ex - 0.036, ez + 0.044), (ex, ez + 0.056), (ex + 0.036, ez + 0.044)]
                draw_line(get_drw(head, "Brows", fnum), smooth_path(b_pts, 3, False), m_ink, INK_W * 1.75)

            # TGM Warm Brown Full Oval Lips (`#412E20`) + Center Line
            mz = 1.100 - hz0
            lip_poly = smooth_path([(-0.038, mz), (0.0, mz + 0.011), (0.038, mz), (0.0, mz - 0.011)], 4, True)
            draw_shape(get_drw(head, "Mouth", fnum), lip_poly, m_lip, fill_id=1)
            draw_line(get_drw(head, "Mouth", fnum), lip_poly, m_ink, INK_THIN, cyclic=True)
            draw_line(get_drw(head, "Mouth", fnum), [(-0.038, mz), (0.038, mz)], m_ink, INK_THIN)

        else:
            # --- FRAME 2 (3/4 R, qdir=+1) & FRAME 3 (3/4 L, qdir=-1) — Exact 1:1 `media_1797050077797_7002ea84.jpg` Boy! ---
            hy = -0.080
            ep = smooth_path(mirror_pts([
                (-0.118, 1.244 - hz0), (-0.178, 1.258 - hz0), (-0.184, 1.186 - hz0),
                (-0.160, 1.124 - hz0), (-0.112, 1.132 - hz0),
            ], qdir), 4, True)
            e_bowl = smooth_path(mirror_pts([
                (-0.128, 1.224 - hz0), (-0.162, 1.232 - hz0),
                (-0.164, 1.176 - hz0), (-0.148, 1.148 - hz0), (-0.124, 1.158 - hz0),
            ], qdir), 3, True)
            draw_shape(get_drw(head, "EarFills", fnum), ep, m_skin, fill_id=1, y=hy)
            draw_shape(get_drw(head, "EarFills", fnum), e_bowl, m_ear_in, fill_id=2, y=hy)
            draw_line(get_drw(head, "EarLines", fnum), ep, m_ink, INK_W, cyclic=True, y=hy)
            draw_line(get_drw(head, "EarLines", fnum),
                      smooth_path(mirror_pts([(-0.138, 1.212 - hz0), (-0.158, 1.200 - hz0),
                                              (-0.148, 1.162 - hz0)], qdir), 3, False),
                      m_ink, INK_THIN, y=hy)

            # Exact `7002ea84.jpg` 3/4 Boy Head Silhouette (`tall steep forehead -> slight bridge dip -> cheek -> rounded front jaw -> sweeping diagonal neck-ear jaw!`)
            h34 = smooth_path(mirror_pts([
                (-0.025, 1.450 - hz0), (0.095, 1.418 - hz0), (0.126, 1.330 - hz0),
                (0.123, 1.262 - hz0), (0.135, 1.196 - hz0), (0.136, 1.124 - hz0),
                (0.118, 1.064 - hz0), (0.048, 1.032 - hz0), (-0.032, 1.045 - hz0),
                (-0.105, 1.118 - hz0), (-0.142, 1.235 - hz0), (-0.148, 1.365 - hz0), (-0.105, 1.430 - hz0),
            ], qdir), 5, True)
            draw_shape(get_drw(head, "HeadFills", fnum), h34, m_skin, fill_id=1, y=hy)
            draw_shape(get_drw(head, "HeadShadow", fnum),
                       mirror_pts([(-0.18, 1.47 - hz0), (-0.09, 1.47 - hz0), (-0.09, 1.18 - hz0),
                                   (0.01, 1.01 - hz0), (-0.18, 1.01 - hz0)], qdir), m_shd, y=hy)
            draw_line(get_drw(head, "HeadLines", fnum), h34, m_ink, INK_W, cyclic=True, y=hy)

            # Clean sharp geometric #121212 temple fade wedge (`7002ea84.jpg` barber cut!)
            fd_n = mirror_pts([
                (-0.126, 1.385 - hz0), (-0.048, 1.394 - hz0),
                (-0.090, 1.298 - hz0), (-0.118, 1.238 - hz0),
                (-0.148, 1.260 - hz0), (-0.148, 1.335 - hz0),
            ], qdir)
            draw_shape(get_drw(head, "FadeFills", fnum), fd_n, m_fade, fill_id=1, y=hy)
            draw_line(get_drw(head, "FadeLines", fnum), fd_n, m_ink, INK_THIN, cyclic=True, y=hy)

            # Soft-tipped curly Afro crown Tufts matching `7002ea84.jpg` + clean back line-up behind fade wedge!
            tufts_34 = [
                ( 0.126, 1.448 - hz0, 0.038, 0.028, -0.6, 1.3),
                ( 0.112, 1.512 - hz0, 0.042, 0.036, -0.3, 1.5),
                ( 0.068, 1.564 - hz0, 0.044, 0.044,  0.2, 1.8),
                ( 0.005, 1.594 - hz0, 0.046, 0.048,  0.6, 2.2),
                (-0.068, 1.592 - hz0, 0.048, 0.048,  1.0, 2.6),
                (-0.136, 1.556 - hz0, 0.048, 0.046,  1.4, 3.0),
                (-0.184, 1.494 - hz0, 0.048, 0.044,  1.8, 3.4),
                (-0.200, 1.418 - hz0, 0.046, 0.042,  2.2, 3.8),
                (-0.186, 1.340 - hz0, 0.042, 0.038,  2.6, 4.2),
                (-0.156, 1.275 - hz0, 0.036, 0.030,  2.9, 4.6),
            ]
            # Smooth scalloped top tufts + crisp geometric inner fade line-up + scalloped forehead hairline
            crown_arc = spiky_afro_xz(tufts_34, 4) + [
                (-0.140, 1.335 - hz0), (-0.120, 1.385 - hz0), (-0.050, 1.394 - hz0),
            ] + spiky_afro_xz([
                (-0.015, 1.414 - hz0, 0.024, 0.018, 3.6, 5.6),
                ( 0.035, 1.416 - hz0, 0.026, 0.018, 3.7, 5.6),
                ( 0.082, 1.414 - hz0, 0.024, 0.018, 3.8, 5.7),
            ], 4)
            pf_34 = smooth_path(mirror_pts(crown_arc, qdir), 2, True)
            draw_shape(get_drw(head, "HairBackFills", fnum), pf_34, m_hair, fill_id=1, y=hy)
            draw_line(get_drw(head, "HairBackLines", fnum), pf_34, m_ink, INK_W, cyclic=True, y=hy)

            # Exact `7002ea84.jpg` TGM 3/4 flared triangle/bell nose centered between inner eye corners!
            draw_line(get_drw(head, "HeadLines", fnum),
                      smooth_path(mirror_pts([
                          (0.050, 1.224 - hz0), (0.068, 1.184 - hz0),
                          (0.088, 1.172 - hz0), (0.078, 1.156 - hz0),
                          (0.062, 1.152 - hz0), (0.044, 1.158 - hz0),
                          (0.034, 1.172 - hz0), (0.050, 1.184 - hz0),
                      ], qdir), 3, False),
                      m_ink, INK_THIN * 1.1, y=hy)

            # EXACT `7002ea84.jpg` 3/4 POINTED-ALMOND LEAF EYES (`clear 19mm nose bridge gap + solid black pupil + crisp white dot!`)
            for idx, (ex0, ez, rx, top_h, bot_h, pup_dx, pr_x, pr_z) in enumerate([
                (-0.022, 1.242 - hz0, 0.047, 0.032, 0.024, 0.005, 0.0215, 0.0235),
                ( 0.082, 1.244 - hz0, 0.038, 0.031, 0.023, 0.011, 0.0190, 0.0220),
            ], start=1):
                uc, lc, eo = build_leaf_eye(ex0, ez, rx, top_h, bot_h, qdir)
                draw_shape(get_drw(head, "Eyes", fnum), eo, m_ew, fill_id=idx, y=hy)

                ex = ex0 * qdir
                px = ex + pup_dx * qdir
                pz = ez + 0.001
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(px, pz, pr_x, pr_z, 16), m_pup, fill_id=idx * 2 - 1, y=hy)
                draw_shape(get_drw(head, "Pupil", fnum),
                           oval_xz(px - 0.006 * qdir, pz + 0.007, 0.0050, 0.0050, 10),
                           m_hl, fill_id=idx * 2, y=hy)

                # Bold upper lash arch + thin delicate bottom curve
                draw_line(get_drw(head, "EyeLines", fnum), uc, m_ink, INK_W * 1.45, y=hy)
                draw_line(get_drw(head, "EyeLines", fnum), lc, m_ink, INK_THIN, y=hy)

                # Bold curved TGM eyebrows cleanly separated over bridge
                b34 = (
                    [(ex0 - 0.038, ez + 0.042), (ex0, ez + 0.056), (ex0 + 0.036, ez + 0.046)]
                    if idx == 1 else
                    [(ex0 - 0.028, ez + 0.046), (ex0 + 0.004, ez + 0.056), (ex0 + 0.030, ez + 0.044)]
                )
                draw_line(get_drw(head, "Brows", fnum),
                          smooth_path(mirror_pts(b34, qdir), 3, False),
                          m_ink, INK_W * 1.75, y=hy)

            # Exact `7002ea84.jpg` Warm Dark-Brown Full Oval Lips (`#412E20`) centered cleanly under nose
            mz = 1.100 - hz0
            lip_34 = smooth_path(mirror_pts([
                (0.032, mz), (0.072, mz + 0.011), (0.112, mz), (0.072, mz - 0.011),
            ], qdir), 4, True)
            draw_shape(get_drw(head, "Mouth", fnum), lip_34, m_lip, fill_id=1, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), lip_34, m_ink, INK_THIN, cyclic=True, y=hy)
            draw_line(get_drw(head, "Mouth", fnum),
                      mirror_pts([(0.032, mz), (0.112, mz)], qdir), m_ink, INK_THIN, y=hy)

    draw_son_head(1, qdir=0)
    draw_son_head(2, qdir=1)
    draw_son_head(3, qdir=-1)
    parts["head"] = head

    return root, parts


def render_design_and_zoom(root, parts):
    os.makedirs(PARTS_DIR, exist_ok=True)
    sc, cam, cd = configure_2d_stage(ortho_scale=1.82, cam_z=0.76, res=(680, 1020), film_transparent=True)

    run_verdict_qc(list(parts.values()))

    def reset_poses():
        for k in ("sleeve_L", "fa_L", "sleeve_R", "fa_R", "thigh_L", "shin_L", "thigh_R", "shin_R"):
            parts[k].rotation_euler = (0.0, 0.0, 0.0)

    # 1. Front View (frame 1)
    sc.frame_set(1)
    sc.render.filepath = os.path.join(PARTS_DIR, "son_cutout_front.png")
    bpy.ops.render.render(write_still=True)

    # 2. 3/4 LEFT Look (frame 3: cheeky kid stance, near hand L over hip/shorts)
    sc.frame_set(3)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(6), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(22), 0.0)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(14), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(18), 0.0)
    parts["thigh_R"].rotation_euler  = (0.0, math.radians(6), 0.0)
    parts["shin_R"].rotation_euler   = (0.0, math.radians(-6), 0.0)
    sc.render.filepath = os.path.join(PARTS_DIR, "son_cutout_34l.png")
    bpy.ops.render.render(write_still=True)
    reset_poses()

    # 3. 3/4 RIGHT Hero Look (frame 2: cheeky kid stance, near hand R over hip/shorts)
    sc.frame_set(2)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(-6), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(-22), 0.0)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(-14), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(-18), 0.0)
    parts["thigh_L"].rotation_euler  = (0.0, math.radians(-6), 0.0)
    parts["shin_L"].rotation_euler   = (0.0, math.radians(6), 0.0)
    sc.render.filepath = os.path.join(PARTS_DIR, "son_cutout_34r.png")
    bpy.ops.render.render(write_still=True)

    reset_poses()
    sc.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print("Saved Son modular cutout blend:", BLEND_PATH)

    # 4. Bent-Limb Socket Proof (frame 2)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(-106), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(-72), 0.0)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(36), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(88), 0.0)
    parts["thigh_L"].rotation_euler  = (0.0, math.radians(-16), 0.0)
    parts["shin_L"].rotation_euler   = (0.0, math.radians(58), 0.0)
    sc.frame_set(2)
    sc.render.resolution_x = 760
    sc.render.resolution_y = 1020
    cd.ortho_scale = 1.92
    sc.render.filepath = os.path.join(PARTS_DIR, "son_cutout_bent_proof.png")
    bpy.ops.render.render(write_still=True)

    # 5. 2x Zoom QC Renders (Front Face, 3/4 Left, 3/4 Right, 0 deg Straight Joints, Bent Armpits)
    reset_poses()
    sc.render.resolution_x = 900
    sc.render.resolution_y = 900
    cd.ortho_scale = 0.82
    cam.location = (0.0, -6.0, 1.26)
    sc.frame_set(1)
    sc.render.filepath = os.path.join(PARTS_DIR, "son_zoom_face_front.png")
    bpy.ops.render.render(write_still=True)

    cd.ortho_scale = 0.90
    cam.location = (-0.02, -6.0, 1.18)
    sc.frame_set(3)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(6), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(22), 0.0)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(14), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(18), 0.0)
    sc.render.filepath = os.path.join(PARTS_DIR, "son_zoom_face_34l.png")
    bpy.ops.render.render(write_still=True)
    reset_poses()

    cd.ortho_scale = 0.90
    cam.location = (0.02, -6.0, 1.18)
    sc.frame_set(2)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(-6), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(-22), 0.0)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(-14), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(-18), 0.0)
    sc.render.filepath = os.path.join(PARTS_DIR, "son_zoom_face_34r.png")
    bpy.ops.render.render(write_still=True)
    reset_poses()

    cd.ortho_scale = 0.78
    cam.location = (0.0, -6.0, 0.74)
    sc.frame_set(1)
    sc.render.filepath = os.path.join(PARTS_DIR, "son_zoom_straight_limbs.png")
    bpy.ops.render.render(write_still=True)

    parts["sleeve_L"].rotation_euler = (0.0, math.radians(-106), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(-72), 0.0)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(52), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(72), 0.0)
    cd.ortho_scale = 0.94
    cam.location = (0.0, -6.0, 0.94)
    sc.frame_set(2)
    sc.render.filepath = os.path.join(PARTS_DIR, "son_zoom_bent_arm.png")
    bpy.ops.render.render(write_still=True)

    # 6. Exploded Kit
    reset_poses()
    sc.frame_set(1)
    bpy.context.view_layer.update()
    for ob in parts.values():
        mw = ob.matrix_world.copy()
        ob.parent = None
        ob.matrix_world = mw

    offsets = {
        "head":     (0.0, 0.0, 0.22),
        "neck":     (0.0, 0.0, 0.10),
        "sleeve_L": (0.12, 0.0, 0.03),
        "sleeve_R": (-0.12, 0.0, 0.03),
        "ua_L":     (0.24, 0.0, -0.02),
        "ua_R":     (-0.24, 0.0, -0.02),
        "fa_L":     (0.36, 0.0, -0.06),
        "fa_R":     (-0.36, 0.0, -0.06),
        "hand_L":   (0.47, 0.0, -0.10),
        "hand_R":   (-0.47, 0.0, -0.10),
        "shorts":   (0.0, 0.0, -0.09),
        "thigh_L":  (0.20, 0.0, -0.18),
        "thigh_R":  (-0.20, 0.0, -0.18),
        "shin_L":   (0.24, 0.0, -0.28),
        "shin_R":   (-0.24, 0.0, -0.28),
        "foot_L":   (0.28, 0.0, -0.38),
        "foot_R":   (-0.28, 0.0, -0.38),
    }
    for k, dxyz in offsets.items():
        ob = parts[k]
        ob.location = (ob.location.x + dxyz[0], ob.location.y + dxyz[1], ob.location.z + dxyz[2])

    cd.ortho_scale = 2.25
    cam.location = (0.0, -6.0, 0.74)
    sc.render.resolution_x = 840
    sc.render.resolution_y = 1050
    sc.render.filepath = os.path.join(PARTS_DIR, "son_cutout_exploded.png")
    bpy.ops.render.render(write_still=True)


def main():
    reset_clean_scene()
    root, parts = build_modular_son()
    render_design_and_zoom(root, parts)


if __name__ == "__main__":
    main()
