"""Route pixel extraction from the map image."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def load_rgb(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGB")).astype(np.int16)


def black_mask(rgb: np.ndarray, max_level: int = 85, max_chroma: int = 40) -> np.ndarray:
    """Near-black, neutral pixels: the main route line, arrowheads and large labels."""
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    return (mx < max_level) & ((mx - mn) < max_chroma)


def red_mask(rgb: np.ndarray) -> np.ndarray:
    """Saturated red used for secondary legs; parcel lines are paler so they fall out."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return (r > 170) & (g < 70) & (b < 70)


def apply_ignore(mask: np.ndarray, boxes: list[list[int]]) -> np.ndarray:
    """Blank out [x0, y0, x1, y1] pixel boxes (title text, legend, labels)."""
    out = mask.copy()
    for x0, y0, x1, y1 in boxes:
        out[y0:y1, x0:x1] = False
    return out


def clean(mask: np.ndarray, min_size: int = 200) -> np.ndarray:
    """Drop specks that are not part of a drawn line."""
    labels, n = ndi.label(mask, structure=np.ones((3, 3)))
    sizes = ndi.sum(mask, labels, range(1, n + 1))
    keep = np.concatenate([[False], sizes >= min_size])
    return keep[labels]


def find_marker(rgb: np.ndarray, kind: str) -> tuple[float, float]:
    """Centroid of the large START (blue) or END (red) disc, in pixel coordinates."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    if kind == "start":
        m = (b > 110) & (r < 80) & (g < 100) & (b - r > 60)
    elif kind == "end":
        m = (r > 190) & (g < 60) & (b < 70)
    else:
        raise ValueError(kind)
    labels, n = ndi.label(m)
    if n == 0:
        raise ValueError(f"No {kind} marker found")
    sizes = ndi.sum(m, labels, range(1, n + 1))
    best = int(np.argmax(sizes)) + 1
    cy, cx = ndi.center_of_mass(m, labels, best)
    return float(cx), float(cy)
