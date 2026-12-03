import { describe, it, expect, vi } from 'vitest';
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

vi.mock('@esri/calcite-components/dist/components/calcite-navigation', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-navigation-logo', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-menu', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-action', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-navigation-user', () => ({}));
vi.mock('../../../src/components/DarkModeSwitch', () => ({
  DarkModeSwitch: () => <div data-testid='dark-mode-switch' />
}));
vi.mock('../../../src/components/Identity', () => ({ Identity: () => <div data-testid='identity' /> }));
vi.mock('../../../src/config', () => ({
  AppConfigPromise: Promise.resolve(MOCK_CONFIG),
  getConfig: () => MOCK_CONFIG
}));

import { Navigation } from '../../../src/components/Navigation';

describe('Navigation', () => {
  it('renders calcite-navigation', () => {
    const { container } = render(<Navigation />);
    expect(container.querySelector('calcite-navigation')).toBeTruthy();
  });

  it('renders calcite-navigation-logo with correct heading', () => {
    const { container } = render(<Navigation />);
    const logo = container.querySelector('calcite-navigation-logo')!;
    expect(logo.getAttribute('heading')).toBe(MOCK_CONFIG.applicationTitle);
  });

  it('renders calcite-navigation-logo with correct description', () => {
    const { container } = render(<Navigation />);
    const logo = container.querySelector('calcite-navigation-logo')!;
    expect(logo.getAttribute('description')).toBe(MOCK_CONFIG.applicationDescription);
  });

  it('renders DarkModeSwitch', () => {
    const { getByTestId } = render(<Navigation />);
    expect(getByTestId('dark-mode-switch')).toBeTruthy();
  });

  it('renders Identity', () => {
    const { getByTestId } = render(<Navigation />);
    expect(getByTestId('identity')).toBeTruthy();
  });
});
