import { useEffect, useRef } from 'react';
import Map from '@arcgis/core/Map';
import tracker from '../../stores/tracker';
import type { Route } from '../../eta/route';
import type { Stop } from '../../demo/demo';
import { buildContent, fitExtent, osmBasemap, pickStop, sheetPadding, type OtherNight } from './layers';

import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';

export interface TrackerMapProps {
  route: Route;
  stops: Stop[];
  /** Annotation shown on the active route, e.g. "North End · Wed, Dec 16". */
  annotation: string;
  /** Other nights, drawn dimmed so both routes are visible by default. */
  others?: OtherNight[];
  /** Fit the whole city instead of the active route. */
  showAll: boolean;
}

/** 2D map showing the route (traveled and upcoming), the stops and the sleigh marker. */
export const TrackerMap = ({ route, stops, annotation, others = [], showAll }: TrackerMapProps) => {
  const ref = useRef<HTMLArcgisMapElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const content = buildContent({ route, stops, annotation, others, mode: '2d' });
    const map = new Map({ basemap: osmBasemap(), layers: [content.layer] });
    el.map = map;
    const unbind = content.bind();

    const onClick = (e: CustomEvent<{ x: number; y: number }>) => {
      const id = pickStop(el.view, content.stopGraphics, e.detail.x, e.detail.y);
      if (id) tracker.selectStop(id);
    };
    el.addEventListener('arcgisViewClick', onClick as EventListener);

    const onReady = () => {
      el.view.padding = sheetPadding(el.clientHeight);
      el.view.goTo(fitExtent(route, showAll), { animate: false }).catch(() => {
        /* interrupted by user navigation; nothing to do */
      });
    };
    el.addEventListener('arcgisViewReadyChange', onReady);
    if (el.view?.ready) onReady();

    return () => {
      unbind();
      el.removeEventListener('arcgisViewClick', onClick as EventListener);
      el.removeEventListener('arcgisViewReadyChange', onReady);
      // Destroying a map under a live view breaks its render loop. When the element is removed the view disposes
      // of its map itself, so only destroy the map once this same view has moved on to a new one.
      setTimeout(() => {
        if (el.map !== map) map.destroy();
      }, 1000);
    };
  }, [route, stops, annotation, others, showAll]);

  return (
    <arcgis-map ref={ref}>
      <arcgis-zoom slot='top-left'></arcgis-zoom>
    </arcgis-map>
  );
};
