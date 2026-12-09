import { afterEach, describe, expect, it, vi } from 'vitest';
import { runInAction } from 'mobx';
import type Graphic from '@arcgis/core/Graphic';
import type Polyline from '@arcgis/core/geometry/Polyline';

const store = vi.hoisted(() => ({ current: null as null | { snapshot: unknown } }));
vi.mock('../../../src/stores/tracker', async () => {
  const { observable: obs } = await import('mobx');
  store.current = obs({ snapshot: undefined as unknown });
  return { default: store.current };
});

import { buildNightsContent, headingDelta } from '../../../src/components/TrackerMap/layers';
import { Route } from '../../../src/eta/route';

const SEGMENTS = 400;
const SEGMENT_M = 20;
// Ten segments per street, so runs are long enough to stay separate.
// A straight, north-bound route of many short segments, like a digitized night.
const route = new Route(Array.from({ length: SEGMENTS + 1 }, (_, i) => ({ lon: -122.5, lat: 47.2 + i * 0.00018 })));
const segments = Array.from({ length: SEGMENTS }, (_, i) => ({
  id: `s${i}`,
  street: `Street ${Math.floor(i / 10)}`,
  startM: (route.length / SEGMENTS) * i,
  endM: (route.length / SEGMENTS) * (i + 1)
}));

const build = () => {
  const content = buildNightsContent([{ id: 'north', route, segments }], '3d', true);
  content.setActiveNight('north');
  const dispose = content.bind();
  return { content, dispose };
};

const report = (mHigh: number) =>
  runInAction(() => {
    (store.current as { snapshot: unknown }).snapshot = { mHigh, snapped: route.lonLatAt(mHigh) };
  });

const lines = (graphics: Graphic[]) => graphics.filter((g) => g.geometry?.type === 'polyline');

describe('live route graphics', () => {
  afterEach(() => report(0));

  it('does not grow with the number of segments', () => {
    const { content, dispose } = build();
    expect(content.layer.graphics.length).toBeLessThan(12);
    dispose();
  });

  it('draws visited, current, the next road and upcoming as four lines', () => {
    const { content, dispose } = build();
    report(route.length / 2 + SEGMENT_M / 4);
    const visible = lines(content.layer.graphics.toArray()).filter((g) => g.visible);
    expect(visible).toHaveLength(4);
    dispose();
  });

  it('leaves the lines alone while the tracker stays on one road, and regroups when the road changes', () => {
    const { content, dispose } = build();
    const mid = segments[200];
    report(mid.startM + 2);
    const before = lines(content.layer.graphics.toArray()).map((g) => g.geometry);
    const visitedPoints = (before[2] as Polyline).paths[0].length;
    report(segments[209].endM - 2);
    lines(content.layer.graphics.toArray()).forEach((g, i) => expect(g.geometry).toBe(before[i]));
    report(segments[209].endM + 2);
    const after = lines(content.layer.graphics.toArray()).map((g) => g.geometry);
    expect(after[2]).not.toBe(before[2]);
    expect((after[2] as Polyline).paths[0].length).toBeGreaterThan(visitedPoints);
    dispose();
  });

  it('hides a night that is not shown, including its progress lines', () => {
    const { content, dispose } = build();
    report(route.length / 2);
    content.showNight('other');
    expect(lines(content.layer.graphics.toArray()).every((g) => !g.visible)).toBe(true);
    content.showNight(undefined);
    expect(lines(content.layer.graphics.toArray()).some((g) => g.visible)).toBe(true);
    dispose();
  });

  it('keeps the sleigh symbol until the heading turns visibly', () => {
    const { content, dispose } = build();
    const sleigh = content.layer.graphics.find(
      (g) => g.symbol?.type === 'point-3d' && !g.symbol.symbolLayers.getItemAt(0)?.type.includes('text')
    ) as Graphic;
    report(100);
    const symbol = sleigh.symbol;
    report(110);
    expect(sleigh.symbol).toBe(symbol);
    dispose();
  });
});

describe('next road', () => {
  it('highlights the street after the one Santa is on, and moves on when he does', () => {
    const { content, dispose } = build();
    const nextLine = () => lines(content.layer.graphics.toArray())[1];
    report(segments[100].startM + 2);
    const first = nextLine().geometry;
    expect(nextLine().visible).toBe(true);
    report(segments[110].startM + 2);
    expect(nextLine().geometry).not.toBe(first);
    report(route.length);
    expect(nextLine().visible).toBe(false);
    dispose();
  });
});

describe('a route that returns to the road it starts on', () => {
  const loop = segments.map((s, i) => ({
    ...s,
    street: i < 10 || (i >= 300 && i < 310) ? 'Electron Way' : s.street
  }));
  const buildLoop = () => {
    const content = buildNightsContent([{ id: 'north', route, segments: loop }], '3d', true);
    content.setActiveNight('north');
    return { content, dispose: content.bind() };
  };

  afterEach(() => report(0));

  it('keeps the start road upcoming until the route is finished', () => {
    const { content, dispose } = buildLoop();
    const [, , visited, , home] = lines(content.layer.graphics.toArray());
    report(segments[100].startM + 2);
    expect(home.visible).toBe(true);
    expect((visited.geometry as Polyline).extent.ymin).toBeGreaterThan((home.geometry as Polyline).extent.ymax - 1e-9);
    report(route.length);
    expect(home.visible).toBe(false);
    expect((visited.geometry as Polyline).paths[0].length).toBeGreaterThan(300);
    dispose();
  });
});

describe('headingDelta', () => {
  it('measures the short way round north', () => {
    expect(headingDelta(350, 10)).toBe(20);
    expect(headingDelta(10, 350)).toBe(20);
    expect(headingDelta(90, 100)).toBe(10);
  });
});
