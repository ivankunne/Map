"""
Extract wall geometry from the raster floorplan.

The architectural sheet draws walls as solid black fills; text, door swings,
stairs, dimension lines and window frames are thin strokes. A morphological
opening removes everything thinner than the kernel, leaving only walls,
columns and window jambs. The remaining mask is merged into axis-aligned
rectangles (greedy meshing) and written as plan-pixel rects, so the app's
calibration (plan px -> metres) stays the single source of truth.

Usage:
  python3 scripts/extract_walls.py public/plans/plattegrond-3e-verdieping.jpg \
      src/data/layout/plan-3e-verdieping.walls.json [debug.png]

Requires: opencv-python, numpy
"""
import json
import sys

import cv2
import numpy as np

# Region of the sheet that contains the building (excludes title block,
# dimension chains, street names and the logo).
CROP = (405, 135, 2195, 1362)  # x0, y0, x1, y1 in plan px
DARK_THRESHOLD = 90            # grey value below which a pixel counts as ink
OPEN_KERNEL = 4                # strokes thinner than this (px) are removed
MIN_COMPONENT_AREA = 60        # drop isolated specks (px^2)
CELL = 2                       # meshing grid in px (~4 cm)


def build_mask(path):
    image = cv2.imread(path)
    if image is None:
        raise SystemExit(f"Cannot read {path}")
    grey = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    ink = (grey < DARK_THRESHOLD).astype(np.uint8)
    walls = cv2.morphologyEx(ink, cv2.MORPH_OPEN, np.ones((OPEN_KERNEL, OPEN_KERNEL), np.uint8))

    x0, y0, x1, y1 = CROP
    region = np.zeros_like(walls)
    region[y0:y1, x0:x1] = 1
    walls &= region

    count, labels, stats, _ = cv2.connectedComponentsWithStats(walls, connectivity=8)
    keep = np.zeros(count, dtype=bool)
    keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= MIN_COMPONENT_AREA
    return image, keep[labels]


def greedy_rects(mask):
    """Merge a boolean grid into maximal-width-then-height rectangles."""
    h, w = mask.shape
    used = np.zeros_like(mask, dtype=bool)
    rects = []
    for y in range(h):
        x = 0
        while x < w:
            if not mask[y, x] or used[y, x]:
                x += 1
                continue
            x_end = x
            while x_end < w and mask[y, x_end] and not used[y, x_end]:
                x_end += 1
            y_end = y + 1
            while y_end < h and mask[y_end, x:x_end].all() and not used[y_end, x:x_end].any():
                y_end += 1
            used[y:y_end, x:x_end] = True
            rects.append((x, y, x_end - x, y_end - y))
            x = x_end
    return rects


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    src, out = sys.argv[1], sys.argv[2]
    debug = sys.argv[3] if len(sys.argv) > 3 else None

    image, mask = build_mask(src)
    h, w = mask.shape
    gh, gw = h // CELL, w // CELL
    cells = mask[: gh * CELL, : gw * CELL].reshape(gh, CELL, gw, CELL).mean(axis=(1, 3)) >= 0.5
    rects = [
        [x * CELL, y * CELL, rw * CELL, rh * CELL]
        for x, y, rw, rh in greedy_rects(cells)
        if rw * rh >= 2
    ]

    with open(out, "w") as fh:
        json.dump({"source": src.split("/")[-1], "unit": "plan-px", "rects": rects}, fh, separators=(",", ":"))
    print(f"{len(rects)} wall rects -> {out}")

    if debug:
        overlay = (image // 3 + 170).astype(np.uint8)
        for x, y, rw, rh in rects:
            cv2.rectangle(overlay, (x, y), (x + rw - 1, y + rh - 1), (40, 40, 220), -1)
        cv2.imwrite(debug, overlay)


if __name__ == "__main__":
    main()
