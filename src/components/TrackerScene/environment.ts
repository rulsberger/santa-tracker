import CloudyWeather from '@arcgis/core/views/3d/environment/CloudyWeather';
import SnowyWeather from '@arcgis/core/views/3d/environment/SnowyWeather';
import SunLighting from '@arcgis/core/views/3d/environment/SunLighting';
import SunnyWeather from '@arcgis/core/views/3d/environment/SunnyWeather';
import type { WeatherEffect } from '../../weather/fircrestWeather';
import { santaModelRequested } from '../TrackerMap/layers';

// The day Santa visits each neighborhood (Pacific standard time). The scene is lit at midday: it reads better than night.
const EVENINGS: Record<string, Date> = {
  north: new Date('2026-12-16T12:30:00-08:00'),
  south: new Date('2026-12-17T12:30:00-08:00')
};
const DEFAULT_EVENING = EVENINGS.north;
const PACIFIC_OFFSET_HOURS = -8;

const eveningFor = (nightId?: string) => (nightId && EVENINGS[nightId]) || DEFAULT_EVENING;

let flatScene = false;

// The 3D Santa is drawn by a render node that only appears in the scene when the shadow pass is on.
const shadowsOn = () => !flatScene || santaModelRequested();

const createWeather = (effect: WeatherEffect) => {
  // Falling snow only: snow cover (white-washed surfaces) costs frame time on every basemap and does not draw on draped or tiled layers.
  if (effect === 'snowy') return new SnowyWeather({ cloudCover: 0.7, precipitation: 0.5, snowCover: 'disabled' });
  if (effect === 'cloudy') return new CloudyWeather({ cloudCover: 0.7 });
  return new SunnyWeather({ cloudCover: 0.2 });
};

/** Night lighting, atmosphere and stars for the parade evening. The daylight control can change the time. */
export const applySceneLighting = (view: __esri.SceneView, nightId?: string) => {
  const env = view.environment;
  env.lighting = new SunLighting({
    date: eveningFor(nightId),
    displayUTCOffset: PACIFIC_OFFSET_HOURS,
    // Shadows need real surfaces to land on; the flat and photorealistic basemaps do not take them well.
    directShadowsEnabled: shadowsOn(),
    cameraTrackingEnabled: false
  });
  env.atmosphereEnabled = true;
  env.starsEnabled = true;
};

/** Turns direct shadows off for the flat and photorealistic basemaps and back on otherwise. */
export const setSceneFlat = (view: __esri.SceneView | undefined, flat: boolean) => {
  if (flat === flatScene) return;
  flatScene = flat;
  if (!view?.ready) return;
  const lighting = view.environment.lighting;
  if (lighting && 'directShadowsEnabled' in lighting) lighting.directShadowsEnabled = shadowsOn();
};

/** Moves the lighting to the evening of the selected night (the first night when all are shown). */
export const setSceneEvening = (view: __esri.SceneView, nightId?: string) => {
  const lighting = view.environment.lighting;
  if (lighting && 'date' in lighting) lighting.date = eveningFor(nightId);
};

export const applySceneWeather = (view: __esri.SceneView, effect: WeatherEffect) => {
  view.environment.weather = createWeather(effect);
};
