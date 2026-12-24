import { useCredits } from '@/hooks/useCredits';
import { useTracker } from '@/hooks/useTracker';
import { eventsCovering } from '@/lib/events';

// Lets a pain form tick events on and off for the stretches of days it covers.
export function useDayEvents(runs) {
  const { state, dispatch } = useTracker();
  const { canDelete } = useCredits();
  const byRun = runs.map((run) => ({
    ...run,
    events: eventsCovering(state.events, run.start, run.end),
  }));
  const canRemove = (event, { start, end }) =>
    event.start === start && event.end === end && canDelete(event);

  // Ticked only when it covers every day.
  const names = [...new Set(byRun[0].events.map((e) => e.name))].filter((name) =>
    byRun.every((run) => run.events.some((e) => e.name === name)),
  );
  const locked = names.filter((name) =>
    byRun.some((run) => run.events.some((e) => e.name === name && !canRemove(e, run))),
  );

  function save(picked) {
    for (const run of byRun) {
      const { start, end, events } = run;
      for (const name of picked) {
        if (events.some((e) => e.name === name)) continue;
        dispatch({
          type: 'eventAdded',
          event: { id: crypto.randomUUID(), name, start, end, note: '' },
        });
      }
      for (const event of events) {
        const wasUnticked = names.includes(event.name) && !picked.includes(event.name);
        if (wasUnticked && canRemove(event, run))
          dispatch({ type: 'eventDeleted', id: event.id });
      }
    }
  }

  return { names, locked, save };
}
