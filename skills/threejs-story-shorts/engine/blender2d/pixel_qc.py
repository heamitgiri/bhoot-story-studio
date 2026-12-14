"""Rendered Pixel-Level Quality Check (OpenCV + NumPy) for Blender 2D Cutout PNGs & Frames.

Catches visual artifacts across ANY orientation (horizontal, vertical, ±45 deg curves):
1. `pixel_two_line_qc`: Scans 4 orientations (0°, 90°, +45°, -45°) for 'two-lining'
   — parallel dark ink rails (`< 75` luma) separated by a thin bright sliver (`2..8 px`)
   along props, garments, or furniture borders.
2. `run_pixel_suite`: Raises RuntimeError whenever curved/straight two-lining exceeds threshold.
"""

import cv2
import numpy as np


def _scan_dir(gray, ink, dy, dx, min_gap=2, max_gap=8, min_run=10):
    h, w = ink.shape
    hits = np.zeros((h, w), dtype=bool)
    for g in range(min_gap, max_gap + 1):
        # Sample points p - step*dy/dx and p + step*dy/dx across ink walls
        # Shift matrices cleanly within interior slice
        pad = g + 4
        if h <= 2 * pad or w <= 2 * pad:
            continue
        yc, xc = slice(pad, h - pad), slice(pad, w - pad)
        ya, xa = slice(pad - dy * (g // 2 + 2), h - pad - dy * (g // 2 + 2)), slice(pad - dx * (g // 2 + 2), w - pad - dx * (g // 2 + 2))
        yb, xb = slice(pad + dy * (g - g // 2 + 2), h - pad + dy * (g - g // 2 + 2)), slice(pad + dx * (g - g // 2 + 2), w - pad + dx * (g - g // 2 + 2))
        mid_bright = gray[yc, xc] > 95
        side_a = ink[ya, xa] > 0
        side_b = ink[yb, xb] > 0
        hits[yc, xc] |= (mid_bright & side_a & side_b)
    # Keep persistent line runs along perpendicular tangent (-dx, dy)
    # Use small rotated line kernel matching perpendicular edge direction
    if dy == 1 and dx == 0:
        kern = np.ones((1, min_run), np.uint8)
    elif dy == 0 and dx == 1:
        kern = np.ones((min_run, 1), np.uint8)
    elif dy == 1 and dx == 1:
        kern = np.eye(min_run, dtype=np.uint8)[::-1]
    else:
        kern = np.eye(min_run, dtype=np.uint8)
    pers = cv2.erode(hits.astype(np.uint8), kern)
    pers = cv2.dilate(pers, np.ones((3, 3), np.uint8))
    return pers


def _two_line_stats(img_bgr, roi=None, max_double_rail_ratio=0.035):
    if roi is not None:
        x0, y0, x1, y1 = roi
        img_bgr = img_bgr[y0:y1, x0:x1]
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    ink = (gray < 75).astype(np.uint8)
    union = np.zeros_like(ink)
    for dy, dx in ((1, 0), (0, 1), (1, 1), (1, -1)):
        union |= _scan_dir(gray, ink, dy, dx, min_gap=2, max_gap=7, min_run=8)
    num_lbl, labels, stats, _ = cv2.connectedComponentsWithStats(union, connectivity=8)
    double_px = sum(
        int(stats[i, cv2.CC_STAT_AREA]) for i in range(1, num_lbl) if stats[i, cv2.CC_STAT_AREA] >= 18
    )
    total_ink = max(1, int(ink.sum()))
    ratio = double_px / total_ink
    return {
        "ok": ratio <= max_double_rail_ratio,
        "double_px": double_px,
        "total_ink_px": total_ink,
        "ratio": round(ratio, 4),
        "threshold": max_double_rail_ratio,
    }


def pixel_two_line_qc(png_path, roi=None, max_double_rail_ratio=0.035):
    """Detect curved or straight 'two-lining' across 4 directions (0°, 90°, +45°, -45°)."""
    img = cv2.imread(png_path)
    if img is None:
        raise FileNotFoundError(f"Cannot read image: {png_path}")
    return _two_line_stats(img, roi=roi, max_double_rail_ratio=max_double_rail_ratio)


def solid_swap_fill_qc(png_path, min_fill_ratio=0.05):
    """Fail if an isolated hand/foot swap tile has hollow/unfilled white geometry (GP triangulator fail)."""
    img = cv2.imread(png_path)
    if img is None:
        raise FileNotFoundError(f"Cannot read image: {png_path}")
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    b, g, r = img[:, :, 0], img[:, :, 1], img[:, :, 2]
    is_tinted = (np.maximum(np.maximum(b, g), r) - np.minimum(np.minimum(b, g), r)) > 12
    is_mid = (gray >= 45) & (gray <= 242)
    fill_px = int((is_tinted | is_mid).sum())
    ratio = fill_px / max(1, gray.size)
    if ratio < min_fill_ratio:
        raise RuntimeError(f"SOLID SWAP FILL QC FAILED on {png_path}: fill_ratio={ratio:.4f} < {min_fill_ratio} (hollow polygon!)")
    return round(ratio, 4)


def run_pixel_suite(png_path, roi=None, max_double_rail_ratio=0.035):
    res = pixel_two_line_qc(png_path, roi=roi, max_double_rail_ratio=max_double_rail_ratio)
    if not res["ok"]:
        raise RuntimeError(f"PIXEL TWO-LINE QC FAILED on {png_path}: {res}")
    print(f"[PIXEL TWO-LINE QC]: PASS ({png_path}: double_px={res['double_px']}, ratio={res['ratio']} <= {res['threshold']})")
    return res


def uninked_fill_boundary_qc(img_bgr, min_cluster_px=55):
    """Catch un-inked fill-to-fill seams directly in rendered pixels (e.g. un-inked ShoulderBridge clipping Forearm,
    or missing outline where contrasting cloth touches skin/background with zero dark ink wall in between).
    """
    hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    h_ch = hsv[:, :, 0].astype(np.int16)
    s_ch = hsv[:, :, 1].astype(np.int16)
    v_ch = hsv[:, :, 2].astype(np.int16)
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)

    # Ink wall mask dilated by 3px (`< 115 catches thin YUV420p antialiased MP4 ink lines cleanly`)
    ink = (gray < 115).astype(np.uint8)
    ink_band = cv2.dilate(ink, np.ones((7, 7), np.uint8)) > 0

    # Saturated non-white regions (skip neutral cream/floor/white highlights to avoid subtle antialiasing noise)
    tinted = (s_ch >= 42) & (v_ch >= 55) & (v_ch <= 245)
    bgr_i = img_bgr.astype(np.int16)

    uninked = np.zeros(gray.shape, dtype=np.uint8)
    for dy, dx in ((0, 3), (3, 0)):
        ya, xa = slice(0, gray.shape[0] - dy), slice(0, gray.shape[1] - dx)
        yb, xb = slice(dy, gray.shape[0]), slice(dx, gray.shape[1])
        # Circular hue distance `[0..90]` + RGB Euclidean delta
        dh = np.abs(h_ch[ya, xa] - h_ch[yb, xb])
        dh = np.minimum(dh, 180 - dh)
        cdist = np.abs(bgr_i[ya, xa] - bgr_i[yb, xb]).max(axis=2)
        both_tinted = tinted[ya, xa] & tinted[yb, xb]
        no_ink = (~ink_band[ya, xa]) & (~ink_band[yb, xb])
        hit = both_tinted & no_ink & (dh >= 18) & (cdist >= 55)
        uninked[ya, xa] |= hit.astype(np.uint8)

    num_lbl, labels, stats, _ = cv2.connectedComponentsWithStats(uninked, connectivity=8)
    bad_boxes = []
    for i in range(1, num_lbl):
        area = int(stats[i, cv2.CC_STAT_AREA])
        w = int(stats[i, cv2.CC_STAT_WIDTH])
        h = int(stats[i, cv2.CC_STAT_HEIGHT])
        if area >= min_cluster_px and max(w, h) >= 10:
            bad_boxes.append((int(stats[i, cv2.CC_STAT_LEFT]), int(stats[i, cv2.CC_STAT_TOP]), w, h, area))
    return {"ok": len(bad_boxes) == 0, "clusters": bad_boxes}


def garment_side_exit_pixel_qc(img_bgr, min_protrude_px=14):
    """Detect skin-tone thigh pixels bulging LATERALLY outside a bottom-garment (shorts/skirt)
    outer side wall ABOVE that garment half's bottom cuff corner (`user's thigh-out-of-shorts-side-wall signature`).
    """
    hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    h_ch, s_ch, v_ch = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)

    # Character Skin tones (`warm orange/tan/brown: V>=108 distinguishes skin from dark olive/brown shorts V<=96`)
    skin_mask = (((h_ch <= 17) | (h_ch >= 168)) & (s_ch >= 60) & (s_ch <= 190) & (v_ch >= 108) & (v_ch <= 245)).astype(np.uint8)
    H, W = gray.shape
    is_full_frame = H >= 700
    # Lower garment mask: exclude black ink (<30) & keep separate across ink walls (`prevents Shirt merging with Shorts!`)
    ink = (gray < 32).astype(np.uint8)
    garment_raw = ((gray >= 34) & (gray <= 155) & (skin_mask == 0)).astype(np.uint8)
    garment_raw[cv2.dilate(ink, np.ones((3, 3), np.uint8)) > 0] = 0
    if is_full_frame:
        garment_raw[: int(H * 0.56), :] = 0
        garment_raw[int(H * 0.80) :, :] = 0

    num_lbl, labels, stats, _ = cv2.connectedComponentsWithStats(garment_raw, connectivity=8)
    bad_hits = []
    for i in range(1, num_lbl):
        area = int(stats[i, cv2.CC_STAT_AREA])
        x0 = int(stats[i, cv2.CC_STAT_LEFT])
        y0 = int(stats[i, cv2.CC_STAT_TOP])
        bw = int(stats[i, cv2.CC_STAT_WIDTH])
        bh = int(stats[i, cv2.CC_STAT_HEIGHT])
        if area < 900 or bw < 45 or bh < 35:
            continue
        # Skip upper blue/purple shirt panels if any peek below 0.56*H (`thigh exits bottom garment, not upper chest sleeve`)
        mean_h = cv2.mean(h_ch, (labels == i).astype(np.uint8))[0]
        if is_full_frame and (98 <= mean_h <= 145) and (y0 + bh < int(H * 0.68)):
            continue
        g_mask = (labels == i)
        # Inspect side-wall band cleanly below waist/belly overhang (`50%..84%` in full body, `35%..84%` in tight shorts crop)
        top_frac = 0.50 if is_full_frame else 0.35
        y_start = y0 + int(top_frac * bh)
        y_end = max(y_start + 1, y0 + int(0.84 * bh))
        lateral_bad = 0
        sample_box = None
        for yy in range(y_start, y_end):
            gx = np.where(g_mask[yy])[0]
            if gx.size < 14:
                continue
            gx_min, gx_max = int(gx[0]), int(gx[-1])
            right_strip = skin_mask[yy, min(W, gx_max + 2) : min(W, gx_max + 40)]
            left_strip = skin_mask[yy, max(0, gx_min - 39) : max(0, gx_min - 1)]
            if right_strip.size >= min_protrude_px and right_strip[:8].any() and int(right_strip.sum()) >= min_protrude_px:
                # Garment outer leg wall must continue >= 14px DOWN below this row (`side-wall burst, not tilted skirt hem!`)
                right_wall_y = np.where(g_mask[:, max(x0, gx_max - 22) : gx_max + 1])[0]
                if right_wall_y.size > 0 and int(right_wall_y.max()) >= yy + 14:
                    lateral_bad += 1
                    if sample_box is None:
                        sample_box = (gx_max - 10, max(0, yy - 15), 48, 36)
            if left_strip.size >= min_protrude_px and left_strip[-8:].any() and int(left_strip.sum()) >= min_protrude_px:
                left_wall_y = np.where(g_mask[:, gx_min : min(W, gx_min + 23)])[0]
                if left_wall_y.size > 0 and int(left_wall_y.max()) >= yy + 14:
                    lateral_bad += 1
                    if sample_box is None:
                        sample_box = (max(0, gx_min - 38), max(0, yy - 15), 48, 36)
        if lateral_bad >= 10 and sample_box is not None:
            bad_hits.append((*sample_box, lateral_bad))
    return {"ok": len(bad_hits) == 0, "hits": bad_hits}


def post_render_video_qc(source_path, sample_every=3, max_double_rail_ratio=0.042, annotate_fail_path=None):
    """Run automated visual QC directly on rendered MP4 video OR a directory of PNG frames (or single PNG).

    Verifies every sampled frame against:
      1) `pixel_two_line_qc` (parallel double ink walls),
      2) `uninked_fill_boundary_qc` (un-inked ShoulderBridge / cloth clipping across contrasting skin),
      3) `garment_side_exit_pixel_qc` (legs/skin popping out side wall of shorts/skirt above bottom hem).
    Raises RuntimeError with exact failing frame indices & optional annotated crop PNG.
    """
    import glob
    import os

    frames = []
    if os.path.isdir(source_path):
        pngs = sorted(glob.glob(os.path.join(source_path, "*.png")))
        for idx, p in enumerate(pngs):
            if idx % max(1, sample_every) == 0 or idx == len(pngs) - 1:
                img = cv2.imread(p)
                if img is not None:
                    frames.append((os.path.basename(p), img))
    elif source_path.lower().endswith((".png", ".jpg", ".jpeg")):
        img = cv2.imread(source_path)
        if img is None:
            raise FileNotFoundError(f"Cannot read image: {source_path}")
        frames.append((os.path.basename(source_path), img))
    else:
        cap = cv2.VideoCapture(source_path)
        if not cap.isOpened():
            raise RuntimeError(f"Cannot open video for QC: {source_path}")
        fidx = 0
        while True:
            ok, img = cap.read()
            if not ok:
                break
            if fidx % max(1, sample_every) == 0:
                frames.append((f"frame_{fidx + 1:03d}", img))
            fidx += 1
        cap.release()

    if not frames:
        raise RuntimeError(f"POST-VIDEO QC FAILED: 0 frames decoded from {source_path}")

    fails = []
    first_bad_img = None
    first_bad_boxes = []
    for tag, img in frames:
        # 1. Double-line check (in-memory via shared helper)
        t_res = _two_line_stats(img, max_double_rail_ratio=max_double_rail_ratio)
        if not t_res["ok"]:
            fails.append((tag, f"two-line ratio={t_res['ratio']:.4f} > {max_double_rail_ratio}"))

        # 2. Un-inked skin<->cloth clip check
        u_res = uninked_fill_boundary_qc(img)
        if not u_res["ok"]:
            fails.append((tag, f"un-inked cloth/skin clip clusters={u_res['clusters']}"))
            if first_bad_img is None:
                first_bad_img = img.copy()
                first_bad_boxes = [b[:4] for b in u_res["clusters"]]

        # 3. Garment side-wall leg protrusion check
        g_res = garment_side_exit_pixel_qc(img)
        if not g_res["ok"]:
            fails.append((tag, f"garment side-wall skin protrusion={g_res['hits']}"))
            if first_bad_img is None:
                first_bad_img = img.copy()
                first_bad_boxes = [b[:4] for b in g_res["hits"]]

    if fails:
        if annotate_fail_path and first_bad_img is not None:
            for (x, y, w, h) in first_bad_boxes:
                cv2.rectangle(first_bad_img, (x, y), (x + w, y + h), (0, 0, 255), 3)
            cv2.imwrite(annotate_fail_path, first_bad_img)
        raise RuntimeError(f"POST-RENDER VIDEO QC FAILED on {source_path} ({len(fails)}/{len(frames)} sampled frames failed): {fails[:5]}")

    print(f"[POST-RENDER VIDEO QC]: PASS ({source_path}: {len(frames)} frames scanned — 0 two-line/un-inked-clip/garment-side-exit flaws)")
    return {"ok": True, "frames_checked": len(frames)}
