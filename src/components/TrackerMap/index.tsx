import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import Map from '@arcgis/core/Map';
import WebMap from '@arcgis/core/WebMap';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Point from '@arcgis/core/geometry/Point';
import tracker from '../../stores/tracker';
import { getConfig } from '../../config';
import type { Route } from '../../eta/route';
import type { Stop } from '../../demo/demo';
import type { NightRoute } from '../../utils/addressLookup';
import {
  buildContent,
  buildScheduleContent,
  fitExtent,
  hasApiKey,
  osmBasemap,
  pickStop,
  sheetPadding,
  type OtherNight
} from './layers';
import { clearAddressResult, createSearchSource, showAddressResult } from './addressResult';
import { revealWhenReady } from './reveal';

import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';
import '@arcgis/map-components/components/arcgis-search';

export interface TrackerMapProps {
  route: Route;
  stops: Stop[];
  /** Annotation shown on the active route, e.g. "North End · Wed, Dec 16". */
  annotation: string;
  /** Other nights, drawn dimmed so both routes are visible by default. */
  others?: OtherNight[];
  /** Fit the whole city instead of the active route. */
  showAll: boolean;
  /** Schedule view: both nights in their own colors with address search, and no sleigh or ETAs. */
  schedule?: NightRoute[];
  /** Routes an address is matched against. Defaults to `schedule`; pass all nights when the view is filtered. */
  lookup?: NightRoute[];
  /** Schedule view: show only this night's route. All nights show when undefined. Toggles visibility, no rebuild. */
  visibleNight?: string;
  /** Rendered in the map's top-left stack, between the search and the zoom buttons. */
  viewToggle?: ReactNode;
}

/** 2D map showing the route (traveled and upcoming), the stops and the sleigh marker. */
export const TrackerMap = ({
  route,
  stops,
  annotation,
  others = [],
  showAll,
  schedule,
  lookup,
  visibleNight,
  viewToggle
}: TrackerMapProps) => {
  const ref = useRef<HTMLArcgisMapElement>(null);
  const searchRef = useRef<HTMLArcgisSearchElement>(null);
  const showNightRef = useRef<((id?: string) => void) | null>(null);
  // Latest framing inputs, read by the view-ready handler without rebuilding the map when they change.
  const frame = useRef({ route, showAll, visibleNight });
  useEffect(() => {
    frame.current = { route, showAll, visibleNight };
  }, [route, showAll, visibleNight]);
  const scheduleMode = Boolean(schedule);
  // Only the live view draws per-night content; the schedule view draws every night once and toggles visibility.
  const liveInputs = useMemo(
    () => (scheduleMode ? undefined : { route, stops, annotation, others }),
    [scheduleMode, route, stops, annotation, others]
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const content = liveInputs
      ? buildContent({ ...liveInputs, mode: '2d' })
      : buildScheduleContent(schedule ?? [], '2d');
    content.showNight?.(frame.current.visibleNight);
    showNightRef.current = content.showNight ?? null;
    const resultLayer = new GraphicsLayer();
    let map: Map | WebMap;
    if (hasApiKey()) {
      // The item's basemap; its operational layers are dropped because the content is drawn here, and the content is
      // attached even if the item only partly loads.
      const webMap = new WebMap({ portalItem: { id: getConfig().mapConfig['web-map-id'] } });
      const attach = () => {
        webMap.layers.removeAll();
        webMap.layers.addMany([content.layer, resultLayer]);
      };
      webMap.when(attach, (error: unknown) => {
        console.error('Failed to fully load the web map', error);
        attach();
      });
      map = webMap;
    } else {
      map = new Map({ basemap: osmBasemap(), layers: [content.layer, resultLayer] });
    }
    el.map = map;
    const unbind = content.bind();

    const onClick = (e: CustomEvent<{ x: number; y: number }>) => {
      const id = pickStop(el.view, content.stopGraphics, e.detail.x, e.detail.y);
      if (id) tracker.selectStop(id);
    };
    el.addEventListener('arcgisViewClick', onClick as EventListener);

    const search = searchRef.current;
    const onSelect = (e: CustomEvent<{ result?: { name: string; feature?: { geometry?: unknown } } }>) => {
      const result = e.detail?.result;
      const geometry = result?.feature?.geometry;
      if (!schedule || !result || !(geometry instanceof Point)) return;
      showAddressResult(el.view, resultLayer, lookup ?? schedule, geometry, result.name);
    };
    const onClear = () => clearAddressResult(el.view, resultLayer);
    if (search && schedule) {
      search.sources.removeAll();
      search.sources.add(createSearchSource());
      search.addEventListener('arcgisSelectResult', onSelect as EventListener);
      search.addEventListener('arcgisSearchClear', onClear);
    }

    const onReady = () => {
      el.view.padding = sheetPadding(el.clientHeight);
      el.view.goTo(fitExtent(frame.current.route, frame.current.showAll), { animate: false }).catch(() => {
        /* interrupted by user navigation; nothing to do */
      });
    };
    el.addEventListener('arcgisViewReadyChange', onReady);
    if (el.view?.ready) onReady();
    const stopReveal = revealWhenReady(el);

    return () => {
      stopReveal();
      unbind();
      el.removeEventListener('arcgisViewClick', onClick as EventListener);
      el.removeEventListener('arcgisViewReadyChange', onReady);
      search?.removeEventListener('arcgisSelectResult', onSelect as EventListener);
      search?.removeEventListener('arcgisSearchClear', onClear);
      // Destroying a map under a live view breaks its render loop. When the element is removed the view disposes
      // of its map itself, so only destroy the map once this same view has moved on to a new one.
      setTimeout(() => {
        if (el.map !== map) map.destroy();
      }, 1000);
    };
  }, [schedule, lookup, liveInputs]);

  // Switching night in the schedule view only toggles visibility and re-frames the existing map.
  useEffect(() => {
    showNightRef.current?.(visibleNight);
    const view = ref.current?.view;
    if (!scheduleMode || !view?.ready) return;
    view.goTo(fitExtent(route, showAll), { duration: 600 }).catch(() => {
      /* interrupted by user navigation; nothing to do */
    });
  }, [visibleNight, showAll, route, scheduleMode]);

  return (
    <arcgis-map ref={ref}>
      {schedule ? (
        <arcgis-search
          ref={searchRef}
          slot='top-left'
          includeDefaultSourcesDisabled
          popupDisabled
          resultGraphicDisabled
        ></arcgis-search>
      ) : null}
      {viewToggle}
      <arcgis-zoom slot='bottom-left'></arcgis-zoom>
    </arcgis-map>
  );
};
