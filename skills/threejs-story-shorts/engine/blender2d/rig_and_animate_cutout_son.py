"""Step 3: Upgraded Bone-Parented Cutout Rig & 2D Animation for SON ("Bacha").

Architecture (Blender 5.3+ Grease Pencil v3 Cutout Playbook):
- Loads approved 19-part TGM-matched cutout kit `out/son_cutout_design.blend`.
- Clones exact approved shell/hair/fade/ear/nose strokes cleanly from Frames 1/2/3 into
  expression frames (Frames 4..11) and adds crisp TGM talking, shocked "O", and blink states:
  - 4: Front Open Smile/Talk, 5: Front Blink
  - 6: 3/4 R Talk Open (`#412E20` lips + dark mouth + teeth + tongue), 7: 3/4 R Shocked, 8: 3/4 R Blink
  - 9: 3/4 L Talk Open (`7002ea84.jpg` side), 10: 3/4 L Shocked, 11: 3/4 L Blink
- Builds pure Y=0 flat 2D Armature (`Son_Cutout_Rig`, `align_roll((0, 1, 0))`) and connects all
  19 GP objects via `parent_type='BONE'` (`ZERO` armature weights/deformation).
- Upgrades motion quality over basic keyframing:
  - Contact-locked walk stride (`leg_vertical_drop` Z lock + heel-toe foot roll `ft_L/R`)
  - Anticipation -> Snappy Jump/Reaction -> Landing Knee-Absorb -> Overlapping Follow-Through
    on Head, Forearms & Hands (`wrist bounce` + clean outside-silhouette arm gestures)
  - Clean turns strictly passing through Front view (Frame 1) between 3/4 Right & 3/4 Left.
- Exports 192 frames (8.0s @ 24fps) to `out/son_cutout_animation.mp4` + 2x Zoom & Contact QC!
"""

import math
import os
import sys
import bpy
from mathutils import Matrix, Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.append(THIS_DIR)

from cutout_core import add_mat, draw_line, draw_shape, get_drw, oval_xz, run_verdict_qc, smooth_path, srgb

OUT_DIR = os.path.join(THIS_DIR, "out")
INPUT_BLEND = os.path.join(OUT_DIR, "son_cutout_design.blend")
RIGGED_BLEND = os.path.join(OUT_DIR, "son_cutout_rigged.blend")
OUTPUT_MP4 = os.path.join(OUT_DIR, "son_cutout_animation.mp4")


def mirror_pts(pts, qdir):
    return [(x * qdir, z) for (x, z) in pts]


def clone_layers_frame(ob, layer_names, src_f, dst_f):
    """Clone all strokes from `src_f` to `dst_f` across `layer_names` preserving coords & Y."""
    for lname in layer_names:
        lay = ob.data.layers.get(lname)
        if lay is None:
            continue
        src_drw = None
        for f in lay.frames:
            if f.frame_number == src_f:
                src_drw = f.drawing
                break
        if src_drw is None:
            continue
        dst_drw = get_drw(ob, lname, dst_f)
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
                dp.position = sp.position.copy()
                dp.radius = sp.radius
                dp.opacity = sp.opacity
        dst_drw.tag_positions_changed()


def add_son_head_expressions(head):
    """Add Front & 3/4 Right/Left talking/shock/blink expression frames (Frames 4..11)."""
    INK = "#0E0C0B"
    LIP_COL = "#6E4332"
    MOUTH_BG = "#2E100E"
    TONGUE = "#D66664"
    TEETH = "#FAF8F5"
    EYE_W = "#FAF8F4"
    PUPIL = "#050505"

    INK_W = 0.0038
    INK_THIN = 0.0024
    hz0 = 1.095

    m_ink = add_mat(head, "Son_Ink", stroke=INK)
    m_lip = add_mat(head, "Son_Lip", fill=LIP_COL)
    m_mbg = add_mat(head, "Son_MouthBg", fill=MOUTH_BG)
    m_tng = add_mat(head, "Son_Tongue", fill=TONGUE)
    m_tth = add_mat(head, "Son_Teeth", fill=TEETH)
    m_ew = add_mat(head, "Son_EyeW", fill=EYE_W)
    m_pup = add_mat(head, "Son_Pupil", fill=PUPIL)
    m_hl = add_mat(head, "Son_Highlight", fill="#FFFFFF")

    shell_layers = (
        "EarFills", "EarLines",
        "HeadFills", "HeadShadow", "HeadLines",
        "FadeFills", "FadeLines",
        "HairBackFills", "HairBackLines",
    )

    def build_leaf_eye(ex0, ez, rx, top_h, bot_h, qdir=1):
        uc_c = [
            (ex0 - rx, ez), (ex0 - rx * 0.45, ez + top_h * 0.85),
            (ex0, ez + top_h), (ex0 + rx * 0.45, ez + top_h * 0.85), (ex0 + rx, ez),
        ]
        lc_c = [
            (ex0 + rx, ez), (ex0 + rx * 0.45, ez - bot_h * 0.85),
            (ex0, ez - bot_h), (ex0 - rx * 0.45, ez - bot_h * 0.85), (ex0 - rx, ez),
        ]
        uc = smooth_path(mirror_pts(uc_c, qdir), 4, False)
        lc = smooth_path(mirror_pts(lc_c, qdir), 4, False)
        return uc, lc, uc + lc[1:-1]

    # ------------------------------------------------------------------
    # FRAME 4: Front Open Cheeky Talk / Grin
    # ------------------------------------------------------------------
    clone_layers_frame(head, shell_layers + ("Eyes", "Pupil", "EyeLines", "Brows"), 1, 4)
    mz = 1.100 - hz0
    m4_outer = smooth_path([
        (-0.044, mz + 0.004), (0.0, mz + 0.014), (0.044, mz + 0.004),
        (0.036, mz - 0.036), (0.0, mz - 0.044), (-0.036, mz - 0.036),
    ], 3, True)
    m4_bg = smooth_path([
        (-0.036, mz + 0.002), (0.0, mz + 0.005), (0.036, mz + 0.002),
        (0.028, mz - 0.028), (0.0, mz - 0.034), (-0.028, mz - 0.028),
    ], 3, True)
    m4_th = [(-0.030, mz + 0.003), (0.030, mz + 0.003), (0.026, mz - 0.008), (-0.026, mz - 0.008)]
    m4_tg = oval_xz(0.0, mz - 0.022, 0.020, 0.009, 12)
    draw_shape(get_drw(head, "Mouth", 4), m4_outer, m_lip, fill_id=1)
    draw_shape(get_drw(head, "Mouth", 4), m4_bg, m_mbg, fill_id=2)
    draw_shape(get_drw(head, "Mouth", 4), m4_th, m_tth, fill_id=3)
    draw_shape(get_drw(head, "Mouth", 4), m4_tg, m_tng, fill_id=4)
    draw_line(get_drw(head, "Mouth", 4), m4_outer, m_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(head, "Mouth", 4), m4_bg, m_ink, INK_THIN * 0.85, cyclic=True)

    # ------------------------------------------------------------------
    # FRAME 5: Front Natural Blink
    # ------------------------------------------------------------------
    clone_layers_frame(head, shell_layers + ("Mouth",), 1, 5)
    for ex in (-0.064, 0.064):
        ez = 1.242 - hz0
        draw_line(get_drw(head, "EyeLines", 5),
                  smooth_path([(ex - 0.042, ez + 0.002), (ex, ez - 0.012), (ex + 0.042, ez + 0.002)], 3, False),
                  m_ink, INK_W * 1.25)
        draw_line(get_drw(head, "Brows", 5),
                  smooth_path([(ex - 0.036, ez + 0.036), (ex, ez + 0.046), (ex + 0.036, ez + 0.036)], 3, False),
                  m_ink, INK_W * 1.75)
    get_drw(head, "Eyes", 5)
    get_drw(head, "Pupil", 5)

    # ------------------------------------------------------------------
    # FRAMES 6..11: 3/4 RIGHT (src=2, qdir=+1) & 3/4 LEFT (src=3, qdir=-1)
    # ------------------------------------------------------------------
    hy = -0.080

    def add_34_talk(fnum, src_f, qdir):
        clone_layers_frame(head, shell_layers + ("Eyes", "Pupil", "EyeLines", "Brows"), src_f, fnum)
        mx0, mz0 = 0.072, 1.100 - hz0
        outer = smooth_path(mirror_pts([
            (mx0 - 0.042, mz0 + 0.005), (mx0, mz0 + 0.014), (mx0 + 0.042, mz0 + 0.005),
            (mx0 + 0.034, mz0 - 0.036), (mx0, mz0 - 0.042), (mx0 - 0.032, mz0 - 0.034),
        ], qdir), 3, True)
        bg = smooth_path(mirror_pts([
            (mx0 - 0.034, mz0 + 0.003), (mx0 + 0.034, mz0 + 0.003),
            (mx0 + 0.026, mz0 - 0.028), (mx0, mz0 - 0.034), (mx0 - 0.024, mz0 - 0.026),
        ], qdir), 3, True)
        th = mirror_pts([
            (mx0 - 0.028, mz0 + 0.003), (mx0 + 0.028, mz0 + 0.003),
            (mx0 + 0.024, mz0 - 0.008), (mx0 - 0.024, mz0 - 0.008),
        ], qdir)
        tg = oval_xz(mx0 * qdir, mz0 - 0.022, 0.018, 0.009, 12)
        draw_shape(get_drw(head, "Mouth", fnum), outer, m_lip, fill_id=1, y=hy)
        draw_shape(get_drw(head, "Mouth", fnum), bg, m_mbg, fill_id=2, y=hy)
        draw_shape(get_drw(head, "Mouth", fnum), th, m_tth, fill_id=3, y=hy)
        draw_shape(get_drw(head, "Mouth", fnum), tg, m_tng, fill_id=4, y=hy)
        draw_line(get_drw(head, "Mouth", fnum), outer, m_ink, INK_THIN, cyclic=True, y=hy)
        draw_line(get_drw(head, "Mouth", fnum), bg, m_ink, INK_THIN * 0.85, cyclic=True, y=hy)

    def add_34_shock(fnum, src_f, qdir):
        clone_layers_frame(head, shell_layers, src_f, fnum)
        # Wide shocked TGM almond-leaf eyes + smaller alert black pupils + raised funny brows
        for idx, (ex0, ez, rx, top_h, bot_h, pup_dx, pr_x, pr_z) in enumerate([
            (-0.022, 1.244 - hz0, 0.048, 0.042, 0.030, 0.004, 0.017, 0.019),
            ( 0.082, 1.246 - hz0, 0.040, 0.041, 0.029, 0.010, 0.015, 0.018),
        ], start=1):
            uc, lc, eo = build_leaf_eye(ex0, ez, rx, top_h, bot_h, qdir)
            draw_shape(get_drw(head, "Eyes", fnum), eo, m_ew, fill_id=idx, y=hy)
            ex = ex0 * qdir
            px = ex + pup_dx * qdir
            pz = ez + 0.002
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(px, pz, pr_x, pr_z, 16), m_pup, fill_id=idx * 2 - 1, y=hy)
            draw_shape(get_drw(head, "Pupil", fnum),
                       oval_xz(px - 0.005 * qdir, pz + 0.006, 0.0048, 0.0048, 10), m_hl, fill_id=idx * 2, y=hy)
            draw_line(get_drw(head, "EyeLines", fnum), uc, m_ink, INK_W * 1.45, y=hy)
            draw_line(get_drw(head, "EyeLines", fnum), lc, m_ink, INK_THIN, y=hy)
            b34 = (
                [(ex0 - 0.038, ez + 0.056), (ex0, ez + 0.072), (ex0 + 0.036, ez + 0.060)]
                if idx == 1 else
                [(ex0 - 0.028, ez + 0.060), (ex0 + 0.004, ez + 0.074), (ex0 + 0.030, ez + 0.058)]
            )
            draw_line(get_drw(head, "Brows", fnum), smooth_path(mirror_pts(b34, qdir), 3, False), m_ink, INK_W * 1.75, y=hy)

        mx0, mz0 = 0.072, 1.096 - hz0
        o_lip = oval_xz(mx0 * qdir, mz0, 0.028, 0.028, 16)
        o_cav = oval_xz(mx0 * qdir, mz0, 0.020, 0.021, 14)
        o_tng = oval_xz(mx0 * qdir, mz0 - 0.011, 0.012, 0.007, 10)
        draw_shape(get_drw(head, "Mouth", fnum), o_lip, m_lip, fill_id=1, y=hy)
        draw_shape(get_drw(head, "Mouth", fnum), o_cav, m_mbg, fill_id=2, y=hy)
        draw_shape(get_drw(head, "Mouth", fnum), o_tng, m_tng, fill_id=3, y=hy)
        draw_line(get_drw(head, "Mouth", fnum), o_lip, m_ink, INK_THIN, cyclic=True, y=hy)
        draw_line(get_drw(head, "Mouth", fnum), o_cav, m_ink, INK_THIN * 0.85, cyclic=True, y=hy)

    def add_34_blink(fnum, src_f, qdir):
        clone_layers_frame(head, shell_layers + ("Mouth",), src_f, fnum)
        for ex0, ez, rx in ((-0.022, 1.242 - hz0, 0.044), (0.082, 1.244 - hz0, 0.036)):
            draw_line(get_drw(head, "EyeLines", fnum),
                      smooth_path(mirror_pts([(ex0 - rx, ez + 0.002), (ex0, ez - 0.011), (ex0 + rx, ez + 0.002)], qdir), 3, False),
                      m_ink, INK_W * 1.25, y=hy)
            draw_line(get_drw(head, "Brows", fnum),
                      smooth_path(mirror_pts([(ex0 - rx * 0.82, ez + 0.036), (ex0, ez + 0.048), (ex0 + rx * 0.82, ez + 0.038)], qdir), 3, False),
                      m_ink, INK_W * 1.75, y=hy)
        get_drw(head, "Eyes", fnum)
        get_drw(head, "Pupil", fnum)

    add_34_talk(6, 2, 1.0)
    add_34_shock(7, 2, 1.0)
    add_34_blink(8, 2, 1.0)
    add_34_talk(9, 3, -1.0)
    add_34_shock(10, 3, -1.0)
    add_34_blink(11, 3, -1.0)


def setup_time_switch(ob, default_offset=1):
    """Attach FIXED GREASE_PENCIL_TIME offset modifier for crisp view/expression swaps."""
    mod = ob.modifiers.new("SwitchView", 'GREASE_PENCIL_TIME')
    mod.mode = 'FIX'
    mod.offset = default_offset
    return mod


def build_son_cutout_armature():
    """Create Bone-Parented Cutout Rig (`Son_Cutout_Rig`) strictly on Y=0 flat plane."""
    arm_data = bpy.data.armatures.new("Son_Cutout_Rig")
    arm_ob = bpy.data.objects.new("Son_Cutout_Rig", arm_data)
    bpy.context.scene.collection.objects.link(arm_ob)

    # Exact Son pivots from build_son_cutout_design.py projected onto Y = 0.0
    HIP_ROOT = Vector((0.000, 0.0, 0.620))
    NECK_P   = Vector((0.000, 0.0, 1.005))
    HEAD_P   = Vector((0.000, 0.0, 1.095))
    HEAD_TOP = Vector((0.000, 0.0, 1.620))

    SH_L = Vector(( 0.104, 0.0, 0.960))
    SH_R = Vector((-0.104, 0.0, 0.960))
    EL_L = Vector(( 0.144, 0.0, 0.775))
    EL_R = Vector((-0.144, 0.0, 0.775))
    WR_L = Vector(( 0.164, 0.0, 0.590))
    WR_R = Vector((-0.164, 0.0, 0.590))
    HD_L = Vector(( 0.164, 0.0, 0.490))
    HD_R = Vector((-0.164, 0.0, 0.490))

    HP_L = Vector(( 0.066, 0.0, 0.435))
    HP_R = Vector((-0.066, 0.0, 0.435))
    KN_L = Vector(( 0.068, 0.0, 0.255))
    KN_R = Vector((-0.068, 0.0, 0.255))
    AK_L = Vector(( 0.070, 0.0, 0.075))
    AK_R = Vector((-0.070, 0.0, 0.075))
    FT_L = Vector(( 0.140, 0.0, 0.010))
    FT_R = Vector((-0.140, 0.0, 0.010))

    bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None, connect=False):
        b = eb.new(name)
        b.head = head
        b.tail = tail
        if parent is not None:
            b.parent = parent
            b.use_connect = connect
        b.align_roll(Vector((0.0, 1.0, 0.0)))
        return b

    b_hip   = add_bone("hip_root", HIP_ROOT, HIP_ROOT + Vector((0, 0, -0.14)))
    b_torso = add_bone("torso", HIP_ROOT, NECK_P, parent=b_hip)
    b_neck  = add_bone("neck", NECK_P, HEAD_P, parent=b_torso)
    add_bone("head", HEAD_P, HEAD_TOP, parent=b_neck, connect=True)

    for side, sh, el, wr, hd in (("L", SH_L, EL_L, WR_L, HD_L), ("R", SH_R, EL_R, WR_R, HD_R)):
        b_ua = add_bone(f"upper_arm.{side}", sh, el, parent=b_torso)
        b_fa = add_bone(f"forearm.{side}", el, wr, parent=b_ua, connect=True)
        add_bone(f"hand.{side}", wr, hd, parent=b_fa, connect=True)

    for side, hp, kn, ak, ft in (("L", HP_L, KN_L, AK_L, FT_L), ("R", HP_R, KN_R, AK_R, FT_R)):
        b_th = add_bone(f"thigh.{side}", hp, kn, parent=b_hip)
        b_sh = add_bone(f"shin.{side}", kn, ak, parent=b_th, connect=True)
        add_bone(f"foot.{side}", ak, ft, parent=b_sh, connect=True)

    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in arm_ob.pose.bones:
        pb.rotation_mode = 'XYZ'

    part_to_bone = {
        "Son_Torso":          "torso",
        "Son_ShoulderBridge": "torso",
        "Son_Shorts":         "hip_root",
        "Son_Neck":           "neck",
        "Son_Head":           "head",
        "Son_Sleeve_L":       "upper_arm.L",
        "Son_UpperArm_L":     "upper_arm.L",
        "Son_Forearm_L":      "forearm.L",
        "Son_Hand_L":         "hand.L",
        "Son_Sleeve_R":       "upper_arm.R",
        "Son_UpperArm_R":     "upper_arm.R",
        "Son_Forearm_R":      "forearm.R",
        "Son_Hand_R":         "hand.R",
        "Son_Thigh_L":        "thigh.L",
        "Son_Shin_L":         "shin.L",
        "Son_Foot_L":         "foot.L",
        "Son_Thigh_R":        "thigh.R",
        "Son_Shin_R":         "shin.R",
        "Son_Foot_R":         "foot.R",
    }

    bpy.context.view_layer.update()
    world_positions = {n: bpy.data.objects[n].matrix_world.translation.copy() for n in part_to_bone}

    for ob_name, bname in part_to_bone.items():
        ob = bpy.data.objects[ob_name]
        wpos = world_positions[ob_name]
        ob.parent = arm_ob
        ob.parent_type = 'BONE'
        ob.parent_bone = bname
        ob.location = (0.0, 0.0, 0.0)
        ob.rotation_euler = (0.0, 0.0, 0.0)
        ob.scale = (1.0, 1.0, 1.0)
        pb = arm_ob.pose.bones[bname]
        tail_mat_rest = arm_ob.matrix_world @ pb.bone.matrix_local @ Matrix.Translation((0.0, pb.bone.length, 0.0))
        ob.matrix_parent_inverse = tail_mat_rest.inverted() @ Matrix.Translation(wpos)

    old_root = bpy.data.objects.get("Son_Cutout_Root")
    if old_root:
        bpy.data.objects.remove(old_root, do_unlink=True)

    return arm_ob


def animate_son_performance(arm_ob):
    """Keyframe 192-frame (8.0s @ 24fps) upgraded Son animation with anticipation, overshoot & zero foot slide."""
    sc = bpy.context.scene
    sc.frame_start = 1
    sc.frame_end = 192
    sc.render.fps = 24

    body_view_parts = [
        "Son_Torso", "Son_ShoulderBridge", "Son_Shorts", "Son_Neck",
        "Son_Sleeve_L", "Son_UpperArm_L", "Son_Forearm_L", "Son_Hand_L",
        "Son_Sleeve_R", "Son_UpperArm_R", "Son_Forearm_R", "Son_Hand_R",
        "Son_Thigh_L", "Son_Shin_L", "Son_Foot_L",
        "Son_Thigh_R", "Son_Shin_R", "Son_Foot_R",
    ]
    switches = {n: setup_time_switch(bpy.data.objects[n], 1) for n in body_view_parts}
    head_sw = setup_time_switch(bpy.data.objects["Son_Head"], 1)

    def key_view(frame, view_id, head_id):
        for sw in switches.values():
            sw.offset = view_id
            sw.keyframe_insert("offset", frame=frame)
        head_sw.offset = head_id
        head_sw.keyframe_insert("offset", frame=frame)

    # Exact Son leg segment lengths for floor-pinned foot contact (zero floating / floor sinking!)
    L_TH = math.hypot(0.068 - 0.066, 0.435 - 0.255)  # 0.180m
    L_SH = math.hypot(0.070 - 0.068, 0.255 - 0.075)  # 0.180m

    def leg_vertical_drop(th_deg, sh_deg):
        a1 = math.radians(th_deg)
        a2 = math.radians(th_deg + sh_deg)
        return L_TH * math.cos(a1) + L_SH * math.cos(a2)

    def key_pose(frame, x=0.0, jump_z=0.0, hip_d=0.0, torso_d=0.0, head_d=0.0,
                 ua_L=0.0, fa_L=0.0, hd_L=0.0,
                 ua_R=0.0, fa_R=0.0, hd_R=0.0,
                 th_L=0.0, sh_L=0.0, ft_L=None,
                 th_R=0.0, sh_R=0.0, ft_R=None):
        pb = arm_ob.pose.bones
        y0 = L_TH + L_SH
        lowest_reach = max(leg_vertical_drop(th_L, sh_L), leg_vertical_drop(th_R, sh_R))
        drop = max(0.0, y0 - lowest_reach) if jump_z <= 0.0 else 0.0

        arm_ob.location = (x, 0.0, jump_z - drop)
        arm_ob.keyframe_insert("location", frame=frame)

        rots = {
            "hip_root":    hip_d,
            "torso":       torso_d,
            "neck":        -torso_d * 0.40,
            "head":        head_d,
            "upper_arm.L": ua_L,
            "forearm.L":   fa_L,
            "hand.L":      hd_L,
            "upper_arm.R": ua_R,
            "forearm.R":   fa_R,
            "hand.R":      hd_R,
            "thigh.L":     th_L,
            "shin.L":      sh_L,
            "foot.L":      ft_L if ft_L is not None else -(th_L + sh_L),
            "thigh.R":     th_R,
            "shin.R":      sh_R,
            "foot.R":      ft_R if ft_R is not None else -(th_R + sh_R),
        }
        for bname, deg in rots.items():
            p = pb[bname]
            p.rotation_euler = (0.0, 0.0, math.radians(deg))
            p.keyframe_insert("rotation_euler", frame=frame)

    # ------------------------------------------------------------------
    # BEAT 1 (Fr 1..44): FRONT VIEW — Bouncy Idle, Blink & Double "Kya?!" Shrug Talk!
    # ------------------------------------------------------------------
    key_view(1,  1, 1)
    key_view(10, 1, 5)   # Crisp quick blink
    key_view(13, 1, 4)   # Cheeky Open Talk Smile!
    key_view(28, 1, 1)
    key_view(33, 1, 4)
    key_view(40, 1, 1)

    key_pose(1,  x=0.0,  hip_d=0, torso_d=0,  head_d=0)
    # Anticipation dip before expressive shrug (`arms pulled slightly back/out clear of torso`)
    key_pose(7,  x=0.0,  hip_d=1, torso_d=3,  head_d=-4, ua_L=-12, fa_L=-36, hd_L=-10, ua_R=12,  fa_R=36,  hd_R=10,  th_L=-10, sh_L=20, th_R=10, sh_R=-20)
    # Punchy open shrug ("arms flared CLEAR of torso, wrists angled UP in open 'Kya?!' gesture!")
    key_pose(15, x=0.0,  hip_d=-2,torso_d=-5, head_d=6,  ua_L=-58, fa_L=-32, hd_L=-18, ua_R=58,  fa_R=32,  hd_R=18,  th_L=-6,  sh_L=12, th_R=6,  sh_R=-12)
    # Overlapping follow-through head bob & wrist bounce settle
    key_pose(23, x=0.0,  hip_d=-1,torso_d=-2, head_d=3,  ua_L=-52, fa_L=-38, hd_L=-10, ua_R=52,  fa_R=38,  hd_R=10,  th_L=-8,  sh_L=16, th_R=8,  sh_R=-16)
    key_pose(32, x=-0.04,hip_d=1, torso_d=2,  head_d=-2, ua_L=-74, fa_L=-22, hd_L=-14, ua_R=24,  fa_R=-52, hd_R=-14, th_L=-4,  sh_L=8,  th_R=4,  sh_R=-8)
    key_pose(42, x=-0.16,hip_d=0, torso_d=2,  head_d=0,  ua_L=-14, fa_L=-18, hd_L=0,   ua_R=12,  fa_R=-18, hd_R=0,   th_L=-8,  sh_L=16, th_R=8,  sh_R=-16)

    # ------------------------------------------------------------------
    # BEAT 2 (Fr 45..102): 3/4 RIGHT — Swagger Walk (Zero Foot Slide), Chatter & Shock Jump!
    # ------------------------------------------------------------------
    key_view(45, 2, 2)
    for vf, hf in ((49, 6), (54, 2), (59, 6), (64, 2), (69, 8), (72, 6), (78, 2)):
        key_view(vf, 2, hf)
    key_view(83, 2, 7)   # Wide shocked "O" on anticipation-pop jump!
    key_view(96, 2, 6)
    key_view(101, 2, 2)

    # Walk Left->Right (-0.28 -> +0.20) with heel-strike & toe-off ankle roll!
    key_pose(46, x=-0.28, hip_d=1,  torso_d=4,  head_d=-3, ua_L=-22, fa_L=-18, ua_R=14,  fa_R=-16, th_L=-20, sh_L=10, ft_L=10,  th_R=16,  sh_R=16, ft_R=-10)
    key_pose(54, x=-0.12, hip_d=-1, torso_d=1,  head_d=3,  ua_L=12,  fa_L=-14, ua_R=-18, fa_R=-24, th_L=16,  sh_L=16, ft_L=-10, th_R=-20, sh_R=10, ft_R=10)
    key_pose(62, x=0.06,  hip_d=1,  torso_d=4,  head_d=-3, ua_L=-26, fa_L=-18, ua_R=16,  fa_R=-18, th_L=-20, sh_L=10, ft_L=10,  th_R=16,  sh_R=16, ft_R=-10)
    key_pose(72, x=0.20,  hip_d=0,  torso_d=5,  head_d=-4, ua_L=-76, fa_L=-24, hd_L=-12, ua_R=8,   fa_R=-24, hd_R=-6,  th_L=-6,  sh_L=12, th_R=-4, sh_R=8)
    # Anticipation crouch (Fr 78) facing RIGHT: BOTH knees bend forward (+X) cleanly!
    key_pose(78, x=0.20,  hip_d=2,  torso_d=8,  head_d=-5, ua_L=-18, fa_L=-48, hd_L=10,  ua_R=18,  fa_R=48,  hd_R=-10, th_L=-26, sh_L=52, th_R=-20, sh_R=44)
    # Mid-air Shocked Recoil Jump facing RIGHT (`jump_z = +0.10m`, cohesive tucked running-leap legs + zero armpit gap!)
    key_pose(84, x=0.14,  jump_z=0.10, hip_d=-3, torso_d=-8, head_d=10,
             ua_L=-112, fa_L=-22, hd_L=-12, ua_R=64, fa_R=58, hd_R=14,
             th_L=-30, sh_L=70, ft_L=-25, th_R=-18, sh_R=58, ft_R=-25)
    # Soft Knee-Absorb Landing (Fr 91) -> Settle (Fr 98) facing RIGHT
    key_pose(91, x=0.12,  hip_d=2,  torso_d=3,  head_d=-4, ua_L=-88, fa_L=-34, hd_L=-8,  ua_R=42, fa_R=-70, hd_R=10, th_L=-22, sh_L=44, th_R=-16, sh_R=34)
    key_pose(98, x=0.12,  hip_d=0,  torso_d=-2, head_d=4,  ua_L=-76, fa_L=-30, hd_L=-4,  ua_R=32, fa_R=-64, hd_R=6,  th_L=-8,  sh_L=16, th_R=-4,  sh_R=8)

    # ------------------------------------------------------------------
    # TURN THROUGH FRONT (Fr 103..107) -> BEAT 3 (Fr 108..166): 3/4 LEFT (`7002ea84.jpg` Look!)
    # ------------------------------------------------------------------
    key_view(103, 1, 1)
    key_pose(105, x=0.12, hip_d=0, torso_d=0, head_d=0, ua_L=-10, fa_L=-14, ua_R=10, fa_R=14, th_L=-4, sh_L=8, th_R=4, sh_R=-8)

    key_view(108, 3, 3)
    for vf, hf in ((112, 9), (117, 3), (122, 9), (127, 3), (132, 11), (135, 9), (141, 10), (153, 9), (160, 3)):
        key_view(vf, 3, hf)

    # Swagger Walk Center-Left (+0.12 -> -0.10) + Confident Point + Cheeky Hand-on-Hip!
    key_pose(111, x=0.08,  hip_d=-1, torso_d=-4, head_d=3,  ua_R=24,  fa_R=18,  ua_L=-14, fa_L=16,  th_R=20,  sh_R=-10, ft_R=-10, th_L=-16, sh_L=-16, ft_L=10)
    key_pose(120, x=-0.03, hip_d=1,  torso_d=-1, head_d=-3, ua_R=-12, fa_R=14,  ua_L=18,  fa_L=24,  th_R=-16, sh_R=-16, ft_R=10,  th_L=20,  sh_L=-10, ft_L=-10)
    key_pose(129, x=-0.10, hip_d=0,  torso_d=-5, head_d=5,  ua_R=82,  fa_R=22,  hd_R=12,  ua_L=8,   fa_L=26,  hd_L=-6,  th_R=8,   sh_R=-16, th_L=4,   sh_L=-8)
    # Confident Sassy Point Left + Near Hand cleanly planted on Hip (`both knees bend naturally forward-LEFT`)
    key_pose(142, x=-0.08, hip_d=-2, torso_d=-7, head_d=8,  ua_R=96,  fa_R=12,  hd_R=10,  ua_L=-26, fa_L=82,  hd_L=-12, th_R=14,  sh_R=-28, th_L=8,   sh_L=-18)
    # Overlapping Head-Bob & Point Emphasize (Fr 154)
    key_pose(154, x=-0.07, hip_d=-1, torso_d=-4, head_d=3,  ua_R=78,  fa_R=26,  hd_R=-4,  ua_L=-22, fa_L=78,  hd_L=-8,  th_R=8,   sh_R=-16, th_L=4,   sh_L=-8)
    key_pose(164, x=-0.04, hip_d=0,  torso_d=-1, head_d=0,  ua_R=24,  fa_R=18,  hd_R=0,   ua_L=-14, fa_L=18,  hd_L=0,   th_R=4,   sh_R=-8,  th_L=2,   sh_L=-4)

    # ------------------------------------------------------------------
    # BEAT 4 (Fr 167..192): Smooth Return to FRONT HERO COOL FINISH
    # ------------------------------------------------------------------
    key_view(167, 1, 4)   # Back to Front Happy Cheeky Smile
    key_view(174, 1, 5)   # Quick natural blink (Fr 174..176)
    key_view(177, 1, 1)   # TGM Hero Cool Neutral open-eye finish (Fr 177..192!)

    key_pose(170, x=0.0, hip_d=0, torso_d=-2, head_d=3, ua_L=-18, fa_L=-24, hd_L=10, ua_R=18, fa_R=24, hd_R=-10, th_L=-4, sh_L=8, th_R=4, sh_R=-8)
    key_pose(180, x=0.0, hip_d=0, torso_d=0,  head_d=0, ua_L=0,   fa_L=0,   hd_L=0,  ua_R=0,  fa_R=0,  hd_R=0,   th_L=0,  sh_L=0, th_R=0, sh_R=0)
    key_pose(192, x=0.0, hip_d=0, torso_d=0,  head_d=0, ua_L=0,   fa_L=0,   hd_L=0,  ua_R=0,  fa_R=0,  hd_R=0,   th_L=0,  sh_L=0, th_R=0, sh_R=0)

    # Ensure CONSTANT interpolation ONLY on Grease Pencil Time Offset modifiers
    for n in body_view_parts + ["Son_Head"]:
        ob = bpy.data.objects[n]
        ad = ob.animation_data
        if ad and ad.action:
            for layer in ad.action.layers:
                for strip in layer.strips:
                    for cbag in strip.channelbags:
                        for fc in cbag.fcurves:
                            for kp in fc.keyframe_points:
                                kp.interpolation = 'CONSTANT'


def render_son_mp4():
    """Render clean unlit 1280x960 MP4 showcase via Blender EEVEE."""
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.film_transparent = False

    world = bpy.data.worlds.new("StudioBg")
    sc.world = world
    if world.node_tree and "Background" in world.node_tree.nodes:
        world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F3F5F9")
    else:
        world.color = srgb("#F3F5F9")[:3]

    cam = sc.camera
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.ortho_scale = 2.10
    cam.location = (0.0, -6.0, 0.80)
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 960
    sc.render.resolution_percentage = 100

    sc.render.image_settings.media_type = 'VIDEO'
    sc.render.ffmpeg.format = 'MPEG4'
    sc.render.ffmpeg.codec = 'H264'
    sc.render.ffmpeg.constant_rate_factor = 'HIGH'
    sc.render.filepath = OUTPUT_MP4

    bpy.ops.wm.save_as_mainfile(filepath=RIGGED_BLEND)
    print("Saved rigged cutout blend:", RIGGED_BLEND)
    bpy.ops.render.render(animation=True)
    print("Rendered Son cutout animation:", OUTPUT_MP4)


def main():
    bpy.ops.wm.open_mainfile(filepath=INPUT_BLEND)
    add_son_head_expressions(bpy.data.objects["Son_Head"])
    run_verdict_qc([ob for ob in bpy.data.objects if ob.type == 'GREASEPENCIL'])
    arm_ob = build_son_cutout_armature()
    animate_son_performance(arm_ob)
    render_son_mp4()


if __name__ == "__main__":
    main()
