import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@esri/calcite-components/dist/components/calcite-switch', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-label', () => ({}));

import { LiveToggle } from '../../../src/components/LiveToggle';

describe('LiveToggle', () => {
  it('is visible, disabled and off by default, with a hint', () => {
    const { container } = render(<LiveToggle />);
    const toggle = container.querySelector('calcite-switch')!;
    expect(toggle.hasAttribute('disabled')).toBe(true);
    expect(toggle.hasAttribute('checked')).toBe(false);
    expect(screen.getByText('Available on the night')).toBeTruthy();
  });
});
