"""Compose Mom Modular 2D Cutout Design Sheet & 2x Zoom QC Strip from Blender renders."""

import os
from PIL import Image, ImageDraw, ImageFont

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(THIS_DIR, "out")
PARTS_DIR = os.path.join(OUT_DIR, "parts")


def get_font(size):
    for p in (
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/SFNSDisplay.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ):
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def paste_fit(sheet, png_path, box_x, box_y, box_w, box_h):
    im = Image.open(png_path).convert("RGBA")
    scale = min(box_w / im.width, box_h / im.height)
    nw, nh = max(1, int(im.width * scale)), max(1, int(im.height * scale))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    px = box_x + (box_w - nw) // 2
    py = box_y + (box_h - nh) // 2
    sheet.paste(im, (px, py), im)


def make_design_sheet():
    W, H = 2880, 1080
    sheet = Image.new("RGBA", (W, H), (247, 248, 251, 255))
    draw = ImageDraw.Draw(sheet)

    f_title = get_font(30)
    f_sub = get_font(22)
    f_lbl = get_font(21)

    draw.text((48, 34), "MOM CHARACTER — STEP 2 MODULAR 2D CUTOUT DESIGN (BLENDER 5.3 GP v3)", fill=(24, 28, 38, 255), font=f_title)
    draw.text((48, 74), "18-Part Bone-Ready Cutout | Front + 3/4 Left + 3/4 Right | ZERO Armature Weights | Seamless Socket Joints", fill=(86, 94, 112, 255), font=f_sub)

    panels = [
        ("mom_cutout_front.png",      "1. FRONT VIEW (0° Rest)"),
        ("mom_cutout_34l.png",        "2. 3/4 LEFT LOOK (New)"),
        ("mom_cutout_34r.png",        "3. 3/4 RIGHT LOOK (Ref)"),
        ("mom_cutout_bent_proof.png", "4. JOINT-SOCKET BEND PROOF"),
        ("mom_cutout_exploded.png",   "5. EXPLODED 18-PART KIT"),
    ]
    pw = 524
    gap = 34
    x0 = (W - (5 * pw + 4 * gap)) // 2
    for idx, (fname, label) in enumerate(panels):
        bx = x0 + idx * (pw + gap)
        by = 128
        bh = 820
        draw.rounded_rectangle([bx, by, bx + pw, by + bh], radius=16, fill=(255, 255, 255, 255), outline=(224, 228, 236, 255), width=2)
        paste_fit(sheet, os.path.join(PARTS_DIR, fname), bx + 12, by + 12, pw - 24, bh - 24)
        tb = draw.textbbox((0, 0), label, font=f_lbl)
        tw = tb[2] - tb[0]
        draw.text((bx + (pw - tw) // 2, by + bh + 22), label, fill=(28, 32, 44, 255), font=f_lbl)

    # Color Palette Strip bottom-right (TGM Cartoon Mom Swatches + Purple Iris!)
    palette = ["#3B869E", "#502C6C", "#AE7D54", "#0D0C0E", "#E58B8E", "#7E229E"]
    px0 = W - 460
    draw.text((px0, H - 56), "PALETTE:", fill=(70, 76, 90, 255), font=get_font(18))
    for i, hx in enumerate(palette):
        cx = px0 + 108 + i * 54
        cy = H - 46
        r = 18
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hx, outline=(32, 32, 40, 255), width=2)

    out_path = os.path.join(OUT_DIR, "mom_cutout_design_sheet.png")
    sheet.convert("RGB").save(out_path, quality=95)
    print("Saved:", out_path)


def make_zoom_qc():
    W, H = 2360, 1080
    sheet = Image.new("RGBA", (W, H), (34, 32, 36, 255))
    draw = ImageDraw.Draw(sheet)
    f_title = get_font(28)
    f_lbl = get_font(19)

    draw.text((40, 24), "MOM 2x ZOOM QC — FRONT, 3/4 LEFT, 3/4 RIGHT, STRAIGHT JOINTS & BENT PROOF", fill=(245, 246, 250, 255), font=f_title)
    items = [
        ("mom_zoom_face_front.png",    "1. FRONT FACE / PURPLE EYES"),
        ("mom_zoom_face_34l.png",      "2. 3/4 LEFT / BUST / FLIP BOB"),
        ("mom_zoom_face_34.png",       "3. 3/4 RIGHT / BUST / FLIP BOB"),
        ("mom_zoom_straight_limbs.png","4. 0° STRAIGHT JOINTS"),
        ("mom_zoom_bent_arm.png",      "5. 106° BENT ARM PROOF"),
    ]
    cw, ch = 432, 860
    gap = 24
    x0 = (W - (5 * cw + 4 * gap)) // 2
    for idx, (fname, lbl) in enumerate(items):
        bx = x0 + idx * (cw + gap)
        by = 85
        draw.rounded_rectangle([bx, by, bx + cw, by + ch], radius=12, fill=(244, 246, 250, 255))
        paste_fit(sheet, os.path.join(PARTS_DIR, fname), bx + 8, by + 8, cw - 16, ch - 16)
        tb = draw.textbbox((0, 0), lbl, font=f_lbl)
        tw = tb[2] - tb[0]
        draw.text((bx + (cw - tw) // 2, by + ch + 22), lbl, fill=(235, 238, 245, 255), font=f_lbl)

    out_path = os.path.join(OUT_DIR, "mom_zoom_qc.png")
    sheet.convert("RGB").save(out_path, quality=94)
    print("Saved:", out_path)


if __name__ == "__main__":
    make_design_sheet()
    make_zoom_qc()
