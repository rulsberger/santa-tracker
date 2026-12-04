import { describe, it, expect, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import React from 'react';
import state from '../../../src/stores/state';

vi.mock('@esri/calcite-components/dist/components/calcite-icon', () => ({}));

import { AppHeader } from '../../../src/components/AppHeader';
import { AppFooter } from '../../../src/components/AppFooter';

describe('AppHeader', () => {
  it('renders the title and a decorative garland', () => {
    const { container, getByRole } = render(<AppHeader />);
    expect(getByRole('heading', { level: 1 }).textContent).toBe('Fircrest Santa Tracker');
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the status pill only when a label is given', () => {
    const { queryByRole, rerender } = render(<AppHeader />);
    expect(queryByRole('status')).toBeNull();
    rerender(<AppHeader statusLabel='LIVE' />);
    expect(queryByRole('status')?.textContent).toBe('LIVE');
  });
});

describe('AppFooter', () => {
  it('renders the disclaimer, Esri credit and decorative trees', () => {
    const { container, getByText } = render(<AppFooter />);
    expect(getByText(/Estimated and unofficial/)).toBeTruthy();
    expect(getByText(/Powered by Esri/)).toBeTruthy();
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the map data attribution only when there is some', () => {
    const { queryByText, getByText, rerender } = render(<AppFooter />);
    expect(queryByText('Map data & sources')).toBeNull();
    act(() => state.setMapAttribution('Map data © OpenStreetMap contributors | Map layer by Esri'));
    rerender(<AppFooter />);
    expect(getByText('Map data & sources')).toBeTruthy();
    expect(getByText(/OpenStreetMap contributors/)).toBeTruthy();
    act(() => state.setMapAttribution(''));
  });
});
