import { afterEach, describe, expect, it, vi } from 'vitest';
import { classifyCondition, fetchFircrestWeather } from '../../../src/weather/fircrestWeather';

const json = (body: unknown, ok = true) =>
  Promise.resolve({ ok, status: ok ? 200 : 500, json: () => Promise.resolve(body) });

afterEach(() => vi.unstubAllGlobals());

describe('classifyCondition', () => {
  it.each([
    ['Light Snow', 'snowy'],
    ['Mostly Cloudy', 'cloudy'],
    ['Light Rain', 'cloudy'],
    ['Clear', 'sunny'],
    ['Fair', 'sunny']
  ])('%s -> %s', (text, effect) => {
    expect(classifyCondition(text)).toBe(effect);
  });
});

describe('fetchFircrestWeather', () => {
  it('returns Fahrenheit temperature and classified condition', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.includes('/points/')) return json({ properties: { observationStations: 'https://api.weather.gov/s' } });
        if (url === 'https://api.weather.gov/s')
          return json({ features: [{ properties: { stationIdentifier: 'KTIW' } }] });
        return json({ properties: { textDescription: 'Light Snow', temperature: { value: 0 } } });
      })
    );
    expect(await fetchFircrestWeather()).toEqual({ tempF: 32, condition: 'Light Snow', effect: 'snowy' });
  });

  it('rejects when the service fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => json({}, false))
    );
    await expect(fetchFircrestWeather()).rejects.toThrow();
  });
});
