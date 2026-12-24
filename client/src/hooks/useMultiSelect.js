import { useRef, useState } from 'react';

// Picks any number of cells. Tapping adds or removes one, and dragging does the same to
// everything it passes. Cells carry a data-key that sorts in date order, and `between`
// lists the keys from one to another. Keys after `max` can't be picked.
export function useMultiSelect({ max, between }) {
  const [selected, setSelected] = useState([]);
  const drag = useRef(null);

  function keyAt(x, y) {
    const key = document.elementFromPoint(x, y)?.closest('[data-key]')?.dataset.key;
    return key && key <= max ? key : null;
  }

  // Works from the selection as it was before the drag, so backing up undoes itself.
  function apply({ before, isAdding }, keys) {
    const rest = before.filter((key) => !keys.includes(key));
    setSelected(isAdding ? [...rest, ...keys].sort() : rest);
  }

  const startAt = (key) => ({
    from: key,
    before: selected,
    isAdding: !selected.includes(key),
  });

  const gridProps = {
    onPointerDown(e) {
      const key = keyAt(e.clientX, e.clientY);
      drag.current = key && startAt(key);
      if (key) apply(drag.current, [key]);
    },
    onPointerMove(e) {
      const key = drag.current && keyAt(e.clientX, e.clientY);
      if (!key) return;
      const [start, end] = [drag.current.from, key].sort();
      apply(drag.current, between(start, end));
    },
    onPointerUp() {
      drag.current = null;
    },
    onPointerCancel() {
      drag.current = null;
    },
    onClick(e) {
      // Pointer taps were handled above. detail is 0 when Enter or Space is pressed.
      const key = e.detail === 0 && e.target.closest('[data-key]')?.dataset.key;
      if (key && key <= max) apply(startAt(key), [key]);
    },
  };

  return {
    selected,
    clear: () => setSelected([]),
    add: (keys) => setSelected([...new Set([...selected, ...keys])].sort()),
    gridProps,
  };
}
