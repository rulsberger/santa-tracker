"""Digitize one night's sleigh route from the city's map image.

Usage (from tools/route-digitizer):
    .venv/Scripts/python digitize.py --night wednesday
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

from route_digitizer import extract, export, match, order, overlay, segments as seg_mod
from route_digitizer.georef import load_control_points, refine
from route_digitizer.network import load_graph

ROOT = Path(__file__).resolve().parents[2]
TOOL = Path(__file__).resolve().parent


def run(night: str, year: str, out_dir: Path, source_dir: Path | None, cache_dir: Path, max_segment_m: float = 100.0) -> dict:
    src = source_dir or ROOT / "data" / "source" / year / night
    cp, georef = load_control_points(src / "control_points.json")
    overrides = {}
    if (src / "overrides.json").exists():
        overrides = json.loads((src / "overrides.json").read_text(encoding="utf-8"))

    graph, osm_sha = load_graph(cache_dir)
    image = src / "map.jpg"
    rgb = extract.load_rgb(image)
    base = extract.black_mask(rgb)
    if cp.get("include_red"):
        base = base | extract.red_mask(rgb)
    mask = extract.clean(extract.apply_ignore(base, cp.get("ignore_boxes", [])))
    skel = match.make_skeleton(mask)

    street = np.vstack(
        [match._sample(np.array(match._orient(graph, u, v, k).coords), 3.0)[0] for u, v, k in match.unique_edges(graph)]
    )
    ys, xs = np.nonzero(skel)
    georef_fit_rms = georef.rms_m
    georef, refinement = refine(georef, np.column_stack([xs, ys])[::3].astype(float), street)

    fine = match.build_fine_graph(graph)
    match.score_fine_edges(fine, georef, skel, exclude_streets=set(overrides.get("exclude_streets", [])))
    votes = match.vote_directions(fine, georef, mask)

    start_px = overrides.get("start_px") or extract.find_marker(rgb, "start")
    end_px = overrides.get("end_px") or extract.find_marker(rgb, "end")
    start_xy, end_xy = georef.pixel_to_xy(np.array([start_px, end_px]))
    result, tgraph, chains = order.order_route(fine, start_xy, end_xy)

    lonlat = export.simplify_lonlat(result.coords)
    provenance = {
        "source_url": cp.get("source_url", ""),
        "source_year": year,
        "osm_graph_sha256": osm_sha,
        "attribution": "Street geometry (c) OpenStreetMap contributors, ODbL",
    }
    arc_lengths = [seg_mod._length(order.arc_coords(tgraph, chains, a)) for a in result.arcs]
    scale = seg_mod.chainage_m(lonlat) / sum(arc_lengths)
    segs = seg_mod.build_segments(
        result.arcs, chains, arc_lengths, night[:3], max_m=max_segment_m, scale=scale
    )
    geojson, ts = export.write_outputs(night, lonlat, provenance, out_dir, segs)

    unmatched = match.unmatched_pixels(skel, fine, georef)
    route_len = float(np.hypot(*np.diff(result.coords, axis=0).T).sum())
    streets = sorted({n for c in chains for n in c.names if n})
    report = {
        "night": night,
        "georef_control_point_rms_m": round(georef_fit_rms, 2),
        "georef_refinement": {k: round(v, 2) for k, v in refinement.items()},
        "route_length_m": round(route_len),
        "unique_street_length_m": round(sum(c.length for c in chains)),
        "duplicated_arcs": sum(a.duplicate for a in result.arcs),
        "arrowhead_votes_used": votes,
        "directed_chains": sum(c.votes != 0 for c in chains),
        "total_chains": len(chains),
        "unmatched_skeleton_px": unmatched,
        "skeleton_px": int(skel.sum()),
        "bridged_gaps": result.gaps,
        "unbalanced_nodes": result.unbalanced,
        "streets": streets,
        "vertices": len(lonlat),
        "segments": len(segs),
    }
    review = TOOL / "output" / f"{night}_review.png"
    review.parent.mkdir(exist_ok=True)
    overlay.draw_route(
        image,
        georef,
        result.coords,
        review,
        markers=[(start_xy, (0, 160, 0)), (end_xy, (200, 0, 0))],
    )
    (TOOL / "output" / f"{night}_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    report["outputs"] = [str(geojson), str(ts), str(review)]
    return report


def run_waypoints(
    night: str, shp: Path, out_dir: Path, cache_dir: Path, max_segment_m: float = 100.0, year: str = "2026"
) -> dict:
    """Build the route from ordered hand-placed waypoints snapped to the street network."""
    from route_digitizer import waypoints as wp

    graph, osm_sha = load_graph(cache_dir)
    fine = match.build_fine_graph(graph)
    points = wp.read_waypoints(shp, night)
    result = wp.route_through_waypoints(fine, points)

    lonlat = export.simplify_lonlat(result.coords)
    provenance = {
        "source_url": f"ArcGIS Pro waypoints ({shp.name})",
        "source_year": year,
        "osm_graph_sha256": osm_sha,
        "attribution": "Street geometry (c) OpenStreetMap contributors, ODbL",
    }
    lengths = sum(length for _, length in result.pieces)
    scale = seg_mod.chainage_m(lonlat) / lengths
    segs = seg_mod.segments_from_pieces(result.pieces, night[:3], max_m=max_segment_m, scale=scale)
    geojson, ts = export.write_outputs(night, lonlat, provenance, out_dir, segs)
    seg_geojson = export.write_segment_geojson(night, lonlat, segs, TOOL / "output")

    snap = np.array(result.snap_m)
    report = {
        "night": night,
        "mode": "waypoints",
        "waypoints": len(points),
        "waypoints_on_same_node": result.skipped,
        "off_network_waypoints": result.off_network,
        "snap_m": {"median": round(float(np.median(snap)), 1), "max": round(float(snap.max()), 1)},
        "far_snaps": [
            {"order": i + 1, "m": round(float(d), 1)} for i, d in enumerate(result.snap_m) if d > 25.0
        ],
        "route_length_m": round(float(np.hypot(*np.diff(result.coords, axis=0).T).sum())),
        "streets": sorted({s for s, _ in result.pieces if s}),
        "vertices": len(lonlat),
        "segments": len(segs),
    }
    (TOOL / "output").mkdir(exist_ok=True)
    (TOOL / "output" / f"{night}_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    review = TOOL / "output" / f"{night}_review.png"
    overlay.draw_waypoint_review(fine, result.coords, result.waypoints_xy, result.snapped_xy, review)
    report["outputs"] = [str(geojson), str(ts), str(review), str(seg_geojson)]
    return report


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--night", required=True, choices=["wednesday", "thursday"])
    p.add_argument("--year", default="2025", help="Source map year folder under data/source")
    p.add_argument("--out", type=Path, default=ROOT / "src" / "data" / "routes")
    p.add_argument("--source-dir", type=Path, default=None)
    p.add_argument("--cache", type=Path, default=TOOL / "cache")
    p.add_argument("--max-segment-m", type=float, default=100.0, help="Subdivide blocks longer than this")
    p.add_argument(
        "--waypoints",
        type=Path,
        default=None,
        help="Shapefile of ordered waypoints (fields Day, Order_); routes through them instead of reading the map image",
    )
    args = p.parse_args(argv)
    if args.waypoints:
        report = run_waypoints(args.night, args.waypoints, args.out, args.cache, args.max_segment_m)
    else:
        report = run(args.night, args.year, args.out, args.source_dir, args.cache, args.max_segment_m)
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
