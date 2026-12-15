/// <reference types="@arcgis/map-components/types/react" />
/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Feature layer endpoint with the device's newest position; unset means the clock estimate. */
  readonly VITE_TRACK_LAYER_URL?: string;
  readonly VITE_TRACK_FIELD_TIME?: string;
  readonly VITE_TRACK_FIELD_SPEED?: string;
  readonly VITE_TRACK_FIELD_ACCURACY?: string;
  readonly VITE_TRACK_POLL_MS?: string;
  readonly VITE_TRACK_STALE_S?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
