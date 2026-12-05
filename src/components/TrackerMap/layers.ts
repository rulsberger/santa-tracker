import Basemap from '@arcgis/core/Basemap';
import esriConfig from '@arcgis/core/config';
import WebTileLayer from '@arcgis/core/layers/WebTileLayer';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Graphic from '@arcgis/core/Graphic';
import Polyline from '@arcgis/core/geometry/Polyline';
import Point from '@arcgis/core/geometry/Point';
import Polygon from '@arcgis/core/geometry/Polygon';
import { reaction } from 'mobx';
import { FIRCREST_BOUNDARY } from '../../data/fircrestBoundary';
import tracker from '../../stores/tracker';
import { SCHEDULE } from '../../data/schedule';
import type { NightRoute } from '../../utils/addressLookup';
import type { Route } from '../../eta/route';
import type { Stop } from '../../demo/demo';
import type { RouteSegment } from '../../data/routes/types';

export type ViewMode = '2d' | '3d';

export const EVERGREEN = '#14452f';
export const BERRY = '#c92a35';
export const GOLD = '#d99b26';

/** Height of the placeholder sleigh object in 3D, in meters. */
const SLEIGH_HEIGHT_M = 45;
/** Distance either side of Santa used to read the direction of travel from the route. */
const HEADING_SPAN_M = 15;

export interface NightLayerInput extends NightRoute {
  /** Live only: the stops drawn along this night's route. */
  stops?: Stop[];
  /** Live only: progress segments, drawn upcoming, current or visited as the sleigh passes. */
  segments?: RouteSegment[];
}

type LonLat = { lon: number; lat: number };

const toPolyline = (coords: LonLat[]) =>
  new Polyline({ paths: [coords.map((c) => [c.lon, c.lat])], spatialReference: { wkid: 4326 } });

const toPoint = (c: LonLat, z?: number) => new Point({ longitude: c.lon, latitude: c.lat, z });

/** OpenStreetMap tiles need no ArcGIS credentials, so anonymous viewers never touch a metered service. */
export const osmBasemap = () =>
  new Basemap({
    baseLayers: [
      new WebTileLayer({
        urlTemplate: 'https://tile.openstreetmap.org/{level}/{col}/{row}.png',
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
export const routeHeading = (route: Route, m: number) =>
  bearing(route.lonLatAt(Math.max(0, m - HEADING_SPAN_M)), route.lonLatAt(Math.min(route.length, m + HEADING_SPAN_M)));

const routeLabel = (route: Route, text: string, active: boolean, mode: ViewMode) => {
  const color = active ? EVERGREEN : '#5b6b63';
  const symbol =
    mode === '3d'
      ? {
          type: 'point-3d' as const,
          symbolLayers: [
            {
              type: 'text' as const,
              text,
              size: 12,
              material: { color },
              halo: { color: '#ffffff', size: 2 },
              font: { weight: 'bold' as const }
            }
          ],
          // Float the label above the route on a leader line so it never sits on the route.
          verticalOffset: { screenLength: 44, maxWorldLength: 300, minWorldLength: 20 },
          callout: { type: 'line' as const, size: 1, color }
        }
      : {
          type: 'text' as const,
          text,
          color,
          haloColor: '#ffffff',
          haloSize: 2,
          yoffset: 14,
          font: { size: 12, weight: 'bold' as const, family: 'sans-serif' }
        };
  return new Graphic({ geometry: toPoint(route.lonLatAt(route.length / 2)), symbol });
};

export type SegmentStatus = 'upcoming' | 'current' | 'visited';

/** Exported chainages are rounded to 0.1 m, so the route's true end can fall just short of the last endM. */
const END_TOLERANCE_M = 0.1;

/** Visited once the last-viewed position has passed the segment's end; current while it is inside it. */
export const segmentStatusAt = (s: RouteSegment, mHigh: number): SegmentStatus =>
  mHigh >= s.endM - END_TOLERANCE_M ? 'visited' : mHigh > s.startM ? 'current' : 'upcoming';

const segmentSymbol = (status: SegmentStatus) =>
  status === 'visited'
    ? { type: 'simple-line' as const, color: EVERGREEN, width: 5 }
    : status === 'current'
      ? { type: 'simple-line' as const, color: GOLD, width: 6 }
      : { type: 'simple-line' as const, color: GOLD, width: 4, style: 'dash' as const };

/** Restyles only the segments whose state changed since the last paint. */
const paintSegments = (
  night: { segments: RouteSegment[]; graphics: Graphic[]; status: SegmentStatus[] },
  mHigh: number
) =>
  night.segments.forEach((s, i) => {
    const status = segmentStatusAt(s, mHigh);
    if (status === night.status[i]) return;
    night.status[i] = status;
    night.graphics[i].symbol = segmentSymbol(status) as unknown as Graphic['symbol'];
  });

const stopSymbol = (selected: boolean) => ({
  type: 'simple-marker' as const,
  style: 'circle' as const,
  size: selected ? 16 : 10,
  color: selected ? GOLD : '#ffffff',
  outline: { color: EVERGREEN, width: 2 }
});

const sleighSymbol = (mode: ViewMode, heading = 0) =>
  mode === '3d'
    ? {
        type: 'point-3d' as const,
        // Placeholder. Swap `resource` for `{ href: '<glTF url>' }` when the Santa model arrives.
        symbolLayers: [
          {
            type: 'object' as const,
            resource: { primitive: 'cone' as const },
            width: 28,
            depth: 28,
            height: SLEIGH_HEIGHT_M,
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
        size: 18,
        color: BERRY,
        outline: { color: '#ffffff', width: 3 }
      };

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
 * Schedule: each night in its own color. Live: the same routes restyled by tracker progress, plus stops and the sleigh.
 */
export const buildNightsContent = (nights: NightLayerInput[], mode: ViewMode, live: boolean) => {
  const byNight = new Map<string, Graphic[]>();
  const progress = new Map<
    string,
    { route: Route; segments: RouteSegment[]; graphics: Graphic[]; status: SegmentStatus[] }
  >();
  const stopGraphics: Graphic[] = [];
  for (const { id, route, stops = [], segments = [] } of nights) {
    const night = SCHEDULE.nights[id];
    const label = routeLabel(route, `${night.neighborhood} · ${night.date}`, true, mode);
    if (!live) {
      byNight.set(id, [
        new Graphic({
          geometry: toPolyline(route.slice(0, route.length)),
          symbol: { type: 'simple-line', color: night.color, width: 4 }
        }),
        label
      ]);
      continue;
    }
    // Live: the route as segments, restyled upcoming, current or visited by the tracker.
    const segmentGraphics = segments.map(
      (s) =>
        new Graphic({
          geometry: toPolyline(route.slice(s.startM, s.endM)),
          attributes: { id: s.id, street: s.street },
          symbol: segmentSymbol('upcoming')
        })
    );
    const stopsOfNight = stops.map(
      (s) =>
        new Graphic({
          geometry: toPoint(route.lonLatAt(s.m)),
          attributes: { id: s.id, label: s.label, nightId: id },
          symbol: stopSymbol(false)
        })
    );
    stopGraphics.push(...stopsOfNight);
    progress.set(id, { route, segments, graphics: segmentGraphics, status: segments.map(() => 'upcoming') });
    byNight.set(id, [...segmentGraphics, ...stopsOfNight, label]);
  }
  const boundary = boundaryGraphic();
  // Hidden until the tracker reports a position. It starts at the first route point because a graphic without a
  // geometry makes the 3D view warn.
  const first = nights[0]?.route.lonLatAt(0);
  const sleigh = new Graphic({
    geometry: first ? toPoint(first, mode === '3d' ? SLEIGH_HEIGHT_M / 2 : undefined) : undefined,
    symbol: sleighSymbol(mode),
    visible: false
  });
  const layer = new GraphicsLayer({
    graphics: [boundary, ...[...byNight.values()].flat(), ...(live ? [sleigh] : [])],
    // Lift the 3D sleigh so the object sits on the ground instead of being half buried.
    elevationInfo: mode === '3d' ? { mode: 'relative-to-ground', offset: 0 } : undefined
  });

  /** Shows one night's route, or every night when `id` is undefined. */
  const showNight = (id?: string) => {
    for (const [nightId, graphics] of byNight) graphics.forEach((g) => (g.visible = !id || id === nightId));
  };

  let active: string | undefined;
  const applySnapshot = () => {
    const snap = tracker.snapshot;
    const night = active ? progress.get(active) : undefined;
    if (!night || !snap) return;
    paintSegments(night, snap.mHigh);
    sleigh.visible = Boolean(snap.snapped);
    if (snap.snapped) sleigh.geometry = toPoint(snap.snapped, mode === '3d' ? SLEIGH_HEIGHT_M / 2 : undefined);
    if (mode === '3d')
      sleigh.symbol = sleighSymbol(mode, routeHeading(night.route, snap.mHigh)) as unknown as typeof sleigh.symbol;
  };
  /** Live: the night the tracker follows. Other nights go back to a full upcoming route and the sleigh is hidden. */
  const setActiveNight = (id: string) => {
    if (id === active) return;
    active = id;
    for (const [nightId, p] of progress) {
      if (nightId === id) continue;
      paintSegments(p, 0);
    }
    sleigh.visible = false;
    applySnapshot();
  };

  /** Live: keeps the graphics in step with the tracker store. Returns a disposer. */
  const bind = (): (() => void) => {
    if (!live) return () => undefined;
    const disposeSnapshot = reaction(() => tracker.snapshot, applySnapshot, { fireImmediately: true });
    const disposeSelection = reaction(
      () => tracker.selectedStopId,
      (id) => {
        stopGraphics.forEach((g) => {
          g.symbol = stopSymbol(g.attributes.id === id) as unknown as typeof g.symbol;
        });
      },
      { fireImmediately: true }
    );
    return () => {
      disposeSnapshot();
      disposeSelection();
    };
  };

  return { layer, boundary, stopGraphics, bind, showNight, setActiveNight };
};

const TRACK_REFRESH_MINUTES = 0.25;

/** The recorded track and the last known position from the Track Viewer service, refreshed every 15 seconds. */
export const buildTrackLayers = (serviceUrl: string) => [
  new FeatureLayer({
    url: `${serviceUrl}/2`,
    title: 'Track Lines',
    visible: false,
    refreshInterval: TRACK_REFRESH_MINUTES
  }),
  new FeatureLayer({
    url: `${serviceUrl}/1`,
    title: 'Last Known Locations',
    visible: false,
    refreshInterval: TRACK_REFRESH_MINUTES
  })
];

/**
 * Both the schedule and live layers, built once with the map. `setLive` swaps which one shows, so toggling live mode
 * never rebuilds the map or scene.
 */
export const buildNightsLayers = (nights: NightLayerInput[], mode: ViewMode, trackServiceUrl?: string) => {
  const schedule = buildNightsContent(nights, mode, false);
  const live = buildNightsContent(nights, mode, true);
  const both = [schedule, live];
  const tracks = trackServiceUrl ? buildTrackLayers(trackServiceUrl) : [];
  return {
    layers: [schedule.layer, live.layer, ...tracks],
    stopGraphics: live.stopGraphics,
    bind: live.bind,
    showNight: (id?: string) => both.forEach((c) => c.showNight(id)),
    setActiveNight: (id: string) => both.forEach((c) => c.setActiveNight(id)),
    setLive: (isLive: boolean) => {
      schedule.layer.visible = !isLive;
      live.layer.visible = isLive;
      tracks.forEach((l) => (l.visible = isLive));
    }
  };
};

const TAP_RADIUS_PX = 32;

/** Nearest stop of the active night within a finger-sized radius, so taps don't need pixel precision. */
export const pickStop = (
  view: { toScreen: (p: Point) => { x: number; y: number } | null | undefined },
  stopGraphics: Graphic[],
  x: number,
  y: number,
  nightId?: string
) => {
  let best: { id: string; d: number } | undefined;
  for (const g of stopGraphics) {
    if (!g.visible || (nightId && g.attributes.nightId !== nightId)) continue;
    const p = view.toScreen(g.geometry as Point);
    if (!p) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= TAP_RADIUS_PX && (!best || d < best.d)) best = { id: g.attributes.id, d };
  }
  return best?.id;
};

/** Padding that keeps the route clear of the info sheet (bottom on phones, right card on wider screens). */
export const sheetPadding = (elementHeight: number) => {
  const phone = window.matchMedia('(max-width: 600px)').matches;
  return { top: 0, left: 0, right: phone ? 0 : 392, bottom: phone ? Math.round(elementHeight * 0.34) : 0 };
};

export const fitExtent = (route: Route, showAll: boolean) =>
  (showAll ? boundaryGeometry().extent : toPolyline(route.slice(0, route.length)).extent).clone().expand(1.05);
