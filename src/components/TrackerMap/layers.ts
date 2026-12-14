import Basemap from '@arcgis/core/Basemap';
import esriConfig from '@arcgis/core/config';
import WebTileLayer from '@arcgis/core/layers/WebTileLayer';
import TileInfo from '@arcgis/core/layers/support/TileInfo';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Graphic from '@arcgis/core/Graphic';
import Polyline from '@arcgis/core/geometry/Polyline';
import Point from '@arcgis/core/geometry/Point';
import Polygon from '@arcgis/core/geometry/Polygon';
import { reaction } from 'mobx';
import { FIRCREST_BOUNDARY } from '../../data/fircrestBoundary';
import tracker from '../../stores/tracker';
import { smoothedM, smoothedSleigh } from '../../stores/glide';
import state from '../../stores/state';
import { SCHEDULE } from '../../data/schedule';
import type { NightRoute } from '../../utils/addressLookup';
import type { Route } from '../../eta/route';
import { streetRuns } from '../../eta/streets';
import type { StreetRun } from '../../eta/streets';
import type { RouteSegment } from '../../data/routes/types';

export type ViewMode = '2d' | '3d';

export const EVERGREEN = '#14452f';
export const BERRY = '#c92a35';
export const GOLD = '#d99b26';

/** Height of the placeholder sleigh object in 3D, in meters. */
const SLEIGH_HEIGHT_M = 45;
/** Where the badge's leader line starts: just above the animated Santa's head (he is 4.6 m tall). */
const BADGE_HEIGHT_M = 6;
/** The badge graphic's `role` attribute, so a click on it can be told apart from other graphics. */
export const SANTA_BADGE_ROLE = 'santa-badge';
/** The badge sits on the animated Santa when the model is on, otherwise on top of the fallback cone. */
const badgeHeight = () => (santaModelRequested() ? BADGE_HEIGHT_M : SLEIGH_HEIGHT_M);
/** Distance either side of Santa used to read the direction of travel from the route. */
const HEADING_SPAN_M = 15;

export interface NightLayerInput extends NightRoute {
  /** Live only: progress segments, drawn upcoming, current or visited as the sleigh passes. */
  segments?: RouteSegment[];
}

type LonLat = { lon: number; lat: number };

const toPolyline = (coords: LonLat[]) =>
  new Polyline({ paths: [coords.map((c) => [c.lon, c.lat])], spatialReference: { wkid: 4326 } });

/** Streets that stay drawn as upcoming, even after Santa has driven them, until the route is finished. */
const HELD_UNTIL_FINISH = new Set(['Electron Way']);

const toPoint = (c: LonLat, z?: number) => new Point({ longitude: c.lon, latitude: c.lat, z });

/** OpenStreetMap tiles need no ArcGIS credentials, so anonymous viewers never touch a metered service. */
export const osmBasemap = () =>
  new Basemap({
    baseLayers: [
      new WebTileLayer({
        urlTemplate: 'https://tile.openstreetmap.org/{level}/{col}/{row}.png',
        // OSM has no tiles past level 19; the follow camera gets close enough to ask for level 20.
        tileInfo: TileInfo.create({ numLODs: 20 }),
        copyright: '© OpenStreetMap contributors'
      })
    ]
  });

/** The items are private, so they only load when an API key is configured; otherwise the OSM basemap is used. */
export const hasApiKey = () => Boolean(esriConfig.apiKey);

/** Compass bearing in degrees (0 = north, clockwise) from a to b. */
export const bearing = (a: LonLat, b: LonLat) => {
  const rad = Math.PI / 180;
  const dLon = (b.lon - a.lon) * rad;
  const lat1 = a.lat * rad;
  const lat2 = b.lat * rad;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (Math.atan2(y, x) / rad + 360) % 360;
};

/** Direction of travel along the route at m. Read from the route, not GPS, so it cannot spin while stopped. */
export const routeHeading = (route: Route, m: number, span = HEADING_SPAN_M) =>
  bearing(route.lonLatAt(Math.max(0, m - span)), route.lonLatAt(Math.min(route.length, m + span)));

/** Smallest turn (degrees) that is worth redrawing the 3D sleigh for. */
export const HEADING_STEP_DEG = 5;

/** Shortest angle between two compass bearings, across 0/360. */
export const headingDelta = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

export type SegmentStatus = 'upcoming' | 'current' | 'visited';
type ProgressKind = SegmentStatus | 'next';

/** Exported chainages are rounded to 0.1 m, so the route's true end can fall just short of the last endM. */
const END_TOLERANCE_M = 0.1;

/** Visited once the last-viewed position has passed the segment's end; current while it is inside it. */
export const segmentStatusAt = (s: RouteSegment, mHigh: number): SegmentStatus =>
  mHigh >= s.endM - END_TOLERANCE_M ? 'visited' : mHigh > s.startM ? 'current' : 'upcoming';

const segmentSymbols = {
  visited: { type: 'simple-line' as const, color: EVERGREEN, width: 5 },
  current: { type: 'simple-line' as const, color: GOLD, width: 6 },
  // A thin, translucent solid line, so the street names beneath stay readable.
  upcoming: { type: 'simple-line' as const, color: [217, 155, 38, 0.6], width: 2 },
  // The street Santa reaches after the one he is on, so viewers can see where to look next.
  next: { type: 'simple-line' as const, color: BERRY, width: 6 }
};

/** A night's route in progress: one graphic per state, rewritten only when the tracker crosses a segment boundary. */
interface NightProgress {
  route: Route;
  segments: RouteSegment[];
  /** Street runs, to find the road after the current one. */
  runs: StreetRun[];
  upcoming: Graphic;
  /** The start road, kept as upcoming while the route ends on that same road (see paintSegments). */
  home: Graphic;
  next: Graphic;
  visited: Graphic;
  current: Graphic;
  /** Graphics with nothing to draw right now; kept (with their last geometry) but hidden. */
  empty: Set<Graphic>;
  key?: string;
}

const progressGraphic = (route: Route, status: ProgressKind) =>
  new Graphic({
    // A graphic without a geometry makes the 3D view warn, so start from a hidden stub.
    geometry: toPolyline(route.slice(0, 1)),
    symbol: segmentSymbols[status] as unknown as Graphic['symbol'],
    visible: false
  });

/**
 * Regroups the route into visited, current road, next road and upcoming. Segments are contiguous by chainage, so four polylines
 * replace one graphic per segment (hundreds per night), and nothing is touched while the tracker stays on one road.
 */
const paintSegments = (night: NightProgress, mHigh: number, shown: boolean) => {
  const { segments, route, empty } = night;
  const next = segments.findIndex((s) => segmentStatusAt(s, mHigh) !== 'visited');
  const firstOpen = next < 0 ? segments.length : next;
  const current = firstOpen < segments.length && segmentStatusAt(segments[firstOpen], mHigh) === 'current';
  const open = segments[firstOpen];
  const pos = open ? (current ? open.startM + END_TOLERANCE_M : open.startM) : Infinity;
  const at = night.runs.findIndex((r) => pos >= r.startM && pos < r.endM);
  // While Santa is on a road, the whole road is "current" (not just the segment he is in) and the one after is "next".
  const currentRun = current ? night.runs[at] : undefined;
  const nextRun = current ? night.runs[at + 1] : night.runs[at];
  const key = currentRun ? `run:${currentRun.id}` : `seg:${firstOpen}`;
  if (key === night.key) return;
  night.key = key;

  type Range = [number | undefined, number | undefined];
  const set = (graphic: Graphic, ...ranges: Range[]) => {
    const paths = ranges.flatMap(([from, to]) =>
      from === undefined || to === undefined || to <= from
        ? []
        : [route.slice(from, to).map((c): [number, number] => [c.lon, c.lat])]
    );
    if (!paths.length) {
      empty.add(graphic);
      graphic.visible = false;
      return;
    }
    empty.delete(graphic);
    graphic.geometry = new Polyline({ paths, spatialReference: { wkid: 4326 } });
    graphic.visible = shown;
  };
  const last = segments[segments.length - 1];
  const visitedTo = currentRun ? currentRun.startM : firstOpen > 0 ? segments[firstOpen - 1].endM : undefined;
  const upcomingFrom = currentRun ? currentRun.endM : open?.startM;
  // Electron Way is where the sleigh starts and ends each night and it is driven more than once, so the passes
  // Santa has already made stay upcoming until the route is finished instead of reading as passed from the start.
  const held = open
    ? night.runs.filter((r) => HELD_UNTIL_FINISH.has(r.street) && visitedTo !== undefined && r.endM <= visitedTo)
    : [];
  const visitedRanges: Range[] = [];
  let from = segments[0]?.startM;
  for (const r of held) {
    visitedRanges.push([from, r.startM]);
    from = r.endM;
  }
  visitedRanges.push([from, visitedTo]);
  set(night.visited, ...visitedRanges);
  set(night.home, ...held.map((r): Range => [r.startM, r.endM]));
  set(night.current, [currentRun?.startM, currentRun?.endM]);
  set(night.upcoming, [upcomingFrom, last?.endM]);
  const nextShown = nextRun && !HELD_UNTIL_FINISH.has(nextRun.street) ? nextRun : undefined;
  set(night.next, [nextShown?.startM, nextShown?.endM]);
};
let santaModelFailed = false;
/** Live mode draws the animated Santa (TrackerScene/santaNode.ts) instead of the cone, unless the model failed to load. */
export const santaModelRequested = () => state.liveMode && !santaModelFailed;
/** The glb is a git-ignored licensed asset, so fall back to the cone when it is missing. */
export const markSantaModelFailed = () => {
  santaModelFailed = true;
};

const sleighSymbol = (mode: ViewMode, heading = 0) =>
  mode === '3d'
    ? {
        type: 'point-3d' as const,
        symbolLayers: [
          {
            type: 'object' as const,
            resource: { primitive: 'cone' as const },
            width: santaModelRequested() ? 1 : 28,
            depth: santaModelRequested() ? 1 : 28,
            height: santaModelRequested() ? 1 : SLEIGH_HEIGHT_M,
            anchor: 'center' as const,
            tilt: 90,
            heading,
            material: { color: BERRY }
          }
        ]
      }
    : {
        type: 'simple-marker' as const,
        style: 'circle' as const,
        size: 12,
        color: BERRY,
        outline: { color: GOLD, width: 2 }
      };

const santaPointerSymbol = () => ({
  type: 'point-3d' as const,
  symbolLayers: [
    {
      type: 'text' as const,
      text: 'Santa',
      size: 16,
      material: { color: '#ffffff' },
      background: { color: BERRY },
      halo: { color: BERRY, size: 2 },
      font: { weight: 'bold' as const }
    }
  ],
  // Floats above Santa on a short leader line and keeps a constant screen size, so he is findable when zoomed out.
  verticalOffset: { screenLength: 64, maxWorldLength: 600, minWorldLength: 10 },
  callout: { type: 'line' as const, size: 2, color: BERRY }
});

export const boundaryGeometry = () =>
  new Polygon({
    rings: FIRCREST_BOUNDARY.map((ring) => ring.map((c) => [c.lon, c.lat])),
    spatialReference: { wkid: 4326 }
  });

const boundaryGraphic = () =>
  new Graphic({
    geometry: boundaryGeometry(),
    symbol: {
      type: 'simple-fill',
      color: [20, 69, 47, 0.06],
      outline: { color: EVERGREEN, width: 2, style: 'short-dash' }
    }
  });

/**
 * Every night's route, drawn once; `showNight` just toggles visibility so switching nights never rebuilds the map.
 * Schedule: each night in its own color. Live: the same routes restyled by tracker progress, plus the sleigh.
 */
export const buildNightsContent = (nights: NightLayerInput[], mode: ViewMode, live: boolean) => {
  const byNight = new Map<string, Graphic[]>();
  const progress = new Map<string, NightProgress>();
  for (const { id, route, segments = [] } of nights) {
    const night = SCHEDULE.nights[id];
    if (!live) {
      byNight.set(id, [
        new Graphic({
          geometry: toPolyline(route.slice(0, route.length)),
          symbol: { type: 'simple-line', color: night.color, width: 4 }
        })
      ]);
      continue;
    }
    // Live: the route as visited, current and upcoming graphics, regrouped by the tracker.
    const np: NightProgress = {
      route,
      segments,
      runs: streetRuns(segments),
      upcoming: progressGraphic(route, 'upcoming'),
      home: progressGraphic(route, 'upcoming'),
      next: progressGraphic(route, 'next'),
      visited: progressGraphic(route, 'visited'),
      current: progressGraphic(route, 'current'),
      empty: new Set()
    };
    progress.set(id, np);
    // Upcoming first so the solid next, visited and current lines draw over it.
    byNight.set(id, [np.upcoming, np.next, np.visited, np.current, np.home]);
  }
  const boundary = boundaryGraphic();
  for (const np of progress.values()) paintSegments(np, 0, true);
  // Hidden until the tracker reports a position. It starts at the first route point because a graphic without a
  // geometry makes the 3D view warn.
  const first = nights[0]?.route.lonLatAt(0);
  const sleigh = new Graphic({
    geometry: first ? toPoint(first, mode === '3d' ? SLEIGH_HEIGHT_M / 2 : undefined) : undefined,
    symbol: sleighSymbol(mode),
    visible: false
  });
  // 3D only: a labeled pointer above Santa, moved and hidden together with the sleigh.
  const pointer =
    mode === '3d'
      ? new Graphic({
          geometry: first ? toPoint(first, badgeHeight()) : undefined,
          attributes: { role: SANTA_BADGE_ROLE },
          symbol: santaPointerSymbol() as unknown as Graphic['symbol'],
          visible: false
        })
      : undefined;
  const layer = new GraphicsLayer({
    graphics: [
      boundary,
      ...[...byNight.values()].flat(),
      ...(live ? [sleigh] : []),
      ...(live && pointer ? [pointer] : [])
    ],
    // Lift the 3D sleigh so the object sits on the ground instead of being half buried. Relative to the scene (not
    // just the terrain) so routes follow the photorealistic mesh instead of vanishing under it.
    elevationInfo: mode === '3d' ? { mode: 'relative-to-scene', offset: 0 } : undefined
  });

  /** Shows one night's route, or every night when `id` is undefined. */
  let shownId: string | undefined;
  const isShown = (nightId: string) => !shownId || shownId === nightId;
  const showNight = (id?: string) => {
    shownId = id;
    for (const [nightId, graphics] of byNight) {
      const empty = progress.get(nightId)?.empty;
      graphics.forEach((g) => (g.visible = isShown(nightId) && !empty?.has(g)));
    }
  };

  let active: string | undefined;
  let snapped = false;
  /** The cone only draws as the fallback: with the animated Santa it would float above his head. */
  const showCone = () => mode !== '3d' || !santaModelRequested();
  /** The badge is only a finder, so it goes away while the camera chases Santa. */
  const syncPointer = () => {
    if (pointer) pointer.visible = snapped && !state.followSanta;
  };
  let heading: number | undefined;
  /** Whether the current sleigh symbol was built as the 1 m stand-in for the animated Santa. */
  let builtForModel: boolean | undefined;
  const applySnapshot = () => {
    const snap = tracker.snapshot;
    const night = active ? progress.get(active) : undefined;
    if (!night || !snap) return;
    paintSegments(night, Math.max(snap.mHigh, smoothedM(performance.now()) ?? 0), isShown(active as string));
    snapped = Boolean(snap.snapped);
    sleigh.visible = snapped && showCone();
    syncPointer();
    if (mode === '3d') {
      const next = routeHeading(night.route, snap.mHigh);
      // Replacing the symbol re-uploads it to the GPU, so only do it when the turn is visible.
      // Also rebuild when the Santa model fails to load, so the full-size cone replaces the 1 m stand-in at once.
      if (
        heading === undefined ||
        headingDelta(heading, next) >= HEADING_STEP_DEG ||
        builtForModel !== santaModelRequested()
      ) {
        heading = next;
        builtForModel = santaModelRequested();
        sleigh.symbol = sleighSymbol(mode, next) as unknown as typeof sleigh.symbol;
        sleigh.visible = snapped && showCone();
      }
    }
  };
  /** Moves the sleigh (and pointer) along the smoothed path; runs every frame while live. */
  const moveSleigh = () => {
    if (!snapped) return;
    const night = active ? progress.get(active) : undefined;
    const tracked = tracker.snapshot;
    if (night && tracked) {
      paintSegments(night, Math.max(tracked.mHigh, smoothedM(performance.now()) ?? 0), isShown(active as string));
    }
    const pos = smoothedSleigh(performance.now());
    if (!pos) return;
    sleigh.geometry = toPoint(pos, mode === '3d' ? SLEIGH_HEIGHT_M / 2 : undefined);
    if (pointer) pointer.geometry = toPoint(pos, badgeHeight());
  };
  /** Live: the night the tracker follows. Other nights go back to a full upcoming route and the sleigh is hidden. */
  const setActiveNight = (id: string) => {
    if (id === active) return;
    active = id;
    for (const [nightId, p] of progress) {
      if (nightId === id) continue;
      paintSegments(p, 0, isShown(nightId));
    }
    snapped = false;
    sleigh.visible = false;
    if (pointer) pointer.visible = false;
    applySnapshot();
  };

  /** Live: keeps the graphics in step with the tracker store. Returns a disposer. */
  const bind = (): (() => void) => {
    if (!live) return () => undefined;
    const disposeSnapshot = reaction(() => tracker.snapshot, applySnapshot, { fireImmediately: true });
    const disposeFollow = reaction(() => state.followSanta, syncPointer);
    let frame = requestAnimationFrame(function step() {
      moveSleigh();
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      disposeSnapshot();
      disposeFollow();
    };
  };

  return { layer, boundary, bind, showNight, setActiveNight };
};

/**
 * Both the schedule and live layers, built once with the map. `setLive` swaps which one shows, so toggling live mode
 * never rebuilds the map or scene.
 */
export const buildNightsLayers = (nights: NightLayerInput[], mode: ViewMode) => {
  const schedule = buildNightsContent(nights, mode, false);
  const live = buildNightsContent(nights, mode, true);
  const both = [schedule, live];
  return {
    layers: [schedule.layer, live.layer],
    bind: live.bind,
    showNight: (id?: string) => both.forEach((c) => c.showNight(id)),
    setActiveNight: (id: string) => both.forEach((c) => c.setActiveNight(id)),
    setLive: (isLive: boolean) => {
      schedule.layer.visible = !isLive;
      live.layer.visible = isLive;
    }
  };
};

/** Footer trees overlap the bottom of the map. */
const TREE_BAND = 52;

/** Search box and night/view chips sit over the top of the map (slotted under the search). */
const TOP_CHROME = 96;

/**
 * Wider screens use even padding, so Fircrest sits in the true middle and the chips and info card float over the
 * edges. On phones the open sheet covers the lower part of the map, so the route is framed in what stays visible.
 */
export const overlayPadding = (elementHeight: number) =>
  window.matchMedia('(max-width: 600px)').matches
    ? { top: TOP_CHROME, left: 0, right: 0, bottom: Math.round(elementHeight * 0.46) }
    : { top: TREE_BAND, left: 0, right: 0, bottom: TREE_BAND };
export const fitExtent = (route: Route, showAll: boolean) =>
  (showAll ? boundaryGeometry().extent : toPolyline(route.slice(0, route.length)).extent).clone().expand(1.05);

/** Extent of one street run, for zooming the view to it. */
export const runExtent = (route: Route, startM: number, endM: number) =>
  toPolyline(route.slice(startM, endM)).extent.clone().expand(1.6);
