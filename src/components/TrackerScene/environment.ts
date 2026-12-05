import CloudyWeather from '@arcgis/core/views/3d/environment/CloudyWeather';
import SnowyWeather from '@arcgis/core/views/3d/environment/SnowyWeather';
import SunLighting from '@arcgis/core/views/3d/environment/SunLighting';
import SunnyWeather from '@arcgis/core/views/3d/environment/SunnyWeather';
import type { WeatherEffect } from '../../weather/fircrestWeather';

// The evening Santa visits each neighborhood (Pacific standard time), so shadows and sky match the parade.
const EVENINGS: Record<string, Date> = {
  north: new Date('2026-12-16T18:30:00-08:00'),
  south: new Date('2026-12-17T18:30:00-08:00')
};
const DEFAULT_EVENING = EVENINGS.north;
const PACIFIC_OFFSET_HOURS = -8;

const eveningFor = (nightId?: string) => (nightId && EVENINGS[nightId]) || DEFAULT_EVENING;

const createWeather = (effect: WeatherEffect) => {
  if (effect === 'snowy') return new SnowyWeather({ cloudCover: 0.7, precipitation: 0.5, snowCover: 'enabled' });
  if (effect === 'cloudy') return new CloudyWeather({ cloudCover: 0.7 });
  return new SunnyWeather({ cloudCover: 0.2 });
};

/** Night lighting, atmosphere and stars for the parade evening. The daylight control can change the time. */
export const applySceneLighting = (view: __esri.SceneView, nightId?: string) => {
  const env = view.environment;
  env.lighting = new SunLighting({
    date: eveningFor(nightId),
    displayUTCOffset: PACIFIC_OFFSET_HOURS,
    directShadowsEnabled: true,
    cameraTrackingEnabled: false
  });
  env.atmosphereEnabled = true;
  env.starsEnabled = true;
};

/** Moves the lighting to the evening of the selected night (the first night when all are shown). */
export const setSceneEvening = (view: __esri.SceneView, nightId?: string) => {
  const lighting = view.environment.lighting;
  if (lighting && 'date' in lighting) lighting.date = eveningFor(nightId);
};

export const applySceneWeather = (view: __esri.SceneView, effect: WeatherEffect) => {
  view.environment.weather = createWeather(effect);
};
