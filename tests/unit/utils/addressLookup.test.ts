import { describe, it, expect } from 'vitest';
import { Route } from '../../../src/eta/route';
import { classifyAddress, describeAddress, insideRings, roundFt } from '../../../src/utils/addressLookup';

const M_PER_DEG_LAT = 111_195;
const FT_PER_M = 3.28084;
const lat0 = 47.24;
const lon0 = -122.5;
const dLat = (ft: number) => ft / FT_PER_M / M_PER_DEG_LAT;

// Two east-west routes 1,000 ft apart, inside a boundary square that has an excluded hole.
const north = new Route([
  { lon: lon0, lat: lat0 + dLat(1000) },
  { lon: lon0 + 0.01, lat: lat0 + dLat(1000) }
]);
const south = new Route([
  { lon: lon0, lat: lat0 },
  { lon: lon0 + 0.01, lat: lat0 }
]);
const routes = [
  { id: 'north' as const, route: north },
  { id: 'south' as const, route: south }
];
const boundary = [
  [
    { lon: lon0 - 0.01, lat: lat0 - 0.02 },
    { lon: lon0 + 0.02, lat: lat0 - 0.02 },
    { lon: lon0 + 0.02, lat: lat0 + 0.02 },
    { lon: lon0 - 0.01, lat: lat0 + 0.02 }
  ],
  [
    { lon: lon0 + 0.015, lat: lat0 + 0.01 },
    { lon: lon0 + 0.018, lat: lat0 + 0.01 },
    { lon: lon0 + 0.018, lat: lat0 + 0.012 },
    { lon: lon0 + 0.015, lat: lat0 + 0.012 }
  ]
];
const at = (northFt: number) => ({ lon: lon0 + 0.005, lat: lat0 + dLat(northFt) });

describe('classifyAddress', () => {
  it('is on route within 150 ft of one route', () => {
    const r = classifyAddress(at(1000 - 100), routes, boundary);
    expect(r.kind).toBe('on-route');
    expect(r.matches).toHaveLength(1);
  });

  it('picks the closer route where neighborhoods overlap', () => {
    const r = classifyAddress(at(1000 - 400), routes, boundary);
    expect(r.matches[0].nightId).toBe('north');
    expect(r.kind).toBe('nearby');
    expect(r.matches).toHaveLength(1);
  });

  it('reports both nights when the routes tie', () => {
    const r = classifyAddress(at(500), routes, boundary);
    expect(r.matches.map((m) => m.nightId).sort()).toEqual(['north', 'south']);
  });

  it('does not report a tied route beyond the visiting range', () => {
    const far = [
      {
        id: 'north' as const,
        route: new Route([
          { lon: lon0, lat: lat0 + dLat(1620) },
          { lon: lon0 + 0.01, lat: lat0 + dLat(1620) }
        ])
      },
      { id: 'south' as const, route: south }
    ];
    const r = classifyAddress(at(790), far, boundary);
    expect(r.kind).toBe('nearby');
    expect(r.matches.map((m) => m.nightId)).toEqual(['south']);
  });

  it('is too far beyond 800 ft from every route', () => {
    const r = classifyAddress(at(-900), routes, boundary);
    expect(r.kind).toBe('too-far');
    expect(r.matches[0].distanceFt).toBeGreaterThan(800);
  });

  it('is outside when not in the boundary or inside the excluded ring', () => {
    expect(classifyAddress({ lon: lon0 + 0.5, lat: lat0 }, routes, boundary).kind).toBe('outside');
    expect(insideRings({ lon: lon0 + 0.016, lat: lat0 + 0.011 }, boundary)).toBe(false);
  });
});

describe('describeAddress', () => {
  it('gives the date and start time for on-route addresses with no ETA', () => {
    const msg = describeAddress('123 Main St', classifyAddress(at(-50), routes, boundary));
    expect(msg.title).toBe('123 Main St');
    expect(msg.lines.join(' ')).toContain('Santa will pass on Thursday, Dec 17 after 5:30 pm!');
    expect(msg.lines.join(' ')).not.toMatch(/minute|ETA/i);
  });

  it('adds the rounded distance for nearby and too-far results', () => {
    const nearby = describeAddress('x', classifyAddress(at(-400), routes, boundary));
    expect(nearby.lines[0]).toMatch(/about 4\d0 ft away/);
    const far = describeAddress('x', classifyAddress(at(-900), routes, boundary));
    expect(far.lines[0]).toContain("isn't visiting");
  });

  it('says Santa only visits Fircrest outside the boundary, without a distance', () => {
    const msg = describeAddress('x', { kind: 'outside', matches: [] });
    expect(msg.lines).toEqual(['Santa only visits Fircrest.']);
  });

  it('rounds to 10 ft with a 10 ft floor', () => {
    expect(roundFt(404)).toBe(400);
    expect(roundFt(2)).toBe(10);
  });
});
