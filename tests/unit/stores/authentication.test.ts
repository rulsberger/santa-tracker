import { describe, it, expect, vi, beforeEach } from 'vitest';
import { runInAction } from 'mobx';

vi.mock('../../../src/config', () => ({
  AppConfigPromise: Promise.resolve({
    portalUrl: 'https://apl.maps.arcgis.com/',
    applicationId: 'test-placeholder',
    applicationTitle: 'Application Title',
    applicationDescription: 'Application Description',
    mapConfig: {
      'web-map-id': 'ca786257874746d0b2ecfe1b1839d354',
      'basemap': 'Streets',
      'center': { lon: -118.2437, lat: 34.0522 },
      'popupDisabled': false,
      'rotation': 0,
      'scale': 0,
      'zoom': 10
    }
  }),
  getConfig: () => ({
    portalUrl: 'https://apl.maps.arcgis.com/',
    applicationId: 'test-placeholder',
    applicationTitle: 'Application Title',
    applicationDescription: 'Application Description',
    mapConfig: {
      'web-map-id': 'ca786257874746d0b2ecfe1b1839d354',
      'basemap': 'Streets',
      'center': { lon: -118.2437, lat: 34.0522 },
      'popupDisabled': false,
      'rotation': 0,
      'scale': 0,
      'zoom': 10
    }
  })
}));

vi.mock('@arcgis/core/portal/Portal', () => ({
  default: vi.fn().mockImplementation(function () {
    return {
      load: vi.fn().mockResolvedValue(undefined),
      user: { username: 'testuser', fullName: 'Test User', email: 'test@test.com', thumbnailUrl: 'http://thumb' }
    };
  })
}));
vi.mock('@arcgis/core/identity/OAuthInfo', () => ({
  default: vi.fn().mockImplementation(function () {
    return { portalUrl: 'https://apl.maps.arcgis.com/' };
  })
}));
vi.mock('@arcgis/core/identity/IdentityManager', () => ({
  default: {
    registerOAuthInfos: vi.fn(),
    checkSignInStatus: vi.fn().mockRejectedValue(new Error('not signed in')),
    getCredential: vi.fn(),
    destroyCredentials: vi.fn()
  }
}));

import auth from '../../../src/stores/authentication';
import IdentityManager from '@arcgis/core/identity/IdentityManager';
import Portal from '@arcgis/core/portal/Portal';

describe('AppAuthentication store', () => {
  beforeEach(() => {
    runInAction(() => {
      auth.userInfo = { signedIn: false, userName: null, fullName: null, email: null, thumbnailUrl: null };
    });
    vi.clearAllMocks();
  });

  it('initializes with signed-out user info', () => {
    expect(auth.userInfo.signedIn).toBe(false);
    expect(auth.userInfo.userName).toBeNull();
    expect(auth.userInfo.fullName).toBeNull();
    expect(auth.userInfo.email).toBeNull();
    expect(auth.userInfo.thumbnailUrl).toBeNull();
  });

  it('setUserInfo stores provided user info', () => {
    auth.setUserInfo({ signedIn: true, userName: 'u', fullName: 'f', email: 'e@e.com', thumbnailUrl: 'http://t' });
    expect(auth.userInfo.signedIn).toBe(true);
    expect(auth.userInfo.userName).toBe('u');
    expect(auth.userInfo.fullName).toBe('f');
    expect(auth.userInfo.email).toBe('e@e.com');
    expect(auth.userInfo.thumbnailUrl).toBe('http://t');
  });

  it('setUserInfo with null resets to signed-out defaults', () => {
    auth.setUserInfo({ signedIn: true, userName: 'u', fullName: 'f', email: 'e@e.com', thumbnailUrl: 'http://t' });
    auth.setUserInfo(null);
    expect(auth.userInfo.signedIn).toBe(false);
    expect(auth.userInfo.userName).toBeNull();
  });

  it('signIn calls IdentityManager.getCredential with exact portal sharing URL', async () => {
    vi.stubEnv('VITE_SKIP_AUTH', 'false');
    await auth.setupIdentityManager();
    auth.signIn();
    expect(IdentityManager.getCredential).toHaveBeenCalledWith('https://apl.maps.arcgis.com/sharing');
    vi.unstubAllEnvs();
  });

  it('setupIdentityManager stores user info when already signed in', async () => {
    vi.stubEnv('VITE_SKIP_AUTH', 'false');
    vi.mocked(IdentityManager.checkSignInStatus).mockResolvedValueOnce({} as __esri.Credential);
    await auth.setupIdentityManager();
    expect(auth.userInfo).toEqual({
      signedIn: true,
      userName: 'testuser',
      fullName: 'Test User',
      email: 'test@test.com',
      thumbnailUrl: 'http://thumb'
    });
    vi.unstubAllEnvs();
  });

  it('setupIdentityManager falls back to null when the portal user has no details', async () => {
    vi.stubEnv('VITE_SKIP_AUTH', 'false');
    vi.mocked(IdentityManager.checkSignInStatus).mockResolvedValueOnce({} as __esri.Credential);
    vi.mocked(Portal).mockImplementationOnce(function () {
      return { load: vi.fn().mockResolvedValue(undefined), user: null } as unknown as Portal;
    });
    await auth.setupIdentityManager();
    expect(auth.userInfo).toEqual({
      signedIn: true,
      userName: null,
      fullName: null,
      email: null,
      thumbnailUrl: null
    });
    vi.unstubAllEnvs();
  });

  it('setupIdentityManager does nothing when VITE_SKIP_AUTH is true', async () => {
    vi.stubEnv('VITE_SKIP_AUTH', 'true');
    await auth.setupIdentityManager();
    expect(IdentityManager.registerOAuthInfos).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });

  it('signOut calls IdentityManager.destroyCredentials and reloads', () => {
    const reloadMock = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, reload: reloadMock }, writable: true });
    auth.signOut();
    expect(IdentityManager.destroyCredentials).toHaveBeenCalled();
    expect(reloadMock).toHaveBeenCalled();
  });
});
