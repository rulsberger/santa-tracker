import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';

const MOCK_CONFIG = vi.hoisted(() => ({
  applicationTitle: 'Application Title',
  applicationDescription: 'Application Description',
  portalUrl: 'https://apl.maps.arcgis.com/',
  applicationId: 'test-placeholder',
  mapConfig: {
    'web-map-id': 'ca786257874746d0b2ecfe1b1839d354',
    'basemap': 'Streets',
    'center': { lon: -118.2437, lat: 34.0522 },
    'popupDisabled': false,
    'rotation': 0,
    'scale': 0,
    'zoom': 10
  }
}));

vi.mock('@arcgis/map-components/components/arcgis-scene', () => ({}));
vi.mock('@arcgis/map-components/components/arcgis-zoom', () => ({}));
vi.mock('@arcgis/map-components/components/arcgis-navigation-toggle', () => ({}));
vi.mock('@arcgis/map-components/components/arcgis-compass', () => ({}));
vi.mock('@esri/calcite-components/main.css', () => ({}));
vi.mock('../../../src/stores/state', () => ({ default: { setViewLoaded: vi.fn() } }));
vi.mock('../../../src/utils/URLHashParams', () => ({
  setMapCenterToHashParams: vi.fn(),
  getMapCenterFromHashParams: vi.fn().mockReturnValue(null)
}));
vi.mock('../../../src/config', () => ({
  AppConfigPromise: Promise.resolve(MOCK_CONFIG),
  getConfig: () => MOCK_CONFIG
}));

import { SceneView } from '../../../src/components/SceneView';
import state from '../../../src/stores/state';
import { setMapCenterToHashParams, getMapCenterFromHashParams } from '../../../src/utils/URLHashParams';

describe('SceneView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getMapCenterFromHashParams as any).mockReturnValue(null);
  });

  it('renders arcgis-scene with correct item-id', () => {
    const { container } = render(<SceneView />);
    const scene = container.querySelector('arcgis-scene')!;
    expect(scene).toBeTruthy();
    expect(scene.getAttribute('item-id')).toBe(MOCK_CONFIG.mapConfig['web-map-id']);
  });

  it('renders arcgis-zoom widget', () => {
    const { container } = render(<SceneView />);
    expect(container.querySelector('arcgis-zoom')).toBeTruthy();
  });

  it('calls state.setViewLoaded when view ready fires', () => {
    const { container } = render(<SceneView />);
    const scene = container.querySelector('arcgis-scene') as any;
    const mockView = { watch: vi.fn(), goTo: vi.fn(), center: { longitude: -118, latitude: 34 }, zoom: 10 };
    scene.view = mockView;
    scene.dispatchEvent(new CustomEvent('arcgisViewReadyChange', { bubbles: true }));
    expect(state.setViewLoaded).toHaveBeenCalled();
  });

  it('calls goTo when hash center is present', () => {
    (getMapCenterFromHashParams as any).mockReturnValueOnce({ center: { lon: -75.5, lat: 40.6 }, zoom: 12 });
    const { container } = render(<SceneView />);
    const scene = container.querySelector('arcgis-scene') as any;
    const mockView = { watch: vi.fn(), goTo: vi.fn(), center: { longitude: 0, latitude: 0 }, zoom: 0 };
    scene.view = mockView;
    scene.dispatchEvent(new CustomEvent('arcgisViewReadyChange', { bubbles: true }));
    expect(mockView.goTo).toHaveBeenCalledWith({ zoom: 12, center: [-75.5, 40.6] });
  });

  it('writes hash params when view becomes stationary', () => {
    const { container } = render(<SceneView />);
    const scene = container.querySelector('arcgis-scene') as any;
    let stationaryCallback: (val: boolean) => void;
    const mockView = {
      watch: vi.fn((event: string, cb: any) => {
        if (event === 'stationary') stationaryCallback = cb;
      }),
      goTo: vi.fn(),
      center: { longitude: -118.243, latitude: 34.052 },
      zoom: 10
    };
    scene.view = mockView;
    scene.dispatchEvent(new CustomEvent('arcgisViewReadyChange', { bubbles: true }));
    stationaryCallback!(true);
    expect(setMapCenterToHashParams).toHaveBeenCalled();
  });

  it('does not write hash when view is not stationary', () => {
    const { container } = render(<SceneView />);
    const scene = container.querySelector('arcgis-scene') as any;
    let stationaryCallback: (val: boolean) => void;
    const mockView = {
      watch: vi.fn((event: string, cb: any) => {
        if (event === 'stationary') stationaryCallback = cb;
      }),
      goTo: vi.fn(),
      center: { longitude: -118, latitude: 34 },
      zoom: 10
    };
    scene.view = mockView;
    scene.dispatchEvent(new CustomEvent('arcgisViewReadyChange', { bubbles: true }));
    stationaryCallback!(false);
    expect(setMapCenterToHashParams).not.toHaveBeenCalled();
  });
});
