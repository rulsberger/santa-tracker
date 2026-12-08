import photorealistic from './thumbnails/photorealistic.jpg';
import streets from './thumbnails/streets.jpg';
import flat from './thumbnails/flat.jpg';
import { hasApiKey } from '../TrackerMap/layers';
import { meshConfigured } from './meshConfig';

export type SceneBasemap = 'photorealistic' | 'streets' | 'flat';

export const BASEMAP_LABEL: Record<SceneBasemap, string> = {
  photorealistic: 'Photorealistic',
  streets: 'Streets 3D',
  flat: 'Flat'
};

/** The 3D basemaps this deployment can show, best first. Flat OSM is only the fallback when there is no API key. */
export const availableBasemaps = (): SceneBasemap[] => [
  ...(meshConfigured() && hasApiKey() ? (['photorealistic'] as const) : []),
  ...(hasApiKey() ? (['streets'] as const) : []),
  ...(hasApiKey() ? [] : (['flat'] as const))
];

/** The viewer's choice if it is still available, otherwise the best available option. */
export const resolveBasemap = (choice: SceneBasemap | null, available: SceneBasemap[]): SceneBasemap =>
  choice && available.includes(choice) ? choice : available[0];

/** Screenshots of the live 3D view, shown as the gallery thumbnails. */
export const BASEMAP_THUMBNAIL: Record<SceneBasemap, string> = {
  photorealistic: photorealistic,
  streets: streets,
  flat: flat
};
