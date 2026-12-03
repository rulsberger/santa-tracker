import { useEffect, useRef } from 'react';
import { reaction } from 'mobx';
import Map from '@arcgis/core/Map';
import Basemap from '@arcgis/core/Basemap';
import WebTileLayer from '@arcgis/core/layers/WebTileLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Graphic from '@arcgis/core/Graphic';
import Polyline from '@arcgis/core/geometry/Polyline';
import Point from '@arcgis/core/geometry/Point';
import tracker from '../../stores/tracker';
import type { Route } from '../../eta/route';
import type { Stop } from '../../demo/demo';

import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

const EVERGREEN = '#14452f';
const BERRY = '#c92a35';
const GOLD = '#d99b26';

const toPolyline = (coords: { lon: number; lat: number }[]) =>
  new Polyline({ paths: [coords.map((c) => [c.lon, c.lat])], spatialReference: { wkid: 4326 } });

const toPoint = (c: { lon: number; lat: number }) => new Point({ longitude: c.lon, latitude: c.lat });

export interface TrackerMapProps {
  route: Route;
  stops: Stop[];
}

/** 2D map showing the route (traveled and upcoming), the stops and the sleigh marker. */
export const TrackerMap = ({ route, stops }: TrackerMapProps) => {
  const ref = useRef<HTMLArcgisMapElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // OpenStreetMap tiles need no ArcGIS credentials, so anonymous viewers never touch a metered service.
    const basemap = new Basemap({
      baseLayers: [
        new WebTileLayer({
          urlTemplate: 'https://tile.openstreetmap.org/{level}/{col}/{row}.png',
          copyright: '© OpenStreetMap contributors'
        })
      ]
    });
    const upcoming = new Graphic({
      geometry: toPolyline(route.slice(0, route.length)),
      symbol: { type: 'simple-line', color: GOLD, width: 4, style: 'dash' }
    });
    const traveled = new Graphic({
      geometry: toPolyline(route.slice(0, 0)),
      symbol: { type: 'simple-line', color: EVERGREEN, width: 5 }
    });
    const sleigh = new Graphic({
      symbol: {
        type: 'simple-marker',
        style: 'circle',
        size: 18,
        color: BERRY,
        outline: { color: '#ffffff', width: 3 }
      }
    });
    const stopSymbol = (selected: boolean) => ({
      type: 'simple-marker' as const,
      style: 'circle' as const,
      size: selected ? 16 : 10,
      color: selected ? GOLD : '#ffffff',
      outline: { color: EVERGREEN, width: 2 }
    });
    const stopGraphics = stops.map(
      (s) =>
        new Graphic({
          geometry: toPoint(route.lonLatAt(s.m)),
          attributes: { id: s.id, label: s.label },
          symbol: stopSymbol(false)
        })
    );
    const layer = new GraphicsLayer({ graphics: [upcoming, traveled, ...stopGraphics, sleigh] });
    const map = new Map({ basemap, layers: [layer] });
    el.map = map;

    const dispose = reaction(
      () => tracker.snapshot,
      (snap) => {
        if (!snap) return;
        traveled.geometry = toPolyline(route.slice(0, snap.mHigh));
        upcoming.geometry = toPolyline(route.slice(snap.mHigh, route.length));
        sleigh.geometry = snap.snapped ? toPoint(snap.snapped) : undefined;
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

    // Pick the nearest stop within a finger-sized radius so taps don't need pixel precision.
    const TAP_RADIUS_PX = 32;
    const onClick = (e: CustomEvent<{ x: number; y: number }>) => {
      const { x, y } = e.detail;
      let best: { id: string; d: number } | undefined;
      for (const g of stopGraphics) {
        const p = el.view.toScreen(g.geometry as Point);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d <= TAP_RADIUS_PX && (!best || d < best.d)) best = { id: g.attributes.id, d };
      }
      if (best) tracker.selectStop(best.id);
    };
    el.addEventListener('arcgisViewClick', onClick as EventListener);

    const full = toPolyline(route.slice(0, route.length)).extent;
    const onReady = () => {
      // Keep the route clear of the info sheet (bottom on phones, right card on wider screens).
      const phone = window.matchMedia('(max-width: 600px)').matches;
      el.view.padding = {
        top: 0,
        left: 0,
        right: phone ? 0 : 392,
        bottom: phone ? Math.round(el.clientHeight * 0.42) : 0
      };
      el.view.goTo(full.clone().expand(1.2), { animate: false }).catch(() => {
        /* interrupted by user navigation; nothing to do */
      });
    };
    el.addEventListener('arcgisViewReadyChange', onReady);
    if (el.view?.ready) onReady();

    return () => {
      dispose();
      disposeSelection();
      el.removeEventListener('arcgisViewClick', onClick as EventListener);
      el.removeEventListener('arcgisViewReadyChange', onReady);
      map.destroy();
    };
  }, [route, stops]);

  return (
    <arcgis-map ref={ref}>
      <arcgis-zoom slot='top-left'></arcgis-zoom>
    </arcgis-map>
  );
};
