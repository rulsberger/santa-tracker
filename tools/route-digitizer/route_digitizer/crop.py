"""Helper for picking control points: crop a region of the map and draw a labelled pixel grid."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw


def crop_with_grid(image: Path, box: tuple[int, int, int, int], out: Path, step: int = 50, scale: int = 1) -> None:
    """Save the crop `box` (x0, y0, x1, y1 in source pixels) with grid lines labelled in source pixels."""
    im = Image.open(image).convert("RGB").crop(box)
    if scale != 1:
        im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    draw = ImageDraw.Draw(im)
    x0, y0, x1, y1 = box
    for x in range((x0 // step + 1) * step, x1, step):
        px = (x - x0) * scale
        draw.line([(px, 0), (px, im.height)], fill=(0, 120, 255), width=1)
        draw.text((px + 2, 2), str(x), fill=(0, 0, 200))
    for y in range((y0 // step + 1) * step, y1, step):
        py = (y - y0) * scale
        draw.line([(0, py), (im.width, py)], fill=(0, 120, 255), width=1)
        draw.text((2, py + 2), str(y), fill=(0, 0, 200))
    im.save(out)
