import { useTracker } from '@/hooks/useTracker';

// The event labels someone has made for themselves. It starts empty.
export function useEventNames() {
  const { state, dispatch, isShared } = useTracker();
  // Labels belong to the log's owner. A helper can reuse the names already in it.
  const names = isShared
    ? [...new Set(state.events.map((e) => e.name))]
    : state.settings.eventNames;
  const save = (eventNames) =>
    dispatch({ type: 'settingsChanged', changes: { eventNames } });

  return {
    names,
    canEdit: !isShared,
    remember(name) {
      if (!isShared && !names.includes(name)) save([...names, name]);
    },
    forget: (name) => save(names.filter((n) => n !== name)),
  };
}
