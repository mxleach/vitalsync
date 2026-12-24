import { useRef, useState } from 'react';
import { useGauge } from '@/hooks/useGauge';
import { useShade } from '@/hooks/useShade';
import { chromeGradient, readableInk } from '@/lib/color';
import { describeLevel, MAX_LEVEL } from '@/lib/severity';

const START = 225; // degrees clockwise from the top, so the gap sits at the bottom
const SWEEP = 270;
const STEP = SWEEP / MAX_LEVEL;
const LEVELS = Array.from({ length: MAX_LEVEL + 1 }, (_, level) => level);

function positionAt(event, element) {
  const box = element.getBoundingClientRect();
  const x = event.clientX - (box.left + box.width / 2);
  const y = event.clientY - (box.top + box.height / 2);
  const fromTop = (Math.atan2(x, -y) * 180) / Math.PI;
  const swept = (fromTop - START + 720) % 360;
  if (swept <= SWEEP) return swept / STEP;
  return swept < SWEEP + (360 - SWEEP) / 2 ? MAX_LEVEL : 0;
}

// Lines around the outside edge, long for whole levels and short for halves.
const TICKS = Array.from({ length: MAX_LEVEL * 2 + 1 }, (_, i) => i / 2);

function Ticks({ shadeFor }) {
  return (
    <svg className="dial-ticks" viewBox="0 0 100 100" aria-hidden="true">
      {TICKS.map((level) => {
        const isWhole = Number.isInteger(level);
        return (
          <line
            key={level}
            x1="50"
            x2="50"
            y1="4.6"
            y2={isWhole ? 9.4 : 7.2}
            stroke={readableInk(shadeFor(level))}
            strokeWidth={isWhole ? 0.7 : 0.4}
            transform={`rotate(${START + level * STEP} 50 50)`}
          />
        );
      })}
    </svg>
  );
}

export default function SeverityDial({ color, value, caption, onChange }) {
  const { notchRef, positionRef, position, moveTo, settle, sliderProps } = useGauge({
    value,
    onChange,
  });
  const { shadeFor, chromeTint } = useShade();
  const tint = chromeTint(color);
  const pressed = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const angle = START + position * STEP;
  const shade = shadeFor(color, position);
  const ramp = LEVELS.map((level) => `${shadeFor(color, level)} ${level * STEP}deg`);

  function press(e) {
    // The face is left alone so a phone can still scroll from the middle of the dial.
    if (e.target.closest('.dial-face')) return;
    pressed.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(positionAt(e, e.currentTarget));
  }

  function move(e) {
    if (!pressed.current) return;
    setIsDragging(true);
    const next = positionAt(e, e.currentTarget);
    // Dragging through the gap shouldn't flip 10 to 0.
    if (Math.abs(next - positionRef.current) <= MAX_LEVEL / 2) moveTo(next);
  }

  function release() {
    if (!pressed.current) return;
    pressed.current = false;
    setIsDragging(false);
    settle();
  }

  return (
    <div
      className="dial"
      data-dragging={isDragging || undefined}
      {...sliderProps}
      style={{ background: chromeGradient(tint, 20) }}
      onPointerDown={press}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div className="dial-lip" style={{ background: chromeGradient(tint, 200) }} />
      <div
        className="dial-track"
        style={{
          background: `conic-gradient(from ${START}deg, ${ramp.join(', ')}, transparent ${SWEEP}deg), ${chromeGradient(tint, 20)}`,
        }}
      />
      <Ticks shadeFor={(level) => shadeFor(color, level)} />
      <span className="dial-end">0</span>
      <span className="dial-end">{MAX_LEVEL}</span>
      <div className="dial-rim" style={{ background: chromeGradient(tint, 110) }} />
      <div className="dial-face" style={{ background: shade, color: readableInk(shade) }}>
        <strong>{value}</strong>
        <span>{describeLevel(value)}</span>
        {caption && <span>{caption}</span>}
      </div>
      <div className="dial-arm" style={{ transform: `rotate(${angle}deg)` }}>
        {/* Turned back the other way so the light on the knob stays put. */}
        <i
          ref={notchRef}
          style={{
            background: chromeGradient(tint, 20),
            transform: `rotate(${-angle}deg)`,
          }}
        />
      </div>
    </div>
  );
}
