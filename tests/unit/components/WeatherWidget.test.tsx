import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { WeatherWidget } from '../../../src/components/WeatherWidget';
import effects from '../../../src/stores/effects';

afterEach(() => effects.setWeather(null));

describe('WeatherWidget', () => {
  it('renders nothing until weather is known', () => {
    render(<WeatherWidget />);
    expect(screen.queryByTestId('weather-widget')).toBeNull();
  });

  it('shows temperature and condition', () => {
    effects.setWeather({ tempF: 41, condition: 'Light Snow', effect: 'snowy' });
    render(<WeatherWidget />);
    expect(screen.getByTestId('weather-widget').textContent).toContain('41°F Light Snow');
  });
});
