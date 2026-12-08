"""Overlay rendering for human review."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from .georef import Georef


def _poly_to_px(georef: Georef, xy: np.ndarray) -> list[tuple[float, float]]:
    return [tuple(p) for p in georef.xy_to_pixel(xy)]


def draw_graph(image: Path, georef: Georef, graph, out: Path, color=(0, 90, 255), width: int = 2) -> None:
    """Draw every OSM edge (UTM geometry) over the map; used to check the georeference."""
    im = Image.open(image).convert("RGB")
    draw = ImageDraw.Draw(im)
    for u, v, data in graph.edges(data=True):
        geom = data.get("geometry")
        if geom is not None:
            xy = np.array(geom.coords)
        else:
            xy = np.array([[graph.nodes[u]["x"], graph.nodes[u]["y"]], [graph.nodes[v]["x"], graph.nodes[v]["y"]]])
        draw.line(_poly_to_px(georef, xy), fill=color, width=width)
    im.save(out)


def draw_route(
    image: Path,
    georef: Georef,
    route_xy: np.ndarray,
    out: Path,
    extra_lines: list[tuple[np.ndarray, tuple[int, int, int]]] | None = None,
    markers: list[tuple[np.ndarray, tuple[int, int, int]]] | None = None,
) -> None:
    """Draw the digitized route (UTM xy polyline) over the source map in bright colour."""
    im = Image.open(image).convert("RGB")
    draw = ImageDraw.Draw(im)
    for xy, color in extra_lines or []:
        draw.line(_poly_to_px(georef, xy), fill=color, width=3)
    px = _poly_to_px(georef, route_xy)
    n = len(px)
    for i in range(n - 1):
        t = i / max(n - 2, 1)
        draw.line([px[i], px[i + 1]], fill=(int(255 * t), 40, int(255 * (1 - t))), width=4)
    for xy, color in markers or []:
        x, y = georef.xy_to_pixel(np.atleast_2d(xy))[0]
        draw.ellipse([x - 12, y - 12, x + 12, y + 12], outline=color, width=4)
    im.save(out)


def draw_waypoint_review(fine, route_xy: np.ndarray, waypoints_xy: np.ndarray, snapped_xy: np.ndarray, out: Path, px_per_m: float = 0.5) -> None:
    """Street network (grey), snapped route (blue), waypoints (red) joined to where they snapped (orange)."""
    lo = np.minimum(route_xy.min(axis=0), waypoints_xy.min(axis=0)) - 40
    hi = np.maximum(route_xy.max(axis=0), waypoints_xy.max(axis=0)) + 40
    size = ((hi - lo) * px_per_m).astype(int)

    def px(a):
        a = np.atleast_2d(a)
        return [((x - lo[0]) * px_per_m, (hi[1] - y) * px_per_m) for x, y in a]

    im = Image.new("RGB", (int(size[0]), int(size[1])), "white")
    d = ImageDraw.Draw(im)
    for _, _, data in fine.edges(data=True):
        d.line(px(data["coords"]), fill=(200, 200, 200), width=1)
    d.line(px(route_xy), fill=(0, 90, 255), width=3)
    for i, (w, s) in enumerate(zip(waypoints_xy, snapped_xy), start=1):
        (wx, wy), (sx, sy) = px(w)[0], px(s)[0]
        d.line([(wx, wy), (sx, sy)], fill=(255, 140, 0), width=2)
        d.ellipse([wx - 3, wy - 3, wx + 3, wy + 3], fill=(220, 0, 0))
        if i % 5 == 0 or np.hypot(*(w - s)) > 25:
            d.text((wx + 4, wy - 4), str(i), fill=(0, 0, 0))
    out.parent.mkdir(exist_ok=True)
    im.save(out)
