import { useCallback, useEffect, useRef, useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { describeLevel, MAX_LEVEL, roundLevel } from '@/lib/severity';

const KEY_STEPS = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
};
const WHEEL_PIXELS_PER_STEP = 100;
const WHEEL_LINE_PIXELS = 33;
const SETTLE_MS = 160;
const RELEASE_DISTANCE = 4;

const clamp = (n) => Math.min(MAX_LEVEL, Math.max(0, n));

// Shared by the dial and the bar. The gauge glides through fractions of a level while
// it's being moved, reports whole or half levels, and settles on the nearest one when let go.
export function useGauge({ value, label = 'Pain level', onChange }) {
  const { state } = useTracker();
  const step = state.settings.halfSteps ? 0.5 : 1;
  const gaugeRef = useRef(null);
  const notchRef = useRef(null);
  const positionRef = useRef(value);
  const [livePosition, setLivePosition] = useState(null);

  const moveTo = useCallback(
    (next) => {
      positionRef.current = clamp(next);
      setLivePosition(positionRef.current);
      onChange(roundLevel(positionRef.current, step));
    },
    [onChange, step],
  );

  const settle = useCallback(() => {
    positionRef.current = roundLevel(positionRef.current, step);
    setLivePosition(null);
  }, [step]);

  useEffect(() => {
    if (livePosition === null) positionRef.current = value;
  }, [value, livePosition]);

  // React's onWheel is passive, so it can't stop the page from scrolling too.
  useEffect(() => {
    const gauge = gaugeRef.current;
    let heldAt = null;
    let settleTimer;

    function handleWheel(e) {
      // ctrlKey means pinch-to-zoom.
      if (e.ctrlKey || (!heldAt && !notchRef.current.contains(e.target))) return;
      e.preventDefault();
      // The notch slides out from under a still cursor, so hold on until the mouse moves.
      heldAt = { x: e.clientX, y: e.clientY };
      const pixels =
        e.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? e.deltaY * WHEEL_LINE_PIXELS
          : e.deltaY;
      moveTo(positionRef.current - (pixels / WHEEL_PIXELS_PER_STEP) * step);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, SETTLE_MS);
    }

    function handleMove(e) {
      if (
        heldAt &&
        Math.hypot(e.clientX - heldAt.x, e.clientY - heldAt.y) > RELEASE_DISTANCE
      )
        heldAt = null;
    }

    gauge.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('pointermove', handleMove);
    return () => {
      clearTimeout(settleTimer);
      gauge.removeEventListener('wheel', handleWheel);
      window.removeEventListener('pointermove', handleMove);
    };
  }, [moveTo, settle]);

  function handleKeyDown(e) {
    const next =
      { Home: 0, End: MAX_LEVEL }[e.key] ?? value + (KEY_STEPS[e.key] ?? NaN) * step;
    if (Number.isNaN(next)) return;
    e.preventDefault();
    onChange(clamp(roundLevel(next, step)));
  }

  return {
    notchRef,
    positionRef,
    position: livePosition ?? value,
    moveTo,
    settle,
    sliderProps: {
      ref: gaugeRef,
      role: 'slider',
      tabIndex: 0,
      'aria-label': label,
      'aria-valuemin': 0,
      'aria-valuemax': MAX_LEVEL,
      'aria-valuenow': value,
      'aria-valuetext': `${value}, ${describeLevel(value)}`,
      onKeyDown: handleKeyDown,
    },
  };
}
