import styles from './NightSwitcher.module.css';

export interface NightOption {
  id: string;
  label: string;
}

export interface NightSwitcherProps {
  nights: NightOption[];
  value: string;
  onChange: (id: string) => void;
}

/** Segmented control for choosing which night's route to follow. */
export const NightSwitcher = ({ nights, value, onChange }: NightSwitcherProps) => (
  <div className={styles.group} role='group' aria-label='Parade night'>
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
