export interface AppConfig {
  mapConfig: {
    'web-map-id': string;
    'web-scene-id': string;
    'basemap': string;
    'center': { lon: number; lat: number };
    'popupDisabled': boolean;
    'rotation': number;
    'scale': number;
    'zoom': number;
  };
  portalUrl: string;
  applicationTitle: string;
  applicationDescription: string;
  applicationId: string;
}
