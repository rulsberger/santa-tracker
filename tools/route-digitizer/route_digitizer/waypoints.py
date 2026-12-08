"""Build a route from hand-placed, ordered waypoints by snapping them to the street network.

Each waypoint snaps to the nearest street node; consecutive waypoints are joined by the shortest street path.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import networkx as nx
import numpy as np
from scipy.spatial import cKDTree

from .georef import lonlat_to_xy


@dataclass
class WaypointRoute:
    coords: np.ndarray  # UTM polyline
    pieces: list  # (street, length_m) between junctions or street-name changes
    snap_m: list  # snap distance per waypoint
    skipped: int  # waypoints that snapped to the node already reached
    waypoints_xy: np.ndarray  # UTM, as placed
    snapped_xy: np.ndarray  # UTM, at the street node each snapped to
    off_network: int = 0  # waypoints farther than the threshold from any street, joined by straight lines


def read_waypoints(shp: Path, day_prefix: str) -> list[tuple[float, float]]:
    """(lon, lat) of the points whose `Day` field starts with `day_prefix`, sorted by `Order_`."""
    import shapefile  # pyshp

    reader = shapefile.Reader(str(shp))
    fields = [f[0] for f in reader.fields[1:]]
    day_i, order_i = fields.index("Day"), fields.index("Order_")
    rows = [
        (rec[order_i], shape.points[0])
        for rec, shape in zip(reader.records(), reader.shapes())
        if str(rec[day_i]).lower().startswith(day_prefix.lower()) and shape.points
    ]
    if not rows:
        raise ValueError(f"No waypoints whose Day starts with {day_prefix!r} in {shp}")
    return [(float(p[0]), float(p[1])) for _, p in sorted(rows, key=lambda r: r[0])]


def route_through_waypoints(
    fine: nx.MultiGraph, lonlat: list[tuple[float, float]], off_network_m: float = 25.0
) -> WaypointRoute:
    nodes = list(fine.nodes)
    tree = cKDTree(np.array([[fine.nodes[n]["x"], fine.nodes[n]["y"]] for n in nodes]))
    xy = np.column_stack(lonlat_to_xy(*np.array(lonlat).T))
    dist, idx = tree.query(xy)
    snapped = [nodes[i] for i in idx]

    simple = nx.Graph()
    best: dict = {}
    for a, b, key, data in fine.edges(keys=True, data=True):
        pair = frozenset((a, b))
        if pair not in best or data["length"] < best[pair][1]["length"]:
            best[pair] = (key, data)
        simple.add_edge(a, b, length=best[pair][1]["length"])

    snapped_xy = np.array([[fine.nodes[n]["x"], fine.nodes[n]["y"]] for n in snapped])
    on = [d <= off_network_m for d in dist]
    # On-network waypoints sit at their street node; off-network ones keep their placed position.
    point = [snapped_xy[i] if on[i] else xy[i] for i in range(len(xy))]

    parts: list[np.ndarray] = [np.array([point[0]])]
    pieces: list[tuple[str, float]] = []
    skipped = 0
    for i in range(1, len(point)):
        if on[i - 1] and on[i]:
            a, b = snapped[i - 1], snapped[i]
            if a == b:
                skipped += 1
                continue
            try:
                leg = nx.shortest_path(simple, a, b, weight="length")
            except nx.NetworkXNoPath as exc:
                raise ValueError(f"No street path between waypoints {i} and {i + 1}") from exc
            cur_name, cur_len = None, 0.0
            for n, m in zip(leg, leg[1:]):
                _, data = best[frozenset((n, m))]
                coords = data["coords"] if data["start"] == n else data["coords"][::-1]
                parts.append(coords[1:])
                if cur_name is not None and (data["name"] != cur_name or fine.degree(n) != 2):
                    pieces.append((cur_name, cur_len))
                    cur_len = 0.0
                cur_name, cur_len = data["name"], cur_len + data["length"]
            pieces.append((cur_name, cur_len))
        else:
            # Missing from the street network, so join the two points directly.
            straight = float(np.hypot(*(point[i] - point[i - 1])))
            if straight > 0:
                parts.append(np.array([point[i]]))
                pieces.append(("", straight))
    coords_xy = np.vstack(parts)
    if len(coords_xy) < 2:
        raise ValueError("Waypoints did not produce a route")
    return WaypointRoute(coords_xy, pieces, [float(d) for d in dist], skipped, xy, snapped_xy, sum(not o for o in on))