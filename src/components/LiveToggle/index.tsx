import { observer } from 'mobx-react-lite';
import state from '../../stores/state';
import styles from './LiveToggle.module.css';

import '@esri/calcite-components/dist/components/calcite-switch';
import '@esri/calcite-components/dist/components/calcite-label';

/** Visible but disabled until demo mode is on, so the live experience is previewable without being public. */
export const LiveToggle = observer(() => (
  <div className={styles.wrap}>
    <calcite-label layout='inline' disabled={!state.liveEnabled || undefined}>
      <calcite-switch
        disabled={!state.liveEnabled || undefined}
        checked={state.liveMode || undefined}
        label='Live'
        oncalciteSwitchChange={(e: Event) => state.setLiveMode((e.target as HTMLCalciteSwitchElement).checked)}
      ></calcite-switch>
      Live
    </calcite-label>
    {state.liveEnabled ? null : <span className={styles.hint}>Available on the night</span>}
  </div>
));
