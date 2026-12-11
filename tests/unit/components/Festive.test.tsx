import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';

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

  it('shows Santa in the avatar, not the police badge', () => {
    const { container } = render(<AppHeader />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toContain('images/santa-avatar.png');
    expect(img?.getAttribute('alt')).toBe('');
  });

  it('shows the status pill only when a label is given', () => {
    const { queryByRole, rerender } = render(<AppHeader />);
    expect(queryByRole('status')).toBeNull();
    rerender(<AppHeader statusLabel='LIVE' />);
    expect(queryByRole('status')?.textContent).toBe('LIVE');
  });
});

describe('AppFooter', () => {
  it('renders the disclaimer, police badge and decorative trees', () => {
    const { container, getByText, getByAltText } = render(<AppFooter />);
    expect(getByText(/Estimated and unofficial/)).toBeTruthy();
    expect(getByAltText('Fircrest Police Department badge')).toBeTruthy();
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
