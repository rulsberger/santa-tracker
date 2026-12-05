import { observer } from 'mobx-react-lite';
import effects from '../../stores/effects';
import styles from './WeatherWidget.module.css';

import '@esri/calcite-components/dist/components/calcite-icon';
import '@esri/calcite-components/dist/components/calcite-switch';
import '@esri/calcite-components/dist/components/calcite-label';

/** Current Fircrest weather and the snow switch. Hidden until the weather arrives. */
export const WeatherWidget = observer(() => {
  const { weather } = effects;
  if (!weather) return null;
  const temp = weather.tempF === null ? '' : `${weather.tempF}°F `;
  return (
    <div className={styles.wrap} data-testid='weather-widget'>
      <span className={styles.reading} aria-label={`Fircrest weather: ${temp}${weather.condition}`}>
        <calcite-icon icon='snow' scale='s'></calcite-icon>
        {temp}
        {weather.condition}
      </span>
      <calcite-label layout='inline'>
        <calcite-switch
          scale='s'
          checked={effects.snowing || undefined}
          label='Snow'
          oncalciteSwitchChange={(e: Event) => effects.setSnow((e.target as HTMLCalciteSwitchElement).checked)}
        ></calcite-switch>
        Snow
      </calcite-label>
    </div>
  );
});
