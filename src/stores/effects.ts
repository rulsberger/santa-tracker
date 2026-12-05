import { action, computed, makeObservable, observable, reaction } from 'mobx';
import state from './state';
import { fetchFircrestWeather, type FircrestWeather, type WeatherEffect } from '../weather/fircrestWeather';

const REFRESH_MS = 15 * 60 * 1000;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

/** Scene effects: Fircrest weather, and whether it snows (automatically for the live parade, or by user choice). */
export class EffectsStore {
  weather: FircrestWeather | null = null;
  /** The user's snow choice; null means automatic. Reset when live mode starts. */
  snowOverride: boolean | null = null;
  readonly reducedMotion = prefersReducedMotion();

  constructor() {
    makeObservable(this, {
      weather: observable,
      snowOverride: observable,
      setWeather: action,
      setSnow: action,
      resetSnow: action,
      snowing: computed,
      effect: computed
    });
    reaction(
      () => state.liveMode,
      (live) => {
        if (live) this.resetSnow();
      }
    );
  }

  setWeather(weather: FircrestWeather | null) {
    this.weather = weather;
  }

  setSnow(on: boolean) {
    this.snowOverride = on;
  }

  resetSnow() {
    this.snowOverride = null;
  }

  /** Snow follows the user's choice, otherwise the parade, otherwise real snow (unless motion is reduced). */
  get snowing(): boolean {
    if (this.snowOverride !== null) return this.snowOverride;
    if (state.liveMode) return !this.reducedMotion;
    return !this.reducedMotion && this.weather?.effect === 'snowy';
  }

  /** The 3D weather effect: snowy when it snows, otherwise the real weather without snow. */
  get effect(): WeatherEffect {
    if (this.snowing) return 'snowy';
    return this.weather?.effect === 'cloudy' ? 'cloudy' : 'sunny';
  }

  /** Loads the weather now and then periodically. A failed refresh keeps the last good value. Returns a stop function. */
  startWeather(): () => void {
    let stopped = false;
    const load = () =>
      fetchFircrestWeather()
        .then((w) => {
          if (!stopped) this.setWeather(w);
        })
        .catch(() => {
          /* the widget stays hidden and the scene keeps its default effect */
        });
    void load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }
}

const effects = new EffectsStore();
export default effects;
