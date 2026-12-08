import { observer } from 'mobx-react-lite';
import state from '../../stores/state';
import styles from '../FollowToggle/FollowToggle.module.css';

import '@esri/calcite-components/dist/components/calcite-label';
import '@esri/calcite-components/dist/components/calcite-switch';

/** "Pause Santa" switch for live mode: holds the sleigh in place so he can be inspected. */
export const PauseToggle = observer(() => (
  <calcite-label layout='inline-space-between' className={styles.toggle}>
    Pause Santa
    <calcite-switch
      checked={state.santaPaused || undefined}
      label='Pause Santa'
      oncalciteSwitchChange={(e: Event) => state.setSantaPaused((e.target as HTMLCalciteSwitchElement).checked)}
    ></calcite-switch>
  </calcite-label>
));
