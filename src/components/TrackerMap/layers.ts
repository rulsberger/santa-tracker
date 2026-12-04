import Basemap from '@arcgis/core/Basemap';
import esriConfig from '@arcgis/core/config';
import WebTileLayer from '@arcgis/core/layers/WebTileLayer';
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

export type ViewMode = '2d' | '3d';

export const EVERGREEN = '#14452f';
export const BERRY = '#c92a35';
export const GOLD = '#d99b26';

/** Height of the placeholder sleigh object in 3D, in meters. */
const SLEIGH_HEIGHT_M = 45;
/** Distance either side of Santa used to read the direction of travel from the route. */
const HEADING_SPAN_M = 15;

export interface OtherNight {
  id: string;
  annotation: string;
  route: Route;
}

export interface ContentOptions {
  route: Route;
  stops: Stop[];
  /** Annotation shown on the active route, e.g. "North End · Wed, Dec 16". */
  annotation: string;
  /** Other nights, drawn dimmed so both routes are visible by default. */
  others: OtherNight[];
  mode: ViewMode;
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
 * Schedule view: every night's route in its own color, with no sleigh, stops or progress. All nights are drawn once;
 * `showNight` just toggles their visibility so switching nights never rebuilds the map.
 */
export const buildScheduleContent = (nights: NightRoute[], mode: ViewMode) => {
  const byNight = new Map<string, Graphic[]>();
  for (const { id, route } of nights) {
    const night = SCHEDULE.nights[id];
    byNight.set(id, [
      new Graphic({
        geometry: toPolyline(route.slice(0, route.length)),
        symbol: { type: 'simple-line', color: night.color, width: 4 }
      }),
      routeLabel(route, `${night.neighborhood} · ${night.date}`, true, mode)
    ]);
  }
  const boundary = boundaryGraphic();
  const layer = new GraphicsLayer({ graphics: [boundary, ...[...byNight.values()].flat()] });
  /** Shows one night's route, or every night when `id` is undefined. */
  const showNight = (id?: string) => {
    for (const [nightId, graphics] of byNight) graphics.forEach((g) => (g.visible = !id || id === nightId));
  };
  return { layer, boundary, stopGraphics: [] as Graphic[], bind: (): (() => void) => () => undefined, showNight };
};

/** Everything both views draw, so the 2D map and 3D scene cannot drift apart. */
export const buildContent = ({ route, stops, annotation, others, mode }: ContentOptions) => {
  const upcoming = new Graphic({
    geometry: toPolyline(route.slice(0, route.length)),
    symbol: { type: 'simple-line', color: GOLD, width: 4, style: 'dash' }
  });
  const traveled = new Graphic({
    geometry: toPolyline(route.slice(0, 0)),
    symbol: { type: 'simple-line', color: EVERGREEN, width: 5 }
  });
  const sleigh = new Graphic({ symbol: sleighSymbol(mode) });
  const stopGraphics = stops.map(
    (s) =>
      new Graphic({
        geometry: toPoint(route.lonLatAt(s.m)),
        attributes: { id: s.id, label: s.label },
        symbol: stopSymbol(false)
      })
  );
  const otherGraphics = others.flatMap((o) => [
    new Graphic({
      geometry: toPolyline(o.route.slice(0, o.route.length)),
      symbol: { type: 'simple-line', color: '#8a9a92', width: 3, style: 'dash' }
    }),
    routeLabel(o.route, o.annotation, false, mode)
  ]);
  const boundary = boundaryGraphic();
  const layer = new GraphicsLayer({
    graphics: [
      boundary,
      ...otherGraphics,
      upcoming,
      traveled,
      ...stopGraphics,
      routeLabel(route, annotation, true, mode),
      sleigh
    ],
    // Lift the 3D sleigh so the object sits on the ground instead of being half buried.
    elevationInfo: mode === '3d' ? { mode: 'relative-to-ground', offset: 0 } : undefined
  });

  /** Keeps the graphics in step with the tracker store. Returns a disposer. */
  const bind = () => {
    const disposeSnapshot = reaction(
      () => tracker.snapshot,
      (snap) => {
        if (!snap) return;
        traveled.geometry = toPolyline(route.slice(0, snap.mHigh));
        upcoming.geometry = toPolyline(route.slice(snap.mHigh, route.length));
        sleigh.geometry = snap.snapped
          ? toPoint(snap.snapped, mode === '3d' ? SLEIGH_HEIGHT_M / 2 : undefined)
          : undefined;
        if (mode === '3d')
          sleigh.symbol = sleighSymbol(mode, routeHeading(route, snap.mHigh)) as unknown as typeof sleigh.symbol;
      },
      { fireImmediately: true }
    );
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

  return { layer, boundary, stopGraphics, bind, showNight: undefined as ((id?: string) => void) | undefined };
};

const TAP_RADIUS_PX = 32;

/** Nearest stop within a finger-sized radius, so taps don't need pixel precision. */
export const pickStop = (
  view: { toScreen: (p: Point) => { x: number; y: number } | null | undefined },
  stopGraphics: Graphic[],
  x: number,
  y: number
) => {
  let best: { id: string; d: number } | undefined;
  for (const g of stopGraphics) {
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
  return { top: 0, left: 0, right: phone ? 0 : 392, bottom: phone ? Math.round(elementHeight * 0.42) : 0 };
};

export const fitExtent = (route: Route, showAll: boolean) =>
  (showAll ? boundaryGeometry().extent : toPolyline(route.slice(0, route.length)).extent).clone().expand(1.05);
