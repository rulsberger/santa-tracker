import { useEffect, useRef } from 'react';
import Map from '@arcgis/core/Map';
import WebScene from '@arcgis/core/WebScene';
import Ground from '@arcgis/core/Ground';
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
import type { TrackerMapProps } from '../TrackerMap';

import '@arcgis/map-components/components/arcgis-scene';
import '@arcgis/map-components/components/arcgis-zoom';

const TILT_DEGREES = 50;

/** 3D scene of the same content as TrackerMap, with the sleigh as a 3D object. Loaded on demand. */
const TrackerScene = ({ route, stops, annotation, others = [], showAll, schedule, viewToggle }: TrackerMapProps) => {
  const ref = useRef<HTMLArcgisSceneElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const content = schedule
      ? buildScheduleContent(schedule, '3d')
      : buildContent({ route, stops, annotation, others, mode: '3d' });
    let scene: Map | WebScene;
    if (hasApiKey()) {
      // The item's basemap and terrain; its operational layers are dropped because the content is drawn here.
      const webScene = new WebScene({ portalItem: { id: getConfig().mapConfig['web-scene-id'] } });
      // The item's own layers are dropped, and the content is attached even if the item only partly loads
      // (for example when its Google mesh layer is rejected).
      const attach = () => {
        webScene.layers.removeAll();
        webScene.layers.add(content.layer);
      };
      webScene.when(attach, (error: unknown) => {
        console.error('Failed to fully load the web scene', error);
        attach();
      });
      scene = webScene;
    } else {
      // Flat ground and OSM tiles keep the scene free of ArcGIS credentials and metered elevation or 3D services.
      scene = new Map({ basemap: osmBasemap(), ground: new Ground({ layers: [] }), layers: [content.layer] });
    }
    el.map = scene;
    const unbind = content.bind();

    const onClick = (e: CustomEvent<{ x: number; y: number }>) => {
      const id = pickStop(el.view, content.stopGraphics, e.detail.x, e.detail.y);
      if (id) tracker.selectStop(id);
    };
    el.addEventListener('arcgisViewClick', onClick as EventListener);

    const onReady = () => {
      el.view.padding = sheetPadding(el.clientHeight);
      el.view.environment.lighting.directShadowsEnabled = false;
      el.view.goTo({ target: fitExtent(route, showAll), tilt: TILT_DEGREES }, { animate: false }).catch(() => {
        /* interrupted by user navigation; nothing to do */
      });
    };
    el.addEventListener('arcgisViewReadyChange', onReady);
    if (el.view?.ready) onReady();

    return () => {
      unbind();
      el.removeEventListener('arcgisViewClick', onClick as EventListener);
      el.removeEventListener('arcgisViewReadyChange', onReady);
      // Destroying a map under a live SceneView breaks its render loop. When the element is being removed the
      // view disposes of its map itself, so only destroy the map when this same view has moved on to a new one.
      setTimeout(() => {
        if (el.map !== scene) scene.destroy();
      }, 1000);
    };
  }, [route, stops, annotation, others, showAll, schedule]);

  return (
    <arcgis-scene ref={ref}>
      {viewToggle}
      <arcgis-zoom slot='top-left'></arcgis-zoom>
    </arcgis-scene>
  );
};

export default TrackerScene;
