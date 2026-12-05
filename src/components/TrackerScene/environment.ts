import CloudyWeather from '@arcgis/core/views/3d/environment/CloudyWeather';
import SnowyWeather from '@arcgis/core/views/3d/environment/SnowyWeather';
import SunLighting from '@arcgis/core/views/3d/environment/SunLighting';
import SunnyWeather from '@arcgis/core/views/3d/environment/SunnyWeather';
import type { WeatherEffect } from '../../weather/fircrestWeather';

// The evening Santa visits Fircrest (Pacific standard time), so shadows and sky match the parade.
const EVENING = new Date('2026-12-16T18:30:00-08:00');
const PACIFIC_OFFSET_HOURS = -8;

const createWeather = (effect: WeatherEffect) => {
  if (effect === 'snowy') return new SnowyWeather({ cloudCover: 0.7, precipitation: 0.5, snowCover: 'enabled' });
  if (effect === 'cloudy') return new CloudyWeather({ cloudCover: 0.7 });
  return new SunnyWeather({ cloudCover: 0.2 });
};

/** Night lighting, atmosphere and stars for the parade evening. The daylight control can change the time. */
export const applySceneLighting = (view: __esri.SceneView) => {
  const env = view.environment;
  env.lighting = new SunLighting({
    date: EVENING,
    displayUTCOffset: PACIFIC_OFFSET_HOURS,
    directShadowsEnabled: true,
    cameraTrackingEnabled: false
  });
  env.atmosphereEnabled = true;
  env.starsEnabled = true;
};

export const applySceneWeather = (view: __esri.SceneView, effect: WeatherEffect) => {
  view.environment.weather = createWeather(effect);
};
