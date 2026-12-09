import { describe, it, expect, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import React from 'react';

vi.mock('@esri/calcite-components/dist/components/calcite-shell', () => ({}));
vi.mock('../../../src/weather/fircrestWeather', () => ({ fetchFircrestWeather: () => new Promise(() => {}) }));
vi.mock('../../../src/source/goLive', async (orig) => ({
  ...(await orig<object>()),
  LiveJsonSource: class {
    start() {}
    stop() {}
  }
}));
vi.mock('../../../src/components/ErrorAlert', () => ({ ErrorAlert: () => <div data-testid='error-alert' /> }));
vi.mock('../../../src/components/TrackerMap', () => ({ TrackerMap: () => <div data-testid='tracker-map' /> }));
vi.mock('../../../src/components/AppHeader', () => ({ AppHeader: () => <div data-testid='app-header' /> }));
vi.mock('../../../src/components/AppFooter', () => ({ AppFooter: () => <div data-testid='app-footer' /> }));

import App from '../../../src/components/App';
import readiness from '../../../src/stores/readiness';

describe('App', () => {
  it('shows the first-load gate until the app is revealed', () => {
    readiness.revealed = false;
    const { getByTestId, rerender } = render(<App />);
    expect(getByTestId('stage-gate').getAttribute('aria-hidden')).toBe('false');
    act(() => readiness.markRevealed());
    rerender(<App />);
    expect(getByTestId('stage-gate').getAttribute('aria-hidden')).toBe('true');
    readiness.revealed = false;
  });

  it('renders the shell with header, map, info sheet and footer', () => {
    const { container, getByTestId } = render(<App />);
    expect(container.querySelector('calcite-shell')).toBeTruthy();
    expect(getByTestId('app-header')).toBeTruthy();
    expect(getByTestId('tracker-map')).toBeTruthy();
    expect(getByTestId('info-sheet')).toBeTruthy();
    expect(getByTestId('app-footer')).toBeTruthy();
    expect(getByTestId('error-alert')).toBeTruthy();
  });
});
