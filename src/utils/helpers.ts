const SLOT_MINUTES = 15;

export const formatPrice = (n: number) => `$${n.toFixed(2)}`;
export const formatHour = (h: number) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;
export const formatTime = (d: Date) =>
  d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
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

/** 15-minute pickup slots inside business hours, skipping anything sooner than prep time. */
export function pickupSlots(
  day: Date,
  openHour: number,
  closeHour: number,
  prepMinutes: number,
): Date[] {
  const earliest = Date.now() + prepMinutes * 60000;
  const slots: Date[] = [];
  for (let m = openHour * 60; m < closeHour * 60; m += SLOT_MINUTES) {
    const slot = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, m);
    if (slot.getTime() >= earliest) slots.push(slot);
  }
  return slots;
}
