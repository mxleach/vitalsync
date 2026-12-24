import { useRef, useState } from 'react';
import { useGauge } from '@/hooks/useGauge';
import { useShade } from '@/hooks/useShade';
import { readableInk } from '@/lib/color';
import { describeLevel, MAX_LEVEL } from '@/lib/severity';

const DRAG_THRESHOLD = 5;

function Reading({ value, caption }) {
  return (
    <>
      <strong>{value}</strong>
      <span className="bar-text">
        {describeLevel(value)}
        {caption && (
          <>
            <br />
            {caption}
          </>
        )}
      </span>
      <span className="bar-ends">
        <span>0</span>
        <span>{MAX_LEVEL}</span>
      </span>
    </>
  );
}

export default function SeverityBar({
  label,
  color,
  value,
  caption,
  onChange,
  compact = false,
}) {
  const { notchRef, positionRef, position, moveTo, settle, sliderProps } = useGauge({
    value,
    label,
    onChange,
  });
  const { shadeFor } = useShade();
  const drag = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const percent = (position / MAX_LEVEL) * 100;
  const shade = shadeFor(color, position);

  // Nothing changes on press, so scrolling the page past the bar on a phone is safe.
  function press(e) {
    drag.current = { x: e.clientX, from: positionRef.current, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function move(e) {
    if (!drag.current) return;
    const distance = e.clientX - drag.current.x;
    if (!drag.current.moved && Math.abs(distance) < DRAG_THRESHOLD) return;
    drag.current.moved = true;
    setIsDragging(true);
    moveTo(drag.current.from + (distance / e.currentTarget.clientWidth) * MAX_LEVEL);
  }

  function release(e) {
    if (!drag.current) return;
    if (!drag.current.moved) {
      const box = e.currentTarget.getBoundingClientRect();
      moveTo(((e.clientX - box.left) / box.width) * MAX_LEVEL);
    }
    finish();
  }

  function cancel() {
    if (drag.current?.moved) moveTo(drag.current.from);
    finish();
  }

  function finish() {
    drag.current = null;
    setIsDragging(false);
    settle();
  }

  return (
    <div
      className="bar"
      data-compact={compact || undefined}
      data-dragging={isDragging || undefined}
      {...sliderProps}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={cancel}
    >
      <div className="bar-layer">
        <Reading value={value} caption={caption} />
      </div>
      {/* Same text again, clipped to the fill, so it stays readable on both sides of the edge. */}
      <div
        className="bar-layer bar-fill"
        aria-hidden="true"
        style={{
          background: shade,
          color: readableInk(shade),
          clipPath: `inset(0 ${100 - percent}% 0 0)`,
        }}
      >
        <Reading value={value} caption={caption} />
      </div>
      <div className="bar-notch" ref={notchRef} style={{ left: `${percent}%` }} />
    </div>
  );
}
