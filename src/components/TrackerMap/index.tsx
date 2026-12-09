import { useEffect, useRef, type ReactNode } from 'react';
import Map from '@arcgis/core/Map';
import WebMap from '@arcgis/core/WebMap';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Point from '@arcgis/core/geometry/Point';
import { getConfig } from '../../config';
import type { Route } from '../../eta/route';
import {
  buildNightsLayers,
  fitExtent,
  runExtent,
  hasApiKey,
  osmBasemap,
  overlayPadding,
  type NightLayerInput
} from './layers';
import { clearAddressResult, createSearchSource, showAddressResult, watchPopupOpen } from './addressResult';
import { watchAttribution } from './attribution';
import { reaction } from 'mobx';
import state from '../../stores/state';
import { installPopupTheme } from './popupTheme';
import { reportSettled, revealWhenReady } from './reveal';
import readiness from '../../stores/readiness';

import '@arcgis/map-components/components/arcgis-map';
import '@arcgis/map-components/components/arcgis-zoom';
import '@arcgis/map-components/components/arcgis-search';

export interface TrackerMapProps {
  /** Every night, drawn once. Address matching uses these routes too. */
  nights: NightLayerInput[];
  /** The night the tracker follows (live) and the route the view frames. */
  nightId: string;
  route: Route;
  /** Live mode: progress styling and the sleigh instead of the address search. */
  live?: boolean;
  /** Fit the whole city instead of the active route. */
  showAll: boolean;
  /** Show only this night's route. All nights show when undefined. Toggles visibility, no rebuild. */
  visibleNight?: string;
  /** Rendered in the map's top-left stack, between the search and the zoom buttons. */
  viewToggle?: ReactNode;
  /** Increments to re-frame the view even when nothing else changed (the Fircrest chip as a home button). */
  homeRequest?: number;
}

/** 2D map of every night's route, with address search, or in live mode the tracker's progress and sleigh. */
export const TrackerMap = ({
  nights,
  nightId,
  route,
  live = false,
  showAll,
  visibleNight,
  viewToggle,
  homeRequest
}: TrackerMapProps) => {
  const ref = useRef<HTMLArcgisMapElement>(null);
  const searchRef = useRef<HTMLArcgisSearchElement>(null);
  const contentRef = useRef<ReturnType<typeof buildNightsLayers> | null>(null);
  // Latest framing inputs, read by the view-ready handler without rebuilding the map when they change.
  const frame = useRef({ route, showAll, visibleNight, nightId, live });
  useEffect(() => {
    frame.current = { route, showAll, visibleNight, nightId, live };
  }, [route, showAll, visibleNight, nightId, live]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const content = buildNightsLayers(nights, '2d');
    content.showNight(frame.current.visibleNight);
    content.setActiveNight(frame.current.nightId);
    content.setLive(frame.current.live);
    contentRef.current = content;
    const resultLayer = new GraphicsLayer();
    let map: Map | WebMap;
    if (hasApiKey()) {
      // The item's basemap; its operational layers are dropped because the content is drawn here, and the content is
      // attached even if the item only partly loads.
      const webMap = new WebMap({ portalItem: { id: getConfig().mapConfig['web-map-id'] } });
      const attach = () => {
        webMap.layers.removeAll();
        webMap.layers.addMany([...content.layers, resultLayer]);
      };
      webMap.when(attach, (error: unknown) => {
        // A map replaced while still loading (React StrictMode in dev) aborts its load; nothing to attach to.
        if ((error as { name?: string } | undefined)?.name === 'AbortError') return;
        console.error('Failed to fully load the web map', error);
        attach();
      });
      map = webMap;
    } else {
      map = new Map({ basemap: osmBasemap(), layers: [...content.layers, resultLayer] });
    }
    el.map = map;
    installPopupTheme(el);
    const unbind = content.bind();

    const search = searchRef.current;
    const onSelect = (e: CustomEvent<{ result?: { name: string; feature?: { geometry?: unknown } } }>) => {
      const result = e.detail?.result;
      const geometry = result?.feature?.geometry;
      if (!result || !(geometry instanceof Point)) return;
      installPopupTheme(el);
      showAddressResult(el.view, resultLayer, nights, geometry, result.name);
    };
    const onClear = () => clearAddressResult(el.view, resultLayer);
    if (search) {
      search.sources.removeAll();
      search.sources.add(createSearchSource());
      search.addEventListener('arcgisSelectResult', onSelect as EventListener);
      search.addEventListener('arcgisSearchClear', onClear);
    }

    let popupWatch: __esri.WatchHandle | undefined;
    let stopAttribution: (() => void) | undefined;
    const onReady = () => {
      installPopupTheme(el);
      popupWatch?.remove();
      popupWatch = watchPopupOpen(el.view);
      stopAttribution?.();
      stopAttribution = watchAttribution(el.view);
      el.view.padding = overlayPadding(el.clientHeight);
      readiness.setViewReady();
      void reportSettled(
        el.view,
        el.view.goTo(fitExtent(frame.current.route, frame.current.showAll), { animate: false }),
        el
      );
    };
    el.addEventListener('arcgisViewReadyChange', onReady);
    if (el.view?.ready) onReady();
    const stopReveal = revealWhenReady(el);

    return () => {
      popupWatch?.remove();
      stopAttribution?.();
      state.setAddressPopupOpen(false);
      stopReveal();
      unbind();
      el.removeEventListener('arcgisViewReadyChange', onReady);
      search?.removeEventListener('arcgisSelectResult', onSelect as EventListener);
      search?.removeEventListener('arcgisSearchClear', onClear);
      // Destroying a map under a live view breaks its render loop. When the element is removed the view disposes
      // of its map itself, so only destroy the map once this same view has moved on to a new one.
      setTimeout(() => {
        if (el.map !== map) map.destroy();
      }, 1000);
    };
  }, [nights]);

  // Tapping a street in the list zooms to it.
  useEffect(
    () =>
      reaction(
        () => state.focusRun,
        (focus) => {
          const route = nights.find((n) => n.id === focus?.nightId)?.route;
          const view = ref.current?.view;
          if (!focus || !route || !view?.ready) return;
          state.setFollowSanta(false);
          view.goTo({ target: runExtent(route, focus.startM, focus.endM) }, { duration: 600 }).catch(() => {
            /* interrupted by user navigation; nothing to do */
          });
        }
      ),
    [nights]
  );

  // Switching night or mode only toggles visibility, re-points the tracker styling and re-frames the existing map.
  useEffect(() => {
    contentRef.current?.setLive(live);
    contentRef.current?.showNight(visibleNight);
    contentRef.current?.setActiveNight(nightId);
    const view = ref.current?.view;
    if (!view?.ready) return;
    view.goTo({ target: fitExtent(route, showAll), rotation: 0 }, { duration: 600 }).catch(() => {
      /* interrupted by user navigation; nothing to do */
    });
  }, [live, visibleNight, nightId, showAll, route, homeRequest]);

  return (
    <arcgis-map ref={ref} hideAttribution>
      <arcgis-search
        ref={searchRef}
        slot='top-left'
        includeDefaultSourcesDisabled
        popupDisabled
        resultGraphicDisabled
      ></arcgis-search>
      {viewToggle}
      <arcgis-zoom slot='bottom-left'></arcgis-zoom>
    </arcgis-map>
  );
};
