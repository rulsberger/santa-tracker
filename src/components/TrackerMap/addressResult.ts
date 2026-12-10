import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Point from '@arcgis/core/geometry/Point';
import Polyline from '@arcgis/core/geometry/Polyline';
import { watch } from '@arcgis/core/core/reactiveUtils';
import LocatorSearchSource from '@arcgis/core/widgets/Search/LocatorSearchSource';
import { FIRCREST_BOUNDARY } from '../../data/fircrestBoundary';
import state from '../../stores/state';
import { etaContext } from '../../stores/estimates';
import { estimateAt } from '../../eta/arrival';
import { trackEvent } from '../../analytics';
import { classifyAddress, describeAddress, type AddressResult, type NightRoute } from '../../utils/addressLookup';
import { BERRY, EVERGREEN, GOLD } from './layers';

/** Anonymous find and suggest are free on this endpoint, so viewers never hit a credential prompt. */
const GEOCODER_URL = 'https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer';

export const createSearchSource = () =>
  new LocatorSearchSource({
    url: GEOCODER_URL,
    name: 'Fircrest addresses',
    placeholder: 'Find your address',
    countryCode: 'US',
    // The service metadata advertises "Single Line Input", but the endpoint only honors "SingleLine" (the other
    // returns a country-level "US" match).
    singleLineFieldName: 'SingleLine',
    // No suffix: it is applied to suggestions too and ruins partial input. The widget sends the view centre as the
    // location bias, which already ranks Fircrest first for unqualified street addresses.
    // No extent filter: the anonymous geocoder returns zero candidates when searchExtent is sent. Addresses outside
    // Fircrest are handled by classifyAddress instead.
    maxResults: 5,
    maxSuggestions: 5
  });

/** The text shown as the popup title: the street line of the geocoder's full address. */
export const streetOf = (name: string) => name.split(',')[0].trim();

const connectorSymbol = { type: 'simple-line' as const, color: BERRY, width: 2, style: 'dash' as const };

/** Marker and connector line for a result. */
export const resultGraphics = (point: Point, result: AddressResult): Graphic[] => {
  const graphics = [
    new Graphic({
      geometry: point,
      symbol: {
        type: 'simple-marker',
        style: 'circle',
        size: 14,
        color: GOLD,
        outline: { color: EVERGREEN, width: 2 }
      }
    })
  ];
  const nearest = result.matches[0]?.nearest;
  if (nearest && (result.kind === 'nearby' || result.kind === 'too-far')) {
    graphics.push(
      new Graphic({
        geometry: new Polyline({
          paths: [
            [
              [point.longitude!, point.latitude!],
              [nearest.lon, nearest.lat]
            ]
          ],
          spatialReference: { wkid: 4326 }
        }),
        symbol: connectorSymbol
      })
    );
  }
  return graphics;
};

const popupContent = (lines: string[]) => {
  const div = document.createElement('div');
  div.className = 'santa-popup';
  for (const line of lines) {
    const p = document.createElement('p');
    if (line.includes('will pass on')) p.className = 'santa-popup__date';
    p.textContent = line;
    div.appendChild(p);
  }
  return div;
};

interface PopupView {
  openPopup: (options: { title: string; content: HTMLElement; location: Point }) => unknown;
  closePopup: () => void;
}

/** Applies a geocoded result: classify, draw marker and connector, and open the popup. */
export const showAddressResult = (
  view: PopupView,
  layer: GraphicsLayer,
  routes: NightRoute[],
  point: Point,
  name: string
) => {
  const result = classifyAddress({ lon: point.longitude!, lat: point.latitude! }, routes, FIRCREST_BOUNDARY);
  const message = describeAddress(streetOf(name), result, (match) => estimateAt(match.m, etaContext(match.nightId)));
  trackEvent(`address-${result.kind}`);
  layer.removeAll();
  layer.addMany(resultGraphics(point, result));
  view.openPopup({ title: message.title, content: popupContent(message.lines), location: point });
  const best = result.matches[0];
  const visited = result.kind === 'on-route' || result.kind === 'nearby';
  state.setPinnedAddress(best && visited ? { nightId: best.nightId, m: best.m, label: message.title } : null);
  return result;
};

/** Mirrors the view's popup visibility into app state; returns a handle to stop watching. */
export const watchPopupOpen = (view: { popup?: { visible: boolean } | null }) =>
  watch(
    () => view.popup?.visible,
    (visible) => state.setAddressPopupOpen(Boolean(visible))
  );

export const clearAddressResult = (view: Pick<PopupView, 'closePopup'>, layer: GraphicsLayer) => {
  layer.removeAll();
  view.closePopup();
  state.setPinnedAddress(null);
};
