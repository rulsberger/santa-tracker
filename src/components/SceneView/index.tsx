import { getConfig } from '../../config';
import state from '../../stores/state';
import { getMapCenterFromHashParams, setMapCenterToHashParams } from '../../utils/URLHashParams';

import '@arcgis/map-components/components/arcgis-scene';
import '@arcgis/map-components/components/arcgis-zoom';
import '@arcgis/map-components/components/arcgis-navigation-toggle';
import '@arcgis/map-components/components/arcgis-compass';
import '@esri/calcite-components/main.css';

export const SceneView = () => {
  const { mapConfig } = getConfig();
  return (
    <arcgis-scene
      item-id={mapConfig['web-map-id']}
      onarcgisViewReadyChange={(event) => {
        state.setViewLoaded();

        const view = event.target.view;

        const mapCenter = getMapCenterFromHashParams();
        if (mapCenter) {
          view.goTo({ zoom: mapCenter.zoom, center: [mapCenter.center.lon, mapCenter.center.lat] });
        }

        view.watch('stationary', (stationary: boolean) => {
          if (stationary) {
            const lon = +view.center.longitude.toFixed(3);
            const lat = +view.center.latitude.toFixed(3);
            const zoom = view.zoom;
            setMapCenterToHashParams({ lon, lat }, zoom);
          }
        });
      }}
    >
      <arcgis-zoom slot='top-left'></arcgis-zoom>
      <arcgis-navigation-toggle slot='top-left'></arcgis-navigation-toggle>
      <arcgis-compass slot='top-left'></arcgis-compass>
    </arcgis-scene>
  );
};
