import { watch } from '@arcgis/core/core/reactiveUtils';
import state from '../../stores/state';

/**
 * Mirrors the view's data attribution into the footer (the map's own attribution bar is hidden because the footer
 * trees cover it). Returns a function that stops watching.
 */
export const watchAttribution = (view: __esri.View): (() => void) => {
  const handle = watch(
    () =>
      view.attributionItems
        ?.map((item) => item.text)
        .filter(Boolean)
        .join(' | ') ?? '',
    (text) => state.setAttribution(text),
    { initial: true }
  );
  return () => handle.remove();
};
