"""Pixel <-> geographic transform fitted from control points."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from pyproj import Transformer

WGS84 = "EPSG:4326"
UTM = "EPSG:32610"  # Fircrest, WA (UTM zone 10N)

_to_utm = Transformer.from_crs(WGS84, UTM, always_xy=True)
_to_wgs = Transformer.from_crs(UTM, WGS84, always_xy=True)


class GeorefError(ValueError):
    pass


def lonlat_to_xy(lon, lat):
    return _to_utm.transform(lon, lat)


def xy_to_lonlat(x, y):
    return _to_wgs.transform(x, y)


@dataclass
class Georef:
    """Affine map between image pixels and UTM metres."""

    matrix: np.ndarray  # 2x3, pixel -> utm
    inverse: np.ndarray  # 2x3, utm -> pixel
    residuals_m: list[float]
    names: list[str]

    @property
    def rms_m(self) -> float:
        return float(np.sqrt(np.mean(np.square(self.residuals_m))))

    @property
    def metres_per_pixel(self) -> float:
        return float(np.sqrt(abs(np.linalg.det(self.matrix[:, :2]))))

    def pixel_to_xy(self, px):
        px = np.asarray(px, dtype=float)
        return px @ self.matrix[:, :2].T + self.matrix[:, 2]

    def xy_to_pixel(self, xy):
        xy = np.asarray(xy, dtype=float)
        return xy @ self.inverse[:, :2].T + self.inverse[:, 2]

    def pixel_to_lonlat(self, px):
        xy = np.atleast_2d(self.pixel_to_xy(px))
        lon, lat = xy_to_lonlat(xy[:, 0], xy[:, 1])
        return np.column_stack([lon, lat])


def fit(points: list[dict], max_rms_m: float = 15.0, min_points: int = 4) -> Georef:
    """Least-squares affine fit. Each point: {name, px: [x, y], lonlat: [lon, lat]}."""
    if len(points) < min_points:
        raise GeorefError(f"Need at least {min_points} control points, got {len(points)}")
    px = np.array([p["px"] for p in points], dtype=float)
    lon = np.array([p["lonlat"][0] for p in points], dtype=float)
    lat = np.array([p["lonlat"][1] for p in points], dtype=float)
    x, y = lonlat_to_xy(lon, lat)
    xy = np.column_stack([x, y])
    design = np.column_stack([px, np.ones(len(px))])
    coef, *_ = np.linalg.lstsq(design, xy, rcond=None)
    matrix = coef.T  # 2x3
    lin = np.vstack([matrix, [0, 0, 1]])
    inverse = np.linalg.inv(lin)[:2]
    predicted = design @ coef
    residuals = np.hypot(*(predicted - xy).T).tolist()
    g = Georef(matrix, inverse, residuals, [p.get("name", str(i)) for i, p in enumerate(points)])
    if g.rms_m > max_rms_m:
        detail = ", ".join(f"{n}: {r:.1f} m" for n, r in zip(g.names, residuals))
        raise GeorefError(f"Control point RMS error {g.rms_m:.1f} m exceeds {max_rms_m} m ({detail})")
    return g


def load_control_points(path: Path) -> tuple[dict, Georef]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    g = fit(data["points"], max_rms_m=data.get("max_rms_m", 15.0))
    return data, g


def from_matrix(matrix: np.ndarray, names: list[str] | None = None) -> Georef:
    lin = np.vstack([matrix, [0, 0, 1]])
    return Georef(matrix, np.linalg.inv(lin)[:2], [], names or [])


def refine(
    georef: Georef,
    route_px: np.ndarray,
    street_xy: np.ndarray,
    thresholds_m: tuple[float, ...] = (30.0, 20.0, 14.0, 10.0, 8.0, 8.0),
) -> tuple[Georef, dict]:
    """Iterative-closest-point refinement of the affine fit.

    Route pixels lie on streets, so matching each to its nearest street point and refitting the
    affine removes the error that a handful of hand-picked control points leave behind.
    Returns the refined transform and before/after median distances in metres.
    """
    from scipy.spatial import cKDTree

    tree = cKDTree(street_xy)
    current = georef
    median_before = float(np.median(tree.query(current.pixel_to_xy(route_px))[0]))
    for thr in thresholds_m:
        xy = current.pixel_to_xy(route_px)
        dist, idx = tree.query(xy)
        keep = dist < thr
        if keep.sum() < 200:
            break
        design = np.column_stack([route_px[keep], np.ones(keep.sum())])
        coef, *_ = np.linalg.lstsq(design, street_xy[idx[keep]], rcond=None)
        current = from_matrix(coef.T, georef.names)
    median_after = float(np.median(tree.query(current.pixel_to_xy(route_px))[0]))
    return current, {"median_before_m": median_before, "median_after_m": median_after}
