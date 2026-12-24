// What someone can ask to be told about a log that's shared with them. `needs` is what
// the owner has to be sharing for it to work.
export const RULE_KINDS = [
  { kind: 'painAtLeast', name: 'Pain is at least' },
  { kind: 'painAtMost', name: 'Pain is at most' },
  { kind: 'nothingLogged', name: 'Nothing is logged by' },
  { kind: 'event', name: 'A special event is added', needs: 'notes' },
  { kind: 'medicineTaken', name: 'A medicine is taken', needs: 'medicines' },
  { kind: 'medicineMissed', name: 'A medicine is late by', needs: 'medicines' },
];

export const NEW_RULE = {
  kind: 'painAtLeast',
  level: 8,
  labelId: null,
  hours: 2,
  time: '20:00',
};
