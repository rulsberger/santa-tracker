import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';

vi.mock('@esri/calcite-components/dist/components/calcite-shell', () => ({}));
vi.mock('../../../src/components/ErrorAlert', () => ({ ErrorAlert: () => <div data-testid='error-alert' /> }));
vi.mock('../../../src/components/Identity', () => ({ Identity: () => <div data-testid='identity' /> }));
vi.mock('../../../src/components/ToolPanel', () => ({ ToolPanel: () => <div data-testid='tool-panel' /> }));
vi.mock('../../../src/components/SceneView', () => ({ SceneView: () => <div data-testid='scene-view' /> }));
vi.mock('../../../src/components/Navigation', () => ({ Navigation: () => <div data-testid='navigation' /> }));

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

  it('renders Navigation', () => {
    const { getByTestId } = render(<App />);
    expect(getByTestId('navigation')).toBeTruthy();
  });

  it('renders SceneView', () => {
    const { getByTestId } = render(<App />);
    expect(getByTestId('scene-view')).toBeTruthy();
  });

  it('renders ToolPanel', () => {
    const { getByTestId } = render(<App />);
    expect(getByTestId('tool-panel')).toBeTruthy();
  });

  it('renders ErrorAlert', () => {
    const { getByTestId } = render(<App />);
    expect(getByTestId('error-alert')).toBeTruthy();
  });
});
