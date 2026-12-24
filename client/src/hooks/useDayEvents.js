import { useCredits } from '@/hooks/useCredits';
import { useTracker } from '@/hooks/useTracker';
import { eventsCovering } from '@/lib/events';

// Lets a pain form tick events on and off for the days it covers.
export function useDayEvents(start, end = start) {
  const { state, dispatch } = useTracker();
  const { canDelete } = useCredits();
  const current = eventsCovering(state.events, start, end);
  const canRemove = (event) =>
    event.start === start && event.end === end && canDelete(event);

  function save(names) {
    for (const name of names) {
      if (current.some((e) => e.name === name)) continue;
      dispatch({
        type: 'eventAdded',
        event: { id: crypto.randomUUID(), name, start, end, note: '' },
      });
    }
    for (const event of current) {
      if (!names.includes(event.name) && canRemove(event))
        dispatch({ type: 'eventDeleted', id: event.id });
    }
  }

  return {
    names: [...new Set(current.map((e) => e.name))],
    locked: current.filter((e) => !canRemove(e)).map((e) => e.name),
    save,
  };
}
