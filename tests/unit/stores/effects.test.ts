import { beforeEach, describe, expect, it } from 'vitest';
import effects from '../../../src/stores/effects';
import state from '../../../src/stores/state';

const weather = (effect: 'snowy' | 'cloudy' | 'sunny') => ({ tempF: 40, condition: effect, effect });

describe('effects store', () => {
  beforeEach(() => {
    state.liveMode = false;
    effects.setWeather(null);
    effects.resetSnow();
  });

  it('follows real weather when not live', () => {
    expect(effects.snowing).toBe(false);
    expect(effects.effect).toBe('sunny');
    effects.setWeather(weather('cloudy'));
    expect(effects.effect).toBe('cloudy');
    effects.setWeather(weather('snowy'));
    expect(effects.snowing).toBe(true);
    expect(effects.effect).toBe('snowy');
  });

  it('snows in live mode and lets the user override', () => {
    state.liveMode = true;
    expect(effects.snowing).toBe(true);
    effects.setSnow(false);
    expect(effects.snowing).toBe(false);
  });

  it('resets the override when live starts', () => {
    effects.setSnow(false);
    state.liveMode = true;
    expect(effects.snowOverride).toBeNull();
    expect(effects.snowing).toBe(true);
  });
});
