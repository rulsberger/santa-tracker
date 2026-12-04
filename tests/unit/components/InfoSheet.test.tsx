import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { InfoSheet } from '../../../src/components/InfoSheet';

describe('InfoSheet', () => {
  it('is a labelled region with its content', () => {
    const { getByRole, getByText } = render(<InfoSheet heading='Where is Santa?'>Hello</InfoSheet>);
    expect(getByRole('region', { name: 'Where is Santa?' })).toBeTruthy();
    expect(getByText('Hello')).toBeTruthy();
  });

  it('cycles half -> full -> peek -> half and reports expanded state', () => {
    const { getByRole, getByTestId } = render(<InfoSheet heading='h'>x</InfoSheet>);
    const handle = getByRole('button');
    const sheet = getByTestId('info-sheet');
    expect(sheet.dataset.snap).toBe('half');
    fireEvent.click(handle);
    expect(sheet.dataset.snap).toBe('full');
    fireEvent.click(handle);
    expect(sheet.dataset.snap).toBe('peek');
    expect(handle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(handle);
    expect(sheet.dataset.snap).toBe('half');
  });

  it('drops to peek when collapse turns true, and can be re-expanded', () => {
    const { getByRole, getByTestId, rerender } = render(<InfoSheet heading='h'>x</InfoSheet>);
    const sheet = getByTestId('info-sheet');
    rerender(
      <InfoSheet heading='h' collapse>
        x
      </InfoSheet>
    );
    expect(sheet.dataset.snap).toBe('peek');
    fireEvent.click(getByRole('button'));
    expect(sheet.dataset.snap).toBe('half');
    rerender(
      <InfoSheet heading='h' collapse>
        x
      </InfoSheet>
    );
    expect(sheet.dataset.snap).toBe('half');
  });
});
