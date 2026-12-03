import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { runInAction } from 'mobx';

vi.mock('@esri/calcite-components/dist/components/calcite-navigation-user', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-button', () => ({}));
vi.mock('@esri/calcite-components/dist/components/calcite-popover', () => ({}));
vi.mock('../../../src/stores/authentication', () => ({
  default: {
    userInfo: { signedIn: false, userName: null, fullName: null, thumbnailUrl: null },
    signIn: vi.fn(),
    signOut: vi.fn()
  }
}));

import { Identity } from '../../../src/components/Identity';
import auth from '../../../src/stores/authentication';

describe('Identity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (auth as any).userInfo = { signedIn: false, userName: null, fullName: null, thumbnailUrl: null };
  });

  it('renders Sign In button when not signed in', () => {
    const { container } = render(<Identity />);
    const btn = container.querySelector('calcite-button');
    expect(btn).toBeTruthy();
    expect(container.textContent).toContain('Sign in');
  });

  it('clicking Sign In calls auth.signIn', () => {
    const { container } = render(<Identity />);
    const btn = container.querySelector('calcite-button')!;
    fireEvent.click(btn);
    expect(auth.signIn).toHaveBeenCalled();
  });

  it('renders calcite-navigation-user when signed in', () => {
    (auth as any).userInfo = { signedIn: true, userName: 'testuser', fullName: 'Test User', thumbnailUrl: 'http://t' };
    const { container } = render(<Identity />);
    expect(container.querySelector('calcite-navigation-user')).toBeTruthy();
  });

  it('clicking user widget toggles popover', () => {
    (auth as any).userInfo = { signedIn: true, userName: 'testuser', fullName: 'Test User', thumbnailUrl: 'http://t' };
    const { container } = render(<Identity />);
    const userWidget = container.querySelector('calcite-navigation-user')!;
    fireEvent.click(userWidget);
    const popover = container.querySelector('calcite-popover');
    expect(popover).toBeTruthy();
  });

  it('clicking Sign Out calls auth.signOut', () => {
    (auth as any).userInfo = { signedIn: true, userName: 'testuser', fullName: 'Test User', thumbnailUrl: 'http://t' };
    const { container } = render(<Identity />);
    const btn = container.querySelector('calcite-button')!;
    fireEvent.click(btn);
    expect(auth.signOut).toHaveBeenCalled();
  });
});
