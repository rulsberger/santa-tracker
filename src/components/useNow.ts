import { useEffect, useState } from 'react';
import { now } from '../eta/clock';

/** The app clock (epoch ms), refreshed on an interval so time-dependent text stays current. */
export const useNow = (intervalMs: number): number => {
  const [value, setValue] = useState(now);
  useEffect(() => {
    const id = setInterval(() => setValue(now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return value;
};
