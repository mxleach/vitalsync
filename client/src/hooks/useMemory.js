import { useState } from 'react';
import { useTracker } from '@/hooks/useTracker';
import { dayKey } from '@/lib/time';

// Hindsight turns itself on when an entry is for a day that's over. An entry that was
// already there keeps its own setting, unless it's moved to a different past day.
export function useMemory(day, entry = {}) {
  const { now } = useTracker();
  const [choice, setChoice] = useState(null);
  const [notes, setNotes] = useState({
    helped: entry.helped ?? '',
    worsened: entry.worsened ?? '',
  });
  const isPast = day < dayKey(now);
  const isUntouched = Boolean(entry.id) && day === dayKey(entry.at);
  const fromMemory =
    isPast && (choice ?? (isUntouched ? Boolean(entry.fromMemory) : true));

  return {
    isPast,
    value: { fromMemory, ...notes },
    onChange({ fromMemory: next, ...changes }) {
      if (next !== undefined) setChoice(next);
      setNotes({ ...notes, ...changes });
    },
    fields: {
      fromMemory,
      helped: fromMemory ? notes.helped.trim() : '',
      worsened: fromMemory ? notes.worsened.trim() : '',
    },
  };
}
