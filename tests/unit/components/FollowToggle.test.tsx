import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { FollowToggle } from '../../../src/components/FollowToggle';
import state from '../../../src/stores/state';

describe('FollowToggle', () => {
  beforeEach(() => state.setFollowSanta(false));

  it('shows a Follow Santa switch that is off by default', () => {
    const { container } = render(<FollowToggle />);
    const sw = container.querySelector('calcite-switch') as HTMLCalciteSwitchElement;
    expect(sw.label).toBe('Follow Santa');
    expect(sw.checked).toBeFalsy();
  });

  it('writes the switch position to the store', () => {
    const { container } = render(<FollowToggle />);
    const sw = container.querySelector('calcite-switch') as HTMLCalciteSwitchElement;
    sw.checked = true;
    sw.dispatchEvent(new Event('calciteSwitchChange', { bubbles: true }));
    expect(state.followSanta).toBe(true);
  });
});
