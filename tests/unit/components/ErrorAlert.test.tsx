import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { runInAction } from 'mobx';

vi.mock('@esri/calcite-components/dist/components/calcite-alert', () => ({}));
vi.mock('../../../src/stores/state', () => ({
  default: { error: null }
}));

import { ErrorAlert } from '../../../src/components/ErrorAlert';
import state from '../../../src/stores/state';

describe('ErrorAlert', () => {
  it('renders null when error is null', () => {
    (state as any).error = null;
    const { container } = render(<ErrorAlert />);
    expect(container.firstChild).toBeNull();
  });

  it('renders calcite-alert with title and message when error is set', () => {
    (state as any).error = { name: 'MapError', message: 'Failed to load' };
    const { container } = render(<ErrorAlert />);
    const alert = container.querySelector('calcite-alert');
    expect(alert).toBeTruthy();
    expect(container.textContent).toContain('MapError');
    expect(container.textContent).toContain('Failed to load');
  });
});
