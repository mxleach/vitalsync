import { useRef, useState } from 'react';

const ordered = (a, b) => (a <= b ? { start: a, end: b } : { start: b, end: a });

// Picks a range by dragging, or by tapping the first and last cell. Cells carry a
// data-key that sorts in date order. Keys after `max` can't be picked.
export function useRangeSelection({ max }) {
  const [range, setRange] = useState(null);
  const [awaitingEnd, setAwaitingEnd] = useState(false);
  const drag = useRef(null);

  function keyAt(x, y) {
    const key = document.elementFromPoint(x, y)?.closest('[data-key]')?.dataset.key;
    return key && key <= max ? key : null;
  }

  function tap(key) {
    if (awaitingEnd && key === range.start) return clear();
    setRange(awaitingEnd ? ordered(range.start, key) : { start: key, end: key });
    setAwaitingEnd(!awaitingEnd);
  }

  function clear() {
    setRange(null);
    setAwaitingEnd(false);
  }

  function select(start, end) {
    setRange({ start, end });
    setAwaitingEnd(false);
  }

  const gridProps = {
    onPointerDown(e) {
      const key = keyAt(e.clientX, e.clientY);
      drag.current = key && { from: key, moved: false };
    },
    onPointerMove(e) {
      const key = drag.current && keyAt(e.clientX, e.clientY);
      if (!key || (key === drag.current.from && !drag.current.moved)) return;
      drag.current.moved = true;
      const next = ordered(drag.current.from, key);
      select(next.start, next.end);
    },
    onPointerUp() {
      if (drag.current && !drag.current.moved) tap(drag.current.from);
      drag.current = null;
    },
    onPointerCancel() {
      drag.current = null;
    },
    onClick(e) {
      // Pointer taps were handled above. detail is 0 when Enter or Space is pressed.
      const key = e.detail === 0 && e.target.closest('[data-key]')?.dataset.key;
      if (key && key <= max) tap(key);
    },
  };

  return { range, clear, select, gridProps };
}
