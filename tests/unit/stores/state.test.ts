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

import state, { isDemoLive, isPauseControlRequested } from '../../../src/stores/state';

describe('live mode', () => {
  it('is only enabled by ?demo=live', () => {
    expect(isDemoLive('?demo=live')).toBe(true);
    expect(isDemoLive('')).toBe(false);
    expect(isDemoLive('?demo=other')).toBe(false);
    expect(isPauseControlRequested('?demo=live&pause')).toBe(true);
    expect(isPauseControlRequested('?demo=live')).toBe(false);
  });

  it('is off without the URL parameter', () => {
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

  it('follows Santa only when asked, and sceneBasemap defaults to automatic', () => {
    expect(state.followSanta).toBe(false);
    expect(state.sceneBasemap).toBeNull();
    state.setFollowSanta(true);
    state.setSceneBasemap('flat');
    expect(state.followSanta).toBe(true);
    expect(state.sceneBasemap).toBe('flat');
    state.setFollowSanta(false);
    state.setSceneBasemap(null);
  });

  it('pauses Santa only when asked', () => {
    expect(state.santaPaused).toBe(false);
    state.setSantaPaused(true);
    expect(state.santaPaused).toBe(true);
    state.setSantaPaused(false);
  });
});
