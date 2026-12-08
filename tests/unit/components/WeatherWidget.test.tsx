import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { WeatherWidget, weatherIcon } from '../../../src/components/WeatherWidget';
import effects from '../../../src/stores/effects';

afterEach(() => effects.setWeather(null));

describe('WeatherWidget', () => {
  it('picks an icon from the condition text', () => {
    expect(weatherIcon('Light Snow')).toBe('snow');
    expect(weatherIcon('Light Rain')).toBe('light-rain');
    expect(weatherIcon('Mostly Cloudy')).toBe('cloudy');
    expect(weatherIcon('Partly Cloudy')).toBe('partly-cloudy');
    expect(weatherIcon('Clear')).toBe('brightness');
  });

  it('keeps the snow switch when weather is unavailable', () => {
    render(<WeatherWidget />);
    expect(screen.getByTestId('weather-widget').querySelector('calcite-switch')).not.toBeNull();
    expect(screen.queryByLabelText(/Fircrest weather/)).toBeNull();
  });

  it('shows temperature and condition', () => {
    effects.setWeather({ tempF: 41, condition: 'Light Snow', effect: 'snowy' });
    render(<WeatherWidget />);
    expect(screen.getByTestId('weather-widget').textContent).toContain('41°F Light Snow');
  });
});
