import IntegratedMesh3DTilesLayer from '@arcgis/core/layers/IntegratedMesh3DTilesLayer';

const GOOGLE_TILES_URL = 'https://tile.googleapis.com/v1/3dtiles/root.json';

/**
 * The scene item's own Google photorealistic mesh layer stores no key, so it fails to initialize ("sign-in-failed")
 * and is dropped from the scene. When VITE_GOOGLE_TILES_API_KEY is set, an equivalent layer that sends the key is
 * created here instead; without a key the scene falls back to its plain ground.
 */
export const createGoogleMesh = (): IntegratedMesh3DTilesLayer | null => {
  const key = import.meta.env.VITE_GOOGLE_TILES_API_KEY;
  if (!key) return null;
  return new IntegratedMesh3DTilesLayer({ url: GOOGLE_TILES_URL, title: 'Google Mesh', customParameters: { key } });
};
