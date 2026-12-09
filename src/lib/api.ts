import { supabase } from '@/lib/supabase';
import type {
  Business,
  BusinessSummary,
  MenuItem,
  Order,
  OrderStatus,
  PlaceOrderInput,
  PlacedOrder,
} from '@/lib/types';

// ---------- raw database row shapes (snake_case) ----------
type HoursRow = { day_of_week: number; open_minute: number; close_minute: number };
type MenuRow = {
  id: string;
  category: string;
  name: string;
  description: string | null;
  price_cents: number;
  is_available: boolean;
  sort_order: number;
};
type BusinessRow = {
  id: string;
  slug: string;
  name: string;
  cuisine: string;
  description: string | null;
  image_url: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  prep_minutes: number;
  accepting_orders: boolean;
  business_hours: HoursRow[] | null;
  menu_items?: MenuRow[] | null;
};
type OrderRow = {
  id: string;
  order_number: number;
  business_id: string;
  customer_name: string;
  status: OrderStatus;
  pickup_at: string;
  subtotal_cents: number;
  note: string | null;
  created_at: string;
  businesses: { name: string } | null;
  order_items: { name: string; quantity: number; unit_price_cents: number }[] | null;
};

// ---------- translating rows into app types ----------
function toSummary(r: BusinessRow): BusinessSummary {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    cuisine: r.cuisine,
    description: r.description,
    imageUrl: r.image_url,
    address: r.address,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
    prepMinutes: r.prep_minutes,
    acceptingOrders: r.accepting_orders,
    hours: (r.business_hours ?? []).map((h) => ({
      dayOfWeek: h.day_of_week,
      openMinute: h.open_minute,
      closeMinute: h.close_minute,
    })),
  };
}

function toMenuItem(r: MenuRow): MenuItem {
  return {
    id: r.id,
    category: r.category,
    name: r.name,
    description: r.description ?? '',
    priceCents: r.price_cents,
    isAvailable: r.is_available,
    sortOrder: r.sort_order,
  };
}

function toOrder(r: OrderRow): Order {
  return {
    id: r.id,
    orderNumber: r.order_number,
    businessId: r.business_id,
    businessName: r.businesses?.name ?? 'Business',
    customerName: r.customer_name,
    status: r.status,
    pickupAt: new Date(r.pickup_at),
    subtotalCents: r.subtotal_cents,
    note: r.note,
    createdAt: new Date(r.created_at),
    items: (r.order_items ?? []).map((i) => ({
      name: i.name,
      quantity: i.quantity,
      unitPriceCents: i.unit_price_cents,
    })),
  };
}

// ---------- errors ----------
/** Turn any error into a sentence that is safe and useful to show a person. */
export function errorMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  if (!msg || /network request failed|failed to fetch|network error|timed out|timeout/i.test(msg)) {
    return 'Something went wrong. Check your internet connection and try again.';
  }
  return msg;
}

function fail(error: { message: string }): never {
  throw new Error(error.message);
}

// ---------- businesses ----------
const BUSINESS_FIELDS =
  'id, slug, name, cuisine, description, image_url, address, latitude, longitude, timezone, prep_minutes, accepting_orders, business_hours(day_of_week, open_minute, close_minute)';
const MENU_FIELDS = 'menu_items(id, category, name, description, price_cents, is_available, sort_order)';

export async function fetchBusinesses(): Promise<BusinessSummary[]> {
  const { data, error } = await supabase.from('businesses').select(BUSINESS_FIELDS).order('name');
  if (error) fail(error);
  return (data as unknown as BusinessRow[]).map(toSummary);
}

export async function fetchBusiness(id: string): Promise<Business> {
  const { data, error } = await supabase
    .from('businesses')
    .select(`${BUSINESS_FIELDS}, ${MENU_FIELDS}`)
    .eq('id', id)
    .maybeSingle();
  if (error) fail(error);
  if (!data) throw new Error('This business could not be found.');
  const row = data as unknown as BusinessRow;
  return { ...toSummary(row), menu: (row.menu_items ?? []).map(toMenuItem) };
}

/** The business this signed-in person owns, if any. */
export async function fetchMyBusiness(userId: string): Promise<BusinessSummary | null> {
  const { data, error } = await supabase
    .from('businesses')
    .select(BUSINESS_FIELDS)
    .eq('owner_id', userId)
    .order('created_at')
    .limit(1);
  if (error) fail(error);
  const rows = data as unknown as BusinessRow[];
  return rows.length ? toSummary(rows[0]) : null;
}

export async function setAcceptingOrders(businessId: string, value: boolean): Promise<void> {
  const { data, error } = await supabase
    .from('businesses')
    .update({ accepting_orders: value })
    .eq('id', businessId)
    .select('id');
  if (error) fail(error);
  if (!data || data.length === 0) throw new Error('You do not have permission to change this business.');
}

// ---------- orders ----------
const ORDER_FIELDS =
  'id, order_number, business_id, customer_name, status, pickup_at, subtotal_cents, note, created_at, businesses(name), order_items(name, quantity, unit_price_cents)';

/** A customer's own orders. (We filter by customer_id ourselves: owners can also see their business's orders.) */
export async function fetchMyOrders(userId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_FIELDS)
    .eq('customer_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) fail(error);
  return (data as unknown as OrderRow[]).map(toOrder);
}

export async function fetchOwnerOrders(businessId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_FIELDS)
    .eq('business_id', businessId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) fail(error);
  return (data as unknown as OrderRow[]).map(toOrder);
}

export async function placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
  const { data, error } = await supabase.rpc('place_order', {
    p_business_id: input.businessId,
    p_pickup_at: input.pickupAt.toISOString(),
    p_customer_name: input.customerName,
    p_note: input.note,
    p_items: input.items.map((i) => ({ menu_item_id: i.menuItemId, quantity: i.quantity })),
  });
  if (error) fail(error);
  const row = data as { id: string; order_number: number; pickup_at: string; subtotal_cents: number };
  return {
    id: row.id,
    orderNumber: row.order_number,
    pickupAt: new Date(row.pickup_at),
    subtotalCents: row.subtotal_cents,
  };
}

export async function cancelOrder(orderId: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_order', { p_order_id: orderId });
  if (error) fail(error);
}

/** Business owners move an order along: pending, confirmed, preparing, ready, picked up (or cancelled). */
export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const { data, error } = await supabase.from('orders').update({ status }).eq('id', orderId).select('id');
  if (error) fail(error);
  if (!data || data.length === 0) throw new Error('You do not have permission to change this order.');
}
