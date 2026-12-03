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
