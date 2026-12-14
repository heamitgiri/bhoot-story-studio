"""Step 2: Modular 18-Part 2D Cutout Design for MOM in Blender 5.3+ (Grease Pencil v3).

TGM Cartoon Visual Match (media_1797044515136_cc7b738e.jpg) + Cutout Playbook Rules:
- Crisp thin ink outlines (radius 0.0042m primary, 0.0028m inner detail) — NO chunky thick borders.
- 18 separate GP objects with joint-pivot origins (ZERO armature weight painting).
- Stack: ("JointLine", "Fills", "Shadow", "Lines"), use_lights=False, view_transform='Standard'.
- fill_id != 0 unique per fill shape, hide_stroke=True, subtle MULTIPLY Shadow masked by Fills.
- TGM Mom Look: sleek black flip-out bob hair (no nape bun), bright violet/purple irises with
  winged lashes, prominent sculpted rounded nose, plump coral-pink lips, modest high-neck teal top
  with authentic 3/4 bust silhouette, purple midi skirt, slim calves/ankles, teal slip-on shoes.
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
PARTS_DIR = os.path.join(OUT_DIR, "parts")
BLEND_PATH = os.path.join(OUT_DIR, "mom_cutout_design.blend")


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


def reset_clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_modular_mom():
    # Exact TGM Cartoon Mom Palette (media_1797044515136_cc7b738e.jpg)
    INK = "#120E0D"
    SKIN = "#AE7D54"        # Warm caramel-brown TGM skin
    SHADE_COOL = "#7B6372"  # Subtle cool cel multiply shadow
    HAIR = "#0D0C0E"        # Jet-black sleek bob
    HAIR_HI = "#2C2930"
    TEAL = "#3B869E"        # Modest teal top + shoes
    TEAL_SOLE = "#26596B"
    PURPLE = "#502C6C"      # Purple midi skirt
    LIP = "#E58B8E"         # Soft coral-pink plump lips
    LIP_DARK = "#C46368"
    EYE_W = "#FAF7F4"
    IRIS = "#7E229E"        # Signature TGM bright violet/purple iris!
    IRIS_HI = "#B24CD8"
    PUPIL = "#110B14"

    INK_W = 0.0042          # Crisp thin TGM primary ink radius (~3.6 px @ 2.35m ortho)
    INK_THIN = 0.0028       # Delicate inner creases / nostrils / lashes / fingers

    # Pivot coordinates (world meters, Z=0 floor, >=2cm Y-depth separation)
    ROOT_POS = (0.000, 0.000, 0.900)
    SHOULDER_L = ( 0.142, -0.020, 1.312)
    SHOULDER_R = (-0.142, -0.020, 1.312)
    ELBOW_L    = ( 0.194,  0.040, 1.075)
    ELBOW_R    = (-0.194,  0.040, 1.075)
    WRIST_L    = ( 0.218,  0.025, 0.840)
    WRIST_R    = (-0.218,  0.025, 0.840)

    HIP_L   = ( 0.078, 0.020, 0.800)
    HIP_R   = (-0.078, 0.020, 0.800)
    KNEE_L  = ( 0.082, 0.040, 0.445)
    KNEE_R  = (-0.082, 0.040, 0.445)
    ANKLE_L = ( 0.082, 0.000, 0.088)
    ANKLE_R = (-0.082, 0.000, 0.088)

    NECK_PIVOT = (0.000,  0.020, 1.370)
    HEAD_PIVOT = (0.000, -0.060, 1.482)

    world_pos = {}
    root = bpy.data.objects.new("Mom_Cutout_Root", None)
    bpy.context.scene.collection.objects.link(root)
    root.location = ROOT_POS
    world_pos[root.name] = Vector(ROOT_POS)

    parts = {}

    # ------------------------------------------------------------------
    # 1. TORSO (Y = 0.000) - Frame 1 Front | Frame 2 3/4 R | Frame 3 3/4 L
    #    Separate `Mom_ShoulderBridge` GP object at ob.location.y = -0.115 (STRICTLY in front of
    #    Sleeves `-0.020`/`-0.100` by OBJECT ORIGIN, behind Head `-0.140`) cleanly masks the
    #    chest-facing sleeve seam at 0 deg rest & keeps upper shoulder TopLines 100% solid at -108 deg!
    # ------------------------------------------------------------------
    torso = new_gp_part(
        "Mom_Torso", (0.0, 0.000, 0.900), world_pos,
        layers=("Fills", "Shadow", "Lines"),
        parent=root, shadow_opacity=0.18,
    )
    m_ink = add_mat(torso, "Mom_Ink", stroke=INK)
    m_teal = add_mat(torso, "Mom_Teal", fill=TEAL)
    m_shd = add_mat(torso, "Mom_Shadow_Cool", fill=SHADE_COOL)

    # Frame 1: Front Torso
    torso_f = smooth_path([
        (-0.062, 0.492), (0.000, 0.456), (0.062, 0.492),
        (0.106, 0.468), (0.142, 0.454), (0.158, 0.430), (0.156, 0.390),
        (0.142, 0.352), (0.142, 0.255),
        (0.130, 0.115), (0.148, 0.012), (0.000, -0.004),
        (-0.148, 0.012), (-0.130, 0.115), (-0.142, 0.255),
        (-0.142, 0.352), (-0.156, 0.390), (-0.158, 0.430), (-0.142, 0.454), (-0.106, 0.468),
    ], 5, True)
    draw_shape(get_drw(torso, "Fills", 1), torso_f, m_teal, fill_id=1)
    draw_shape(get_drw(torso, "Shadow", 1),
               [(0.075, 0.52), (0.24, 0.52), (0.24, -0.03), (0.088, -0.03), (0.100, 0.24)], m_shd)
    draw_line(get_drw(torso, "Lines", 1), torso_f, m_ink, INK_W, cyclic=True)
    draw_line(get_drw(torso, "Lines", 1),
              smooth_path([(-0.085, 0.275), (-0.042, 0.255), (0.042, 0.255), (0.085, 0.275)], 4, False),
              m_ink, INK_THIN)

    # Dedicated Front/3-4 Shoulder Bridge Object (ob.location.y = -0.040 IN FRONT OF Sleeves -0.020, behind Head -0.060!)
    bridge_ob = new_gp_part(
        "Mom_ShoulderBridge", (0.0, -0.040, 0.900), world_pos,
        layers=("Fills", "Lines"),
        parent=torso,
    )
    m_b_ink = add_mat(bridge_ob, "Mom_Ink", stroke=INK)
    m_b_teal = add_mat(bridge_ob, "Mom_Teal", fill=TEAL)

    for idx, sgn in enumerate((-1.0, 1.0), start=1):
        sx, sz = sgn * 0.142, 0.412
        bridge = smooth_path([
            (sx - sgn * 0.002, sz + 0.041),
            (sx - sgn * 0.032, sz + 0.052),
            (sx - sgn * 0.058, sz + 0.062),
            (sx - sgn * 0.058, sz - 0.026),
            (sx - sgn * 0.018, sz - 0.026),
            (sx + sgn * 0.004, sz + 0.014),
        ], 3, True)
        draw_shape(get_drw(bridge_ob, "Fills", 1), bridge, m_b_teal, fill_id=idx)
    draw_line(get_drw(bridge_ob, "Lines", 1),
              smooth_path([(-0.142, 0.454), (-0.106, 0.468), (-0.062, 0.492),
                           (0.000, 0.456), (0.062, 0.492), (0.106, 0.468), (0.142, 0.454)], 5, False),
              m_b_ink, INK_W)

    # Frame 2 (3/4 Right, qdir=+1) & Frame 3 (3/4 Left, qdir=-1)
    for fnum, qdir in ((2, 1.0), (3, -1.0)):
        torso_34 = smooth_path(mirror_pts([
            (-0.048, 0.492), (0.025, 0.456), (0.084, 0.492),
            (0.154, 0.450), (0.184, 0.360), (0.218, 0.268),
            (0.194, 0.210), (0.138, 0.205), (0.144, 0.105),
            (0.150, 0.012), (0.015, -0.004), (-0.132, 0.015),
            (-0.128, 0.125), (-0.138, 0.265), (-0.140, 0.352),
            (-0.156, 0.390), (-0.158, 0.430), (-0.142, 0.454), (-0.098, 0.470),
        ], qdir), 5, True)
        draw_shape(get_drw(torso, "Fills", fnum), torso_34, m_teal, fill_id=1)
        draw_shape(get_drw(torso, "Shadow", fnum),
                   mirror_pts([(-0.22, 0.355), (-0.118, 0.355), (-0.112, 0.18), (-0.108, -0.03), (-0.22, -0.03)], qdir), m_shd)
        draw_line(get_drw(torso, "Lines", fnum), torso_34, m_ink, INK_W, cyclic=True)

        sgn_n = -qdir
        sx, sz = sgn_n * 0.142, 0.412
        bridge_34 = smooth_path([
            (sx - sgn_n * 0.002, sz + 0.041),
            (sx - sgn_n * 0.032, sz + 0.052),
            (sx - sgn_n * 0.058, sz + 0.062),
            (sx - sgn_n * 0.058, sz - 0.026),
            (sx - sgn_n * 0.018, sz - 0.026),
            (sx + sgn_n * 0.004, sz + 0.014),
        ], 3, True)
        # Vertex y = -0.080 -> world Y = -0.040 - 0.080 = -0.120 (in front of Near Sleeve -0.100, behind Head -0.140!)
        draw_shape(get_drw(bridge_ob, "Fills", fnum), bridge_34, m_b_teal, fill_id=1, y=-0.080)
        draw_line(get_drw(bridge_ob, "Lines", fnum),
                  smooth_path(mirror_pts([
                      (-0.142, 0.454), (-0.098, 0.470), (-0.048, 0.492),
                      (0.025, 0.456), (0.084, 0.492),
                  ], qdir), 5, False),
                  m_b_ink, INK_W, y=-0.080)
    parts["torso"] = torso
    parts["shoulder_bridge"] = bridge_ob

    # ------------------------------------------------------------------
    # 2. SKIRT (Y = -0.020) - Modest purple A-line skirt
    # ------------------------------------------------------------------
    skirt = new_gp_part("Mom_Skirt", (0.0, -0.020, 0.900), world_pos, parent=root, shadow_opacity=0.18)
    m_ink = add_mat(skirt, "Mom_Ink", stroke=INK)
    m_purp = add_mat(skirt, "Mom_SkirtPurple", fill=PURPLE)
    m_shd = add_mat(skirt, "Mom_Shadow_Cool", fill=SHADE_COOL)

    skirt_f = smooth_path([
        (-0.146, 0.014), (0.146, 0.014), (0.190, -0.140),
        (0.205, -0.340), (0.192, -0.525), (0.000, -0.540),
        (-0.192, -0.525), (-0.205, -0.340), (-0.190, -0.140),
    ], 5, True)
    draw_shape(get_drw(skirt, "Fills", 1), skirt_f, m_purp, fill_id=1)
    draw_shape(get_drw(skirt, "Shadow", 1),
               [(-0.26, 0.04), (0.26, 0.04), (0.26, -0.035), (-0.26, -0.035)], m_shd, fill_id=1)
    draw_shape(get_drw(skirt, "Shadow", 1),
               [(0.105, 0.04), (0.26, 0.04), (0.26, -0.58), (0.125, -0.58)], m_shd, fill_id=2)
    draw_line(get_drw(skirt, "Lines", 1), skirt_f, m_ink, INK_W, cyclic=True)
    draw_line(get_drw(skirt, "Lines", 1),
              smooth_path([(-0.080, -0.12), (-0.088, -0.33), (-0.095, -0.525)], 3, False), m_ink, INK_THIN)
    draw_line(get_drw(skirt, "Lines", 1),
              smooth_path([(0.068, -0.13), (0.078, -0.34), (0.088, -0.525)], 3, False), m_ink, INK_THIN)

    for fnum, qdir in ((2, 1.0), (3, -1.0)):
        skirt_34 = smooth_path(mirror_pts([
            (-0.136, 0.014), (0.146, 0.014), (0.192, -0.140),
            (0.212, -0.340), (0.205, -0.528), (0.015, -0.542),
            (-0.178, -0.524), (-0.188, -0.340), (-0.175, -0.140),
        ], qdir), 5, True)
        draw_shape(get_drw(skirt, "Fills", fnum), skirt_34, m_purp, fill_id=1)
        draw_shape(get_drw(skirt, "Shadow", fnum),
                   [(-0.26, 0.04), (0.26, 0.04), (0.26, -0.035), (-0.26, -0.035)], m_shd, fill_id=1)
        draw_shape(get_drw(skirt, "Shadow", fnum),
                   mirror_pts([(-0.26, 0.04), (-0.095, 0.04), (-0.105, -0.58), (-0.26, -0.58)], qdir), m_shd, fill_id=2)
        draw_line(get_drw(skirt, "Lines", fnum), skirt_34, m_ink, INK_W, cyclic=True)
    parts["skirt"] = skirt

    # ------------------------------------------------------------------
    # 3. NECK (Y = +0.020 behind Torso) - Slim tapered neck
    # ------------------------------------------------------------------
    neck = new_gp_part("Mom_Neck", NECK_PIVOT, world_pos, parent=root, shadow_opacity=0.22)
    m_ink = add_mat(neck, "Mom_Ink", stroke=INK)
    m_skin = add_mat(neck, "Mom_Skin", fill=SKIN)
    m_shd = add_mat(neck, "Mom_Shadow_Cool", fill=SHADE_COOL)
    for fn, nx_shift in ((1, 0.0), (2, 0.008), (3, -0.008)):
        neck_xz = [
            (-0.038 + nx_shift, 0.14), (0.038 + nx_shift, 0.14),
            (0.042 + nx_shift, -0.03), (-0.042 + nx_shift, -0.03),
        ]
        draw_shape(get_drw(neck, "Fills", fn), neck_xz, m_skin)
        draw_shape(get_drw(neck, "Shadow", fn),
                   [(-0.07 + nx_shift, 0.15), (0.07 + nx_shift, 0.15),
                    (0.07 + nx_shift, 0.072), (-0.07 + nx_shift, 0.072)], m_shd)
        draw_line(get_drw(neck, "Lines", fn), [(-0.038 + nx_shift, 0.14), (-0.042 + nx_shift, -0.02)], m_ink, INK_W)
        draw_line(get_drw(neck, "Lines", fn), [(0.038 + nx_shift, 0.14), (0.042 + nx_shift, -0.02)], m_ink, INK_W)
    parts["neck"] = neck

    # ------------------------------------------------------------------
    # 4. ARMS: Sleeve -> UpperArm -> Forearm -> Hand (Thin Crisp Ink + Seamless Sockets!)
    # ------------------------------------------------------------------
    for side, sgn, sh_pos, el_pos, wr_pos in [
        ("L",  1.0, SHOULDER_L, ELBOW_L, WRIST_L),
        ("R", -1.0, SHOULDER_R, ELBOW_R, WRIST_R),
    ]:
        slv = new_gp_part(
            f"Mom_Sleeve_{side}", sh_pos, world_pos,
            layers=("Fills", "Shadow", "Lines"),
            parent=torso, shadow_opacity=0.18,
        )
        m_ink = add_mat(slv, "Mom_Ink", stroke=INK)
        m_teal = add_mat(slv, "Mom_Teal", fill=TEAL)
        m_shd = add_mat(slv, "Mom_Shadow_Cool", fill=SHADE_COOL)

        dx_e = el_pos[0] - sh_pos[0]
        dz_e = el_pos[2] - sh_pos[2]
        r_sh = 0.042
        cuff_cx, cuff_cz = dx_e * 0.56, dz_e * 0.56

        def make_sleeve_poly(rad, cuff_hw, cx, cz):
            # Single clean silhouette: 180-deg circular shoulder cap + smooth cuff sides (no internal overlapping chords!)
            top_arc = [(rad * math.cos(math.pi * i / 18.0), rad * math.sin(math.pi * i / 18.0)) for i in range(19)]
            return top_arc + [
                (cx - cuff_hw, cz + 0.004),
                (cx - cuff_hw, cz),
                (cx + cuff_hw, cz),
                (cx + cuff_hw, cz + 0.004),
            ]

        slv_poly = make_sleeve_poly(r_sh, 0.038, cuff_cx, cuff_cz)
        draw_shape(get_drw(slv, "Fills", 1), slv_poly, m_teal, fill_id=1)
        draw_shape(get_drw(slv, "Shadow", 1),
                   [(cuff_cx - 0.055, cuff_cz + 0.022), (cuff_cx + 0.055, cuff_cz + 0.022),
                    (cuff_cx + 0.055, cuff_cz - 0.02), (cuff_cx - 0.055, cuff_cz - 0.02)], m_shd)
        # Full 360-deg crisp outline ABOVE Fills (`INK_W`); ShoulderBridge cleanly hides chest overlap at 0 deg!
        draw_line(get_drw(slv, "Lines", 1), slv_poly, m_ink, INK_W, cyclic=True)

        # Frame 2 (3/4 Right, qdir=+1) & Frame 3 (3/4 Left, qdir=-1)
        for fnum, qdir, is_far in ((2, 1.0, side == "L"), (3, -1.0, side == "R")):
            if is_far:
                dy_s = 0.040  # world Y = +0.020 behind Torso
                slv_f34 = make_sleeve_poly(0.027, 0.030, cuff_cx, cuff_cz)
                draw_shape(get_drw(slv, "Fills", fnum), slv_f34, m_teal, fill_id=1, y=dy_s)
                draw_shape(get_drw(slv, "Shadow", fnum),
                           [(cuff_cx - 0.050, cuff_cz + 0.022), (cuff_cx + 0.050, cuff_cz + 0.022),
                            (cuff_cx + 0.050, cuff_cz - 0.02), (cuff_cx - 0.050, cuff_cz - 0.02)], m_shd, y=dy_s)
                draw_line(get_drw(slv, "Lines", fnum), slv_f34, m_ink, INK_W, cyclic=True, y=dy_s)
            else:
                dy_s = -0.080  # world Y = -0.100 (behind Torso ShoulderBridge -0.120, in front of Torso base 0.000!)
                slv_n34 = make_sleeve_poly(r_sh, 0.040, cuff_cx, cuff_cz)
                draw_shape(get_drw(slv, "Fills", fnum), slv_n34, m_teal, fill_id=1, y=dy_s)
                draw_shape(get_drw(slv, "Shadow", fnum),
                           [(cuff_cx - 0.055, cuff_cz + 0.022), (cuff_cx + 0.055, cuff_cz + 0.022),
                            (cuff_cx + 0.055, cuff_cz - 0.02), (cuff_cx - 0.055, cuff_cz - 0.02)], m_shd, y=dy_s)
                draw_line(get_drw(slv, "Lines", fnum), slv_n34, m_ink, INK_W, cyclic=True, y=dy_s)

        ua, fa = build_tapered_limb_pair(
            world_pos,
            prefix="Mom",
            side=side,
            sgn=sgn,
            p_top=sh_pos,
            p_mid=el_pos,
            p_bot=wr_pos,
            parent_top=slv,
            r_top=0.023,
            r_mid=0.020,
            r_bot=0.017,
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
        # Clone UpperArm & Forearm into Frame 2 (3/4 R) and Frame 3 (3/4 L) with strict >=2cm depth swap
        duplicate_frame_with_world_y(ua, 1, 2, 0.040 if side == "L" else -0.080, world_pos[ua.name].y)
        duplicate_frame_with_world_y(fa, 1, 2, 0.060 if side == "L" else -0.060, world_pos[fa.name].y)
        duplicate_frame_with_world_y(ua, 1, 3, -0.080 if side == "L" else 0.040, world_pos[ua.name].y)
        duplicate_frame_with_world_y(fa, 1, 3, -0.060 if side == "L" else 0.060, world_pos[fa.name].y)

        # Slender expressive 5-finger TGM female hand
        r_wr = 0.017
        hd = new_gp_part(f"Mom_Hand_{side}", wr_pos, world_pos, layers=("Fills", "Shadow", "Lines"), parent=fa, shadow_opacity=0.18)
        m_ink = add_mat(hd, "Mom_Ink", stroke=INK)
        m_skin = add_mat(hd, "Mom_Skin", fill=SKIN)
        m_shd = add_mat(hd, "Mom_Shadow_Cool", fill=SHADE_COOL)

        wrist_cap = oval_xz(0.0, 0.0, r_wr - INK_W, r_wr - INK_W, n=16)
        hand_ctrl = [
            (-sgn * r_wr * 0.98, 0.0), (-sgn * r_wr * 1.00, -0.016),
            (-sgn * 0.038, -0.044), (-sgn * 0.035, -0.068), (-sgn * 0.018, -0.056),
            (-sgn * 0.020, -0.118), (-sgn * 0.002, -0.125),
            ( sgn * 0.006, -0.132), ( sgn * 0.024, -0.126),
            ( sgn * 0.036, -0.112), ( sgn * 0.042, -0.088),
            ( sgn * 0.034, -0.044), ( sgn * r_wr * 1.00, -0.016), ( sgn * r_wr * 0.98, 0.0),
        ]
        hand_poly = smooth_path(hand_ctrl, 3, True)
        draw_shape(get_drw(hd, "Fills"), wrist_cap, m_skin, fill_id=1)
        draw_shape(get_drw(hd, "Fills"), hand_poly, m_skin, fill_id=2)
        draw_shape(get_drw(hd, "Shadow"),
                   [(sgn * 0.010, -0.02), (sgn * 0.055, -0.02), (sgn * 0.055, -0.140), (sgn * 0.010, -0.140)], m_shd)
        draw_line(get_drw(hd, "Lines"), smooth_path(hand_ctrl, 3, False), m_ink, INK_W)
        draw_line(get_drw(hd, "Lines"), [(-sgn * 0.002, -0.086), (-sgn * 0.002, -0.120)], m_ink, INK_THIN)
        draw_line(get_drw(hd, "Lines"), [(sgn * 0.018, -0.086), (sgn * 0.020, -0.115)], m_ink, INK_THIN)

        duplicate_frame_with_world_y(hd, 1, 2, 0.080 if side == "L" else -0.040, world_pos[hd.name].y)
        duplicate_frame_with_world_y(hd, 1, 3, -0.040 if side == "L" else 0.080, world_pos[hd.name].y)

        parts[f"sleeve_{side}"] = slv
        parts[f"ua_{side}"] = ua
        parts[f"fa_{side}"] = fa
        parts[f"hand_{side}"] = hd

    # ------------------------------------------------------------------
    # 5. LEGS: Thigh -> Shin -> Teal Comfort Shoes
    # ------------------------------------------------------------------
    for side, sgn, hp_pos, kn_pos, ak_pos in [
        ("L",  1.0, HIP_L, KNEE_L, ANKLE_L),
        ("R", -1.0, HIP_R, KNEE_R, ANKLE_R),
    ]:
        th, sh = build_tapered_limb_pair(
            world_pos,
            prefix="Mom",
            side=side,
            sgn=sgn,
            p_top=hp_pos,
            p_mid=kn_pos,
            p_bot=ak_pos,
            parent_top=skirt,
            r_top=0.028,
            r_mid=0.023,
            r_bot=0.019,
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

        ft = new_gp_part(f"Mom_Foot_{side}", ak_pos, world_pos, parent=sh, shadow_opacity=0.18)
        m_ink = add_mat(ft, "Mom_Ink", stroke=INK)
        m_teal = add_mat(ft, "Mom_Teal", fill=TEAL)
        m_sole = add_mat(ft, "Mom_Sole", fill=TEAL_SOLE)
        m_shd = add_mat(ft, "Mom_Shadow_Cool", fill=SHADE_COOL)

        # Frame 1 (Front): Clean unified shoe silhouette + crisp flat sole seam (NO overlapping bow/hole!)
        shoe_up_f = [
            (-sgn * 0.036, -0.056), (-sgn * 0.036, -0.014), (-sgn * 0.026, 0.006),
            ( sgn * 0.028,  0.006), ( sgn * 0.064, -0.008), ( sgn * 0.094, -0.030),
            ( sgn * 0.104, -0.056),
        ]
        shoe_sole_f = [
            (-sgn * 0.036, -0.056), ( sgn * 0.104, -0.056),
            ( sgn * 0.106, -0.074), ( sgn * 0.088, -0.086),
            (-sgn * 0.024, -0.086), (-sgn * 0.038, -0.074),
        ]
        shoe_outer_f = shoe_up_f[:-1] + shoe_sole_f[1:]
        draw_shape(get_drw(ft, "Fills", 1), shoe_up_f, m_teal, fill_id=1)
        draw_shape(get_drw(ft, "Fills", 1), shoe_sole_f, m_sole, fill_id=2)
        draw_shape(get_drw(ft, "Shadow", 1),
                   [(sgn * 0.035, 0.01), (sgn * 0.12, 0.01), (sgn * 0.12, -0.095), (sgn * 0.035, -0.095)], m_shd)
        draw_line(get_drw(ft, "Lines", 1), shoe_outer_f, m_ink, INK_W, cyclic=True)
        draw_line(get_drw(ft, "Lines", 1), [(-sgn * 0.036, -0.056), (sgn * 0.104, -0.056)], m_ink, INK_W)
        draw_line(get_drw(ft, "Lines", 1),
                  smooth_path([(-sgn * 0.020, 0.002), (0.0, -0.010), (sgn * 0.020, 0.002)], 3, False),
                  m_ink, INK_THIN)

        for fnum, qdir, is_far in ((2, 1.0, side == "L"), (3, -1.0, side == "R")):
            dy_ft = (0.060 if is_far else 0.000) - world_pos[ft.name].y
            shoe_up_34 = mirror_pts([
                (-0.038, -0.056), (-0.038, -0.014), (-0.028, 0.006),
                ( 0.032,  0.006), ( 0.076, -0.008), ( 0.114, -0.030),
                ( 0.126, -0.056),
            ], qdir)
            shoe_sole_34 = mirror_pts([
                (-0.038, -0.056), ( 0.126, -0.056),
                ( 0.128, -0.074), ( 0.104, -0.086),
                (-0.024, -0.086), (-0.040, -0.074),
            ], qdir)
            shoe_outer_34 = shoe_up_34[:-1] + shoe_sole_34[1:]
            draw_shape(get_drw(ft, "Fills", fnum), shoe_up_34, m_teal, fill_id=1, y=dy_ft)
            draw_shape(get_drw(ft, "Fills", fnum), shoe_sole_34, m_sole, fill_id=2, y=dy_ft)
            draw_shape(get_drw(ft, "Shadow", fnum),
                       mirror_pts([(-0.055, 0.01), (0.005, 0.01), (0.005, -0.095), (-0.055, -0.095)], qdir), m_shd, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum), shoe_outer_34, m_ink, INK_W, cyclic=True, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum),
                      mirror_pts([(-0.038, -0.056), (0.126, -0.056)], qdir), m_ink, INK_W, y=dy_ft)
            draw_line(get_drw(ft, "Lines", fnum),
                      smooth_path(mirror_pts([(-0.018, 0.002), (0.006, -0.010), (0.026, 0.002)], qdir), 3, False),
                      m_ink, INK_THIN, y=dy_ft)

        parts[f"thigh_{side}"] = th
        parts[f"shin_{side}"] = sh
        parts[f"foot_{side}"] = ft

    # ------------------------------------------------------------------
    # 6. HEAD (Y = -0.040) - TGM Cartoon Mom: Sleek Flip Bob + Purple Eyes + Plump Lips + Bold Nose
    #    Frame 1: Front View | Frame 2: 3/4 Front Hero (media_1797044515136_cc7b738e.jpg match)
    # ------------------------------------------------------------------
    head = new_gp_part(
        "Mom_Head",
        HEAD_PIVOT,
        world_pos,
        layers=(
            "HairBackFills", "HairBackLines",
            "EarFills", "EarLines",
            "HeadFills", "HeadShadow", "HeadLines",
            "HairFills", "HairLines",
            "Eyes", "Pupil", "Brows", "Mouth",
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

    m_ink = add_mat(head, "Mom_Ink", stroke=INK)
    m_skin = add_mat(head, "Mom_Skin", fill=SKIN)
    m_shd = add_mat(head, "Mom_Shadow_Cool", fill=SHADE_COOL)
    m_hair = add_mat(head, "Mom_Hair", fill=HAIR)
    m_ew = add_mat(head, "Mom_EyeW", fill=EYE_W)
    m_iris = add_mat(head, "Mom_Iris", fill=IRIS)
    m_irishi = add_mat(head, "Mom_IrisHi", fill=IRIS_HI)
    m_pup = add_mat(head, "Mom_Pupil", fill=PUPIL)
    m_hl = add_mat(head, "Mom_Highlight", fill="#FFFFFF")
    m_lip = add_mat(head, "Mom_Lip", fill=LIP)
    m_lipd = add_mat(head, "Mom_LipDark", fill=LIP_DARK)
    m_hhi = add_mat(head, "Mom_HairHi", stroke=HAIR_HI)

    hz0 = HEAD_PIVOT[2]  # 1.482

    def draw_mom_head(fnum, qdir=0):
        if qdir == 0:
            # --- FRAME 1: FRONT VIEW (Sleek TGM Shoulder-Length Flip Bob + Purple Eyes) ---
            bob_back = smooth_path([
                (-0.228, 1.78 - hz0), (-0.252, 1.60 - hz0), (-0.295, 1.445 - hz0),
                (-0.235, 1.472 - hz0), (-0.180, 1.455 - hz0), (0.0, 1.460 - hz0),
                (0.180, 1.455 - hz0), (0.235, 1.472 - hz0), (0.295, 1.445 - hz0),
                (0.252, 1.60 - hz0), (0.228, 1.78 - hz0),
            ], 4, True)
            draw_shape(get_drw(head, "HairBackFills", fnum), bob_back, m_hair, fill_id=1)
            draw_line(get_drw(head, "HairBackLines", fnum), bob_back, m_ink, INK_W, cyclic=True)

            # Ears (tucked cleanly under sleek bob)
            for idx, sgn in enumerate((-1.0, 1.0), start=1):
                ep = smooth_path([
                    (sgn * 0.198, 1.76 - hz0), (sgn * 0.246, 1.765 - hz0),
                    (sgn * 0.252, 1.695 - hz0), (sgn * 0.235, 1.620 - hz0), (sgn * 0.195, 1.628 - hz0),
                ], 4, True)
                eout = smooth_path([
                    (sgn * 0.210, 1.762 - hz0), (sgn * 0.246, 1.765 - hz0),
                    (sgn * 0.252, 1.695 - hz0), (sgn * 0.235, 1.620 - hz0), (sgn * 0.195, 1.630 - hz0),
                ], 4, False)
                draw_shape(get_drw(head, "EarFills", fnum), ep, m_skin, fill_id=idx)
                draw_line(get_drw(head, "EarLines", fnum), eout, m_ink, INK_W, cyclic=False)
                draw_line(get_drw(head, "EarLines", fnum),
                          smooth_path([(sgn * 0.218, 1.725 - hz0), (sgn * 0.236, 1.710 - hz0),
                                       (sgn * 0.230, 1.655 - hz0)], 3, False),
                          m_ink, INK_THIN)

            # Face contour (soft feminine cheek curve & gentle tapered jaw)
            hpts = smooth_path([
                (0.0, 2.02 - hz0), (0.145, 1.99 - hz0), (0.205, 1.86 - hz0), (0.205, 1.70 - hz0),
                (0.172, 1.545 - hz0), (0.082, 1.462 - hz0), (0.0, 1.448 - hz0),
                (-0.082, 1.462 - hz0), (-0.172, 1.545 - hz0), (-0.205, 1.70 - hz0),
                (-0.205, 1.86 - hz0), (-0.145, 1.99 - hz0),
            ], 5, True)
            draw_shape(get_drw(head, "HeadFills", fnum), hpts, m_skin, fill_id=1)
            draw_shape(get_drw(head, "HeadShadow", fnum),
                       [(0.125, 2.04 - hz0), (0.26, 2.04 - hz0), (0.26, 1.42 - hz0),
                        (0.02, 1.42 - hz0), (0.140, 1.58 - hz0), (0.155, 1.82 - hz0)], m_shd)
            draw_line(get_drw(head, "HeadLines", fnum), hpts, m_ink, INK_W, cyclic=True)

            # Front sculpted nose (soft curved tip + subtle bridge shading)
            draw_line(get_drw(head, "HeadLines", fnum),
                      smooth_path([(-0.022, 1.658 - hz0), (-0.010, 1.646 - hz0), (0.010, 1.646 - hz0), (0.022, 1.658 - hz0)], 4, False),
                      m_ink, INK_THIN)

            # Sleek jet-black top bob cap
            hc = smooth_path([
                (-0.222, 1.755 - hz0), (-0.246, 1.895 - hz0), (-0.175, 2.035 - hz0),
                (0.0, 2.085 - hz0), (0.175, 2.035 - hz0), (0.246, 1.895 - hz0), (0.222, 1.755 - hz0),
                (0.200, 1.855 - hz0), (0.105, 1.935 - hz0), (0.0, 1.922 - hz0),
                (-0.105, 1.935 - hz0), (-0.200, 1.855 - hz0),
            ], 5, True)
            draw_shape(get_drw(head, "HairFills", fnum), hc, m_hair, fill_id=1)
            draw_line(get_drw(head, "HairLines", fnum), hc, m_ink, INK_W, cyclic=True)
            draw_line(get_drw(head, "HairLines", fnum),
                      smooth_path([(-0.130, 2.01 - hz0), (0.0, 2.04 - hz0), (0.130, 2.01 - hz0)], 4, False),
                      m_hhi, INK_THIN)

            # Symmetric bright purple almond eyes + sharp brows
            for idx, (sgn, ex) in enumerate(((-1.0, -0.082), (1.0, 0.082)), start=1):
                ez = 1.750 - hz0
                eo = oval_xz(ex, ez, 0.056, 0.040, 18, math.pi, 2 * math.pi) + [
                    (ex + 0.054, ez + 0.014), (ex, ez + 0.032), (ex - 0.054, ez + 0.014)
                ]
                draw_shape(get_drw(head, "Eyes", fnum), eo, m_ew, fill_id=idx)
                draw_line(get_drw(head, "Eyes", fnum), eo, m_ink, INK_THIN * 1.15, cyclic=True)
                # Crisp thin upper lid + winged outer lashes (never chunky)
                draw_line(get_drw(head, "Eyes", fnum),
                          smooth_path([(ex - sgn * 0.054, ez + 0.012), (ex, ez + 0.033),
                                       (ex + sgn * 0.056, ez + 0.018), (ex + sgn * 0.078, ez + 0.032)], 3, False),
                          m_ink, INK_W * 1.1)
                draw_line(get_drw(head, "Eyes", fnum),
                          [(ex + sgn * 0.048, ez + 0.024), (ex + sgn * 0.068, ez + 0.040)], m_ink, INK_THIN)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex, ez + 0.002, 0.030, 0.031, 18), m_iris, fill_id=idx * 4 - 3)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex - 0.006, ez - 0.005, 0.018, 0.018, 14), m_irishi, fill_id=idx * 4 - 2)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex, ez + 0.002, 0.016, 0.017, 14), m_pup, fill_id=idx * 4 - 1)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.010, ez + 0.013, 0.009, 0.009, 12), m_hl, fill_id=idx * 4)
                # Clean expressive eyebrows right above socket
                draw_line(get_drw(head, "Brows", fnum),
                          smooth_path([(ex - sgn * 0.052, ez + 0.052), (ex + sgn * 0.006, ez + 0.070),
                                       (ex + sgn * 0.060, ez + 0.056)], 3, False),
                          m_ink, INK_W * 1.1)

            # Full plump pink TGM lips
            mz = 1.548 - hz0
            lip_up = smooth_path([
                (-0.058, mz), (-0.026, mz + 0.020), (0.0, mz + 0.012),
                (0.026, mz + 0.020), (0.058, mz), (0.0, mz - 0.003),
            ], 3, True)
            lip_lo = smooth_path([
                (-0.054, mz), (0.0, mz - 0.003), (0.054, mz),
                (0.034, mz - 0.025), (0.0, mz - 0.029), (-0.034, mz - 0.025),
            ], 3, True)
            draw_shape(get_drw(head, "Mouth", fnum), lip_up, m_lipd, fill_id=1)
            draw_shape(get_drw(head, "Mouth", fnum), lip_lo, m_lip, fill_id=2)
            draw_shape(get_drw(head, "Mouth", fnum), oval_xz(-0.010, mz - 0.015, 0.014, 0.005, 12), m_hl, fill_id=3)
            draw_line(get_drw(head, "Mouth", fnum), lip_up, m_ink, INK_THIN, cyclic=True)
            draw_line(get_drw(head, "Mouth", fnum), lip_lo, m_ink, INK_THIN, cyclic=True)

        else:
            # --- FRAME 2 (3/4 R, qdir=+1) & FRAME 3 (3/4 L, qdir=-1) ---
            # Keep Head strictly in front of ALL limbs (world Y = -0.140 -> local dy = -0.080)
            hy = -0.080
            hair_34 = smooth_path(mirror_pts([
                (-0.075, 2.095 - hz0), (0.045, 2.115 - hz0), (0.128, 2.055 - hz0),
                (0.145, 1.975 - hz0), (0.068, 1.948 - hz0), (-0.015, 1.930 - hz0),
                (-0.068, 1.855 - hz0), (-0.088, 1.720 - hz0), (-0.112, 1.565 - hz0),
                (-0.195, 1.448 - hz0), (-0.180, 1.484 - hz0), (-0.272, 1.440 - hz0),
                (-0.242, 1.565 - hz0), (-0.272, 1.755 - hz0), (-0.238, 1.965 - hz0), (-0.158, 2.065 - hz0),
            ], qdir), 5, True)
            draw_shape(get_drw(head, "HairBackFills", fnum), hair_34, m_hair, fill_id=1, y=hy)
            draw_line(get_drw(head, "HairBackLines", fnum), hair_34, m_ink, INK_W, cyclic=True, y=hy)
            draw_line(get_drw(head, "HairBackLines", fnum),
                      smooth_path(mirror_pts([(-0.155, 2.01 - hz0), (-0.035, 2.065 - hz0), (0.078, 2.04 - hz0)], qdir), 4, False),
                      m_hhi, INK_THIN, y=hy)

            # 2) Crisp 3/4 TGM face silhouette
            h34 = smooth_path(mirror_pts([
                (-0.055, 1.945 - hz0), (0.065, 1.958 - hz0), (0.145, 1.938 - hz0),
                (0.155, 1.860 - hz0), (0.154, 1.788 - hz0), (0.230, 1.712 - hz0),
                (0.240, 1.674 - hz0), (0.196, 1.646 - hz0), (0.178, 1.622 - hz0),
                (0.206, 1.584 - hz0), (0.196, 1.546 - hz0), (0.160, 1.506 - hz0),
                (0.086, 1.460 - hz0), (-0.015, 1.464 - hz0), (-0.095, 1.515 - hz0),
                (-0.112, 1.655 - hz0), (-0.096, 1.835 - hz0),
            ], qdir), 4, True)
            draw_shape(get_drw(head, "HeadFills", fnum), h34, m_skin, fill_id=1, y=hy)
            draw_shape(get_drw(head, "HeadShadow", fnum),
                       mirror_pts([(-0.14, 2.00 - hz0), (-0.035, 2.00 - hz0), (-0.052, 1.70 - hz0),
                                   (0.065, 1.42 - hz0), (-0.14, 1.42 - hz0)], qdir), m_shd, y=hy)
            draw_line(get_drw(head, "HeadLines", fnum), h34, m_ink, INK_W, cyclic=True, y=hy)

            # Subtle inner ear curve peeking on hair edge
            draw_line(get_drw(head, "EarLines", fnum),
                      smooth_path(mirror_pts([(-0.082, 1.725 - hz0), (-0.104, 1.715 - hz0), (-0.098, 1.668 - hz0)], qdir), 3, False),
                      m_ink, INK_THIN, y=hy)

            # Sculpted nostril curl inside face
            draw_line(get_drw(head, "HeadLines", fnum),
                      smooth_path(mirror_pts([(0.162, 1.682 - hz0), (0.188, 1.686 - hz0),
                                              (0.192, 1.664 - hz0), (0.158, 1.660 - hz0)], qdir), 3, False),
                      m_ink, INK_THIN, y=hy)
            draw_line(get_drw(head, "HeadLines", fnum),
                      smooth_path(mirror_pts([(0.178, 1.664 - hz0), (0.196, 1.662 - hz0)], qdir), 2, False),
                      m_ink, INK_THIN, y=hy)

            # Bright violet/purple 3/4 eye near bridge + sharp angled sassy brow + sleek winged lashes
            for idx, (ex0, ez, rx, rz) in enumerate([(0.112, 1.778 - hz0, 0.052, 0.036)], start=1):
                ex = ex0 * qdir
                eo = oval_xz(ex, ez, rx, rz, 18, math.pi, 2 * math.pi) + [
                    (ex + rx, ez + 0.012), (ex, ez + 0.028), (ex - rx, ez + 0.010)
                ]
                draw_shape(get_drw(head, "Eyes", fnum), eo, m_ew, fill_id=idx, y=hy)
                draw_line(get_drw(head, "Eyes", fnum), eo, m_ink, INK_THIN * 1.15, cyclic=True, y=hy)
                draw_line(get_drw(head, "Eyes", fnum),
                          smooth_path(mirror_pts([(ex0 - rx * 1.05, ez + 0.010), (ex0, ez + 0.030),
                                                  (ex0 + rx * 1.02, ez + 0.014), (ex0 - rx * 1.32, ez + 0.026)], qdir), 3, False),
                          m_ink, INK_W, y=hy)
                draw_line(get_drw(head, "Eyes", fnum),
                          mirror_pts([(ex0 - rx * 0.85, ez + 0.024), (ex0 - rx * 1.24, ez + 0.038)], qdir), m_ink, INK_THIN, y=hy)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.012 * qdir, ez + 0.002, 0.026, 0.028, 16), m_iris, fill_id=1, y=hy)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.007 * qdir, ez - 0.004, 0.015, 0.016, 14), m_irishi, fill_id=2, y=hy)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.013 * qdir, ez + 0.002, 0.013, 0.014, 12), m_pup, fill_id=3, y=hy)
                draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.013 * qdir + 0.007, ez + 0.011, 0.008, 0.008, 10), m_hl, fill_id=4, y=hy)
                draw_line(get_drw(head, "Brows", fnum),
                          smooth_path(mirror_pts([(ex0 - 0.052, ez + 0.052), (ex0 + 0.008, ez + 0.044), (ex0 + 0.056, ez + 0.034)], qdir), 3, False),
                          m_ink, INK_W * 1.05, y=hy)

            # Protruding plump coral-pink lips in 3/4 profile
            mx0, mz = 0.172, 1.576 - hz0
            lip_u34 = smooth_path(mirror_pts([
                (mx0 - 0.024, mz + 0.004), (mx0 + 0.012, mz + 0.024),
                (mx0 + 0.044, mz + 0.010), (mx0 + 0.020, mz - 0.002),
            ], qdir), 3, True)
            lip_l34 = smooth_path(mirror_pts([
                (mx0 - 0.020, mz - 0.002), (mx0 + 0.020, mz - 0.002),
                (mx0 + 0.036, mz - 0.018), (mx0 + 0.008, mz - 0.026), (mx0 - 0.016, mz - 0.016),
            ], qdir), 3, True)
            draw_shape(get_drw(head, "Mouth", fnum), lip_u34, m_lipd, fill_id=1, y=hy)
            draw_shape(get_drw(head, "Mouth", fnum), lip_l34, m_lip, fill_id=2, y=hy)
            draw_shape(get_drw(head, "Mouth", fnum), oval_xz((mx0 + 0.012) * qdir, mz - 0.013, 0.012, 0.005, 12), m_hl, fill_id=3, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), lip_u34, m_ink, INK_THIN, cyclic=True, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), lip_l34, m_ink, INK_THIN, cyclic=True, y=hy)

            get_drw(head, "EarFills", fnum)
            get_drw(head, "HairFills", fnum)
            get_drw(head, "HairLines", fnum)

    draw_mom_head(1, qdir=0)
    draw_mom_head(2, qdir=1)
    draw_mom_head(3, qdir=-1)
    parts["head"] = head

    return root, parts


def render_design_and_zoom(root, parts):
    os.makedirs(PARTS_DIR, exist_ok=True)
    sc, cam, cd = configure_2d_stage(ortho_scale=2.35, cam_z=0.98, res=(680, 1020), film_transparent=True)

    run_verdict_qc(list(parts.values()))

    def reset_poses():
        for k in ("sleeve_L", "fa_L", "sleeve_R", "fa_R", "thigh_L", "shin_L", "thigh_R", "shin_R"):
            parts[k].rotation_euler = (0.0, 0.0, 0.0)

    # 1. Front View (frame 1)
    sc.frame_set(1)
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_cutout_front.png")
    bpy.ops.render.render(write_still=True)

    # 2. 3/4 LEFT Look (frame 3: facing left -X, relaxed TGM standing look w/ near arm L resting over skirt)
    sc.frame_set(3)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(4), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(18), 0.0)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(12), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(16), 0.0)
    parts["thigh_R"].rotation_euler  = (0.0, math.radians(5), 0.0)
    parts["shin_R"].rotation_euler   = (0.0, math.radians(-5), 0.0)
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_cutout_34l.png")
    bpy.ops.render.render(write_still=True)
    reset_poses()

    # 3. 3/4 RIGHT Hero Look (frame 2: facing right +X, relaxed TGM standing look w/ near arm R over skirt + staggered shoes)
    sc.frame_set(2)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(-4), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(-18), 0.0)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(-12), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(-16), 0.0)
    parts["thigh_L"].rotation_euler  = (0.0, math.radians(-5), 0.0)
    parts["shin_L"].rotation_euler   = (0.0, math.radians(5), 0.0)
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_cutout_34r.png")
    bpy.ops.render.render(write_still=True)

    reset_poses()
    sc.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print("Saved Mom modular cutout blend:", BLEND_PATH)

    # 4. Bent-Limb Socket Proof (frame 2)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(-106), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(-72), 0.0)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(28), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(92), 0.0)
    parts["thigh_L"].rotation_euler  = (0.0, math.radians(-14), 0.0)
    parts["shin_L"].rotation_euler   = (0.0, math.radians(54), 0.0)
    sc.frame_set(2)
    sc.render.resolution_x = 760
    sc.render.resolution_y = 1020
    cd.ortho_scale = 2.45
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_cutout_bent_proof.png")
    bpy.ops.render.render(write_still=True)

    # 5. 2x Zoom QC Renders (Front Face, 3/4 Left, 3/4 Right, Straight Limbs, Bent Arm)
    reset_poses()
    sc.render.resolution_x = 900
    sc.render.resolution_y = 900
    cd.ortho_scale = 0.96
    cam.location = (0.0, -6.0, 1.70)
    sc.frame_set(1)
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_zoom_face_front.png")
    bpy.ops.render.render(write_still=True)

    cd.ortho_scale = 1.12
    cam.location = (-0.04, -6.0, 1.56)
    sc.frame_set(3)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(4), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(18), 0.0)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(12), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(16), 0.0)
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_zoom_face_34l.png")
    bpy.ops.render.render(write_still=True)
    reset_poses()

    cd.ortho_scale = 1.12
    cam.location = (0.04, -6.0, 1.56)
    sc.frame_set(2)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(-4), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(-18), 0.0)
    parts["sleeve_L"].rotation_euler = (0.0, math.radians(-12), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(-16), 0.0)
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_zoom_face_34.png")
    bpy.ops.render.render(write_still=True)
    reset_poses()

    cd.ortho_scale = 1.05
    cam.location = (0.0, -6.0, 1.05)
    sc.frame_set(1)
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_zoom_straight_limbs.png")
    bpy.ops.render.render(write_still=True)

    parts["sleeve_L"].rotation_euler = (0.0, math.radians(-106), 0.0)
    parts["fa_L"].rotation_euler     = (0.0, math.radians(-72), 0.0)
    parts["sleeve_R"].rotation_euler = (0.0, math.radians(52), 0.0)
    parts["fa_R"].rotation_euler     = (0.0, math.radians(72), 0.0)
    cd.ortho_scale = 1.24
    cam.location = (0.0, -6.0, 1.25)
    sc.frame_set(2)
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_zoom_bent_arm.png")
    bpy.ops.render.render(write_still=True)

    # 6. Exploded 18-Part Kit
    reset_poses()
    sc.frame_set(1)
    bpy.context.view_layer.update()
    for ob in parts.values():
        mw = ob.matrix_world.copy()
        ob.parent = None
        ob.matrix_world = mw

    offsets = {
        "head":     (0.0, 0.0, 0.25),
        "neck":     (0.0, 0.0, 0.12),
        "sleeve_L": (0.14, 0.0, 0.04),
        "sleeve_R": (-0.14, 0.0, 0.04),
        "ua_L":     (0.28, 0.0, -0.02),
        "ua_R":     (-0.28, 0.0, -0.02),
        "fa_L":     (0.42, 0.0, -0.07),
        "fa_R":     (-0.42, 0.0, -0.07),
        "hand_L":   (0.55, 0.0, -0.12),
        "hand_R":   (-0.55, 0.0, -0.12),
        "skirt":    (0.0, 0.0, -0.11),
        "thigh_L":  (0.24, 0.0, -0.22),
        "thigh_R":  (-0.24, 0.0, -0.22),
        "shin_L":   (0.28, 0.0, -0.34),
        "shin_R":   (-0.28, 0.0, -0.34),
        "foot_L":   (0.32, 0.0, -0.45),
        "foot_R":   (-0.32, 0.0, -0.45),
    }
    for k, dxyz in offsets.items():
        ob = parts[k]
        ob.location = (ob.location.x + dxyz[0], ob.location.y + dxyz[1], ob.location.z + dxyz[2])

    cd.ortho_scale = 2.90
    cam.location = (0.0, -6.0, 0.96)
    sc.render.resolution_x = 840
    sc.render.resolution_y = 1050
    sc.render.filepath = os.path.join(PARTS_DIR, "mom_cutout_exploded.png")
    bpy.ops.render.render(write_still=True)


def main():
    reset_clean_scene()
    root, parts = build_modular_mom()
    render_design_and_zoom(root, parts)


if __name__ == "__main__":
    main()
