import { describe, it, expect, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { HELP_SEEN_KEY, HelpButton, HelpDialog } from '../../../src/components/HelpDialog';
import readiness from '../../../src/stores/readiness';
import state from '../../../src/stores/state';

describe('HelpDialog', () => {
  beforeEach(() => {
    localStorage.clear();
    state.setHelpOpen(false);
  });

  it('opens from the ? button', async () => {
    render(<HelpButton />);
    await userEvent.click(screen.getByRole('button', { name: 'How to use the Santa Tracker' }));
    expect(state.helpOpen).toBe(true);
  });

  it('closes and is remembered, so it does not open by itself next time', () => {
    const { container } = render(<HelpDialog />);
    act(() => state.setHelpOpen(true));
    container.querySelector('calcite-dialog')!.dispatchEvent(new Event('calciteDialogClose', { bubbles: true }));
    expect(state.helpOpen).toBe(false);
    expect(localStorage.getItem(HELP_SEEN_KEY)).toBe('1');
  });

  it('says the times are estimates', () => {
    const { container } = render(<HelpDialog />);
    expect(container.textContent).toMatch(/guess/i);
  });

  it('opens by itself on a first visit once the loader has lifted', () => {
    render(<HelpDialog />);
    expect(state.helpOpen).toBe(false);
    act(() => readiness.markRevealed());
    expect(state.helpOpen).toBe(true);
  });
});
