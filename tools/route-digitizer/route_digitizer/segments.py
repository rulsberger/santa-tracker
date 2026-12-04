"""Split the ordered route into progress segments: intersection to intersection, long blocks subdivided.

Segments are defined by distance along the route, so a street driven twice gets two separate segments
and "visited" can be decided by how far along the route the sleigh has been.
"""

from __future__ import annotations

import math

import numpy as np

from .order import Arc, Chain


def _length(coords: np.ndarray) -> float:
    return float(np.hypot(*np.diff(coords, axis=0).T).sum()) if len(coords) > 1 else 0.0


def chainage_m(lonlat: list[list[float]]) -> float:
    """Route length using the same equirectangular metric as the app's `Route` class."""
    earth, deg = 6371008.8, math.pi / 180
    cos_lat = math.cos(lonlat[0][1] * deg)
    pts = np.array([[(lon - lonlat[0][0]) * deg * earth * cos_lat, (lat - lonlat[0][1]) * deg * earth] for lon, lat in lonlat])
    return _length(pts)


def build_segments(
    arcs: list[Arc],
    chains: list[Chain],
    arc_lengths: list[float],
    prefix: str,
    max_m: float = 100.0,
    min_m: float = 10.0,
    scale: float = 1.0,
) -> list[dict]:
    """Return [{id, street, startM, endM}] covering the route end to end with no gaps.

    Each arc (street piece between two intersections) becomes one segment, or equal parts if it exceeds
    `max_m`. Arcs shorter than `min_m` are folded into the previous arc of the same street to avoid noise.
    """
    ranges: list[list] = []  # [start, end, street] per arc, short arcs folded into the previous one
    pos = 0.0
    for arc, raw in zip(arcs, arc_lengths):
        length = raw * scale  # scale maps UTM metres onto the app's chainage metric
        if length <= 0:
            continue
        names = sorted(n for n in chains[arc.chain].names if n)
        street = names[0] if names else ""
        end = pos + length
        if length < min_m and ranges and ranges[-1][2] == street:
            ranges[-1][1] = end
        else:
            ranges.append([pos, end, street])
        pos = end
    # Subdividing after merging keeps every segment within max_m.
    segments: list[dict] = []
    for start, end, street in ranges:
        parts = max(1, math.ceil((end - start) / max_m))
        for i in range(parts):
            segments.append(
                {
                    "street": street,
                    "startM": round(start + (end - start) * i / parts, 1),
                    "endM": round(start + (end - start) * (i + 1) / parts, 1),
                }
            )
    for n, seg in enumerate(segments):
        seg["id"] = f"{prefix}-{n:04d}"
    return [{"id": s["id"], "street": s["street"], "startM": s["startM"], "endM": s["endM"]} for s in segments]
