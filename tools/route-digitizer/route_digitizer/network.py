"""OSM street network loading with an on-disk cache."""

from __future__ import annotations

import hashlib
import os
from pathlib import Path

import networkx as nx
import osmnx as ox

from .georef import UTM

# Bounding box around Fircrest (west, south, east, north), padded slightly.
FIRCREST_BBOX = (-122.5300, 47.2050, -122.5030, 47.2450)


def load_graph(cache_dir: Path, bbox=FIRCREST_BBOX, refresh: bool = False) -> tuple[nx.MultiDiGraph, str]:
    """Return the projected (UTM) drive network and the sha256 of the cached GraphML."""
    cache_dir = Path(cache_dir)
    cache_dir.mkdir(parents=True, exist_ok=True)
    path = cache_dir / "osm_drive.graphml"
    if refresh or not path.exists():
        ox.settings.use_cache = True
        ox.settings.cache_folder = str(cache_dir / "osmnx")
        if os.environ.get("OVERPASS_URL"):
            ox.settings.overpass_url = os.environ["OVERPASS_URL"]
        graph = ox.graph_from_bbox(bbox, network_type="drive", simplify=True, retain_all=True)
        ox.save_graphml(graph, path)
    graph = ox.load_graphml(path)
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    return ox.project_graph(graph, to_crs=UTM), digest


def edge_name(data: dict) -> str:
    name = data.get("name", "")
    if isinstance(name, list):
        name = " / ".join(sorted(set(name)))
    return str(name)
