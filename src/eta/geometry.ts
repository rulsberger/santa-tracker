export interface LonLat {
  lon: number;
  lat: number;
}

export interface XY {
  x: number;
  y: number;
}

const EARTH_RADIUS_M = 6371008.8;
const DEG = Math.PI / 180;

/** Equirectangular projection to metres around a fixed origin (accurate at city scale). */
export class LocalPlane {
  private readonly cosLat: number;

  constructor(readonly origin: LonLat) {
    this.cosLat = Math.cos(origin.lat * DEG);
  }

  toXY(p: LonLat): XY {
    return {
      x: (p.lon - this.origin.lon) * DEG * EARTH_RADIUS_M * this.cosLat,
      y: (p.lat - this.origin.lat) * DEG * EARTH_RADIUS_M
    };
  }

  toLonLat(p: XY): LonLat {
    return {
      lon: this.origin.lon + p.x / (DEG * EARTH_RADIUS_M * this.cosLat),
      lat: this.origin.lat + p.y / (DEG * EARTH_RADIUS_M)
    };
  }
}

export interface SegmentProjection {
  /** Fraction 0..1 along the segment. */
  t: number;
  point: XY;
  distance: number;
}

export function projectOntoSegment(p: XY, a: XY, b: XY): SegmentProjection {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  const point = { x: a.x + t * dx, y: a.y + t * dy };
  return { t, point, distance: Math.hypot(p.x - point.x, p.y - point.y) };
}
