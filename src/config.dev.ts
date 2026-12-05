import type { AppConfig } from './types/AppConfig';

export const appConfig: AppConfig = {
  mapConfig: {
    'web-map-id': 'a9e13a58a0054c558c0bc3df57c94ff0',
    'web-scene-id': '53cc59f4b3ee431c934ba683f1cfd906',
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
  applicationId: 'EEI4rUrAItboprUh',
  trackServiceUrl:
    'https://utility.arcgis.com/usrsvcs/servers/727a09addf584068a80943e0177787c7/rest/services/55a9878b388c44bb8b5386ef789a82ee_Track_View/FeatureServer'
};
