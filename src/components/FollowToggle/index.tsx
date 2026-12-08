import { observer } from 'mobx-react-lite';
import state from '../../stores/state';
import styles from './FollowToggle.module.css';

import '@esri/calcite-components/dist/components/calcite-label';
import '@esri/calcite-components/dist/components/calcite-switch';

/** "Follow Santa" switch for the live 3D view. The scene turns it off when the viewer takes over the camera. */
export const FollowToggle = observer(() => (
  <calcite-label layout='inline-space-between' className={styles.toggle}>
    Follow Santa
    <calcite-switch
      checked={state.followSanta || undefined}
      label='Follow Santa'
      oncalciteSwitchChange={(e: Event) => state.setFollowSanta((e.target as HTMLCalciteSwitchElement).checked)}
    ></calcite-switch>
  </calcite-label>
));
