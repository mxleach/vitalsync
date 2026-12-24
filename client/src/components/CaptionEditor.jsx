import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { captionsFor, originalCaptions } from '@/lib/severity';
import CaptionSetPicker from './CaptionSetPicker';

const MAX_LENGTH = 200;

function CaptionRow({ level, caption, original, onSave }) {
  const [text, setText] = useState(caption);

  function save() {
    const next = text.trim();
    // Clearing a caption brings the original back.
    setText(next || original);
    onSave(level, next);
  }

  function handleKeyDown(e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    e.currentTarget.blur();
  }

  return (
    <li>
      <b>{level}</b>
      <textarea
        rows="2"
        aria-label={`Caption for level ${level}`}
        maxLength={MAX_LENGTH}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        onKeyDown={handleKeyDown}
      />
    </li>
  );
}

export default function CaptionEditor() {
  const { state, dispatch, notify } = useTracker();
  const { captionSet, levelCaptions } = state.settings;
  const originals = originalCaptions(state.settings);
  const edits = levelCaptions[captionSet] ?? {};

  function saveEdits(next) {
    dispatch({
      type: 'settingsChanged',
      changes: { levelCaptions: { ...levelCaptions, [captionSet]: next } },
    });
  }

  function saveCaption(level, text) {
    const next = { ...edits };
    if (text && text !== originals[level]) next[level] = text;
    else delete next[level];
    saveEdits(next);
  }

  function resetAll() {
    saveEdits({});
    notify('Original captions restored');
  }

  return (
    <div className="caption-editor">
      <CaptionSetPicker />
      <p className="muted">
        Make each number mean something to you. Past entries keep their numbers, so big
        changes make old and new levels harder to compare.
      </p>
      <ol start="0">
        {captionsFor(state.settings).map((caption, level) => (
          <CaptionRow
            key={`${captionSet}-${level}-${caption}`}
            level={level}
            caption={caption}
            original={originals[level]}
            onSave={saveCaption}
          />
        ))}
      </ol>
      {Object.keys(edits).length > 0 && (
        <button type="button" className="text-button" onClick={resetAll}>
          Restore original captions
        </button>
      )}
    </div>
  );
}
