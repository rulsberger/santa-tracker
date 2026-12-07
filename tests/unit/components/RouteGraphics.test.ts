import { afterEach, describe, expect, it, vi } from 'vitest';
import { runInAction } from 'mobx';
import type Graphic from '@arcgis/core/Graphic';
import type Polyline from '@arcgis/core/geometry/Polyline';

const store = vi.hoisted(() => ({ current: null as null | { snapshot: unknown; selectedStopId?: string } }));
vi.mock('../../../src/stores/tracker', async () => {
  const { observable: obs } = await import('mobx');
  store.current = obs({ snapshot: undefined as unknown, selectedStopId: undefined as string | undefined });
  return { default: store.current };
});

import { buildNightsContent, headingDelta } from '../../../src/components/TrackerMap/layers';
import { Route } from '../../../src/eta/route';

const SEGMENTS = 400;
const SEGMENT_M = 20;
// A straight, north-bound route of many short segments, like a digitized night.
const route = new Route(Array.from({ length: SEGMENTS + 1 }, (_, i) => ({ lon: -122.5, lat: 47.2 + i * 0.00018 })));
const segments = Array.from({ length: SEGMENTS }, (_, i) => ({
  id: `s${i}`,
  street: `Street ${i}`,
  startM: (route.length / SEGMENTS) * i,
  endM: (route.length / SEGMENTS) * (i + 1)
}));

const build = () => {
  const content = buildNightsContent([{ id: 'north', route, segments, stops: [] }], '3d', true);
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

  it('draws visited, current and upcoming as three lines', () => {
    const { content, dispose } = build();
    report(route.length / 2 + SEGMENT_M / 4);
    const visible = lines(content.layer.graphics.toArray()).filter((g) => g.visible);
    expect(visible).toHaveLength(3);
    dispose();
  });

  it('leaves the lines alone while the tracker stays inside a segment, and regroups at a boundary', () => {
    const { content, dispose } = build();
    const mid = segments[200];
    report(mid.startM + 2);
    const before = lines(content.layer.graphics.toArray()).map((g) => g.geometry);
    const visitedPoints = (before[1] as Polyline).paths[0].length;
    report(mid.endM - 2);
    lines(content.layer.graphics.toArray()).forEach((g, i) => expect(g.geometry).toBe(before[i]));
    report(mid.endM + 2);
    const after = lines(content.layer.graphics.toArray()).map((g) => g.geometry);
    expect(after[1]).not.toBe(before[1]);
    expect((after[1] as Polyline).paths[0].length).toBeGreaterThan(visitedPoints);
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

describe('headingDelta', () => {
  it('measures the short way round north', () => {
    expect(headingDelta(350, 10)).toBe(20);
    expect(headingDelta(10, 350)).toBe(20);
    expect(headingDelta(90, 100)).toBe(10);
  });
});
