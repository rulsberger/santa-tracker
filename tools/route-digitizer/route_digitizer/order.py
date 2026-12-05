"""Order traveled street pieces into one continuous start-to-end path (directed Chinese postman)."""

from __future__ import annotations

from dataclasses import dataclass, field

import networkx as nx
import numpy as np

U_TURN_PENALTY = 10.0


@dataclass
class Chain:
    """A run of fine edges between two junction nodes, oriented from `a` to `b`."""

    a: object
    b: object
    nodes: list
    keys: list
    length: float
    votes: int = 0  # >0 forward (a to b), <0 backward
    names: set = field(default_factory=set)


@dataclass
class Arc:
    tail: object
    head: object
    chain: int
    forward: bool
    length: float
    duplicate: bool = False


@dataclass
class OrderResult:
    arcs: list  # Arc in travel order
    coords: np.ndarray  # UTM polyline
    gaps: list  # bridges added over street gaps: [{"length_m", "streets"}]
    start: object
    end: object
    unbalanced: int = 0


def traveled_graph(fine: nx.MultiGraph) -> nx.MultiGraph:
    g = nx.MultiGraph()
    for a, b, key, data in fine.edges(keys=True, data=True):
        if data["traveled"]:
            g.add_edge(a, b, key=key, **data)
    for n in g.nodes:
        g.nodes[n].update(fine.nodes[n])
    return g


def build_chains(g: nx.MultiGraph, extra_junctions: tuple = (), full: nx.MultiGraph | None = None) -> list[Chain]:
    junctions = {n for n in g.nodes if g.degree(n) != 2} | {n for n in extra_junctions if n in g}
    if full is not None:
        # Keep intersections with untraveled side streets, and turns onto a differently named street.
        junctions |= {n for n in g.nodes if full.degree(n) != 2}
        for n in g.nodes:
            if g.degree(n) == 2 and len({d["name"] for _, _, d in g.edges(n, data=True)}) > 1:
                junctions.add(n)
    for comp in nx.connected_components(g):
        if not comp & junctions:  # pure loop
            junctions.add(next(iter(comp)))
    used: set = set()
    chains: list[Chain] = []
    for j in junctions:
        for _, first, key in list(g.edges(j, keys=True)):
            if key in used:
                continue
            nodes, keys, length = [j], [], 0.0
            cur, ckey, nxt = j, key, first
            while True:
                used.add(ckey)
                keys.append(ckey)
                length += g.edges[cur, nxt, ckey]["length"]
                nodes.append(nxt)
                if nxt in junctions:
                    break
                _, following, fkey = next(e for e in g.edges(nxt, keys=True) if e[2] != ckey)
                cur, ckey, nxt = nxt, fkey, following
            chains.append(Chain(nodes[0], nodes[-1], nodes, keys, length))
    for c in chains:
        for i, key in enumerate(c.keys):
            d = g.edges[c.nodes[i], c.nodes[i + 1], key]
            c.names.add(d["name"])
            forward = d["start"] == c.nodes[i]
            c.votes += (d.get("fw", 0) - d.get("bw", 0)) * (1 if forward else -1)
    return chains


def _imbalance(arcs: list[Arc]) -> dict:
    bal: dict = {}
    for a in arcs:
        bal[a.tail] = bal.get(a.tail, 0) + 1
        bal[a.head] = bal.get(a.head, 0) - 1
    return bal


def orient_chains(chains: list[Chain], start, end) -> list[Arc]:
    arcs = []
    for i, c in enumerate(chains):
        forward = c.votes >= 0
        arcs.append(Arc(c.a if forward else c.b, c.b if forward else c.a, i, forward, c.length))
    # Target balance: start leaves once more than it enters, end the opposite.
    target = {start: 1, end: -1} if start != end else {}

    def cost(bal):
        return sum(abs(v - target.get(n, 0)) for n, v in bal.items())

    for _ in range(5):
        changed = False
        for i, c in enumerate(chains):
            if c.votes != 0:
                continue
            arc = arcs[i]
            bal = _imbalance(arcs)
            before = cost(bal)
            arc.tail, arc.head, arc.forward = arc.head, arc.tail, not arc.forward
            if cost(_imbalance(arcs)) < before:
                changed = True
            else:
                arc.tail, arc.head, arc.forward = arc.head, arc.tail, not arc.forward
        if not changed:
            break
    return arcs


def eulerize(chains: list[Chain], arcs: list[Arc], start, end) -> tuple[list[Arc], int]:
    """Duplicate arcs at minimum length so an open Euler path start->end exists. Returns arcs and leftover imbalance."""
    work = list(arcs)
    if start != end:
        work.append(Arc(end, start, -1, True, 0.0, duplicate=True))  # virtual closing arc
    bal = _imbalance(work)
    # out - in > 0 nodes need extra incoming arcs (sinks); in - out > 0 nodes are sources of extra arcs.
    flow = nx.DiGraph()
    for n, v in bal.items():
        flow.add_node(n, demand=v)  # networkx: demand>0 means node wants net inflow
    for a in arcs:
        w = int(round(a.length)) or 1
        for tail, head, cost in ((a.tail, a.head, w), (a.head, a.tail, int(w * U_TURN_PENALTY))):
            if flow.has_edge(tail, head) and flow.edges[tail, head]["weight"] <= cost:
                continue
            flow.add_edge(tail, head, weight=cost, chain=a.chain, forward=(tail == chains[a.chain].a))
    for n in flow.nodes:
        flow.nodes[n].setdefault("demand", 0)
    leftover = 0
    try:
        result = nx.min_cost_flow(flow)
    except nx.NetworkXUnfeasible:
        return arcs, sum(max(v, 0) for v in bal.values())
    extra = []
    for tail, targets in result.items():
        for head, count in targets.items():
            meta = flow.edges[tail, head]
            for _ in range(count):
                extra.append(Arc(tail, head, meta["chain"], meta["forward"], chains[meta["chain"]].length, True))
    return arcs + extra, leftover


def _heading(coords: np.ndarray, at_end: bool) -> float:
    p, q = (coords[-2], coords[-1]) if at_end else (coords[0], coords[1])
    return float(np.arctan2(q[1] - p[1], q[0] - p[0]))


def arc_coords(g: nx.MultiGraph, chains: list[Chain], arc: Arc) -> np.ndarray:
    c = chains[arc.chain]
    parts = []
    for i, key in enumerate(c.keys):
        n0, n1 = c.nodes[i], c.nodes[i + 1]
        d = g.edges[n0, n1, key]
        coords = d["coords"] if d["start"] == n0 else d["coords"][::-1]
        parts.append(coords if i == 0 else coords[1:])
    coords = np.vstack(parts)
    return coords if arc.forward else coords[::-1]


def euler_path(g, chains, arcs: list[Arc], start, end) -> list[Arc]:
    """Hierholzer over the balanced arc multiset, taking the straightest unused arc at each node."""
    cache = {id(a): arc_coords(g, chains, a) for a in arcs}
    out: dict = {}
    for a in arcs:
        out.setdefault(a.tail, []).append(a)
    closing = None
    if start != end:
        closing = Arc(end, start, -1, True, 0.0, duplicate=True)
        cache[id(closing)] = np.array([[g.nodes[end]["x"], g.nodes[end]["y"]], [g.nodes[start]["x"], g.nodes[start]["y"]]])
        out.setdefault(end, []).append(closing)
    stack = [(start, None)]
    path: list[Arc] = []
    while stack:
        node, arc_in = stack[-1]
        options = out.get(node, [])
        if not options:
            stack.pop()
            if arc_in is not None:
                path.append(arc_in)
            continue
        if arc_in is None or id(arc_in) not in cache:
            pick = options[0]
        else:
            h = _heading(cache[id(arc_in)], True)
            pick = min(
                options,
                key=lambda a: abs((_heading(cache[id(a)], False) - h + np.pi) % (2 * np.pi) - np.pi),
            )
        options.remove(pick)
        stack.append((pick.head, pick))
    path.reverse()
    if closing is not None:
        i = next((i for i, a in enumerate(path) if a is closing), None)
        if i is not None:
            path = path[i + 1 :] + path[:i]
    return path


def nearest_node(g: nx.MultiGraph, xy) -> object:
    return min(g.nodes, key=lambda n: (g.nodes[n]["x"] - xy[0]) ** 2 + (g.nodes[n]["y"] - xy[1]) ** 2)


def bridge_components(fine: nx.MultiGraph, start) -> list[dict]:
    """Join traveled components to the one holding `start` via shortest street paths; every bridge is reported."""
    bridges = []
    for _ in range(50):
        g = traveled_graph(fine)
        main = nx.node_connected_component(g, start)
        others = set(g.nodes) - main
        if not others:
            break
        dist, paths = nx.multi_source_dijkstra(nx.Graph(fine), main, weight="length")
        target = min(others, key=lambda n: dist.get(n, float("inf")))
        if target not in paths:
            break
        path = paths[target]
        for a, b in zip(path, path[1:]):
            for key, data in fine[a][b].items():
                if not data["traveled"]:
                    data["traveled"] = True
                    data["bridged"] = True
                    break
        bridges.append({"length_m": float(dist[target]), "streets": sorted({fine[a][b][next(iter(fine[a][b]))]["name"] for a, b in zip(path, path[1:])})})
    return bridges


def order_route(fine: nx.MultiGraph, start_xy, end_xy) -> tuple[OrderResult, nx.MultiGraph, list[Chain]]:
    g = traveled_graph(fine)
    start = nearest_node(g, start_xy)
    end = nearest_node(g, end_xy)
    gaps = bridge_components(fine, start)
    g = traveled_graph(fine)
    main = nx.node_connected_component(g, start)
    if end not in main:
        end = start
    g = g.subgraph(main).copy()
    chains = build_chains(g, (start, end), full=fine)
    ends = {c.a for c in chains} | {c.b for c in chains}
    if start not in ends:
        start = nearest_node(g.subgraph(ends), (g.nodes[start]["x"], g.nodes[start]["y"]))
    if end not in ends:
        end = nearest_node(g.subgraph(ends), (g.nodes[end]["x"], g.nodes[end]["y"]))
    arcs = orient_chains(chains, start, end)
    arcs, leftover = eulerize(chains, arcs, start, end)
    path = euler_path(g, chains, arcs, start, end)
    coords = []
    for a in path:
        c = arc_coords(g, chains, a)
        coords.append(c if not coords else c[1:])
    result = OrderResult(path, np.vstack(coords), gaps, start, end, leftover)
    return result, g, chains
