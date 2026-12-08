import networkx as nx
import numpy as np
import pytest

from route_digitizer.georef import GeorefError, fit, lonlat_to_xy, refine
from route_digitizer import order


def _points(scale=0.5, offset=(0, 0)):
    out = []
    for px in ([0, 0], [1000, 0], [0, 1000], [1000, 1000]):
        x, y = 540000 + px[0] * scale + offset[0], 5230000 - px[1] * scale + offset[1]
        from route_digitizer.georef import xy_to_lonlat

        lon, lat = xy_to_lonlat(x, y)
        out.append({"name": str(px), "px": px, "lonlat": [lon, lat]})
    return out


def test_georef_fit_recovers_scale():
    g = fit(_points())
    assert g.rms_m < 0.01
    assert g.metres_per_pixel == pytest.approx(0.5, rel=1e-3)
    back = g.xy_to_pixel(g.pixel_to_xy([[250, 750]]))
    assert back[0] == pytest.approx([250, 750], abs=1e-6)


def test_georef_rejects_bad_point():
    pts = _points()
    lon, lat = lonlat_to_xy(*pts[3]["lonlat"])
    pts[3]["lonlat"] = [pts[3]["lonlat"][0] + 0.01, pts[3]["lonlat"][1]]
    with pytest.raises(GeorefError):
        fit(pts, max_rms_m=5)


def test_refine_snaps_to_streets():
    g = fit(_points())
    street = np.array([[540000 + x, 5230000 - 100 + 3] for x in np.arange(0, 500, 2.0)])
    route_px = np.array([[x / 0.5, 200 - 6 + 0.0] for x in np.arange(0, 500, 2.0)])
    refined, info = refine(g, route_px, street)
    assert info["median_after_m"] <= info["median_before_m"]


def _fine_square():
    """A square loop plus one dead-end spur, as a traveled fine graph."""
    fine = nx.MultiGraph()
    pts = {"a": (0, 0), "b": (100, 0), "c": (100, 100), "d": (0, 100), "e": (200, 0)}
    for n, (x, y) in pts.items():
        fine.add_node(n, x=float(x), y=float(y))
    for u, v in (("a", "b"), ("b", "c"), ("c", "d"), ("d", "a"), ("b", "e")):
        coords = np.array([pts[u], pts[v]], dtype=float)
        fine.add_edge(u, v, key=(u, v), start=u, coords=coords, length=100.0, name="x", traveled=True, fw=0, bw=0)
    return fine


def test_order_covers_every_edge_and_starts_at_start():
    fine = _fine_square()
    result, _, chains = order.order_route(fine, (0, 0), (200, 0))
    assert result.unbalanced == 0
    assert tuple(result.coords[0]) == (0.0, 0.0)
    assert tuple(result.coords[-1]) == (200.0, 0.0)
    length = float(np.hypot(*np.diff(result.coords, axis=0).T).sum())
    assert length >= 500  # every street is covered at least once


def test_order_respects_arrow_direction():
    fine = _fine_square()
    # Arrows force the loop to run a->d->c->b (against its stored orientation).
    for key in (("d", "a"),):
        fine.edges["d", "a", key]["bw"] = 5
    fine.edges["a", "b", ("a", "b")]["bw"] = 5
    fine.edges["b", "c", ("b", "c")]["bw"] = 5
    fine.edges["c", "d", ("c", "d")]["bw"] = 5
    result, _, _ = order.order_route(fine, (0, 0), (200, 0))
    assert tuple(result.coords[1]) == (0.0, 100.0) or tuple(result.coords[0]) == (0.0, 0.0) and result.coords[1][1] == 100.0


def test_bridge_reports_gap():
    fine = _fine_square()
    fine.add_node("f", x=300.0, y=0.0)
    fine.add_edge("e", "f", key=("e", "f"), start="e", coords=np.array([[200.0, 0], [300, 0]]), length=100.0, name="gap", traveled=False, fw=0, bw=0)
    fine.add_node("g", x=300.0, y=100.0)
    fine.add_edge("f", "g", key=("f", "g"), start="f", coords=np.array([[300.0, 0], [300, 100]]), length=100.0, name="far", traveled=True, fw=0, bw=0)
    gaps = order.bridge_components(fine, "a")
    assert len(gaps) == 1 and gaps[0]["streets"] == ["gap"]


def test_segments_split_long_arcs_and_merge_short_ones():
    from route_digitizer.order import Arc, Chain
    from route_digitizer.segments import build_segments

    chains = [Chain(0, 1, [0, 1], [0], 250.0, names={'A St'}), Chain(1, 2, [1, 2], [0], 4.0,     names={'A St'})]
    arcs = [Arc(0, 1, 0, True, 250.0), Arc(1, 2, 1, True, 4.0)]
    segs = build_segments(arcs, chains, [250.0, 4.0], 'x', max_m=100)
    assert [s['id'] for s in segs] == ['x-0000', 'x-0001', 'x-0002']
    assert segs[0]['startM'] == 0 and segs[-1]['endM'] == 254.0
    assert all(a['endM'] == b['startM'] for a, b in zip(segs, segs[1:]))


    def test_segments_never_exceed_max_and_never_merge_across_streets():
        from route_digitizer.order import Arc, Chain
        from route_digitizer.segments import build_segments

        chains = [
            Chain(0, 1, [0, 1], [0], 100.0, names={'A St'}),
            Chain(1, 2, [1, 2], [0], 4.0, names={'A St'}),
            Chain(2, 3, [2, 3], [0], 4.0, names={'B St'}),
        ]
        arcs = [Arc(i, i + 1, i, True, c.length) for i, c in enumerate(chains)]
        segs = build_segments(arcs, chains, [c.length for c in chains], 'x', max_m=100)
        assert max(s['endM'] - s['startM'] for s in segs) <= 100
        assert [s['street'] for s in segs] == ['A St', 'A St', 'B St']


def _street_line():
    # Three 50 m pieces along x, joined at nodes 0-1-2-3, in UTM-like coordinates near Fircrest.
    from route_digitizer.georef import lonlat_to_xy

    x0, y0 = lonlat_to_xy(-122.516, 47.23)
    fine = nx.MultiGraph()
    for i in range(4):
        fine.add_node(i, x=x0 + 50 * i, y=y0)
    for i in range(3):
        coords = np.array([[x0 + 50 * i, y0], [x0 + 50 * (i + 1), y0]])
        fine.add_edge(i, i + 1, key=0, start=i, coords=coords, length=50.0, name='A St')
    return fine, (x0, y0)


def test_waypoints_follow_streets_and_join_missing_ones_with_a_line():
    from route_digitizer.georef import xy_to_lonlat
    from route_digitizer.waypoints import route_through_waypoints

    fine, (x0, y0) = _street_line()

    def ll(x, y):
        lon, lat = xy_to_lonlat(np.array([x]), np.array([y]))
        return (float(lon[0]), float(lat[0]))

    on_street = route_through_waypoints(fine, [ll(x0 + 3, y0 + 4), ll(x0 + 148, y0 - 2)])
    assert on_street.off_network == 0
    assert abs(sum(length for _, length in on_street.pieces) - 150.0) < 1e-6

    missing = route_through_waypoints(fine, [ll(x0, y0), ll(x0 + 50, y0 + 200)])
    assert missing.off_network == 1
    assert missing.pieces == [('', pytest.approx(float(np.hypot(50, 200)), abs=0.5))]
