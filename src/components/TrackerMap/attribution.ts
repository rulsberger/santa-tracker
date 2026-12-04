import { watch } from '@arcgis/core/core/reactiveUtils';
import state from '../../stores/state';

interface AttributionView {
  attributionItems?: readonly { text: string }[];
}

/**
 * Mirrors the view's data attribution into app state so the footer can show it (the map's own attribution bar
 * is hidden because the footer trees cover it). Returns a handle to stop watching.
 */
export const watchAttribution = (view: AttributionView) =>
  watch(
    () => view.attributionItems?.map((item) => item.text),
    (texts) => state.setMapAttribution([...new Set(texts ?? [])].join(' | ')),
    { initial: true }
  );
