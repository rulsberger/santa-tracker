import styles from './NightSwitcher.module.css';

export interface NightOption {
  id: string;
  label: string;
}

export interface NightSwitcherProps {
  nights: NightOption[];
  value: string;
  onChange: (id: string) => void;
  /** Small white chip for use on the map instead of the full-width control in the info card. */
  compact?: boolean;
  /** Shorter buttons for use inside the info card. */
  dense?: boolean;
}

/** Segmented control for choosing which night's route to follow. */
export const NightSwitcher = ({ nights, value, onChange, compact, dense }: NightSwitcherProps) => (
  <div
    className={[styles.group, compact && styles.compact, dense && styles.dense].filter(Boolean).join(' ')}
    role='group'
    aria-label='Parade night'
  >
    {nights.map((n) => (
      <button
        key={n.id}
        type='button'
        className={styles.option}
        aria-pressed={n.id === value}
        onClick={() => onChange(n.id)}
      >
        {n.label}
      </button>
    ))}
  </div>
);
