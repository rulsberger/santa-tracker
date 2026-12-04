import { describe, it, expect, beforeEach, vi } from 'vitest';
import { runInAction } from 'mobx';

vi.mock('@arcgis/core/portal/Portal', () => ({ default: class Portal {} }));
vi.mock('@arcgis/core/identity/OAuthInfo', () => ({ default: class OAuthInfo {} }));
vi.mock('@arcgis/core/identity/IdentityManager', () => ({
  default: {
    registerOAuthInfos: vi.fn(),
    checkSignInStatus: vi.fn(),
    getCredential: vi.fn(),
    destroyCredentials: vi.fn()
  }
}));

import state, { isDemoLive } from '../../../src/stores/state';

describe('live mode', () => {
  it('is only enabled by ?demo=live', () => {
    expect(isDemoLive('?demo=live')).toBe(true);
    expect(isDemoLive('')).toBe(false);
    expect(isDemoLive('?demo=other')).toBe(false);
  });

  it('stays off when demo mode is not enabled', () => {
    expect(state.liveEnabled).toBe(false);
    state.setLiveMode(true);
    expect(state.liveMode).toBe(false);
  });
});

describe('State store', () => {
  beforeEach(() => {
    runInAction(() => {
      state.viewLoaded = false;
      state.error = null;
    });
  });

  it('initializes with viewLoaded false and error null', () => {
    expect(state.viewLoaded).toBe(false);
    expect(state.error).toBeNull();
  });

  it('setViewLoaded sets viewLoaded to true', () => {
    state.setViewLoaded();
    expect(state.viewLoaded).toBe(true);
  });

  it('setError stores name and message when both provided', () => {
    state.setError({ name: 'TestError', message: 'Something went wrong' });
    expect(state.error).toEqual({ name: 'TestError', message: 'Something went wrong' });
  });

  it('setError clears error when name is null', () => {
    state.setError({ name: 'TestError', message: 'msg' });
    state.setError({ name: null, message: null });
    expect(state.error).toBeNull();
  });

  it('setError clears error when message is null', () => {
    state.setError({ name: 'TestError', message: 'msg' });
    state.setError({ name: 'TestError', message: null });
    expect(state.error).toBeNull();
  });
});
