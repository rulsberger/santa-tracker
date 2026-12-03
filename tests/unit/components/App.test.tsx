import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';

vi.mock('@esri/calcite-components/dist/components/calcite-shell', () => ({}));
vi.mock('../../../src/components/ErrorAlert', () => ({ ErrorAlert: () => <div data-testid='error-alert' /> }));
vi.mock('../../../src/components/Identity', () => ({ Identity: () => <div data-testid='identity' /> }));
vi.mock('../../../src/components/InfoSheet', () => ({ InfoSheet: () => <div data-testid='info-sheet' /> }));
vi.mock('../../../src/components/SceneView', () => ({ SceneView: () => <div data-testid='scene-view' /> }));
vi.mock('../../../src/components/AppHeader', () => ({ AppHeader: () => <div data-testid='app-header' /> }));
vi.mock('../../../src/components/AppFooter', () => ({ AppFooter: () => <div data-testid='app-footer' /> }));

import App from '../../../src/components/App';

describe('App', () => {
  it('renders without crash', () => {
    const { container } = render(<App />);
    expect(container).toBeTruthy();
  });

  it('renders calcite-shell', () => {
    const { container } = render(<App />);
    expect(container.querySelector('calcite-shell')).toBeTruthy();
  });

  it('renders the festive header and footer', () => {
    const { getByTestId } = render(<App />);
    expect(getByTestId('app-header')).toBeTruthy();
    expect(getByTestId('app-footer')).toBeTruthy();
  });

  it('renders SceneView', () => {
    const { getByTestId } = render(<App />);
    expect(getByTestId('scene-view')).toBeTruthy();
  });

  it('renders the info sheet', () => {
    const { getByTestId } = render(<App />);
    expect(getByTestId('info-sheet')).toBeTruthy();
  });

  it('renders ErrorAlert', () => {
    const { getByTestId } = render(<App />);
    expect(getByTestId('error-alert')).toBeTruthy();
  });
});
