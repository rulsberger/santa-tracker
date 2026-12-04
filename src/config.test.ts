import type { AppConfig } from './types/AppConfig';

// Safe values for Vitest (MODE=test) and Playwright (--mode test).
// applicationId is a placeholder — VITE_SKIP_AUTH=true bypasses OAuth in all test runs.
export const appConfig: AppConfig = {
  mapConfig: {
    'web-map-id': 'ca786257874746d0b2ecfe1b1839d354',
    'web-scene-id': 'test-placeholder',
    'basemap': 'Streets',
    'center': { lon: -118.2437, lat: 34.0522 },
    'popupDisabled': false,
    'rotation': 0,
    'scale': 0,
    'zoom': 10
  },
  portalUrl: 'https://apl.maps.arcgis.com/',
  applicationTitle: 'Application Title',
  applicationDescription: 'Application Description',
  applicationId: 'test-placeholder'
};
