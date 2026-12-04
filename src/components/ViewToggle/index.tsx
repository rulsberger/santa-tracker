import styles from './ViewToggle.module.css';
import type { ViewMode } from '../TrackerMap/layers';

export interface ViewToggleProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
}

/** Compact 2D | 3D chip. It is rendered inside the map's top-left stack, under the search. */
export const ViewToggle = ({ value, onChange }: ViewToggleProps) => (
  <div className={styles.group} slot='top-left' role='group' aria-label='Map view'>
    {(['2d', '3d'] as const).map((mode) => (
      <button
        key={mode}
        type='button'
        className={styles.option}
        aria-pressed={mode === value}
        onClick={() => onChange(mode)}
      >
        {mode.toUpperCase()}
      </button>
    ))}
  </div>
);
