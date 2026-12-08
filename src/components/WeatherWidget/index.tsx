import { observer } from 'mobx-react-lite';
import effects from '../../stores/effects';
import styles from './WeatherWidget.module.css';

import '@esri/calcite-components/dist/components/calcite-icon';
import '@esri/calcite-components/dist/components/calcite-switch';
import '@esri/calcite-components/dist/components/calcite-label';

/** Calcite icon for an NWS condition description. */
export const weatherIcon = (condition: string): HTMLCalciteIconElement['icon'] => {
  const t = condition.toLowerCase();
  if (/thunder/.test(t)) return /snow/.test(t) ? 'snow-thunder' : 'rain-thunder';
  if (/rain.*snow|snow.*rain|sleet|freezing|wintry/.test(t)) return 'rain-snow';
  if (/snow|flurr|blizzard|ice pellets/.test(t)) return /heavy/.test(t) ? 'heavy-snow' : 'snow';
  if (/rain|drizzle|shower/.test(t))
    return /heavy/.test(t) ? 'heavy-rain' : /light|drizzle/.test(t) ? 'light-rain' : 'rain';
  if (/partly|mostly sunny|mostly clear|few clouds/.test(t)) return 'partly-cloudy';
  if (/cloud|overcast|fog|mist|haze/.test(t)) return 'cloudy';
  return 'brightness';
};

/** Current Fircrest weather and the snow switch. The reading appears once the weather arrives; the switch is always there. */
export const WeatherWidget = observer(() => {
  const { weather } = effects;
  const temp = weather?.tempF == null ? '' : `${weather.tempF}°F `;
  return (
    <div className={styles.wrap} data-testid='weather-widget'>
      {weather ? (
        <span className={styles.reading} aria-label={`Fircrest weather: ${temp}${weather.condition}`}>
          <calcite-icon icon={weatherIcon(weather.condition)} scale='s'></calcite-icon>
          {temp}
          {weather.condition}
        </span>
      ) : null}
      <calcite-label layout='inline'>
        <calcite-switch
          scale='s'
          checked={effects.snowing || undefined}
          label='Falling snow'
          oncalciteSwitchChange={(e: Event) => effects.setSnow((e.target as HTMLCalciteSwitchElement).checked)}
        ></calcite-switch>
        <calcite-icon icon='snow' scale='s'></calcite-icon>
        Snow
      </calcite-label>
    </div>
  );
});
