import { cloneElement, isValidElement, useEffect, type ReactNode, useRef, useState } from 'react';
import { trackEvent } from '../../analytics';
import Map from '@arcgis/core/Map';
import Basemap from '@arcgis/core/Basemap';
import Ground from '@arcgis/core/Ground';
import LocalBasemapsSource from '@arcgis/core/widgets/BasemapGallery/support/LocalBasemapsSource';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Point from '@arcgis/core/geometry/Point';
import { buildNightsLayers, fitExtent, runExtent, hasApiKey, osmBasemap, overlayPadding } from '../TrackerMap/layers';
import { clearAddressResult, createSearchSource, showAddressResult, watchPopupOpen } from '../TrackerMap/addressResult';
import { watchAttribution } from '../TrackerMap/attribution';
import { reaction } from 'mobx';
import state from '../../stores/state';
import { installPopupTheme } from '../TrackerMap/popupTheme';
import { reportSceneSettled, revealWhenReady } from '../TrackerMap/reveal';
import { createGoogleMesh } from './googleMesh';
import { startFollow } from './follow';
import { santaModelRequested, startSantaNode } from './santaNode';
import { startBadgeClick } from './santaBadge';
import { perfRequested, startPerfReadout } from './perfReadout';
import { availableBasemaps, BASEMAP_LABEL, BASEMAP_THUMBNAIL, resolveBasemap, type SceneBasemap } from './basemaps';
import type IntegratedMesh3DTilesLayer from '@arcgis/core/layers/IntegratedMesh3DTilesLayer';
import { applySceneLighting, applySceneWeather, setSceneEvening, setSceneFlat } from './environment';
import effects from '../../stores/effects';
import readiness from '../../stores/readiness';
import type { TrackerMapProps } from '../TrackerMap';
import { MapTools } from '../MapTools';

import '@arcgis/map-components/components/arcgis-scene';
import '@arcgis/map-components/components/arcgis-compass';
import '@arcgis/map-components/components/arcgis-navigation-toggle';
import '@arcgis/map-components/components/arcgis-search';
import '@arcgis/map-components/components/arcgis-zoom';

const TILT_DEGREES = 50;

/** Galleries already given the scene's basemaps; a gallery remounted by a phone/desktop switch is not one of them. */
const wiredGalleries = new WeakSet<HTMLArcgisBasemapGalleryElement>();

interface SceneParts {
  scene: Map;
  basemaps: Partial<Record<SceneBasemap, Basemap>>;
  mesh: IntegratedMesh3DTilesLayer | null;
}

/** One Basemap per 3D choice, shared by the scene and the gallery so picking one in the gallery is the same object. */
const createBasemaps = () => {
  const basemaps: Partial<Record<SceneBasemap, Basemap>> = {};
  for (const choice of availableBasemaps()) {
    // The opaque Google mesh covers the ground, so it gets no tile layers underneath (they only cost requests and draws).
    const base =
      choice === 'streets'
        ? Basemap.fromId('osm-3d')
        : choice === 'photorealistic'
          ? new Basemap({ baseLayers: [] })
          : osmBasemap();
    base.id = choice;
    base.title = BASEMAP_LABEL[choice];
    base.thumbnailUrl = BASEMAP_THUMBNAIL[choice];
    // Loading an Esri basemap replaces its title with the portal's, so set ours again afterwards.
    base.load().then(
      () => {
        base.title = BASEMAP_LABEL[choice];
      },
      (): void => undefined
    );
    basemaps[choice] = base;
  }
  return basemaps;
};

/** Swaps what the scene draws under the routes in place, so nothing else (routes, sleigh, camera) is rebuilt. */
const applyBasemap = ({ scene, mesh, basemaps }: SceneParts, basemap: SceneBasemap | undefined) => {
  const choice = basemap ?? resolveBasemap(null, availableBasemaps());
  // A hidden mesh stops loading and drawing, which is what makes the lighter options cheaper.
  if (mesh) mesh.visible = choice === 'photorealistic';
  scene.basemap = basemaps[choice] ?? osmBasemap();
  if (hasApiKey()) scene.ground = choice === 'flat' ? new Ground({ layers: [] }) : 'world-elevation';
  return choice;
};

/** 3D scene of the same content as TrackerMap, with the sleigh as a 3D object. Loaded on demand. */
const TrackerScene = ({
  nights,
  nightId,
  route,
  live = false,
  showAll,
  visibleNight,
  viewToggle,
  homeRequest,
  basemap
}: TrackerMapProps & { basemap?: SceneBasemap }) => {
  const ref = useRef<HTMLArcgisSceneElement>(null);
  const searchRef = useRef<HTMLArcgisSearchElement>(null);
  const galleryRef = useRef<HTMLArcgisBasemapGalleryElement>(null);
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 600px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const onChange = () => setPhone(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  // On phones the Map tools chip joins the chip row (night switcher, 2D | 3D) so it stays above the bottom sheet; on
  // wider screens it heads the control stack at the bottom-left.
  const toolsProps = { galleryRef: availableBasemaps().length > 1 ? galleryRef : undefined, showMove: phone };
  const chips = isValidElement<{ children?: ReactNode }>(viewToggle)
    ? cloneElement(viewToggle, undefined, viewToggle.props.children, phone ? <MapTools {...toolsProps} /> : null)
    : viewToggle;
  const contentRef = useRef<ReturnType<typeof buildNightsLayers> | null>(null);
  const sceneRef = useRef<SceneParts | null>(null);
  // Latest framing inputs, read by the view-ready handler without rebuilding the scene when they change.
  const frame = useRef({ route, showAll, visibleNight, nightId, live, basemap });
  useEffect(() => {
    frame.current = { route, showAll, visibleNight, nightId, live, basemap };
  }, [route, showAll, visibleNight, nightId, live, basemap]);

  // Crossing the phone breakpoint moves Map tools, which mounts a fresh gallery.
  useEffect(() => {
    const gallery = galleryRef.current;
    const parts = sceneRef.current;
    if (!gallery || !parts || wiredGalleries.has(gallery)) return;
    gallery.source = new LocalBasemapsSource({ basemaps: Object.values(parts.basemaps) as Basemap[] });
    const onGallery = () => {
      const id = (gallery.activeBasemap as Basemap | undefined)?.id as SceneBasemap | undefined;
      if (id && id in parts.basemaps && id !== state.sceneBasemap) {
        trackEvent(`basemap-${id}`);
        state.setSceneBasemap(id);
      }
    };
    gallery.addEventListener('arcgisPropertyChange', onGallery);
    wiredGalleries.add(gallery);
    return () => gallery.removeEventListener('arcgisPropertyChange', onGallery);
  }, [phone]);

  useEffect(() => {
    if (!sceneRef.current) return;
    const choice = applyBasemap(sceneRef.current, basemap);
    setSceneFlat(ref.current?.view, choice !== 'streets');
  }, [basemap]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const content = buildNightsLayers(nights, '3d');
    content.showNight(frame.current.visibleNight);
    content.setActiveNight(frame.current.nightId);
    content.setLive(frame.current.live);
    contentRef.current = content;
    const resultLayer = new GraphicsLayer({ elevationInfo: { mode: 'relative-to-scene' } });
    let scene: Map;
    let mesh: IntegratedMesh3DTilesLayer | null = null;
    if (hasApiKey()) {
      // A standard ArcGIS basemap over world terrain. The scene item itself is not loaded because its Google mesh
      // layer fails to initialize and takes the whole item down with it. The mesh already has buildings, so while it
      // shows, the OSM 3D basemap (whose extruded buildings would poke through) is replaced by flat OSM tiles.
      mesh = createGoogleMesh();
      scene = new Map({
        basemap: osmBasemap(),
        ground: 'world-elevation',
        layers: [...(mesh ? [mesh] : []), ...content.layers, resultLayer]
      });
    } else {
      // Flat ground and OSM tiles keep the scene free of ArcGIS credentials and metered elevation or 3D services.
      scene = new Map({
        basemap: osmBasemap(),
        ground: new Ground({ layers: [] }),
        layers: [...content.layers, resultLayer]
      });
    }
    el.map = scene;
    const basemaps = createBasemaps();
    sceneRef.current = { scene, mesh, basemaps };
    // Without the mesh there is nothing covering the empty photorealistic basemap, so fall back to OSM tiles.
    void mesh?.load().catch(() => {
      if (scene.basemap === basemaps.photorealistic) scene.basemap = osmBasemap();
    });
    const gallery = galleryRef.current;
    const onGallery = () => {
      const id = (gallery?.activeBasemap as Basemap | undefined)?.id as SceneBasemap | undefined;
      if (id && id in basemaps && id !== state.sceneBasemap) {
        trackEvent(`basemap-${id}`);
        state.setSceneBasemap(id);
      }
    };
    if (gallery) {
      gallery.source = new LocalBasemapsSource({ basemaps: Object.values(basemaps) });
      gallery.addEventListener('arcgisPropertyChange', onGallery);
      wiredGalleries.add(gallery);
    }
    setSceneFlat(undefined, applyBasemap(sceneRef.current, frame.current.basemap) !== 'streets');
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
    // The chase rewrites the camera every frame, which cancels the search's fly-to and its select-result event.
    const onSearchStart = () => state.setFollowSanta(false);
    if (search) {
      search.sources.removeAll();
      search.sources.add(createSearchSource());
      search.addEventListener('arcgisSearchStart', onSearchStart);
      search.addEventListener('arcgisSelectResult', onSelect as EventListener);
      search.addEventListener('arcgisSearchClear', onClear);
    }

    let popupWatch: __esri.WatchHandle | undefined;
    let stopAttribution: (() => void) | undefined;
    let stopFollow: (() => void) | undefined;
    let stopPerf: (() => void) | undefined;
    let stopSanta: (() => void) | undefined;
    let stopBadge: (() => void) | undefined;
    const onReady = () => {
      installPopupTheme(el);
      popupWatch?.remove();
      popupWatch = watchPopupOpen(el.view);
      stopAttribution?.();
      stopAttribution = watchAttribution(el.view);
      stopFollow?.();
      stopFollow = startFollow(el.view, () => frame.current.route);
      stopPerf?.();
      if (perfRequested()) stopPerf = startPerfReadout(el.view);
      stopSanta?.();
      if (santaModelRequested()) stopSanta = startSantaNode(el.view, () => frame.current.route);
      stopBadge?.();
      stopBadge = startBadgeClick(el.view);
      el.view.padding = overlayPadding(el.clientHeight);
      applySceneLighting(el.view, frame.current.visibleNight);
      applySceneWeather(el.view, effects.effect);
      el.view
        .goTo({ target: fitExtent(frame.current.route, frame.current.showAll), tilt: TILT_DEGREES }, { animate: false })
        .catch((): void => undefined);
      readiness.setViewReady();
      void reportSceneSettled(el);
    };
    el.addEventListener('arcgisViewReadyChange', onReady);
    if (el.view?.ready) onReady();
    const stopWeather = reaction(
      () => effects.effect,
      (effect) => {
        if (el.view?.ready) applySceneWeather(el.view, effect);
      }
    );
    const stopReveal = revealWhenReady(el);

    return () => {
      stopWeather();
      stopAttribution?.();
      stopFollow?.();
      stopPerf?.();
      stopSanta?.();
      stopBadge?.();
      popupWatch?.remove();
      state.setAddressPopupOpen(false);
      stopReveal();
      unbind();
      gallery?.removeEventListener('arcgisPropertyChange', onGallery);
      el.removeEventListener('arcgisViewReadyChange', onReady);
      search?.removeEventListener('arcgisSearchStart', onSearchStart);
      search?.removeEventListener('arcgisSelectResult', onSelect as EventListener);
      search?.removeEventListener('arcgisSearchClear', onClear);
      // Destroying a map under a live SceneView breaks its render loop. When the element is being removed the
      // view disposes of its map itself, so only destroy the map when this same view has moved on to a new one.
      setTimeout(() => {
        if (el.map !== scene) scene.destroy();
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
          view
            .goTo({ target: runExtent(route, focus.startM, focus.endM), tilt: TILT_DEGREES }, { duration: 600 })
            .catch(() => {
              /* interrupted by user navigation; nothing to do */
            });
        }
      ),
    [nights]
  );

  // Switching night or mode only toggles visibility, re-points the tracker styling and re-frames the existing scene.
  useEffect(() => {
    contentRef.current?.setLive(live);
    contentRef.current?.showNight(visibleNight);
    contentRef.current?.setActiveNight(nightId);
    const view = ref.current?.view;
    if (!view?.ready) return;
    setSceneEvening(view, visibleNight);
    // While following, the camera belongs to the chase; re-framing the route here would yank it away.
    if (state.followSanta) return;
    view.goTo({ target: fitExtent(route, showAll), tilt: TILT_DEGREES, heading: 0 }, { duration: 600 }).catch(() => {
      /* interrupted by user navigation; nothing to do */
    });
  }, [live, visibleNight, nightId, showAll, route, homeRequest]);

  return (
    <arcgis-scene ref={ref} hideAttribution>
      <arcgis-search
        ref={searchRef}
        slot='top-left'
        includeDefaultSourcesDisabled
        popupDisabled
        resultGraphicDisabled
      ></arcgis-search>
      {chips}
      {!phone && (
        <div slot='bottom-left' style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 90 }}>
          <MapTools {...toolsProps} compact></MapTools>
          <arcgis-compass></arcgis-compass>
          <arcgis-navigation-toggle></arcgis-navigation-toggle>
          <arcgis-zoom></arcgis-zoom>
        </div>
      )}
    </arcgis-scene>
  );
};

export default TrackerScene;
