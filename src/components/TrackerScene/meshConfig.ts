/** Whether the Google photorealistic mesh is switched on. Kept apart from googleMesh.ts so it needs no ArcGIS code. */
export const meshConfigured = () =>
  Boolean(import.meta.env.VITE_GOOGLE_TILES_API_KEY) && import.meta.env.VITE_GOOGLE_TILES_ENABLED === 'true';
