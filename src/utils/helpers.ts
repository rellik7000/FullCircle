import type { BusinessHours } from '@/lib/types';

const SLOT_MINUTES = 15;

export const formatPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/** 660 -> "11am", 810 -> "1:30pm", 1440 -> "12am" */
export function formatMinuteOfDay(minute: number) {
  const h24 = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  const h12 = h24 % 12 || 12;
  const suffix = h24 < 12 ? 'am' : 'pm';
  return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

export const formatTime = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const formatFullDay = (d: Date) =>
  d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
export const formatDay = (d: Date, index: number) =>
  index === 0
    ? 'Today'
    : index === 1
      ? 'Tomorrow'
      : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

/** Midnight-anchored dates for today plus the next (count - 1) days. */
export function nextDays(count = 7): Date[] {
  const now = new Date();
  return Array.from(
    { length: count },
    (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i),
  );
}

export const hoursFor = (hours: BusinessHours[], day: Date) => hours.find((h) => h.dayOfWeek === day.getDay());

/** "Open 11am to 8pm", or "Closed today". */
export function hoursLabel(hours: BusinessHours[], day = new Date()) {
  const h = hoursFor(hours, day);
  return h ? `Open ${formatMinuteOfDay(h.openMinute)} to ${formatMinuteOfDay(h.closeMinute)}` : 'Closed today';
}

/**
 * 15-minute pickup slots for one day, inside that weekday's opening hours,
 * skipping anything sooner than the prep time. No hours for that weekday = closed = no slots.
 * (The database re-checks all of this when the order is placed.)
 */
export function pickupSlots(day: Date, hours: BusinessHours[], prepMinutes: number): Date[] {
  const h = hoursFor(hours, day);
  if (!h) return [];
  const earliest = Date.now() + prepMinutes * 60000;
  const slots: Date[] = [];
  for (let m = h.openMinute; m < h.closeMinute; m += SLOT_MINUTES) {
    const slot = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, m);
    if (slot.getTime() >= earliest) slots.push(slot);
  }
  return slots;
}
