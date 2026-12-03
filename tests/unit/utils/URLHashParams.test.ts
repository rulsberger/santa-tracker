import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('URLHashParams', () => {
  beforeEach(() => {
    window.location.hash = '';
    vi.resetModules();
  });

  it('setMapCenterToHashParams writes mapCenter to window.location.hash', async () => {
    const { setMapCenterToHashParams } = await import('../../../src/utils/URLHashParams');
    setMapCenterToHashParams({ lon: -118, lat: 34 }, 10);
    expect(window.location.hash).toContain('mapCenter');
    expect(window.location.hash).toContain('-118');
    expect(window.location.hash).toContain('34');
    expect(window.location.hash).toContain('10');
  });

  it('getMapCenterFromHashParams reads back what was written', async () => {
    const { setMapCenterToHashParams, getMapCenterFromHashParams } = await import('../../../src/utils/URLHashParams');
    setMapCenterToHashParams({ lon: -75.5, lat: 40.6 }, 12);
    const result = getMapCenterFromHashParams();
    expect(result).not.toBeNull();
    expect(result!.center.lon).toBe(-75.5);
    expect(result!.center.lat).toBe(40.6);
    expect(result!.zoom).toBe(12);
  });

  it('getMapCenterFromHashParams returns null when mapCenter key is absent', async () => {
    // hash is empty, vi.resetModules() ensures module re-initializes with no mapCenter
    const { getMapCenterFromHashParams } = await import('../../../src/utils/URLHashParams');
    const result = getMapCenterFromHashParams();
    expect(result).toBeNull();
  });
});
