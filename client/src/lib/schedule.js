import { MINUTE, timestampFor } from './time.js';

export function remindersForDay({ medicines, doses, snoozed }, day, now) {
  const weekday = new Date(timestampFor(day, '12:00')).getDay();

  return (
    medicines
      .filter((m) => m.kind === 'scheduled' && !m.archived && m.days.includes(weekday))
      .flatMap((medicine) =>
        medicine.times.map((time) => {
          const slot = `${day}|${time}`;
          const key = `${medicine.id}|${slot}`;
          const dueAt = timestampFor(day, time);
          const snoozedUntil = snoozed[key] ?? 0;
          const dose = doses.find((d) => d.medicineId === medicine.id && d.slot === slot);
          const status =
            dose?.status ?? (now >= Math.max(dueAt, snoozedUntil) ? 'due' : 'upcoming');
          return { key, slot, medicine, dueAt, snoozedUntil, dose, status };
        }),
      )
      // A medicine added at 3pm shouldn't be marked late for 8am.
      .filter((r) => r.dose || r.dueAt >= r.medicine.createdAt)
      .sort((a, b) => a.dueAt - b.dueAt)
  );
}

export function createDose(medicine, { takenAt, slot = null, status = 'taken', reason }) {
  const asksLater = medicine.checkInMinutes > 0 && status === 'taken';
  return {
    id: crypto.randomUUID(),
    medicineId: medicine.id,
    name: medicine.name,
    dosage: medicine.dosage,
    reason: reason ?? medicine.reason,
    takenAt,
    slot,
    status,
    checkInMinutes: medicine.checkInMinutes,
    checkInLimit: medicine.checkInLimit,
    checkIns: [],
    nextCheckInAt: asksLater
      ? Math.max(takenAt + medicine.checkInMinutes * MINUTE, Date.now())
      : null,
  };
}

export function lastTaken(doses, medicineId) {
  return doses
    .filter((d) => d.medicineId === medicineId && d.status === 'taken')
    .reduce((latest, d) => (!latest || d.takenAt > latest.takenAt ? d : latest), null);
}

// A medicine can set its own limit. Otherwise the one in Settings applies.
export function isLastCheckIn(dose, settings) {
  const limit = dose.checkInLimit ?? settings.checkInLimit;
  return limit > 0 && dose.checkIns.length + 1 >= limit;
}
