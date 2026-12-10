import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@arcgis/map-components/components/arcgis-basemap-gallery', () => ({}));
vi.mock('@arcgis/map-components/components/arcgis-compass', () => ({}));
vi.mock('@arcgis/map-components/components/arcgis-daylight', () => ({}));
vi.mock('@arcgis/map-components/components/arcgis-navigation-toggle', () => ({}));

import { MapTools } from '../../../src/components/MapTools';

describe('MapTools', () => {
  it('shows a labelled chip, with the basemap and light sections', () => {
    const { container } = render(<MapTools galleryRef={{ current: null }} />);
    expect(screen.getByRole('button', { name: 'Map tools' })).toBeTruthy();
    expect(container.querySelector('arcgis-basemap-gallery')).toBeTruthy();
    expect(container.querySelector('arcgis-daylight')).toBeTruthy();
  });

  it('only repeats compass and navigation in the panel when asked', () => {
    const { container, rerender } = render(<MapTools />);
    expect(container.querySelector('arcgis-compass')).toBeNull();
    expect(container.querySelector('arcgis-basemap-gallery')).toBeNull();
    rerender(<MapTools showMove />);
    expect(container.querySelector('arcgis-compass')).toBeTruthy();
    expect(container.querySelector('arcgis-navigation-toggle')).toBeTruthy();
  });

  it('is an icon-only button in the control stack', () => {
    render(<MapTools compact />);
    expect(screen.getByRole('button', { name: 'Map tools' }).textContent).toBe('');
  });
});
