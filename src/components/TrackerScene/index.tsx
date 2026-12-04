import { useEffect, useRef } from 'react';
import Map from '@arcgis/core/Map';
import WebScene from '@arcgis/core/WebScene';
import Ground from '@arcgis/core/Ground';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Point from '@arcgis/core/geometry/Point';
import tracker from '../../stores/tracker';
import { getConfig } from '../../config';
import {
  buildContent,
  buildScheduleContent,
  fitExtent,
  hasApiKey,
  osmBasemap,
  pickStop,
  sheetPadding
} from '../TrackerMap/layers';
import { clearAddressResult, createSearchSource, showAddressResult } from '../TrackerMap/addressResult';
import { revealWhenReady } from '../TrackerMap/reveal';
import { createGoogleMesh } from './googleMesh';
import type { TrackerMapProps } from '../TrackerMap';

import '@arcgis/map-components/components/arcgis-scene';
import '@arcgis/map-components/components/arcgis-search';
import '@arcgis/map-components/components/arcgis-zoom';

const TILT_DEGREES = 50;

/** 3D scene of the same content as TrackerMap, with the sleigh as a 3D object. Loaded on demand. */
const TrackerScene = ({
  route,
  stops,
  annotation,
  others = [],
  showAll,
  schedule,
  lookup,
  viewToggle
}: TrackerMapProps) => {
  const ref = useRef<HTMLArcgisSceneElement>(null);
  const searchRef = useRef<HTMLArcgisSearchElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const content = schedule
      ? buildScheduleContent(schedule, '3d')
      : buildContent({ route, stops, annotation, others, mode: '3d' });
    const resultLayer = new GraphicsLayer({ elevationInfo: { mode: 'relative-to-ground' } });
    let scene: Map | WebScene;
    if (hasApiKey()) {
      // The item's basemap and terrain; its operational layers are dropped because the content is drawn here.
      const webScene = new WebScene({ portalItem: { id: getConfig().mapConfig['web-scene-id'] } });
      // The item's own layers are dropped, and the content is attached even if the item only partly loads
      // (for example when its Google mesh layer is rejected).
      const attach = () => {
        const mesh = createGoogleMesh();
        webScene.layers.removeAll();
        webScene.layers.addMany([...(mesh ? [mesh] : []), content.layer, resultLayer]);
      };
      webScene.when(attach, (error: unknown) => {
        console.error('Failed to fully load the web scene', error);
        attach();
      });
      scene = webScene;
    } else {
      // Flat ground and OSM tiles keep the scene free of ArcGIS credentials and metered elevation or 3D services.
      scene = new Map({
        basemap: osmBasemap(),
        ground: new Ground({ layers: [] }),
        layers: [content.layer, resultLayer]
      });
    }
    el.map = scene;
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
      el.view.environment.lighting.directShadowsEnabled = false;
      el.view.goTo({ target: fitExtent(route, showAll), tilt: TILT_DEGREES }, { animate: false }).catch(() => {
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
      // Destroying a map under a live SceneView breaks its render loop. When the element is being removed the
      // view disposes of its map itself, so only destroy the map when this same view has moved on to a new one.
      setTimeout(() => {
        if (el.map !== scene) scene.destroy();
      }, 1000);
    };
  }, [route, stops, annotation, others, showAll, schedule, lookup]);

  return (
    <arcgis-scene ref={ref}>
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
    </arcgis-scene>
  );
};

export default TrackerScene;
