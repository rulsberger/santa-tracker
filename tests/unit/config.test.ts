import { describe, it, expect, vi, afterEach } from 'vitest';
import { AppConfigPromise } from '../../src/config';
import { appConfig as devConfig } from '../../src/config.dev';
import { appConfig as prodConfig } from '../../src/config.prod';
import { appConfig as testConfig } from '../../src/config.test';

describe('AppConfigPromise', () => {
  it('resolves to an object with all required top-level fields', async () => {
    const config = await AppConfigPromise;
    expect(typeof config.portalUrl).toBe('string');
    expect(typeof config.applicationId).toBe('string');
    expect(typeof config.applicationTitle).toBe('string');
    expect(typeof config.applicationDescription).toBe('string');
    expect(typeof config.mapConfig).toBe('object');
  });

  it('resolves with a non-empty portalUrl ending with /', async () => {
    const config = await AppConfigPromise;
    expect(config.portalUrl.length).toBeGreaterThan(0);
    expect(config.portalUrl.endsWith('/')).toBe(true);
  });

  it('resolves with mapConfig containing required sub-fields', async () => {
    const { mapConfig } = await AppConfigPromise;
    expect(typeof mapConfig['web-map-id']).toBe('string');
    expect(typeof mapConfig.center.lon).toBe('number');
    expect(typeof mapConfig.center.lat).toBe('number');
    expect(typeof mapConfig.zoom).toBe('number');
    expect(typeof mapConfig.basemap).toBe('string');
  });
});

describe('config.dev', () => {
  it('exports a valid appConfig with non-empty portalUrl', () => {
    expect(typeof devConfig.portalUrl).toBe('string');
    expect(devConfig.portalUrl.length).toBeGreaterThan(0);
    expect(devConfig.portalUrl.endsWith('/')).toBe(true);
  });

  it('exports a non-empty applicationId', () => {
    expect(typeof devConfig.applicationId).toBe('string');
    expect(devConfig.applicationId.length).toBeGreaterThan(0);
  });

  it('exports valid mapConfig', () => {
    expect(typeof devConfig.mapConfig['web-map-id']).toBe('string');
    expect(devConfig.mapConfig['web-map-id'].length).toBeGreaterThan(0);
    expect(typeof devConfig.mapConfig.center.lon).toBe('number');
    expect(typeof devConfig.mapConfig.center.lat).toBe('number');
  });
});

describe('config.prod', () => {
  it('exports a valid appConfig with non-empty portalUrl', () => {
    expect(typeof prodConfig.portalUrl).toBe('string');
    expect(prodConfig.portalUrl.length).toBeGreaterThan(0);
    expect(prodConfig.portalUrl.endsWith('/')).toBe(true);
  });

  it('exports a non-empty applicationId', () => {
    expect(typeof prodConfig.applicationId).toBe('string');
    expect(prodConfig.applicationId.length).toBeGreaterThan(0);
  });

  it('exports valid mapConfig', () => {
    expect(typeof prodConfig.mapConfig['web-map-id']).toBe('string');
    expect(prodConfig.mapConfig['web-map-id'].length).toBeGreaterThan(0);
  });
});

describe('config.test', () => {
  it('exports a valid appConfig with non-empty portalUrl', () => {
    expect(typeof testConfig.portalUrl).toBe('string');
    expect(testConfig.portalUrl.length).toBeGreaterThan(0);
    expect(testConfig.portalUrl.endsWith('/')).toBe(true);
  });

  it('exports applicationId as a string (may be a placeholder)', () => {
    expect(typeof testConfig.applicationId).toBe('string');
  });

  it('exports valid mapConfig', () => {
    expect(typeof testConfig.mapConfig['web-map-id']).toBe('string');
    expect(typeof testConfig.mapConfig.center.lon).toBe('number');
    expect(typeof testConfig.mapConfig.center.lat).toBe('number');
    expect(typeof testConfig.mapConfig.zoom).toBe('number');
  });
});

describe('config.ts MODE branching', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('loads the production config when MODE is production', async () => {
    vi.stubEnv('MODE', 'production');
    vi.resetModules();
    const { AppConfigPromise: prodPromise } = await import('../../src/config');
    const config = await prodPromise;
    expect(config.portalUrl).toBe(prodConfig.portalUrl);
  });

  it('loads the development config when MODE is development', async () => {
    vi.stubEnv('MODE', 'development');
    vi.resetModules();
    const { AppConfigPromise: devPromise } = await import('../../src/config');
    const config = await devPromise;
    expect(config.portalUrl).toBe(devConfig.portalUrl);
  });

  it('loads the test config for any unrecognised MODE', async () => {
    vi.stubEnv('MODE', 'some-other-mode');
    vi.resetModules();
    const { AppConfigPromise: fallbackPromise } = await import('../../src/config');
    const config = await fallbackPromise;
    expect(config.portalUrl).toBe(testConfig.portalUrl);
  });

  it('getConfig throws before AppConfigPromise has resolved', async () => {
    vi.stubEnv('MODE', 'test');
    vi.resetModules();
    const { getConfig } = await import('../../src/config');
    expect(() => getConfig()).toThrow('Config not loaded');
  });
});
