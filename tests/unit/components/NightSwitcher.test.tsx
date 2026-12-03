import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NightSwitcher } from '../../../src/components/NightSwitcher';

describe('NightSwitcher', () => {
  const nights = [
    { id: 'north', label: 'North End' },
    { id: 'south', label: 'South End' }
  ];

  it('marks the active night and reports changes', () => {
    const onChange = vi.fn();
    render(<NightSwitcher nights={nights} value='north' onChange={onChange} />);

    expect(screen.getByRole('button', { name: 'North End' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'South End' }));
    expect(onChange).toHaveBeenCalledWith('south');
  });
});
