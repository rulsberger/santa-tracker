import { type LonLat, LocalPlane, projectOntoSegment, type XY } from './geometry';

export interface RouteProjection {
  /** Chainage in metres from the route start. */
  m: number;
  distance: number;
  point: XY;
  segment: number;
}

/** A route polyline in a local metric plane with precomputed chainage. */
export class Route {
  readonly plane: LocalPlane;
  readonly points: XY[];
  /** cum[i] = chainage of points[i]. */
  readonly cum: number[];
  readonly length: number;

  constructor(coordinates: LonLat[]) {
    if (coordinates.length < 2) throw new Error('A route needs at least two vertices');
    this.plane = new LocalPlane(coordinates[0]);
    this.points = coordinates.map((c) => this.plane.toXY(c));
    this.cum = [0];
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      this.cum.push(this.cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    this.length = this.cum[this.cum.length - 1];
  }

  get segmentCount(): number {
    return this.points.length - 1;
  }

  /** Index of the segment containing chainage m. */
  segmentAt(m: number): number {
    let lo = 0;
    let hi = this.segmentCount - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.cum[mid] <= m) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  project(p: XY, segment: number): RouteProjection {
    const a = this.points[segment];
    const b = this.points[segment + 1];
    const r = projectOntoSegment(p, a, b);
    const segLen = this.cum[segment + 1] - this.cum[segment];
    return { m: this.cum[segment] + r.t * segLen, distance: r.distance, point: r.point, segment };
  }

  /** Candidate projections onto every segment overlapping the chainage window. */
  candidates(p: XY, mFrom: number, mTo: number): RouteProjection[] {
    const from = this.segmentAt(Math.max(0, mFrom));
    const to = this.segmentAt(Math.min(this.length, mTo));
    const out: RouteProjection[] = [];
    for (let s = from; s <= to; s++) out.push(this.project(p, s));
    return out;
  }

  nearest(p: XY, mFrom = 0, mTo = this.length): RouteProjection | undefined {
    let best: RouteProjection | undefined;
    for (const c of this.candidates(p, mFrom, mTo)) {
      if (!best || c.distance < best.distance) best = c;
    }
    return best;
  }

  pointAt(m: number): XY {
    const clamped = Math.max(0, Math.min(this.length, m));
    const s = this.segmentAt(clamped);
    const segLen = this.cum[s + 1] - this.cum[s];
    const t = segLen === 0 ? 0 : (clamped - this.cum[s]) / segLen;
    const a = this.points[s];
    const b = this.points[s + 1];
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  }

  lonLatAt(m: number): LonLat {
    return this.plane.toLonLat(this.pointAt(m));
  }

  /** Baked ground elevations (m) along the route, one every `stepM` metres of chainage (tools/bake-ground). */
  ground?: { stepM: number; z: readonly number[] };

  /** Baked ground elevation at chainage m, linearly interpolated, or undefined when none was baked. */
  groundAt(m: number): number | undefined {
    const g = this.ground;
    if (!g || g.z.length === 0) return undefined;
    const f = Math.max(0, Math.min(g.z.length - 1, m / g.stepM));
    const i = Math.min(g.z.length - 2, Math.floor(f));
    if (i < 0) return g.z[0];
    return g.z[i] + (g.z[i + 1] - g.z[i]) * (f - i);
  }

  /** Vertices of the sub-line between two chainages, for drawing traveled / upcoming parts. */
  slice(mStart: number, mEnd: number): LonLat[] {
    const a = Math.max(0, Math.min(mStart, mEnd));
    const b = Math.min(this.length, Math.max(mStart, mEnd));
    const out: LonLat[] = [this.lonLatAt(a)];
    for (let i = 0; i < this.points.length; i++) {
      if (this.cum[i] > a && this.cum[i] < b) out.push(this.plane.toLonLat(this.points[i]));
    }
    out.push(this.lonLatAt(b));
    return out;
  }
}
