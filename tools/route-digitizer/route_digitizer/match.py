"""Match the extracted route mask onto a fine-grained OSM street graph and read direction from arrowheads."""

from __future__ import annotations

import networkx as nx
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely.geometry import LineString
from shapely.ops import substring
from skimage.morphology import skeletonize

from .georef import Georef
from .network import edge_name


def edge_geometry(graph, u, v, k) -> LineString:
    data = graph.edges[u, v, k]
    geom = data.get("geometry")
    if geom is not None:
        return geom
    return LineString([(graph.nodes[u]["x"], graph.nodes[u]["y"]), (graph.nodes[v]["x"], graph.nodes[v]["y"])])


def _orient(graph, u, v, k) -> LineString:
    """Geometry that runs from node u to node v."""
    geom = edge_geometry(graph, u, v, k)
    start = np.array([graph.nodes[u]["x"], graph.nodes[u]["y"]])
    first = np.array(geom.coords[0])
    last = np.array(geom.coords[-1])
    if np.linalg.norm(first - start) <= np.linalg.norm(last - start):
        return geom
    return LineString(list(geom.coords)[::-1])


def unique_edges(graph):
    """Each undirected street segment once as (u, v, k)."""
    seen = set()
    for u, v, k in graph.edges(keys=True):
        pair = frozenset((u, v))
        sig = (pair, round(edge_geometry(graph, u, v, k).length, 1))
        if sig in seen:
            continue
        seen.add(sig)
        yield (u, v, k)


def build_fine_graph(graph, step_m: float = 12.0) -> nx.MultiGraph:
    """Split every street segment into ~step_m pieces so partial coverage is representable.

    Each fine edge stores `coords` (UTM, oriented from its `start` node), `length` and the street `name`.
    """
    fine = nx.MultiGraph()
    for u, v, k in unique_edges(graph):
        geom = _orient(graph, u, v, k)
        length = geom.length
        if length < 0.5:
            continue
        n = max(int(round(length / step_m)), 1)
        if u == v:
            n = max(n, 3)
        cuts = [length * i / n for i in range(n + 1)]
        ids = [u] + [("m", u, v, k, i) for i in range(1, n)] + [v]
        name = edge_name(graph.edges[u, v, k])
        for i in range(n):
            seg = substring(geom, cuts[i], cuts[i + 1]) if n > 1 else geom
            coords = np.array(seg.coords)
            a, b = ids[i], ids[i + 1]
            for node, pt in ((a, coords[0]), (b, coords[-1])):
                if node not in fine:
                    fine.add_node(node, x=float(pt[0]), y=float(pt[1]))
            fine.add_edge(a, b, key=(u, v, k, i), start=a, coords=coords, length=float(seg.length), name=name)
    return fine


def _sample(coords: np.ndarray, sample_m: float) -> tuple[np.ndarray, np.ndarray]:
    """Points every ~sample_m along a polyline plus the unit tangent at each point."""
    seg = np.diff(coords, axis=0)
    seg_len = np.hypot(seg[:, 0], seg[:, 1])
    cum = np.concatenate([[0], np.cumsum(seg_len)])
    total = cum[-1]
    n = max(int(total / sample_m), 2)
    s = np.linspace(0, total, n + 1)
    pts = np.column_stack([np.interp(s, cum, coords[:, 0]), np.interp(s, cum, coords[:, 1])])
    idx = np.clip(np.searchsorted(cum, s, side="right") - 1, 0, len(seg) - 1)
    tan = seg[idx] / np.maximum(seg_len[idx], 1e-9)[:, None]
    return pts, tan


def score_fine_edges(
    fine: nx.MultiGraph,
    georef: Georef,
    skel: np.ndarray,
    tol_px: float = 16.0,
    sample_m: float = 2.0,
    min_coverage: float = 0.6,
    bridge_coverage: float = 0.3,
    min_component_m: float = 40.0,
    exclude_streets: set[str] | None = None,
) -> None:
    """Set `coverage` and `traveled` on every fine edge."""
    dist = ndi.distance_transform_edt(~skel)
    h, w = skel.shape
    excluded = exclude_streets or set()
    for a, b, key, data in fine.edges(keys=True, data=True):
        pts, _ = _sample(data["coords"], sample_m)
        px = georef.xy_to_pixel(pts)
        xi = np.clip(np.round(px[:, 0]).astype(int), 0, w - 1)
        yi = np.clip(np.round(px[:, 1]).astype(int), 0, h - 1)
        inside = (px[:, 0] >= 0) & (px[:, 0] < w) & (px[:, 1] >= 0) & (px[:, 1] < h)
        hit = inside & (dist[yi, xi] <= tol_px)
        data["coverage"] = float(hit.mean())
        data["traveled"] = data["coverage"] >= min_coverage and data["name"] not in excluded

    # Bridge short, weakly covered pieces that join two traveled pieces (label or arrowhead occlusion).
    for _ in range(2):
        touched = {n for a, b, d in fine.edges(data=True) if d["traveled"] for n in (a, b)}
        changed = False
        for a, b, key, data in fine.edges(keys=True, data=True):
            if data["traveled"] or data["coverage"] < bridge_coverage or data["name"] in excluded:
                continue
            if a in touched and b in touched and a != b:
                data["traveled"] = True
                changed = True
        if not changed:
            break

    # Drop tiny isolated bits (stray text or marker outlines).
    traveled = nx.MultiGraph()
    for a, b, key, data in fine.edges(keys=True, data=True):
        if data["traveled"]:
            traveled.add_edge(a, b, key=key, length=data["length"])
    for comp in nx.connected_components(traveled):
        sub = traveled.subgraph(comp)
        if sum(d["length"] for _, _, d in sub.edges(data=True)) < min_component_m:
            for a, b, key in sub.edges(keys=True):
                fine.edges[a, b, key]["traveled"] = False


def detect_arrowheads(mask: np.ndarray, min_depth: float = 4.0, min_area: int = 25) -> list[tuple[float, float]]:
    """Centres (x, y) of arrowheads: blobs deeper than the route line is wide."""
    depth = ndi.distance_transform_edt(mask)
    core = depth >= min_depth
    labels, n = ndi.label(core)
    centres = []
    for i, sl in enumerate(ndi.find_objects(labels), start=1):
        if int((labels[sl] == i).sum()) < min_area:
            continue
        cy, cx = ndi.center_of_mass(core, labels, i)
        centres.append((float(cx), float(cy)))
    return centres


def head_direction(mask: np.ndarray, centre: tuple[float, float], axis: np.ndarray, radius: int = 20) -> float:
    """Signed apex side along `axis` (unit pixel vector). Positive means the head points along +axis.

    An arrowhead's base is abrupt and its apex tapers, so the side with more mask area around
    the widest point is the apex side.
    """
    cx, cy = centre
    h, w = mask.shape
    x0, x1 = max(int(cx - radius), 0), min(int(cx + radius) + 1, w)
    y0, y1 = max(int(cy - radius), 0), min(int(cy + radius) + 1, h)
    ys, xs = np.nonzero(mask[y0:y1, x0:x1])
    xs = xs + x0 - cx
    ys = ys + y0 - cy
    normal = np.array([-axis[1], axis[0]])
    s = xs * axis[0] + ys * axis[1]
    p = xs * normal[0] + ys * normal[1]
    keep = (np.abs(p) <= 12) & (np.abs(s) <= radius)
    s = s[keep]
    if len(s) == 0:
        return 0.0
    width = np.bincount(np.round(s).astype(int) + radius, minlength=2 * radius + 1).astype(float)
    peak = int(np.argmax(np.convolve(width, np.ones(3) / 3, mode="same")))
    ahead = width[peak + 1 : peak + 13].sum()
    behind = width[max(peak - 12, 0) : peak].sum()
    return float(ahead - behind)


def vote_directions(
    fine: nx.MultiGraph, georef: Georef, mask: np.ndarray, tol_px: float = 16.0, min_score: float = 8.0
) -> int:
    """Add `fw`/`bw` arrowhead votes to traveled fine edges. `fw` means pointing from `start` to the other node."""
    for _, _, _, data in fine.edges(keys=True, data=True):
        data["fw"] = 0
        data["bw"] = 0
    heads = detect_arrowheads(mask)
    keys, pxs, tans = [], [], []
    for a, b, key, data in fine.edges(keys=True, data=True):
        if not data["traveled"]:
            continue
        pts, tan = _sample(data["coords"], 3.0)
        px = georef.xy_to_pixel(pts)
        # Map the metric tangent through the linear part of the transform to get a pixel-space axis.
        ptan = tan @ georef.inverse[:, :2].T
        ptan = ptan / np.maximum(np.linalg.norm(ptan, axis=1, keepdims=True), 1e-9)
        pxs.append(px)
        tans.append(ptan)
        keys.extend([(a, b, key)] * len(px))
    if not heads or not keys:
        return 0
    all_px = np.vstack(pxs)
    all_tan = np.vstack(tans)
    tree = cKDTree(all_px)
    used = 0
    for cx, cy in heads:
        d, i = tree.query([cx, cy])
        if d > tol_px * 1.5:
            continue
        score = head_direction(mask, (cx, cy), all_tan[i])
        if abs(score) < min_score:
            continue
        fine.edges[keys[i]]["fw" if score > 0 else "bw"] += 1
        used += 1
    return used


def unmatched_pixels(skel: np.ndarray, fine: nx.MultiGraph, georef: Georef, tol_px: float = 16.0) -> int:
    """Skeleton pixels farther than tol_px from every traveled street piece."""
    near = np.zeros_like(skel)
    h, w = skel.shape
    for _, _, _, data in fine.edges(keys=True, data=True):
        if not data["traveled"]:
            continue
        pts, _ = _sample(data["coords"], 2.0)
        px = np.round(georef.xy_to_pixel(pts)).astype(int)
        ok = (px[:, 0] >= 0) & (px[:, 0] < w) & (px[:, 1] >= 0) & (px[:, 1] < h)
        near[px[ok, 1], px[ok, 0]] = True
    near = ndi.binary_dilation(near, iterations=int(tol_px))
    return int((skel & ~near).sum())


def make_skeleton(mask: np.ndarray) -> np.ndarray:
    return skeletonize(mask)
