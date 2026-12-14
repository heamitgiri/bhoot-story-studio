"""Step 3: Bone-Parented Cutout Rig & 2D Animation for Mom (TGM Cartoon Style).

Architecture (Blender 5.3+ Grease Pencil v3 Cutout Playbook):
- Loads approved 18-part cutout kit `out/mom_cutout_design.blend`.
- Adds TGM talking mouth & expression frames to `Mom_Head` (Frames 4..11):
  4: Front Talk/Smile, 5: Front Blink,
  6: 3/4 R Talk Open (coral lips + teeth + tongue), 7: 3/4 R Shocked ("O"), 8: 3/4 R Blink,
  9: 3/4 L Talk Open, 10: 3/4 L Angry/Shocked, 11: 3/4 L Blink.
- Builds pure Y=0 flat 2D Armature (`Mom_Cutout_Rig`) with `align_roll((0, 1, 0))` and connects
  all 18 GP objects via `parent_type='BONE'` (ZERO vertex weights or mesh deformation).
- Syncs ALL 17 body parts across Front (1), 3/4 Right (2), and 3/4 Left (3) via
  `GREASE_PENCIL_TIME` (`mode='FIX'`, `CONSTANT` keys), turning cleanly through Front view!
- Animates 192 frames (8.0s @ 24fps): Front Happy Wave -> Walk & Rapid Lip-Sync Argument (3/4 R)
  -> Surprised Double-Arm Reaction -> Turn through Front -> Walk & Sassy Point (3/4 L) -> Hero Finish.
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
INPUT_BLEND = os.path.join(OUT_DIR, "mom_cutout_design.blend")
RIGGED_BLEND = os.path.join(OUT_DIR, "mom_cutout_rigged.blend")
OUTPUT_MP4 = os.path.join(OUT_DIR, "mom_cutout_animation.mp4")


def mirror_pts(pts, qdir):
    return [(x * qdir, z) for (x, z) in pts]


def add_mom_head_expressions(head):
    """Add Front & 3/4 Right/Left talking/blink/expression frames (Frames 4..11) to Mom_Head."""
    INK = "#120E0D"
    SKIN = "#AE7D54"
    SHADE_COOL = "#7B6372"
    HAIR = "#0D0C0E"
    HAIR_HI = "#2C2930"
    LIP = "#E58B8E"
    LIP_DARK = "#C46368"
    EYE_W = "#FAF7F4"
    IRIS = "#7E229E"
    IRIS_HI = "#B24CD8"
    PUPIL = "#110B14"
    MOUTH_BG = "#4D161A"
    TONGUE = "#DE6E72"
    TEETH = "#FAF8F6"

    INK_W = 0.0042
    INK_THIN = 0.0028
    hz0 = 1.482

    m_ink = add_mat(head, "Mom_Ink", stroke=INK)
    m_skin = add_mat(head, "Mom_Skin", fill=SKIN)
    m_shd = add_mat(head, "Mom_Shadow_Cool", fill=SHADE_COOL)
    m_hair = add_mat(head, "Mom_Hair", fill=HAIR)
    m_hhi = add_mat(head, "Mom_HairHi", stroke=HAIR_HI)
    m_ew = add_mat(head, "Mom_EyeW", fill=EYE_W)
    m_iris = add_mat(head, "Mom_Iris", fill=IRIS)
    m_irishi = add_mat(head, "Mom_IrisHi", fill=IRIS_HI)
    m_pup = add_mat(head, "Mom_Pupil", fill=PUPIL)
    m_hl = add_mat(head, "Mom_Highlight", fill="#FFFFFF")
    m_lip = add_mat(head, "Mom_Lip", fill=LIP)
    m_lipd = add_mat(head, "Mom_LipDark", fill=LIP_DARK)
    m_mbg = add_mat(head, "Mom_MouthBg", fill=MOUTH_BG)
    m_tng = add_mat(head, "Mom_Tongue", fill=TONGUE)
    m_tth = add_mat(head, "Mom_Teeth", fill=TEETH)

    def draw_front_shell(fnum):
        bob_back = smooth_path([
            (-0.228, 1.78 - hz0), (-0.252, 1.60 - hz0), (-0.295, 1.445 - hz0),
            (-0.235, 1.472 - hz0), (-0.180, 1.455 - hz0), (0.0, 1.460 - hz0),
            (0.180, 1.455 - hz0), (0.235, 1.472 - hz0), (0.295, 1.445 - hz0),
            (0.252, 1.60 - hz0), (0.228, 1.78 - hz0),
        ], 4, True)
        draw_shape(get_drw(head, "HairBackFills", fnum), bob_back, m_hair, fill_id=1)
        draw_line(get_drw(head, "HairBackLines", fnum), bob_back, m_ink, INK_W, cyclic=True)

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
                                   (sgn * 0.230, 1.655 - hz0)], 3, False), m_ink, INK_THIN)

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
        draw_line(get_drw(head, "HeadLines", fnum),
                  smooth_path([(-0.022, 1.658 - hz0), (-0.010, 1.646 - hz0), (0.010, 1.646 - hz0), (0.022, 1.658 - hz0)], 4, False),
                  m_ink, INK_THIN)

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

    def draw_front_eyes_open(fnum, brow_lift=0.0):
        for idx, (sgn, ex) in enumerate(((-1.0, -0.082), (1.0, 0.082)), start=1):
            ez = 1.750 - hz0
            eo = oval_xz(ex, ez, 0.056, 0.042, 18, math.pi, 2 * math.pi) + [
                (ex + 0.054, ez + 0.016), (ex, ez + 0.034), (ex - 0.054, ez + 0.016)
            ]
            draw_shape(get_drw(head, "Eyes", fnum), eo, m_ew, fill_id=idx)
            draw_line(get_drw(head, "Eyes", fnum), eo, m_ink, INK_THIN * 1.15, cyclic=True)
            draw_line(get_drw(head, "Eyes", fnum),
                      smooth_path([(ex - sgn * 0.054, ez + 0.014), (ex, ez + 0.035),
                                   (ex + sgn * 0.056, ez + 0.020), (ex + sgn * 0.078, ez + 0.034)], 3, False),
                      m_ink, INK_W * 1.1)
            draw_line(get_drw(head, "Eyes", fnum),
                      [(ex + sgn * 0.048, ez + 0.026), (ex + sgn * 0.068, ez + 0.042)], m_ink, INK_THIN)
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex, ez + 0.002, 0.030, 0.031, 18), m_iris, fill_id=idx * 4 - 3)
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex - 0.006, ez - 0.005, 0.018, 0.018, 14), m_irishi, fill_id=idx * 4 - 2)
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex, ez + 0.002, 0.016, 0.017, 14), m_pup, fill_id=idx * 4 - 1)
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.010, ez + 0.013, 0.009, 0.009, 12), m_hl, fill_id=idx * 4)
            draw_line(get_drw(head, "Brows", fnum),
                      smooth_path([(ex - sgn * 0.052, ez + 0.052 + brow_lift), (ex + sgn * 0.006, ez + 0.072 + brow_lift),
                                   (ex + sgn * 0.060, ez + 0.056 + brow_lift)], 3, False),
                      m_ink, INK_W * 1.1)

    # Frame 4: Front Happy Open Smile / Talk
    draw_front_shell(4)
    draw_front_eyes_open(4, brow_lift=0.012)
    mz = 1.548 - hz0
    m4_bg = smooth_path([(-0.055, mz + 0.004), (0.0, mz + 0.006), (0.055, mz + 0.004),
                         (0.036, mz - 0.042), (0.0, mz - 0.048), (-0.036, mz - 0.042)], 3, True)
    m4_th = smooth_path([(-0.044, mz + 0.003), (0.044, mz + 0.003), (0.040, mz - 0.012), (-0.040, mz - 0.012)], 2, True)
    m4_tg = oval_xz(0.0, mz - 0.032, 0.025, 0.012, 12)
    m4_up = smooth_path([(-0.062, mz), (-0.024, mz + 0.020), (0.0, mz + 0.012), (0.024, mz + 0.020), (0.062, mz), (0.0, mz + 0.002)], 3, True)
    m4_lo = smooth_path([(-0.050, mz - 0.040), (0.0, mz - 0.046), (0.050, mz - 0.040), (0.032, mz - 0.062), (0.0, mz - 0.066), (-0.032, mz - 0.062)], 3, True)
    draw_shape(get_drw(head, "Mouth", 4), m4_bg, m_mbg, fill_id=1)
    draw_shape(get_drw(head, "Mouth", 4), m4_th, m_tth, fill_id=2)
    draw_shape(get_drw(head, "Mouth", 4), m4_tg, m_tng, fill_id=3)
    draw_shape(get_drw(head, "Mouth", 4), m4_up, m_lipd, fill_id=4)
    draw_shape(get_drw(head, "Mouth", 4), m4_lo, m_lip, fill_id=5)
    draw_line(get_drw(head, "Mouth", 4), m4_bg, m_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(head, "Mouth", 4), m4_up, m_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(head, "Mouth", 4), m4_lo, m_ink, INK_THIN, cyclic=True)

    # Frame 5: Front Natural Blink
    draw_front_shell(5)
    for sgn, ex in ((-1.0, -0.082), (1.0, 0.082)):
        ez = 1.750 - hz0
        draw_line(get_drw(head, "Eyes", 5),
                  smooth_path([(ex - 0.054, ez - 0.002), (ex, ez - 0.018), (ex + 0.054, ez - 0.002)], 3, False),
                  m_ink, INK_W * 1.15)
        draw_line(get_drw(head, "Brows", 5),
                  smooth_path([(ex - sgn * 0.052, ez + 0.044), (ex + sgn * 0.006, ez + 0.062), (ex + sgn * 0.060, ez + 0.048)], 3, False),
                  m_ink, INK_W * 1.1)
    lip_u5 = smooth_path([(-0.058, mz), (-0.026, mz + 0.020), (0.0, mz + 0.012), (0.026, mz + 0.020), (0.058, mz), (0.0, mz - 0.003)], 3, True)
    lip_l5 = smooth_path([(-0.054, mz), (0.0, mz - 0.003), (0.054, mz), (0.034, mz - 0.025), (0.0, mz - 0.029), (-0.034, mz - 0.025)], 3, True)
    draw_shape(get_drw(head, "Mouth", 5), lip_u5, m_lipd, fill_id=1)
    draw_shape(get_drw(head, "Mouth", 5), lip_l5, m_lip, fill_id=2)
    draw_line(get_drw(head, "Mouth", 5), lip_u5, m_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(head, "Mouth", 5), lip_l5, m_ink, INK_THIN, cyclic=True)
    get_drw(head, "Pupil", 5)

    def draw_34_expr(fnum, qdir, mode):
        """mode in ('talk', 'shock', 'blink') for 3/4 R (qdir=+1) or 3/4 L (qdir=-1)."""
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

        jaw_drop = -0.016 if mode in ("talk", "shock") else 0.0
        h34 = smooth_path(mirror_pts([
            (-0.055, 1.945 - hz0), (0.065, 1.958 - hz0), (0.145, 1.938 - hz0),
            (0.155, 1.860 - hz0), (0.154, 1.788 - hz0), (0.230, 1.712 - hz0),
            (0.240, 1.674 - hz0), (0.196, 1.646 - hz0), (0.178, 1.622 - hz0),
            (0.200, 1.592 - hz0), (0.188, 1.522 - hz0 + jaw_drop), (0.158, 1.494 - hz0 + jaw_drop),
            (0.086, 1.454 - hz0 + jaw_drop), (-0.015, 1.464 - hz0), (-0.095, 1.515 - hz0),
            (-0.112, 1.655 - hz0), (-0.096, 1.835 - hz0),
        ], qdir), 4, True)
        draw_shape(get_drw(head, "HeadFills", fnum), h34, m_skin, fill_id=1, y=hy)
        draw_shape(get_drw(head, "HeadShadow", fnum),
                   mirror_pts([(-0.14, 2.00 - hz0), (-0.035, 2.00 - hz0), (-0.052, 1.70 - hz0),
                               (0.065, 1.40 - hz0), (-0.14, 1.40 - hz0)], qdir), m_shd, y=hy)
        draw_line(get_drw(head, "HeadLines", fnum), h34, m_ink, INK_W, cyclic=True, y=hy)
        draw_line(get_drw(head, "EarLines", fnum),
                  smooth_path(mirror_pts([(-0.082, 1.725 - hz0), (-0.104, 1.715 - hz0), (-0.098, 1.668 - hz0)], qdir), 3, False),
                  m_ink, INK_THIN, y=hy)
        draw_line(get_drw(head, "HeadLines", fnum),
                  smooth_path(mirror_pts([(0.162, 1.682 - hz0), (0.188, 1.686 - hz0),
                                          (0.192, 1.664 - hz0), (0.158, 1.660 - hz0)], qdir), 3, False),
                  m_ink, INK_THIN, y=hy)

        ex0, ez, rx = 0.112, 1.778 - hz0, 0.052
        ex = ex0 * qdir
        if mode == "blink":
            draw_line(get_drw(head, "Eyes", fnum),
                      smooth_path(mirror_pts([(ex0 - rx, ez), (ex0, ez - 0.016), (ex0 + rx, ez)], qdir), 3, False),
                      m_ink, INK_W * 1.15, y=hy)
            draw_line(get_drw(head, "Brows", fnum),
                      smooth_path(mirror_pts([(ex0 - 0.052, ez + 0.044), (ex0 + 0.008, ez + 0.038), (ex0 + 0.056, ez + 0.028)], qdir), 3, False),
                      m_ink, INK_W * 1.05, y=hy)
            get_drw(head, "Pupil", fnum)
        else:
            rz = 0.048 if mode == "shock" else 0.038
            eo = oval_xz(ex, ez, rx, rz, 18, math.pi, 2 * math.pi) + [
                (ex + rx, ez + 0.014), (ex, ez + (0.040 if mode == "shock" else 0.030)), (ex - rx, ez + 0.012)
            ]
            draw_shape(get_drw(head, "Eyes", fnum), eo, m_ew, fill_id=1, y=hy)
            draw_line(get_drw(head, "Eyes", fnum), eo, m_ink, INK_THIN * 1.15, cyclic=True, y=hy)
            draw_line(get_drw(head, "Eyes", fnum),
                      smooth_path(mirror_pts([(ex0 - rx * 1.05, ez + 0.012), (ex0, ez + (0.042 if mode == "shock" else 0.032)),
                                              (ex0 + rx * 1.02, ez + 0.016), (ex0 - rx * 1.32, ez + 0.028)], qdir), 3, False),
                      m_ink, INK_W, y=hy)
            pr = 0.021 if mode == "shock" else 0.026
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.012 * qdir, ez + 0.002, pr, pr * 1.06, 16), m_iris, fill_id=1, y=hy)
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.007 * qdir, ez - 0.004, pr * 0.58, pr * 0.62, 14), m_irishi, fill_id=2, y=hy)
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.013 * qdir, ez + 0.002, pr * 0.50, pr * 0.54, 12), m_pup, fill_id=3, y=hy)
            draw_shape(get_drw(head, "Pupil", fnum), oval_xz(ex + 0.013 * qdir + 0.006, ez + 0.011, 0.007, 0.007, 10), m_hl, fill_id=4, y=hy)
            b_pts = (
                [(ex0 - 0.052, ez + 0.068), (ex0 + 0.008, ez + 0.080), (ex0 + 0.056, ez + 0.066)]
                if mode == "shock" else
                [(ex0 - 0.052, ez + 0.054), (ex0 + 0.008, ez + 0.040), (ex0 + 0.056, ez + 0.028)]
            )
            draw_line(get_drw(head, "Brows", fnum), smooth_path(mirror_pts(b_pts, qdir), 3, False), m_ink, INK_W * 1.05, y=hy)

        mx0, mz0 = 0.172, 1.576 - hz0
        if mode == "blink":
            lu = smooth_path(mirror_pts([(mx0 - 0.024, mz0 + 0.004), (mx0 + 0.012, mz0 + 0.024),
                                         (mx0 + 0.044, mz0 + 0.010), (mx0 + 0.020, mz0 - 0.002)], qdir), 3, True)
            ll = smooth_path(mirror_pts([(mx0 - 0.020, mz0 - 0.002), (mx0 + 0.020, mz0 - 0.002),
                                         (mx0 + 0.036, mz0 - 0.018), (mx0 + 0.008, mz0 - 0.026), (mx0 - 0.016, mz0 - 0.016)], qdir), 3, True)
            draw_shape(get_drw(head, "Mouth", fnum), lu, m_lipd, fill_id=1, y=hy)
            draw_shape(get_drw(head, "Mouth", fnum), ll, m_lip, fill_id=2, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), lu, m_ink, INK_THIN, cyclic=True, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), ll, m_ink, INK_THIN, cyclic=True, y=hy)
        elif mode == "talk":
            # TGM talking wide mouth (`cc7b738e.jpg` match: coral lip border + dark inner mouth + upper teeth + tongue!)
            bg = smooth_path(mirror_pts([(mx0 - 0.014, mz0 + 0.006), (mx0 + 0.034, mz0 + 0.006),
                                         (mx0 + 0.030, mz0 - 0.046), (mx0 - 0.010, mz0 - 0.040)], qdir), 3, True)
            th = smooth_path(mirror_pts([(mx0 - 0.006, mz0 + 0.005), (mx0 + 0.030, mz0 + 0.005),
                                         (mx0 + 0.028, mz0 - 0.010), (mx0 - 0.004, mz0 - 0.010)], qdir), 2, True)
            tg = oval_xz((mx0 + 0.012) * qdir, mz0 - 0.034, 0.015, 0.009, 10)
            lu = smooth_path(mirror_pts([(mx0 - 0.022, mz0 + 0.004), (mx0 + 0.012, mz0 + 0.024),
                                         (mx0 + 0.042, mz0 + 0.008), (mx0 + 0.018, mz0 + 0.002)], qdir), 3, True)
            ll = smooth_path(mirror_pts([(mx0 - 0.018, mz0 - 0.038), (mx0 + 0.028, mz0 - 0.038),
                                         (mx0 + 0.030, mz0 - 0.056), (mx0 + 0.002, mz0 - 0.060), (mx0 - 0.016, mz0 - 0.048)], qdir), 3, True)
            draw_shape(get_drw(head, "Mouth", fnum), bg, m_mbg, fill_id=1, y=hy)
            draw_shape(get_drw(head, "Mouth", fnum), th, m_tth, fill_id=2, y=hy)
            draw_shape(get_drw(head, "Mouth", fnum), tg, m_tng, fill_id=3, y=hy)
            draw_shape(get_drw(head, "Mouth", fnum), lu, m_lipd, fill_id=4, y=hy)
            draw_shape(get_drw(head, "Mouth", fnum), ll, m_lip, fill_id=5, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), bg, m_ink, INK_THIN, cyclic=True, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), lu, m_ink, INK_THIN, cyclic=True, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), ll, m_ink, INK_THIN, cyclic=True, y=hy)
        else:  # shock ("O")
            m_o = oval_xz((mx0 + 0.010) * qdir, mz0 - 0.018, 0.022, 0.030, 16)
            draw_shape(get_drw(head, "Mouth", fnum), m_o, m_mbg, fill_id=1, y=hy)
            draw_shape(get_drw(head, "Mouth", fnum), oval_xz((mx0 + 0.010) * qdir, mz0 - 0.034, 0.012, 0.009, 10), m_tng, fill_id=2, y=hy)
            draw_line(get_drw(head, "Mouth", fnum), m_o, m_ink, INK_W * 1.1, cyclic=True, y=hy)

        get_drw(head, "EarFills", fnum)
        get_drw(head, "HairFills", fnum)
        get_drw(head, "HairLines", fnum)

    # 3/4 R expressions
    draw_34_expr(6,  1.0, "talk")
    draw_34_expr(7,  1.0, "shock")
    draw_34_expr(8,  1.0, "blink")
    # 3/4 L expressions
    draw_34_expr(9, -1.0, "talk")
    draw_34_expr(10, -1.0, "shock")
    draw_34_expr(11, -1.0, "blink")


def setup_time_switch(ob, default_offset=1):
    """Attach FIXED GREASE_PENCIL_TIME offset modifier for crisp view/expression swaps."""
    mod = ob.modifiers.new("SwitchView", 'GREASE_PENCIL_TIME')
    mod.mode = 'FIX'
    mod.offset = default_offset
    return mod


def build_mom_cutout_armature():
    """Create Bone-Parented Cutout Rig (`Mom_Cutout_Rig`) aligned purely on Y=0 plane."""
    arm_data = bpy.data.armatures.new("Mom_Cutout_Rig")
    arm_ob = bpy.data.objects.new("Mom_Cutout_Rig", arm_data)
    bpy.context.scene.collection.objects.link(arm_ob)

    # Exact Mom pivot coordinates from build_mom_cutout_design.py projected cleanly onto Y = 0.0
    HIP_ROOT = Vector((0.000, 0.0, 0.900))
    NECK_P   = Vector((0.000, 0.0, 1.370))
    HEAD_P   = Vector((0.000, 0.0, 1.482))
    HEAD_TOP = Vector((0.000, 0.0, 2.080))

    SH_L = Vector(( 0.142, 0.0, 1.312))
    SH_R = Vector((-0.142, 0.0, 1.312))
    EL_L = Vector(( 0.194, 0.0, 1.075))
    EL_R = Vector((-0.194, 0.0, 1.075))
    WR_L = Vector(( 0.218, 0.0, 0.840))
    WR_R = Vector((-0.218, 0.0, 0.840))
    HD_L = Vector(( 0.220, 0.0, 0.710))
    HD_R = Vector((-0.220, 0.0, 0.710))

    HP_L = Vector(( 0.078, 0.0, 0.800))
    HP_R = Vector((-0.078, 0.0, 0.800))
    KN_L = Vector(( 0.082, 0.0, 0.445))
    KN_R = Vector((-0.082, 0.0, 0.445))
    AK_L = Vector(( 0.082, 0.0, 0.088))
    AK_R = Vector((-0.082, 0.0, 0.088))
    FT_L = Vector(( 0.175, 0.0, 0.015))
    FT_R = Vector((-0.175, 0.0, 0.015))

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
        "Mom_Torso":          "torso",
        "Mom_ShoulderBridge": "torso",
        "Mom_Skirt":          "hip_root",
        "Mom_Neck":       "neck",
        "Mom_Head":       "head",
        "Mom_Sleeve_L":   "upper_arm.L",
        "Mom_UpperArm_L": "upper_arm.L",
        "Mom_Forearm_L":  "forearm.L",
        "Mom_Hand_L":     "hand.L",
        "Mom_Sleeve_R":   "upper_arm.R",
        "Mom_UpperArm_R": "upper_arm.R",
        "Mom_Forearm_R":  "forearm.R",
        "Mom_Hand_R":     "hand.R",
        "Mom_Thigh_L":    "thigh.L",
        "Mom_Shin_L":     "shin.L",
        "Mom_Foot_L":     "foot.L",
        "Mom_Thigh_R":    "thigh.R",
        "Mom_Shin_R":     "shin.R",
        "Mom_Foot_R":     "foot.R",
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

    old_root = bpy.data.objects.get("Mom_Cutout_Root")
    if old_root:
        bpy.data.objects.remove(old_root, do_unlink=True)

    return arm_ob


def animate_mom_performance(arm_ob):
    """Keyframe 192-frame (8.0s @ 24fps) Mom rig showcase: Front Wave -> 3/4 R Walk & Lip-Sync -> 3/4 L Stance."""
    sc = bpy.context.scene
    sc.frame_start = 1
    sc.frame_end = 192
    sc.render.fps = 24

    body_view_parts = [
        "Mom_Torso", "Mom_ShoulderBridge", "Mom_Skirt", "Mom_Neck",
        "Mom_Sleeve_L", "Mom_UpperArm_L", "Mom_Forearm_L", "Mom_Hand_L",
        "Mom_Sleeve_R", "Mom_UpperArm_R", "Mom_Forearm_R", "Mom_Hand_R",
        "Mom_Thigh_L", "Mom_Shin_L", "Mom_Foot_L",
        "Mom_Thigh_R", "Mom_Shin_R", "Mom_Foot_R",
    ]
    switches = {n: setup_time_switch(bpy.data.objects[n], 1) for n in body_view_parts}
    head_sw = setup_time_switch(bpy.data.objects["Mom_Head"], 1)

    def key_view(frame, view_id, head_id):
        for sw in switches.values():
            sw.offset = view_id
            sw.keyframe_insert("offset", frame=frame)
        head_sw.offset = head_id
        head_sw.keyframe_insert("offset", frame=frame)

    # Mom thigh & shin segment lengths for ZERO foot slide / floor float math
    L_TH = math.hypot(0.082 - 0.078, 0.800 - 0.445)  # 0.3550m
    L_SH = math.hypot(0.082 - 0.082, 0.445 - 0.088)  # 0.3570m

    def leg_vertical_drop(th_deg, sh_deg):
        a1 = math.radians(th_deg)
        a2 = math.radians(th_deg + sh_deg)
        return L_TH * math.cos(a1) + L_SH * math.cos(a2)

    def key_pose(frame, x=0.0, jump_z=0.0, torso_d=0.0, head_d=0.0,
                 ua_L=0.0, fa_L=0.0, hd_L=0.0,
                 ua_R=0.0, fa_R=0.0, hd_R=0.0,
                 th_L=0.0, sh_L=0.0, ft_L=None,
                 th_R=0.0, sh_R=0.0, ft_R=None):
        pb = arm_ob.pose.bones
        y0 = L_TH + L_SH
        # Ground the lowest stance leg smoothly (prevents floating OR floor sinking during strides & squats!)
        lowest_reach = max(leg_vertical_drop(th_L, sh_L), leg_vertical_drop(th_R, sh_R))
        drop = max(0.0, y0 - lowest_reach) if jump_z <= 0.0 else 0.0

        arm_ob.location = (x, 0.0, jump_z - drop)
        arm_ob.keyframe_insert("location", frame=frame)

        rots = {
            "torso":       torso_d,
            "neck":        -torso_d * 0.45,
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
    # BEAT 1 (Fr 1..48): FRONT VIEW — Natural Idle, Blink & Sassy Wave!
    # ------------------------------------------------------------------
    key_view(1,  1, 1)   # Front Neutral
    key_view(12, 1, 5)   # Quick natural blink
    key_view(15, 1, 4)   # Front Open Talk Smile!
    key_view(34, 1, 1)   # Smile closed

    key_pose(1,  x=0.0, torso_d=0,  head_d=0)
    key_pose(8,  x=0.0, torso_d=2,  head_d=-3, ua_L=-10, fa_L=-16, ua_R=14, fa_R=-44, th_L=-5, sh_L=10, th_R=5, sh_R=-10)
    # Right hand rests cleanly on outer hip (ua_R +28, fa_R -54), Left arm waves CLEAR outside hair (-110, -8..+14)!
    key_pose(16, x=0.0, torso_d=-4, head_d=5,  ua_L=-108, fa_L=-10, hd_L=-14, ua_R=28, fa_R=-54, hd_R=-18, th_L=-2, sh_L=4, th_R=2, sh_R=-4)
    key_pose(24, x=0.0, torso_d=-2, head_d=2,  ua_L=-118, fa_L=12,  hd_L=14,  ua_R=28, fa_R=-54, hd_R=-18, th_L=-6, sh_L=12, th_R=6, sh_R=-12)
    key_pose(32, x=0.0, torso_d=-4, head_d=5,  ua_L=-106, fa_L=-12, hd_L=-16, ua_R=28, fa_R=-54, hd_R=-18, th_L=-2, sh_L=4, th_R=2, sh_R=-4)
    key_pose(44, x=-0.12, torso_d=2, head_d=0, ua_L=-18,  fa_L=-24, hd_L=0,   ua_R=10, fa_R=-20, hd_R=0,  th_L=-8, sh_L=16, th_R=8, sh_R=-16)

    # ------------------------------------------------------------------
    # BEAT 2 (Fr 49..106): 3/4 RIGHT — Walk Steps, Rapid Lip-Sync Talk & Shocked Reaction!
    # ------------------------------------------------------------------
    key_view(49, 2, 2)   # Turn cleanly into 3/4 Right
    # Lip-sync TGM chatter syllables while walking/pointing
    for vf, hf in ((52, 6), (57, 2), (62, 6), (67, 2), (72, 8), (75, 6), (81, 2)):
        key_view(vf, 2, hf)
    key_view(84, 2, 7)   # Shocked "O" reaction as both arms lift!
    key_view(98, 2, 6)   # Talking scold after reaction
    key_view(104, 2, 2)

    # Walking forward (+X from -0.28 to +0.20) with arm swing + knee/ankle planting
    key_pose(50, x=-0.28, torso_d=3,  head_d=-2, ua_L=-22, fa_L=-16, ua_R=10,  fa_R=-16, th_L=-15, sh_L=8,  th_R=14,  sh_R=10)
    key_pose(58, x=-0.10, torso_d=1,  head_d=2,  ua_L=10,  fa_L=-14, ua_R=-16, fa_R=-22, th_L=16,  sh_L=6,  th_R=-15, sh_R=14)
    key_pose(66, x=0.08,  torso_d=4,  head_d=-3, ua_L=-28, fa_L=-18, ua_R=12,  fa_R=-18, th_L=-16, sh_L=8,  th_R=15,  sh_R=6)
    key_pose(76, x=0.20,  torso_d=5,  head_d=-4, ua_L=-74, fa_L=-22, ua_R=-6,  fa_R=-26, hd_R=6,  th_L=-5,  sh_L=5,  th_R=3,   sh_R=-3)
    # Dramatic TGM Shocked Recoil: BOTH arms lifted CLEAR of nose/hair (L -96/-28, R +56/+68) proving ZERO armpit outline break!
    key_pose(85, x=0.12,  torso_d=-6, head_d=8,  ua_L=-96, fa_L=-28, hd_L=-10, ua_R=56, fa_R=68, hd_R=12, th_L=-14, sh_L=28, th_R=14, sh_R=-28)
    key_pose(96, x=0.14,  torso_d=-3, head_d=5,  ua_L=-84, fa_L=-32, hd_L=-6,  ua_R=38, fa_R=-78, hd_R=8, th_L=-8,  sh_L=16, th_R=8,  sh_R=-16)

    # ------------------------------------------------------------------
    # TURN THROUGH FRONT (Fr 107..110) -> BEAT 3 (Fr 111..168): 3/4 LEFT LOOK!
    # Rule: Cutout turns MUST pass cleanly through Front view (never pop directly 3/4 R -> 3/4 L)
    # ------------------------------------------------------------------
    key_view(107, 1, 1)  # Passing smoothly through Front view (4 frames)
    key_pose(108, x=0.14, torso_d=0, head_d=0, ua_L=-12, fa_L=14, ua_R=12, fa_R=-14, th_L=-4, sh_L=8, th_R=4, sh_R=-8)

    key_view(111, 3, 3)  # Turn complete into 3/4 LEFT LOOK!
    for vf, hf in ((115, 9), (120, 3), (125, 9), (130, 3), (135, 11), (138, 9), (144, 10), (154, 9), (160, 3)):
        key_view(vf, 3, hf)

    # Walk back center (-X from +0.14 to -0.10) & Sassy Pointing Left!
    key_pose(114, x=0.10,  torso_d=-3, head_d=2,  ua_R=22,  fa_R=16,  ua_L=-10, fa_L=16,  th_R=15,  sh_R=-8, th_L=-14, sh_L=-10)
    key_pose(123, x=-0.02, torso_d=-1, head_d=-2, ua_R=-10, fa_R=14,  ua_L=16,  fa_L=22,  th_R=-16, sh_R=-6, th_L=15,  sh_L=-14)
    key_pose(133, x=-0.10, torso_d=-5, head_d=4,  ua_R=84,  fa_R=24,  hd_R=10,  ua_L=6,   fa_L=24,  hd_L=-6, th_R=5,   sh_R=-5, th_L=-3,  sh_L=3)
    # Dramatic Sassy Point + Near Hand on Hip (`ua_L -24, fa_L +86` resting over hip, `ua_R +92` pointing Left!)
    key_pose(145, x=-0.08, torso_d=-7, head_d=6,  ua_R=92,  fa_R=14,  hd_R=8,   ua_L=-24, fa_L=86,  hd_L=-10, th_R=8,  sh_R=-16, th_L=-8, sh_L=16)
    key_pose(162, x=-0.06, torso_d=-4, head_d=3,  ua_R=74,  fa_R=28,  hd_R=4,   ua_L=-20, fa_L=82,  hd_L=-8,  th_R=4,  sh_R=-8,  th_L=-4, sh_L=8)

    # ------------------------------------------------------------------
    # BEAT 4 (Fr 169..192): Smooth Return to FRONT HERO FINISH
    # ------------------------------------------------------------------
    key_view(172, 1, 4)  # Back to Front Happy Smile
    key_view(182, 1, 5)  # Final cute blink
    key_view(185, 1, 1)  # Front Neutral finish

    key_pose(170, x=-0.02, torso_d=0, head_d=0, ua_L=-14, fa_L=-16, ua_R=14, fa_R=16, th_L=-4, sh_L=8, th_R=4, sh_R=-8)
    key_pose(180, x=0.0,   torso_d=0, head_d=2, ua_L=0,   fa_L=0,   ua_R=0,  fa_R=0,  th_L=0,  sh_L=0, th_R=0, sh_R=0)
    key_pose(192, x=0.0,   torso_d=0, head_d=0, ua_L=0,   fa_L=0,   ua_R=0,  fa_R=0,  th_L=0,  sh_L=0, th_R=0, sh_R=0)

    # Set CONSTANT interpolation ONLY on Time Offset modifiers (smooth Bezier on armature bones!)
    for n in body_view_parts + ["Mom_Head"]:
        ob = bpy.data.objects[n]
        ad = ob.animation_data
        if ad and ad.action:
            for layer in ad.action.layers:
                for strip in layer.strips:
                    for cbag in strip.channelbags:
                        for fc in cbag.fcurves:
                            for kp in fc.keyframe_points:
                                kp.interpolation = 'CONSTANT'


def render_mom_mp4():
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
    cam.data.ortho_scale = 2.65
    cam.location = (0.0, -6.0, 1.06)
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
    print("Rendered Mom cutout animation:", OUTPUT_MP4)


def main():
    bpy.ops.wm.open_mainfile(filepath=INPUT_BLEND)
    add_mom_head_expressions(bpy.data.objects["Mom_Head"])
    run_verdict_qc([ob for ob in bpy.data.objects if ob.type == 'GREASEPENCIL'])
    arm_ob = build_mom_cutout_armature()
    animate_mom_performance(arm_ob)
    render_mom_mp4()


if __name__ == "__main__":
    main()
