import type { ReactNode } from 'react';
import styles from './MapChips.module.css';

/** Row of compact chips (night filter, 2D | 3D) shown in the map's top-left stack, under the search. */
export const MapChips = ({ children }: { children: ReactNode }) => (
  <div className={styles.row} slot='top-left'>
    {children}
  </div>
);
