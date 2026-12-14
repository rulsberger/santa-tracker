import { useMemo, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import '@esri/calcite-components/dist/components/calcite-icon';
import { SCHEDULE } from '../../data/schedule';
import type { NightId } from '../../data/schedule';
import type { RouteSegment } from '../../data/routes/types';
import { isUnreliable } from '../../eta/arrival';
import { streetRuns } from '../../eta/streets';
import { upcomingList } from '../../eta/upcoming';
import type { RowStatus, UpcomingRow } from '../../eta/upcoming';
import { etaContext } from '../../stores/estimates';
import { smoothedM } from '../../stores/glide';
import state from '../../stores/state';
import { useNow } from '../useNow';
import { useStreetsAhead } from './useStreetsAhead';
import styles from './UpcomingStreets.module.css';

const TICK_MS = 5000;

const ICON = { passed: 'check', current: 'arrow-right', upcoming: 'circle' } as const satisfies Record<
  RowStatus,
  string
>;

export interface UpcomingStreetsProps {
  nightId: NightId;
  segments: RouteSegment[];
}

/** The streets Santa is on and about to reach, each with an arrival estimate. */
export const UpcomingStreets = observer(({ nightId, segments }: UpcomingStreetsProps) => {
  const [expanded, setExpanded] = useState(false);
  const [showPassed, setShowPassed] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const ahead = useStreetsAhead(listRef, expanded || showPassed);
  const nowMs = useNow(TICK_MS);
  const runs = useMemo(() => streetRuns(segments), [segments]);

  const ctx = etaContext(nightId, nowMs);
  const pinned = state.pinnedAddress?.nightId === nightId ? state.pinnedAddress : undefined;
  const shownM = state.liveMode ? smoothedM(performance.now()) : undefined;
  const { rows, hiddenAfter } = upcomingList(runs, ctx, { expanded, ahead, pinnedM: pinned?.m, shownM });
  const passedRows = expanded
    ? []
    : upcomingList(runs, ctx, { expanded: true, shownM }).rows.filter((r) => r.status === 'passed' && !r.pinned);
  const signalProblem = isUnreliable(ctx.snapshot);
  const night = SCHEDULE.nights[nightId];

  const renderRow = ({ run, status, estimate, pinned: isPinned }: UpcomingRow) => (
    <li key={run.id} className={styles.row} data-status={status} data-pinned={isPinned || undefined}>
      <button
        type='button'
        className={styles.rowButton}
        onClick={() => state.focusStreet(nightId, run.startM, run.endM)}
        aria-description='Zooms the map to this street'
      >
        <calcite-icon icon={ICON[status]} scale='s' aria-hidden='true'></calcite-icon>
        <span className={styles.text}>
          <span className={styles.street}>{run.street}</span>
          {isPinned && <span className={styles.tag}>Your address: {pinned!.label}</span>}
          <span className={styles.when}>
            {status === 'current' && !isPinned
              ? 'Santa is here now'
              : signalProblem
                ? ''
                : status === 'passed' && !isPinned
                  ? 'Passed'
                  : estimate.text}
          </span>
        </span>
      </button>
    </li>
  );

  return (
    <section className={styles.section} aria-labelledby='upcoming-streets'>
      <h3 id='upcoming-streets' className={styles.heading}>
        {night.neighborhood} streets
      </h3>
      {signalProblem && (
        <p className={styles.notice} role='status'>
          {ctx.snapshot!.state === 'signal-lost'
            ? "We lost Santa's signal. Times will return as soon as it does."
            : 'Santa took a short detour. Times will return when he is back on the route.'}
        </p>
      )}
      {passedRows.length > 0 && (
        <button
          type='button'
          className={styles.toggle}
          aria-expanded={showPassed}
          onClick={() => setShowPassed(!showPassed)}
        >
          {showPassed ? 'Hide passed streets' : `Show passed streets (${passedRows.length})`}
        </button>
      )}
      {showPassed && <ol className={`${styles.list} ${styles.passed}`}>{passedRows.map(renderRow)}</ol>}
      <ol ref={listRef} className={styles.list}>
        {rows.map(renderRow)}
      </ol>
      {(hiddenAfter > 0 || expanded) && (
        <button type='button' className={styles.toggle} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show fewer streets' : `Show full route (${runs.length} streets)`}
        </button>
      )}
    </section>
  );
});
