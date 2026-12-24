import { useState } from 'react';
import { useShade } from '@/hooks/useShade';
import { useTracker } from '@/hooks/useTracker';
import { readableInk } from '@/lib/color';
import { captionsFor } from '@/lib/severity';
import CaptionEditor from './CaptionEditor';

export default function LevelGuide({ color, value, onChange }) {
  const { state, isShared } = useTracker();
  const { shadeFor } = useShade();
  const captions = captionsFor(state.settings);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  // 6.5 sits between two descriptions, so it marks both.
  const isCurrent = (level) => level === Math.floor(value) || level === Math.ceil(value);

  return (
    <div className="level-guide">
      <div className="level-now">
        <p>{captions[Math.floor(value)]}</p>
        <button
          type="button"
          className="text-button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Hide levels' : 'All levels'}
        </button>
      </div>
      {open && (
        <>
          {editing ? (
            <CaptionEditor />
          ) : (
            <ol start="0">
              {captions.map((text, level) => {
                const background = shadeFor(color, level);
                return (
                  <li key={level}>
                    <button
                      type="button"
                      aria-pressed={isCurrent(level)}
                      onClick={() => onChange(level)}
                    >
                      <b style={{ background, color: readableInk(background) }}>
                        {level}
                      </b>
                      {text}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          {!isShared && (
            <button
              type="button"
              className="text-button"
              onClick={() => setEditing(!editing)}
            >
              {editing ? 'Done editing' : 'Edit captions'}
            </button>
          )}
          {!editing && !isShared && (
            <p className="muted">
              The usual 0 to 10, with a line for what each number means. More on why in
              Settings.
            </p>
          )}
        </>
      )}
    </div>
  );
}
