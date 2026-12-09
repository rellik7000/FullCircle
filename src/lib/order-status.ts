import type { OrderStatus } from '@/lib/types';

// One place that knows how order statuses are worded and what comes next.

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Waiting for confirmation',
  confirmed: 'Confirmed',
  preparing: 'Being prepared',
  ready: 'Ready for pickup',
  picked_up: 'Picked up',
  cancelled: 'Cancelled',
};

const ACTIVE: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready'];
export const isActive = (s: OrderStatus) => ACTIVE.includes(s);

/** The button a business owner sees for each status. */
export const NEXT_STEP: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  pending: { to: 'confirmed', label: 'Accept order' },
  confirmed: { to: 'preparing', label: 'Start preparing' },
  preparing: { to: 'ready', label: 'Mark ready' },
  ready: { to: 'picked_up', label: 'Mark picked up' },
};
