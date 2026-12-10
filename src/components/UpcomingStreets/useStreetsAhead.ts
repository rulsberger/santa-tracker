import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { LIST_AHEAD } from '../../eta/constants';

const MIN_AHEAD = 1;
const MAX_AHEAD = 10;
const FLOATING_CARD = '(min-width: 601px)';

/**
 * How many streets after the current one fit in the floating info card without scrolling. On phones (a bottom
 * sheet that scrolls) and while `frozen` (the full route or passed streets are open and the card scrolls by design)
 * the count stays as it is. The card's maximum height is the stage height minus `--sheet-reserve` (see InfoSheet).
 */
export const useStreetsAhead = (list: RefObject<HTMLOListElement | null>, frozen: boolean) => {
  const [ahead, setAhead] = useState(LIST_AHEAD);
  // The last count this hook replaced; seeing it again means two counts keep trading places.
  const before = useRef<number | null>(null);
  // A stage resize re-renders so the effect below measures again.
  const [, setStageHeight] = useState(0);

  useEffect(() => {
    const stage = list.current?.closest<HTMLElement>('[data-testid="info-sheet"]')?.offsetParent;
    if (!stage) return;
    const observer = new ResizeObserver(() => setStageHeight(stage.clientHeight));
    observer.observe(stage);
    return () => observer.disconnect();
  }, [list]);

  // Runs after every render: the formula does not depend on the row count, so it settles after one change.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = list.current;
    const sheet = el?.closest<HTMLElement>('[data-testid="info-sheet"]');
    if (!el || !sheet || frozen || !window.matchMedia(FLOATING_CARD).matches) return;
    const rowCount = el.children.length;
    const reserve = parseFloat(getComputedStyle(sheet).getPropertyValue('--sheet-reserve'));
    const stage = sheet.offsetParent as HTMLElement | null;
    if (!stage || !reserve || !rowCount || !el.offsetHeight) return;
    const rowHeight = el.offsetHeight / rowCount;
    // The card's own content may be scrolling, so count its full scroll height rather than what is visible.
    let scroller: HTMLElement | null = el.parentElement;
    while (scroller && scroller !== sheet && getComputedStyle(scroller).overflowY !== 'auto') {
      scroller = scroller.parentElement;
    }
    const hidden = scroller && scroller !== sheet ? scroller.scrollHeight - scroller.clientHeight : 0;
    const otherHeight = sheet.offsetHeight + hidden - el.offsetHeight;
    const rowsFit = Math.floor((stage.clientHeight - reserve - otherHeight) / rowHeight);
    // One row is Santa's current street.
    const next = Math.min(MAX_AHEAD, Math.max(MIN_AHEAD, rowsFit - 1));
    // oxlint-disable-next-line react/set-state-in-effect
    // Footer credits and the card's own scrollbar can resize the stage as the count changes, so two neighbouring
    // counts can each look wrong for the other's layout. Settle on the smaller one instead of flipping forever.
    setAhead((prev) => {
      if (prev === next) return prev;
      const settled = next === before.current ? Math.min(prev, next) : next;
      if (settled === prev) return prev;
      before.current = prev;
      return settled;
    });
  });

  return ahead;
};
