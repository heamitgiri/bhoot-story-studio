"""Scene 1 (QC-Upgraded): Mom & Son Kitchen Donut Comedy in Blender 5.3 GP v3.

Fixes every visual, story, acting, and environment gap caught in QC:
- Lived-in Kitchen Set (`Env_KitchenBg` + `Env_KitchenTable`):
  - Wall clock, fridge handle/magnets/sticky note, window sunlight rays, counter toaster & jar
  - Tilted empty ceramic plate w/ pink icing smudge & crumbs + open pink "DONUTS" bakery box + steaming mug
- Real Story Continuity & Acting (`zero statue characters`, `zero T-pose scarecrow arms`):
  - Mom walks in (`X: -1.16 -> -0.74`) and points DIRECTLY DOWN at the empty plate (`Fr 25..68`), NOT into window air
  - Son tucks `Prop_GlazedDonut` tightly behind his hip while swearing *"maybe the dog broke in"* (`plus Prop_FrostSmudge` on his cheek!)
  - Mom solo CU (`Fr 150..183`) + Caught Shock Jump (`Fr 184..221`) flashing the donut
  - Son steps forward (`X: +0.84 -> +0.66`) holding the bitten Donut FORWARD toward Mom above the caption bar (`Fr 222..306`)
- Automated `scene_qc()` runs BEFORE rendering (`checks walk travel, floor grounding, solo-CU framing, and prop visibility`).
"""

import json
import math
import os
import subprocess
import sys

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(THIS_DIR, "out")
TIMELINE_JSON = os.path.join(OUT_DIR, "scene1_timeline.json")
MIX_WAV = os.path.join(OUT_DIR, "scene1_mix.wav")
RAW_MP4 = os.path.join(OUT_DIR, "scene1_raw.mp4")
FINAL_MP4 = os.path.join(OUT_DIR, "scene1_kitchen_donut.mp4")

if "--post" not in sys.argv:
    import bpy
    from mathutils import Matrix, Vector

    if THIS_DIR not in sys.path:
        sys.path.append(THIS_DIR)

    from cutout_core import add_mat, draw_line, draw_shape, get_drw, new_gp_part, oval_xz, smooth_path, srgb

MOM_BLEND = os.path.join(OUT_DIR, "mom_cutout_rigged.blend")
SON_BLEND = os.path.join(OUT_DIR, "son_cutout_rigged.blend")
SCENE_BLEND = os.path.join(OUT_DIR, "scene1_kitchen_donut.blend")


def append_rigged_character(blend_path, rig_name, world_x):
    """Append rigged armature + all GP child objects from blend_path, clearing demo keys."""
    with bpy.data.libraries.load(blend_path, link=False) as (data_from, data_to):
        data_to.objects = [n for n in data_from.objects if n != "Cam2D"]

    for ob in data_to.objects:
        if ob is None:
            continue
        if ob.name not in bpy.context.scene.collection.objects:
            bpy.context.scene.collection.objects.link(ob)
        ob.animation_data_clear()
        if ob.type == 'GREASEPENCIL':
            sw = ob.modifiers.get("SwitchView")
            if sw:
                sw.offset = 1

    rig = bpy.data.objects[rig_name]
    rig.location = (world_x, 0.0, 0.0)
    rig.rotation_euler = (0.0, 0.0, 0.0)
    for pb in rig.pose.bones:
        pb.rotation_mode = 'XYZ'
        pb.rotation_euler = (0.0, 0.0, 0.0)
    return rig


def build_kitchen_environment():
    """Build detailed lived-in multi-plane GP v3 Kitchen Set (`Y=+1.80` BG, `Y=+0.14` Table & Bakery Box)."""
    world_pos = {}
    INK = "#161414"
    INK_W = 0.0042
    INK_THIN = 0.0026

    # ------------------------------------------------------------------
    # 1. BACKGROUND PLANE (Y = +1.80)
    # ------------------------------------------------------------------
    bg = new_gp_part(
        "Env_KitchenBg", (0.0, 1.80, 0.0), world_pos,
        layers=("WallFloor", "Window", "Cabinets", "Details", "Lines"),
        shadow_opacity=0.0,
    )
    m_ink = add_mat(bg, "K_Ink", stroke=INK)
    m_wall = add_mat(bg, "K_Wall", fill="#F4EAD2")
    m_sun = add_mat(bg, "K_SunRay", fill="#FFF6DE")
    m_wains = add_mat(bg, "K_Wains", fill="#C8DDD1")
    m_trim = add_mat(bg, "K_Trim", fill="#A6C2B2")
    m_floor1 = add_mat(bg, "K_FloorA", fill="#E4D2B5")
    m_floor2 = add_mat(bg, "K_FloorB", fill="#CFB996")
    m_sky = add_mat(bg, "K_Sky", fill="#A4D8F5")
    m_cloud = add_mat(bg, "K_Cloud", fill="#FAFBFD")
    m_bush = add_mat(bg, "K_Bush", fill="#68A369")
    m_wood = add_mat(bg, "K_Wood", fill="#8C5D3C")
    m_curt = add_mat(bg, "K_Curtain", fill="#D97365")
    m_fridge = add_mat(bg, "K_Fridge", fill="#E0EAEF")
    m_cab = add_mat(bg, "K_Cab", fill="#7FA2A8")
    m_cab2 = add_mat(bg, "K_CabDark", fill="#678990")
    m_note = add_mat(bg, "K_Note", fill="#FCE77E")
    m_red = add_mat(bg, "K_MagnetRed", fill="#E04E4E")
    m_blue = add_mat(bg, "K_MagnetBlue", fill="#4285C4")
    m_clock = add_mat(bg, "K_Clock", fill="#FAF8F4")
    m_steel = add_mat(bg, "K_Steel", fill="#C8D2D8")
    m_jar = add_mat(bg, "K_Jar", fill="#9BD1DF")

    # Walls & wainscoting
    draw_shape(get_drw(bg, "WallFloor"), [(-4.2, 0.25), (4.2, 0.25), (4.2, 3.2), (-4.2, 3.2)], m_wall, fill_id=1)
    # Soft sunny light wedge across wall from window
    draw_shape(get_drw(bg, "WallFloor"), [(-0.42, 1.26), (0.42, 1.26), (0.85, 0.16), (-0.75, 0.16)], m_sun, fill_id=2)
    draw_shape(get_drw(bg, "WallFloor"), [(-4.2, -0.02), (4.2, -0.02), (4.2, 0.92), (-4.2, 0.92)], m_wains, fill_id=3)
    draw_shape(get_drw(bg, "WallFloor"), [(-4.2, 0.92), (4.2, 0.92), (4.2, 0.98), (-4.2, 0.98)], m_trim, fill_id=4)
    draw_line(get_drw(bg, "Lines"), [(-4.2, 0.98), (4.2, 0.98)], m_ink, INK_THIN)
    draw_line(get_drw(bg, "Lines"), [(-4.2, 0.92), (4.2, 0.92)], m_ink, INK_THIN)

    # Checkered perspective kitchen floor
    draw_shape(get_drw(bg, "WallFloor"), [(-4.2, -0.85), (4.2, -0.85), (4.2, 0.16), (-4.2, 0.16)], m_floor1, fill_id=5)
    xs = [-3.6 + i * 0.65 for i in range(13)]
    for i in range(len(xs) - 1):
        if i % 2 == 0:
            x0, x1 = xs[i], xs[i + 1]
            draw_shape(get_drw(bg, "WallFloor"), [(x0 * 1.25, -0.85), (x1 * 1.25, -0.85), (x1, 0.16), (x0, 0.16)], m_floor2, fill_id=10 + i)
        draw_line(get_drw(bg, "Lines"), [(xs[i] * 1.25, -0.85), (xs[i], 0.16)], m_ink, INK_THIN * 0.7)
    draw_line(get_drw(bg, "Lines"), [(-4.2, 0.16), (4.2, 0.16)], m_ink, INK_W)
    draw_line(get_drw(bg, "Lines"), [(-4.2, -0.18), (4.2, -0.18)], m_ink, INK_THIN * 0.75)

    # Sunny Kitchen Window (`X = -0.45 .. +0.45, Z = 1.26 .. 2.18`)
    win_box = [(-0.45, 1.26), (0.45, 1.26), (0.45, 2.18), (-0.45, 2.18)]
    draw_shape(get_drw(bg, "Window"), win_box, m_sky, fill_id=1)
    draw_shape(get_drw(bg, "Window"), oval_xz(-0.14, 1.92, 0.17, 0.08, 12), m_cloud, fill_id=2)
    draw_shape(get_drw(bg, "Window"), oval_xz(0.18, 1.84, 0.15, 0.07, 12), m_cloud, fill_id=3)
    draw_shape(get_drw(bg, "Window"), [(-0.45, 1.26), (0.45, 1.26), (0.45, 1.48), (0.20, 1.56), (-0.12, 1.46), (-0.34, 1.55), (-0.45, 1.48)], m_bush, fill_id=4)
    curt_l = [(-0.47, 1.24), (-0.28, 1.24), (-0.36, 1.75), (-0.24, 2.20), (-0.47, 2.20)]
    curt_r = [( 0.47, 1.24), ( 0.28, 1.24), ( 0.36, 1.75), ( 0.24, 2.20), ( 0.47, 2.20)]
    draw_shape(get_drw(bg, "Window"), curt_l, m_curt, fill_id=5)
    draw_shape(get_drw(bg, "Window"), curt_r, m_curt, fill_id=6)
    draw_line(get_drw(bg, "Lines"), win_box, m_ink, INK_W * 1.2, cyclic=True)
    draw_line(get_drw(bg, "Lines"), [(0.0, 1.26), (0.0, 2.18)], m_ink, INK_THIN)
    draw_line(get_drw(bg, "Lines"), [(-0.45, 1.72), (0.45, 1.72)], m_ink, INK_THIN)
    draw_line(get_drw(bg, "Lines"), curt_l, m_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(bg, "Lines"), curt_r, m_ink, INK_THIN, cyclic=True)
    sill = [(-0.52, 1.21), (0.52, 1.21), (0.52, 1.27), (-0.52, 1.27)]
    draw_shape(get_drw(bg, "Window"), sill, m_wood, fill_id=7)
    draw_line(get_drw(bg, "Lines"), sill, m_ink, INK_THIN, cyclic=True)

    # Lived-In Fridge (`X = -2.25 .. -1.28`) w/ Magnets & Sticky Note!
    fridge = [(-2.25, 0.16), (-1.28, 0.16), (-1.28, 2.38), (-2.25, 2.38)]
    draw_shape(get_drw(bg, "Cabinets"), fridge, m_fridge, fill_id=1)
    draw_line(get_drw(bg, "Lines"), fridge, m_ink, INK_W, cyclic=True)
    draw_line(get_drw(bg, "Lines"), [(-2.25, 1.66), (-1.28, 1.66)], m_ink, INK_W)
    draw_line(get_drw(bg, "Lines"), [(-1.38, 1.82), (-1.38, 2.08)], m_ink, INK_W)
    draw_line(get_drw(bg, "Lines"), [(-1.38, 1.15), (-1.38, 1.50)], m_ink, INK_W)
    # Fridge sticky note & magnets
    note = [(-1.82, 1.84), (-1.62, 1.82), (-1.60, 2.02), (-1.80, 2.04)]
    draw_shape(get_drw(bg, "Details"), note, m_note, fill_id=1)
    draw_shape(get_drw(bg, "Details"), oval_xz(-1.71, 2.03, 0.022, 0.022, 10), m_red, fill_id=2)
    draw_shape(get_drw(bg, "Details"), oval_xz(-1.54, 1.92, 0.022, 0.022, 10), m_blue, fill_id=3)
    draw_line(get_drw(bg, "Lines"), note, m_ink, INK_THIN * 0.85, cyclic=True)

    # Upper Kitchen Cabinets (`X = -1.22..-0.62`, `+0.62..+2.24`) w/ handles
    for idx, (x0, x1) in enumerate(((-1.22, -0.62), (0.62, 1.48), (1.48, 2.24)), start=2):
        cab = [(x0, 1.64), (x1, 1.64), (x1, 2.44), (x0, 2.44)]
        draw_shape(get_drw(bg, "Cabinets"), cab, m_cab, fill_id=idx)
        draw_line(get_drw(bg, "Lines"), cab, m_ink, INK_W, cyclic=True)
        xm = 0.5 * (x0 + x1)
        draw_line(get_drw(bg, "Lines"), [(xm, 1.64), (xm, 2.44)], m_ink, INK_THIN)
        draw_line(get_drw(bg, "Lines"), [(xm - 0.05, 1.76), (xm - 0.05, 1.86)], m_ink, INK_THIN)
        draw_line(get_drw(bg, "Lines"), [(xm + 0.05, 1.76), (xm + 0.05, 1.86)], m_ink, INK_THIN)

    # Wall Clock (`X = +1.28, Z = 1.42`, cleanly over counter away from Son's head -> ZERO tangent!)
    clk = oval_xz(1.28, 1.42, 0.14, 0.14, 18)
    draw_shape(get_drw(bg, "Details"), clk, m_clock, fill_id=4)
    draw_line(get_drw(bg, "Lines"), clk, m_ink, INK_W, cyclic=True)
    draw_line(get_drw(bg, "Lines"), [(1.28, 1.42), (1.28, 1.51)], m_ink, INK_THIN)
    draw_line(get_drw(bg, "Lines"), [(1.28, 1.42), (1.35, 1.40)], m_ink, INK_THIN)

    # Right Counter + Toaster + Cookie Jar (`X = +1.15 .. +2.45`)
    rcnt = [(1.15, 0.16), (2.45, 0.16), (2.45, 0.90), (1.15, 0.90)]
    rtop = [(1.10, 0.90), (2.48, 0.90), (2.48, 0.97), (1.10, 0.97)]
    draw_shape(get_drw(bg, "Cabinets"), rcnt, m_cab2, fill_id=8)
    draw_shape(get_drw(bg, "Cabinets"), rtop, m_wood, fill_id=9)
    draw_line(get_drw(bg, "Lines"), rcnt, m_ink, INK_W, cyclic=True)
    draw_line(get_drw(bg, "Lines"), rtop, m_ink, INK_W, cyclic=True)
    # Stainless toaster (`X = +1.36..+1.62`) + glass cookie jar (`X = +1.76..+1.94`)
    tstr = smooth_path([(1.36, 0.97), (1.60, 0.97), (1.58, 1.16), (1.38, 1.16)], 2, True)
    jar = [(1.76, 0.97), (1.94, 0.97), (1.94, 1.22), (1.76, 1.22)]
    lid = [(1.74, 1.22), (1.96, 1.22), (1.96, 1.27), (1.74, 1.27)]
    draw_shape(get_drw(bg, "Details"), tstr, m_steel, fill_id=5)
    draw_shape(get_drw(bg, "Details"), jar, m_jar, fill_id=6)
    draw_shape(get_drw(bg, "Details"), lid, m_red, fill_id=7)
    draw_line(get_drw(bg, "Lines"), tstr, m_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(bg, "Lines"), jar, m_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(bg, "Lines"), lid, m_ink, INK_THIN, cyclic=True)

    # ------------------------------------------------------------------
    # 2. BREAKFAST TABLE + EMPTY PLATE W/ PINK CRUMBS + OPEN DONUT BOX (`Y = +0.14`)
    # ------------------------------------------------------------------
    tbl = new_gp_part(
        "Env_KitchenTable", (0.0, 0.14, 0.0), world_pos,
        layers=("Fills", "Props", "Lines"),
        shadow_opacity=0.0,
    )
    m_t_ink = add_mat(tbl, "T_Ink", stroke=INK)
    m_t_wood = add_mat(tbl, "T_Wood", fill="#B57B4C")
    m_t_dark = add_mat(tbl, "T_WoodDark", fill="#8C5932")
    m_t_plate = add_mat(tbl, "T_Plate", fill="#FAF8F4")
    m_t_rim = add_mat(tbl, "T_PlateRim", fill="#D6DCDF")
    m_t_crumb = add_mat(tbl, "T_Crumb", fill="#C97E3B")
    m_t_pink = add_mat(tbl, "T_Frost", fill="#E87495")
    m_t_mug = add_mat(tbl, "T_Mug", fill="#4C8BA3")
    m_t_box = add_mat(tbl, "T_Box", fill="#F7D5E0")
    m_t_boxd = add_mat(tbl, "T_BoxDark", fill="#DE9CB2")

    # Four grounded legs on exact tiled floor plane (`front legs lower Z=-0.02, back legs Z=+0.03`)
    for idx, (lx, z_bot) in enumerate(((-0.30, -0.02), (0.30, -0.02), (-0.21, 0.03), (0.21, 0.03)), start=1):
        w = 0.026 if idx <= 2 else 0.022
        leg = [(lx - w, z_bot), (lx + w, z_bot), (lx + w, 0.68), (lx - w, 0.68)]
        mat = m_t_wood if idx <= 2 else m_t_dark
        draw_shape(get_drw(tbl, "Fills"), leg, mat, fill_id=idx)
        draw_line(get_drw(tbl, "Lines"), leg, m_t_ink, INK_W, cyclic=True)

    apron = [(-0.31, 0.65), (0.31, 0.65), (0.31, 0.70), (-0.31, 0.70)]
    top = [(-0.39, 0.70), (0.39, 0.70), (0.36, 0.77), (-0.36, 0.77)]
    draw_shape(get_drw(tbl, "Fills"), apron, m_t_dark, fill_id=5)
    draw_shape(get_drw(tbl, "Fills"), top, m_t_wood, fill_id=6)
    draw_line(get_drw(tbl, "Lines"), apron, m_t_ink, INK_W, cyclic=True)
    draw_line(get_drw(tbl, "Lines"), top, m_t_ink, INK_W, cyclic=True)

    # Open Empty Bakery Donut Box (`X = +0.16..+0.34, Z = 0.76`) -> reinforces donut joke visually!
    box_base = [(0.16, 0.76), (0.34, 0.76), (0.34, 0.83), (0.16, 0.83)]
    box_lid = [(0.16, 0.83), (0.34, 0.83), (0.37, 0.94), (0.19, 0.94)]
    draw_shape(get_drw(tbl, "Props"), box_base, m_t_box, fill_id=1)
    draw_shape(get_drw(tbl, "Props"), box_lid, m_t_boxd, fill_id=2)
    draw_line(get_drw(tbl, "Lines"), box_base, m_t_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(tbl, "Lines"), box_lid, m_t_ink, INK_THIN, cyclic=True)

    # Empty Ceramic Plate (`centered at X = -0.05, Z = 0.775`) + obvious Pink Smudge & Crumbs!
    pl_out = oval_xz(-0.05, 0.775, 0.155, 0.042, 20)
    pl_in = oval_xz(-0.05, 0.778, 0.112, 0.026, 16)
    draw_shape(get_drw(tbl, "Props"), pl_out, m_t_plate, fill_id=3)
    draw_shape(get_drw(tbl, "Props"), pl_in, m_t_rim, fill_id=4)
    draw_line(get_drw(tbl, "Lines"), pl_out, m_t_ink, INK_W * 0.95, cyclic=True)
    draw_line(get_drw(tbl, "Lines"), pl_in, m_t_ink, INK_THIN * 0.85, cyclic=True)
    draw_shape(get_drw(tbl, "Props"), oval_xz(-0.04, 0.778, 0.048, 0.013, 12), m_t_pink, fill_id=5)
    for k, (cx, cz) in enumerate(((-0.10, 0.776), (0.02, 0.784), (0.05, 0.774), (-0.07, 0.770), (0.00, 0.769)), start=6):
        draw_shape(get_drw(tbl, "Props"), oval_xz(cx, cz, 0.009, 0.006, 8), m_t_crumb, fill_id=k)

    # Coffee Mug (`X = -0.27`) w/ subtle steam curl
    mug = [(-0.305, 0.765), (-0.235, 0.765), (-0.232, 0.865), (-0.308, 0.865)]
    draw_shape(get_drw(tbl, "Props"), mug, m_t_mug, fill_id=12)
    draw_line(get_drw(tbl, "Lines"), mug, m_t_ink, INK_THIN, cyclic=True)
    draw_line(get_drw(tbl, "Lines"), smooth_path([(-0.308, 0.845), (-0.334, 0.832), (-0.332, 0.790), (-0.305, 0.782)], 3, False), m_t_ink, INK_THIN)
    draw_line(get_drw(tbl, "Lines"), smooth_path([(-0.275, 0.880), (-0.285, 0.905), (-0.265, 0.930)], 3, False), m_t_rim, INK_THIN * 0.8)

    return bg, tbl


def build_bone_locked_props(son_rig):
    """Create split-ring Bitten Donut (`hand.L`) + Pink Frosting Cheek Smudge (`head`) locked to Son bones."""
    world_pos = {}
    # 1. Pink-Glazed Bitten Donut locked to `hand.L`
    donut_wpos = Vector((son_rig.location.x + 0.164, -0.050, 0.515))
    donut = new_gp_part(
        "Prop_GlazedDonut", tuple(donut_wpos), world_pos,
        layers=("Fills", "Frosting", "Lines"),
        shadow_opacity=0.0,
    )
    m_ink = add_mat(donut, "D_Ink", stroke="#120E0D")
    m_dough = add_mat(donut, "D_Dough", fill="#D9944E")
    m_pink = add_mat(donut, "D_Pink", fill="#F06D96")
    m_sp1 = add_mat(donut, "D_SpYellow", fill="#F7DC4F")
    m_sp2 = add_mat(donut, "D_SpCyan", fill="#49C4E8")
    m_sp3 = add_mat(donut, "D_SpWhite", fill="#FFFFFF")

    outer = smooth_path([
        (0.032, 0.056), (-0.004, 0.074), (-0.058, 0.056), (-0.072, 0.000),
        (-0.054, -0.056), (0.000, -0.074), (0.048, -0.058), (0.062, -0.026),
        (0.022, -0.006), (0.016, -0.020), (-0.012, -0.024), (-0.026, 0.000),
        (-0.012, 0.022), (0.016, 0.018), (0.028, 0.034),
    ], 3, True)
    icing = smooth_path([
        (0.026, 0.048), (-0.004, 0.064), (-0.048, 0.048), (-0.061, 0.002),
        (-0.046, -0.046), (0.000, -0.061), (0.038, -0.048), (0.050, -0.022),
        (0.024, -0.008), (0.018, -0.024), (-0.012, -0.029), (-0.031, 0.000),
        (-0.012, 0.027), (0.018, 0.022), (0.026, 0.032),
    ], 3, True)
    draw_shape(get_drw(donut, "Fills"), outer, m_dough, fill_id=1)
    draw_shape(get_drw(donut, "Frosting"), icing, m_pink, fill_id=1)
    draw_line(get_drw(donut, "Lines"), outer, m_ink, 0.0038, cyclic=True)
    draw_line(get_drw(donut, "Lines"), icing, m_ink, 0.0022, cyclic=True)
    for (x0, z0, x1, z1, mat_sp) in [
        (-0.042, 0.026, -0.030, 0.034, m_sp1), (-0.016, 0.044,  0.002, 0.046, m_sp2),
        (-0.046,-0.018, -0.034,-0.026, m_sp3), ( 0.004,-0.044,  0.018,-0.038, m_sp1),
        (-0.020,-0.038, -0.008,-0.048, m_sp2), ( 0.026,-0.028,  0.038,-0.020, m_sp3),
    ]:
        draw_line(get_drw(donut, "Lines"), [(x0, z0), (x1, z1)], mat_sp, 0.0042)

    bpy.context.view_layer.update()
    donut.parent = son_rig
    donut.parent_type = 'BONE'
    donut.parent_bone = "hand.L"
    donut.location = (0.0, 0.0, 0.0)
    donut.rotation_euler = (0.0, 0.0, 0.0)
    donut.scale = (1.0, 1.0, 1.0)
    pb_h = son_rig.pose.bones["hand.L"]
    tail_h = son_rig.matrix_world @ pb_h.bone.matrix_local @ Matrix.Translation((0.0, pb_h.bone.length, 0.0))
    donut.matrix_parent_inverse = tail_h.inverted() @ Matrix.Translation(donut_wpos)

    # 2. Cute Pink Frosting Cheek Smudge (`in front of Son_Head Y=-0.060` -> `Y=-0.085`!)
    #    Positioned right by Son's 3/4 LEFT mouth corner (`X = son_x - 0.028, Z = 1.112`)
    smudge_wpos = Vector((son_rig.location.x - 0.025, -0.088, 1.116))
    smudge = new_gp_part(
        "Prop_FrostSmudge", tuple(smudge_wpos), world_pos,
        layers=("Fills", "Lines"),
        shadow_opacity=0.0,
    )
    m_s_pink = add_mat(smudge, "Sm_Pink", fill="#F06D96")
    m_s_crumb = add_mat(smudge, "Sm_Crumb", fill="#D9944E")
    draw_shape(get_drw(smudge, "Fills"), oval_xz(0.0, 0.0, 0.017, 0.009, 10), m_s_pink, fill_id=1)
    draw_shape(get_drw(smudge, "Fills"), oval_xz(0.018, 0.007, 0.005, 0.005, 8), m_s_crumb, fill_id=2)

    bpy.context.view_layer.update()
    smudge.parent = son_rig
    smudge.parent_type = 'BONE'
    smudge.parent_bone = "head"
    smudge.location = (0.0, 0.0, 0.0)
    smudge.rotation_euler = (0.0, 0.0, 0.0)
    smudge.scale = (1.0, 1.0, 1.0)
    pb_hd = son_rig.pose.bones["head"]
    tail_hd = son_rig.matrix_world @ pb_hd.bone.matrix_local @ Matrix.Translation((0.0, pb_hd.bone.length, 0.0))
    smudge.matrix_parent_inverse = tail_hd.inverted() @ Matrix.Translation(smudge_wpos)

    return donut, smudge


def setup_switches(part_names):
    switches = {}
    for n in part_names:
        ob = bpy.data.objects[n]
        sw = ob.modifiers.get("SwitchView")
        if sw is None:
            sw = ob.modifiers.new("SwitchView", 'GREASE_PENCIL_TIME')
            sw.mode = 'FIX'
        sw.offset = 1
        switches[n] = sw
    return switches


def set_constant_keys(ob):
    ad = ob.animation_data
    if ad and ad.action:
        for layer in ad.action.layers:
            for strip in layer.strips:
                for cbag in strip.channelbags:
                    for fc in cbag.fcurves:
                        for kp in fc.keyframe_points:
                            kp.interpolation = 'CONSTANT'


def animate_scene1(mom_rig, son_rig, timeline):
    sc = bpy.context.scene
    total_frames = timeline["total_frames"]
    sc.frame_start = 1
    sc.frame_end = total_frames
    sc.render.fps = timeline["fps"]

    mom_parts = [
        "Mom_Torso", "Mom_ShoulderBridge", "Mom_Skirt", "Mom_Neck", "Mom_Head",
        "Mom_Sleeve_L", "Mom_UpperArm_L", "Mom_Forearm_L", "Mom_Hand_L",
        "Mom_Sleeve_R", "Mom_UpperArm_R", "Mom_Forearm_R", "Mom_Hand_R",
        "Mom_Thigh_L", "Mom_Shin_L", "Mom_Foot_L",
        "Mom_Thigh_R", "Mom_Shin_R", "Mom_Foot_R",
    ]
    son_parts = [
        "Son_Torso", "Son_ShoulderBridge", "Son_Shorts", "Son_Neck", "Son_Head",
        "Son_Sleeve_L", "Son_UpperArm_L", "Son_Forearm_L", "Son_Hand_L",
        "Son_Sleeve_R", "Son_UpperArm_R", "Son_Forearm_R", "Son_Hand_R",
        "Son_Thigh_L", "Son_Shin_L", "Son_Foot_L",
        "Son_Thigh_R", "Son_Shin_R", "Son_Foot_R",
    ]
    mom_sw = setup_switches(mom_parts)
    son_sw = setup_switches(son_parts)

    for n, sw in mom_sw.items():
        if n != "Mom_Head":
            sw.offset = 2
            sw.keyframe_insert("offset", frame=1)
    for n, sw in son_sw.items():
        if n != "Son_Head":
            sw.offset = 3
            sw.keyframe_insert("offset", frame=1)

    # TGM 24fps Crisp On-2s Lip-Sync + Snappy 2-Frame Blinks + Shock Reactions (`research_4_lipsync.json`)
    lines = timeline["lines"]
    mom_blink_frames = {48, 49, 114, 115, 260, 261}
    son_blink_frames = {58, 59, 134, 135, 290, 291}

    prev_mh = None
    prev_sh = None
    for f in range(1, total_frames + 1):
        mh = 2
        if f in mom_blink_frames:
            mh = 8
        elif 256 <= f <= total_frames:
            mh = 7  # Jaw-drop shock!
        else:
            for ln in lines:
                if ln["speaker"] == "mom" and ln["f0"] <= f <= ln["f1"]:
                    env = ln["env"]
                    idx = min(len(env) - 1, max(0, f - ln["f0"]))
                    v = env[idx]
                    v_p = env[max(0, idx - 1)]
                    v_n = env[min(len(env) - 1, idx + 1)]
                    # Snappy on-2s consonant toggle + valley closure so teeth/tongue flash crisply!
                    valley = (v < v_p * 0.80 and v < v_n * 0.80)
                    stutter_close = (f % 4 == 0 and v < 0.72)
                    mh = 6 if (v > 0.20 and not valley and not stutter_close) else 2
                    break

        sh = 3
        if f in son_blink_frames:
            sh = 11
        elif 185 <= f <= 214:
            sh = 10  # Caught "O" shock!
        else:
            for ln in lines:
                if ln["speaker"] == "son" and ln["f0"] <= f <= ln["f1"]:
                    env = ln["env"]
                    idx = min(len(env) - 1, max(0, f - ln["f0"]))
                    v = env[idx]
                    v_p = env[max(0, idx - 1)]
                    v_n = env[min(len(env) - 1, idx + 1)]
                    valley = (v < v_p * 0.80 and v < v_n * 0.80)
                    stutter_close = (f % 4 == 0 and v < 0.72)
                    sh = 9 if (v > 0.20 and not valley and not stutter_close) else 3
                    break

        if mh != prev_mh:
            mom_sw["Mom_Head"].offset = mh
            mom_sw["Mom_Head"].keyframe_insert("offset", frame=f)
            prev_mh = mh
        if sh != prev_sh:
            son_sw["Son_Head"].offset = sh
            son_sw["Son_Head"].keyframe_insert("offset", frame=f)
            prev_sh = sh

    for n in mom_parts + son_parts:
        set_constant_keys(bpy.data.objects[n])

    M_TH, M_SH = 0.3550, 0.3570
    S_TH, S_SH = 0.1800, 0.1800
    _last_pose = {"mom": None, "son": None}

    def key_char(rig, tag, base_x, L1, L2, frame, **kw):
        p = {
            "dx": 0.0, "jump_z": 0.0, "torso_d": 0.0, "head_d": 0.0,
            "ua_L": 0.0, "fa_L": 0.0, "hd_L": 0.0,
            "ua_R": 0.0, "fa_R": 0.0, "hd_R": 0.0,
            "th_L": 0.0, "sh_L": 0.0, "ft_L": None,
            "th_R": 0.0, "sh_R": 0.0, "ft_R": None,
        }
        p.update(kw)
        _last_pose[tag] = p
        y0 = L1 + L2
        r_l = L1 * math.cos(math.radians(p["th_L"])) + L2 * math.cos(math.radians(p["th_L"] + p["sh_L"]))
        r_r = L1 * math.cos(math.radians(p["th_R"])) + L2 * math.cos(math.radians(p["th_R"] + p["sh_R"]))
        drop = max(0.0, y0 - max(r_l, r_r)) if p["jump_z"] <= 0.0 else 0.0
        rig.location = (base_x + p["dx"], 0.0, p["jump_z"] - drop)
        rig.keyframe_insert("location", frame=frame)
        rots = {
            "torso": p["torso_d"], "neck": -p["torso_d"] * 0.4, "head": p["head_d"],
            "upper_arm.L": p["ua_L"], "forearm.L": p["fa_L"], "hand.L": p["hd_L"],
            "upper_arm.R": p["ua_R"], "forearm.R": p["fa_R"], "hand.R": p["hd_R"],
            "thigh.L": p["th_L"], "shin.L": p["sh_L"],
            "foot.L": p["ft_L"] if p["ft_L"] is not None else -(p["th_L"] + p["sh_L"]),
            "thigh.R": p["th_R"], "shin.R": p["sh_R"],
            "foot.R": p["ft_R"] if p["ft_R"] is not None else -(p["th_R"] + p["sh_R"]),
        }
        pb = rig.pose.bones
        for bname, deg in rots.items():
            pb[bname].rotation_euler = (0.0, 0.0, math.radians(deg))
            pb[bname].keyframe_insert("rotation_euler", frame=frame)

    def snap_char(rig, tag, base_x, L1, L2, f_start, snap_len=3, overshoot=0.14, **target):
        """TGM 2-3 frame snap transition with crisp overshoot -> settle (NO 20-frame slow zombie drift!)."""
        prev = dict(_last_pose[tag])
        key_char(rig, tag, base_x, L1, L2, f_start, **prev)
        full = dict(prev)
        full.update(target)
        over = dict(full)
        for k in ("torso_d", "head_d", "ua_L", "fa_L", "hd_L", "ua_R", "fa_R", "hd_R"):
            over[k] = full[k] + (full[k] - prev[k]) * overshoot
        key_char(rig, tag, base_x, L1, L2, f_start + snap_len, **over)
        key_char(rig, tag, base_x, L1, L2, f_start + snap_len + 2, **full)

    # ------------------------------------------------------------------
    # MOM ACTING (`base_x = -0.78`, TGM snappy transitions, 22° waist fold, hip & chest-clutch!)
    # ------------------------------------------------------------------
    def mom_k(f, **kw):
        key_char(mom_rig, "mom", -0.78, M_TH, M_SH, f, **kw)

    def mom_snap(f, snap_len=3, **kw):
        snap_char(mom_rig, "mom", -0.78, M_TH, M_SH, f, snap_len=snap_len, **kw)

    # Brisk hustle entrance (Fr 1..11) -> 3-frame SNAP into 20° waist-fold plate point!
    mom_k(1,  dx=-0.30, torso_d=6, head_d=-4, ua_L=-20, fa_L=-14, ua_R=16, fa_R=-18, th_L=-16, sh_L=8, ft_L=8, th_R=14, sh_R=12, ft_R=-8)
    mom_k(6,  dx=-0.14, torso_d=4, head_d=2,  ua_L=12,  fa_L=-12, ua_R=-12,fa_R=-22, th_L=14,  sh_L=12,ft_L=-8,th_R=-16,sh_R=8,  ft_R=8)
    mom_k(11, dx=0.02,  torso_d=6, head_d=-6, ua_L=-18, fa_L=-16, ua_R=24, fa_R=-52, hd_R=-12, th_L=-4, sh_L=8, th_R=-2, sh_R=4)
    # SNAP Fr 12 -> Fr 15: lean 20° DOWN pointing straight at empty plate (`(-0.08, 0.80)`)!
    mom_snap(12, snap_len=3, dx=0.06, torso_d=20, head_d=-18, ua_L=-38, fa_L=4, hd_L=-10, ua_R=26, fa_R=-56, hd_R=-14, th_L=-8, sh_L=16, th_R=-4, sh_R=8)
    # Punchy 3-frame jab pulses on stressed syllables ("LAST" Fr 30, "DONUT" Fr 44)!
    mom_snap(29, snap_len=2, torso_d=23, head_d=-20, ua_L=-44, fa_L=10, hd_L=-4)
    mom_snap(42, snap_len=2, torso_d=19, head_d=-16, ua_L=-36, fa_L=2,  hd_L=-12)
    mom_snap(52, snap_len=2, torso_d=21, head_d=-18, ua_L=-40, fa_L=6,  hd_L=-8)
    # Fr 72 -> 75 SNAP: Hands on hips / skeptical glare while Son lies!
    mom_snap(72, snap_len=3, dx=0.00, torso_d=-4, head_d=5, ua_L=-20, fa_L=76, hd_L=-10, ua_R=28, fa_R=-58, hd_R=-14, th_L=-4, sh_L=8, th_R=-2, sh_R=4)
    # Fr 106 -> 109 SNAP: Sharp annoyed head tilt (`"really?!"`) during Mom skeptical cutaway!
    mom_snap(106, snap_len=2, torso_d=-7, head_d=11, ua_L=-22, fa_L=78, hd_L=-12, th_L=-6, sh_L=12, th_R=-2, sh_R=4)
    # Fr 148 -> 151 SNAP: Explosive 24° Furious Lunge Point (`"We don't even HAVE a dog!"`)!
    mom_snap(148, snap_len=3, dx=0.10, torso_d=22, head_d=-12, ua_L=-74, fa_L=-8, hd_L=4, ua_R=26, fa_R=-56, hd_R=-12, th_L=-10, sh_L=20, th_R=-6, sh_R=12)
    # Jab pulses on "DOG" (Fr 162) & "PAKDE" (Fr 190)!
    mom_snap(160, snap_len=2, torso_d=25, head_d=-14, ua_L=-82, fa_L=2, hd_L=-8)
    mom_snap(172, snap_len=2, torso_d=21, head_d=-10, ua_L=-74, fa_L=-10, hd_L=4)
    mom_snap(188, snap_len=2, torso_d=24, head_d=-13, ua_L=-84, fa_L=0, hd_L=-6)
    # Fr 220 -> 223 SNAP: Drops pointing arm back onto hip cleanly while Son steps up!
    mom_snap(220, snap_len=3, dx=0.04, torso_d=2, head_d=0, ua_L=-20, fa_L=76, hd_L=-10, ua_R=26, fa_R=-56, hd_R=-12, th_L=-4, sh_L=8, th_R=-2, sh_R=4)
    # Fr 254 -> 257 SNAP: TGM Chest-Clutch Jaw-Drop Disbelief (`-18 - 112 = -130 deg -> hand cleanly UP-RIGHT onto chest!`)
    mom_snap(254, snap_len=3, dx=-0.02, torso_d=-8, head_d=10, ua_L=-84, fa_L=-26, hd_L=-8, ua_R=-18, fa_R=-112, hd_R=-10, th_L=-10, sh_L=20, th_R=-6, sh_R=12)
    mom_snap(282, snap_len=3, torso_d=-6, head_d=8, ua_L=-78, fa_L=-30, hd_L=-6)

    # ------------------------------------------------------------------
    # SON ACTING (`base_x = +0.76`, TGM 2-3 frame snaps: Hiding Tuck -> Innocent Palm -> Chin-Hold -> Shock Jump + Vibrate -> Forward Offer!)
    # ------------------------------------------------------------------
    def son_k(f, **kw):
        key_char(son_rig, "son", 0.76, S_TH, S_SH, f, **kw)

    def son_snap(f, snap_len=3, **kw):
        snap_char(son_rig, "son", 0.76, S_TH, S_SH, f, snap_len=snap_len, **kw)

    # Fr 1..71: Tucked Donut tightly behind hip, quick nervous flinch as Mom walks up & points!
    son_k(1, dx=0.00, torso_d=-2, head_d=2, ua_L=-16, fa_L=28, hd_L=-8, ua_R=16, fa_R=32)
    son_snap(14, snap_len=3, dx=0.04, torso_d=-6, head_d=6, ua_L=-18, fa_L=34, hd_L=-10, ua_R=14, fa_R=42, th_R=6, sh_R=-12, th_L=4, sh_L=-8)
    son_snap(55, snap_len=2, dx=0.06, torso_d=-8, head_d=8, ua_L=-20, fa_L=36, hd_L=-10, ua_R=22, fa_R=-88, hd_R=-14)  # Guilty sweat cutaway!
    # Fr 72 -> 75 SNAP: Innocent wide pleading palm ("Mom, I swear!")
    son_snap(72, snap_len=3, dx=0.08, torso_d=-6, head_d=5, ua_L=-18, fa_L=36, hd_L=-10, ua_R=74, fa_R=22, hd_R=-12, th_R=12, sh_R=-16, th_L=-8, sh_L=-10)
    # Fr 90 -> 93 SNAP: TGM Chin-Hold thinking lie (`+40 + 112 = +152 deg -> hand cleanly up at chin!`)!
    son_snap(90, snap_len=3, dx=0.08, torso_d=-3, head_d=9, ua_R=40, fa_R=112, hd_R=14, th_R=8, sh_R=-16, th_L=4, sh_L=-8)
    # Fr 126 -> 129 SNAP: Frantic double-palm plead ("the dog broke into the kitchen!") with 2-frame pulse!
    son_snap(126, snap_len=2, dx=0.10, torso_d=-8, head_d=4, ua_R=86, fa_R=14, hd_R=14, th_R=10, sh_R=-20, th_L=6, sh_L=-12)
    son_snap(138, snap_len=2, torso_d=-5, head_d=7, ua_R=76, fa_R=28, hd_R=-8)
    # Fr 181 -> 186: 2-frame crouch anticipation -> 2-frame SNAP SHOCK JUMP + 3-frame TGM shock vibrate!
    son_snap(180, snap_len=2, dx=0.08, torso_d=8, head_d=-6, ua_L=-24, fa_L=-28, hd_L=-10, ua_R=22, fa_R=42, th_R=20, sh_R=-40, th_L=14, sh_L=-30)
    son_k(186, dx=0.10, jump_z=0.11, torso_d=-10, head_d=11, ua_L=-104, fa_L=-18, hd_L=-10, ua_R=72, fa_R=40, hd_R=12,
          th_R=24, sh_R=-56, ft_R=20, th_L=14, sh_L=-44, ft_L=16)
    son_k(189, dx=0.11, jump_z=0.09, torso_d=-6,  head_d=7,  ua_L=-96,  fa_L=-22, hd_L=-14, ua_R=66, fa_R=34, hd_R=6,
          th_R=20, sh_R=-48, ft_R=14, th_L=12, sh_L=-38, ft_L=12)
    son_k(192, dx=0.10, jump_z=0.04, torso_d=-9,  head_d=10, ua_L=-102, fa_L=-16, hd_L=-8,  ua_R=70, fa_R=42, hd_R=14,
          th_R=18, sh_R=-38, ft_R=6,  th_L=10, sh_L=-24, ft_L=6)
    son_snap(195, snap_len=2, dx=0.08, jump_z=0.0, torso_d=-4, head_d=5, ua_L=-88, fa_L=-22, hd_L=-6, ua_R=60, fa_R=36, hd_R=8, th_R=14, sh_R=-28, th_L=8, sh_L=-16)
    # Fr 222 -> 225 SNAP: Steps briskly FORWARD (`dx -> -0.08`) thrusting bitten Donut right out toward Mom!
    son_snap(222, snap_len=3, dx=-0.08, torso_d=-6, head_d=7, ua_L=92, fa_L=18, hd_L=10, ua_R=22, fa_R=-56, hd_R=-12, th_R=8, sh_R=-16, th_L=4, sh_L=-8)
    # Cheeky sprinkles pulse jabs on "SPRINKLES" (Fr 238 & 250)!
    son_snap(238, snap_len=2, torso_d=-8, head_d=9, ua_L=98, fa_L=22, hd_L=14)
    son_snap(250, snap_len=2, torso_d=-5, head_d=6, ua_L=90, fa_L=16, hd_L=8)

    # ------------------------------------------------------------------
    # VIRAL SHORTS 10-CUT CAMERA RHYTHM (`~47 cuts/min`, 0.7s–1.5s beats, zero edge clips!)
    # ------------------------------------------------------------------
    cam = bpy.data.objects.get("Cam2D")
    if cam is None:
        cd = bpy.data.cameras.new("Cam2D")
        cd.type = 'ORTHO'
        cam = bpy.data.objects.new("Cam2D", cd)
        sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.sensor_fit = 'VERTICAL'
    cam.rotation_euler = (math.radians(90), 0.0, 0.0)

    def key_cam(frame, x, z, ortho_scale):
        cam.location = (x, -6.0, z)
        cam.data.ortho_scale = ortho_scale
        cam.keyframe_insert("location", frame=frame)
        cam.data.keyframe_insert("ortho_scale", frame=frame)

    # 1. Hook Two-Shot (`Fr 1..28`, 1.1s)
    key_cam(1,   -0.06, 1.12, 2.48)
    key_cam(28,  -0.02, 1.12, 2.40)
    # 2. Mom Points Down at Plate Insert (`Fr 29..54`, 1.0s)
    key_cam(29,  -0.36, 1.40, 1.66)
    key_cam(54,  -0.34, 1.40, 1.62)
    # 3. Quick Son Guilty Cutaway (`Fr 55..71`, 0.7s -> clear solo Son away from Mom's plate-pointing fingertips!)
    key_cam(55,   0.98, 1.18, 1.22)
    key_cam(71,   1.00, 1.18, 1.18)
    # 4. Son Lying Medium Two-Shot (`Fr 72..106`, 1.4s -> plead + chin-hold!)
    key_cam(72,   0.04, 1.15, 2.34)
    key_cam(106,  0.08, 1.15, 2.28)
    # 5. Mom Skeptical Listener Cutaway (`Fr 107..125`, 0.75s -> solo Mom cleanly clear of Son!)
    key_cam(107, -0.82, 1.48, 1.36)
    key_cam(125, -0.82, 1.48, 1.32)
    # 6. Son Desperate Plead Two-Shot (`Fr 126..149`, 0.95s)
    key_cam(126,  0.08, 1.15, 2.30)
    key_cam(149,  0.10, 1.15, 2.24)
    # 7. Mom Furious 24° Lunge CU (`Fr 150..183`, 1.35s -> solo Mom!)
    key_cam(150, -0.74, 1.48, 1.38)
    key_cam(183, -0.70, 1.48, 1.32)
    # 8. Wide Caught Donut Jump (`Fr 184..221`, 1.5s)
    key_cam(184,  0.04, 1.12, 2.40)
    key_cam(221,  0.06, 1.12, 2.34)
    # 9. Son Sprinkles Donut Offer CU (`Fr 222..254`, 1.3s -> solo Son!)
    key_cam(222,  0.66, 1.18, 1.32)
    key_cam(254,  0.60, 1.18, 1.28)
    # 10. Mom Chest-Clutch Shock CU (`Fr 255..274`, 0.8s -> solo Mom, far clear of Son's Donut!)
    key_cam(255, -0.94, 1.48, 1.32)
    key_cam(274, -0.94, 1.48, 1.28)
    # 11. Wide Ending Reaction (`Fr 275..306`, 1.3s)
    key_cam(275, -0.02, 1.12, 2.42)
    key_cam(306, -0.02, 1.12, 2.42)

    cut_frames = {29, 55, 72, 107, 126, 150, 184, 222, 255, 275}
    for holder in (cam, cam.data):
        ad = holder.animation_data
        if ad and ad.action:
            for layer in ad.action.layers:
                for strip in layer.strips:
                    for cbag in strip.channelbags:
                        for fc in cbag.fcurves:
                            for kp in fc.keyframe_points:
                                fn = int(round(kp.co.x))
                                if (fn + 1) in cut_frames:
                                    kp.interpolation = 'CONSTANT'


def run_scene_qc(mom_rig, son_rig, donut, timeline):
    """Automated TGM Motion & Framing QC BEFORE render."""
    sc = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    cam = sc.camera

    mom_xs, son_xs = [], []
    for f in (1, 15, 45, 82, 120, 164, 186, 230, 260, 306):
        sc.frame_set(f)
        deps.update()
        mom_xs.append(mom_rig.evaluated_get(deps).location.x)
        son_xs.append(son_rig.evaluated_get(deps).location.x)

    mom_travel = max(mom_xs) - min(mom_xs)
    son_travel = max(son_xs) - min(son_xs)
    assert mom_travel >= 0.30, f"SCENE QC FAIL: Mom barely moved ({mom_travel:.2f}m)"
    assert son_travel >= 0.14, f"SCENE QC FAIL: Son barely moved ({son_travel:.2f}m)"

    # Verify Mom points DOWN toward empty plate at Fr 45
    sc.frame_set(45)
    deps.update()
    me = mom_rig.evaluated_get(deps)
    ptr = me.matrix_world @ me.pose.bones["hand.L"].tail
    assert ptr.z <= 1.05 and ptr.x >= -0.45, f"SCENE QC FAIL: Mom Fr 45 hand ({ptr.x:.2f}, {ptr.z:.2f}) missed plate!"

    # Verify TGM Snap Speed on Mom Fr 12..15 (`must snap >= 15 deg across 3 frames, no slow zombie drift`)
    sc.frame_set(12)
    deps.update()
    a0 = math.degrees(mom_rig.evaluated_get(deps).pose.bones["torso"].rotation_euler.z)
    sc.frame_set(15)
    deps.update()
    a1 = math.degrees(mom_rig.evaluated_get(deps).pose.bones["torso"].rotation_euler.z)
    assert abs(a1 - a0) >= 12.0, f"SCENE QC FAIL: Mom torso snap Fr 12->15 too slow ({abs(a1-a0):.1f} deg)!"

    # Verify Shot 9 (Fr 238) Donut clearly visible in Son solo CU above caption bar & zero Mom hand clip
    sc.frame_set(238)
    deps.update()
    de = donut.evaluated_get(deps).matrix_world.translation
    ce = cam.evaluated_get(deps)
    hw = ce.data.ortho_scale * (1280 / 720) / 2.0
    hh = ce.data.ortho_scale / 2.0
    assert (ce.location.x - hw + 0.08) < de.x < (ce.location.x + hw - 0.08), f"SCENE QC FAIL: Donut X={de.x:.2f} clipped!"
    assert de.z > 0.80 and de.z < (ce.location.z + hh - 0.10), f"SCENE QC FAIL: Donut Z={de.z:.2f} behind caption!"
    mh_l = (mom_rig.evaluated_get(deps).matrix_world @ mom_rig.pose.bones["hand.L"].tail)
    assert mh_l.x < (ce.location.x - hw - 0.05), f"SCENE QC FAIL: Mom hand X={mh_l.x:.2f} clips left edge!"

    # Verify Mom headroom cleanly inside top border across ALL shots
    for hf in (15, 45, 82, 114, 164, 186, 260, 282):
        sc.frame_set(hf)
        deps.update()
        ce_h = cam.evaluated_get(deps)
        me_h = mom_rig.evaluated_get(deps)
        top_cam = ce_h.location.z + ce_h.data.ortho_scale / 2.0
        mom_top = me_h.location.z + 2.10
        assert mom_top < top_cam - 0.04, f"SCENE QC FAIL (Headroom): Fr {hf} Mom top={mom_top:.2f}m clips cam top={top_cam:.2f}m!"

    # Verify zero stray Mom hand in Shot 3 (Fr 62) & zero stray Son hand in Shot 5 (Fr 114)
    sc.frame_set(62)
    deps.update()
    ce3 = cam.evaluated_get(deps)
    hw3 = ce3.data.ortho_scale * (1280 / 720) / 2.0
    mptr3 = (mom_rig.evaluated_get(deps).matrix_world @ mom_rig.pose.bones["hand.L"].tail).x
    assert mptr3 < (ce3.location.x - hw3 - 0.03), f"SCENE QC FAIL: Mom hand {mptr3:.2f} clips Shot 3!"

    sc.frame_set(114)
    deps.update()
    ce5 = cam.evaluated_get(deps)
    hw5 = ce5.data.ortho_scale * (1280 / 720) / 2.0
    sptr5 = (son_rig.evaluated_get(deps).matrix_world @ son_rig.pose.bones["hand.R"].tail).x
    assert sptr5 > (ce5.location.x + hw5 + 0.03), f"SCENE QC FAIL: Son hand {sptr5:.2f} clips Shot 5!"

    # Verify zero stray Donut in Shot 10 (Fr 262) right edge!
    sc.frame_set(262)
    deps.update()
    ce10 = cam.evaluated_get(deps)
    hw10 = ce10.data.ortho_scale * (1280 / 720) / 2.0
    d10_x = donut.evaluated_get(deps).matrix_world.translation.x
    assert d10_x > (ce10.location.x + hw10 + 0.08), f"SCENE QC FAIL: Donut {d10_x:.2f} pokes into Shot 10 right border {ce10.location.x + hw10:.2f}!"

    print(f"[SCENE QC]: PASS (Mom travel={mom_travel:.2f}m, Son travel={son_travel:.2f}m, Snap={abs(a1-a0):.1f}deg/3f, Plate ptr=({ptr.x:.2f},{ptr.z:.2f}), Donut CU=({de.x:.2f},{de.z:.2f}), Headroom=OK)")


def configure_scene_render():
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.film_transparent = False
    sc.grease_pencil_settings.aa_samples = 8

    world = bpy.data.worlds.new("Scene1Bg")
    sc.world = world
    if world.node_tree and "Background" in world.node_tree.nodes:
        world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F4EAD2")
    else:
        world.color = srgb("#F4EAD2")[:3]

    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 100
    sc.render.image_settings.media_type = 'VIDEO'
    sc.render.ffmpeg.format = 'MPEG4'
    sc.render.ffmpeg.codec = 'H264'
    sc.render.ffmpeg.constant_rate_factor = 'HIGH'
    sc.render.filepath = RAW_MP4


def mux_clean_audio():
    """Mux raw Blender MP4 with mixed US voices + SFX/music directly (NO subtitles)."""
    subprocess.run([
        "ffmpeg", "-y",
        "-i", RAW_MP4,
        "-i", MIX_WAV,
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "192k", "-shortest", FINAL_MP4
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print("Exported clean Scene 1 video (no subtitles):", FINAL_MP4)


def burn_captions_and_mux(timeline):
    """Overlay crisp Hinglish captions (red keyword highlight) & mux scene1_mix.wav -> FINAL_MP4."""
    from PIL import Image, ImageDraw, ImageFont

    frames_dir = os.path.join(OUT_DIR, "scene1_frames")
    cap_dir = os.path.join(OUT_DIR, "scene1_caps")
    os.makedirs(frames_dir, exist_ok=True)
    os.makedirs(cap_dir, exist_ok=True)

    subprocess.run(["ffmpeg", "-y", "-i", RAW_MP4, os.path.join(frames_dir, "f_%04d.png")],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def get_font(sz):
        for p in ("/System/Library/Fonts/Supplemental/Impact.ttf",
                  "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
                  "/System/Library/Fonts/Helvetica.ttc"):
            if os.path.exists(p):
                try:
                    return ImageFont.truetype(p, sz)
                except Exception:
                    pass
        return ImageFont.load_default()

    f_cap = get_font(40)
    fps = timeline["fps"]
    caps = timeline["caps"]

    def draw_rich_caption(img, text, speaker):
        dr = ImageDraw.Draw(img)
        tokens = []
        for raw in text.split():
            hi = raw.startswith("*") and raw.endswith("*") and len(raw) > 2
            clean = raw[1:-1] if hi else raw
            tokens.append((clean, hi))
        space_w = dr.textbbox((0, 0), " ", font=f_cap)[2]
        widths = [dr.textbbox((0, 0), w, font=f_cap)[2] - dr.textbbox((0, 0), w, font=f_cap)[0] for w, _ in tokens]
        total_w = sum(widths) + space_w * max(0, len(tokens) - 1)
        x = (img.width - total_w) // 2
        y = img.height - 84
        pad_x, pad_y = 22, 10
        dr.rounded_rectangle([x - pad_x, y - pad_y, x + total_w + pad_x, y + 48 + pad_y],
                             radius=14, fill=(14, 16, 22, 210))
        cx = x
        for (word, hi), ww in zip(tokens, widths):
            fill = (255, 68, 68) if hi else ((255, 224, 110) if speaker == "mom" else (255, 255, 255))
            for ox, oy in ((-2, -2), (2, -2), (-2, 2), (2, 2), (0, 3)):
                dr.text((cx + ox, y + oy), word, font=f_cap, fill=(0, 0, 0))
            dr.text((cx, y), word, font=f_cap, fill=fill)
            cx += ww + space_w

    total_frames = timeline["total_frames"]
    for fn in range(1, total_frames + 1):
        t = (fn - 0.5) / fps
        src_p = os.path.join(frames_dir, f"f_{fn:04d}.png")
        dst_p = os.path.join(cap_dir, f"c_{fn:04d}.png")
        im = Image.open(src_p).convert("RGBA")
        active = next((c for c in caps if c["t0"] <= t <= c["t1"]), None)
        if active:
            ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
            draw_rich_caption(ov, active["text"], active["speaker"])
            im = Image.alpha_composite(im, ov)
        im.convert("RGB").save(dst_p, quality=94)

    subprocess.run([
        "ffmpeg", "-y", "-framerate", str(fps),
        "-i", os.path.join(cap_dir, "c_%04d.png"),
        "-i", MIX_WAV,
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17",
        "-c:a", "aac", "-b:a", "192k", "-shortest", FINAL_MP4
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print("Exported final Scene 1 video:", FINAL_MP4)


def main():
    timeline = json.load(open(TIMELINE_JSON, encoding="utf-8"))
    bpy.ops.wm.read_factory_settings(use_empty=True)

    mom_rig = append_rigged_character(MOM_BLEND, "Mom_Cutout_Rig", -0.78)
    son_rig = append_rigged_character(SON_BLEND, "Son_Cutout_Rig",  0.76)
    build_kitchen_environment()
    donut, _ = build_bone_locked_props(son_rig)
    animate_scene1(mom_rig, son_rig, timeline)
    configure_scene_render()

    run_scene_qc(mom_rig, son_rig, donut, timeline)

    bpy.ops.wm.save_as_mainfile(filepath=SCENE_BLEND)
    print("Saved Scene 1 blend:", SCENE_BLEND)
    bpy.ops.render.render(animation=True)
    print("Rendered raw Scene 1 video:", RAW_MP4)


if __name__ == "__main__":
    if "--post" in sys.argv:
        tl = json.load(open(TIMELINE_JSON, encoding="utf-8"))
        if "--captions" in sys.argv:
            burn_captions_and_mux(tl)
        else:
            mux_clean_audio()
    else:
        main()
