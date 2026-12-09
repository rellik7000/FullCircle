// The shapes of data the APP works with (camelCase, friendly types such as Date).
// The database uses snake_case; lib/api.ts translates between the two.

export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'picked_up' | 'cancelled';

// dayOfWeek: 0 = Sunday ... 6 = Saturday. Times are minutes after local midnight (660 = 11:00am).
export type BusinessHours = { dayOfWeek: number; openMinute: number; closeMinute: number };

export type MenuItem = {
  id: string;
  category: string;
  name: string;
  description: string;
  priceCents: number; // money is always whole cents: $12.50 = 1250
  isAvailable: boolean;
  sortOrder: number;
};

// What the home list and map need.
export type BusinessSummary = {
  id: string;
  slug: string;
  name: string;
  cuisine: string;
  description: string | null;
  imageUrl: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  prepMinutes: number;
  acceptingOrders: boolean;
  hours: BusinessHours[];
};

// A full business, with its menu (loaded when you open one).
export type Business = BusinessSummary & { menu: MenuItem[] };

export type OrderLine = { name: string; quantity: number; unitPriceCents: number };

export type Order = {
  id: string;
  orderNumber: number;
  businessId: string;
  businessName: string;
  customerName: string;
  status: OrderStatus;
  pickupAt: Date;
  subtotalCents: number;
  note: string | null;
  createdAt: Date;
  items: OrderLine[];
};

// What the app SENDS when placing an order. Prices are deliberately absent: the server prices the cart.
export type PlaceOrderInput = {
  businessId: string;
  pickupAt: Date;
  customerName: string;
  note: string | null;
  items: { menuItemId: string; quantity: number }[];
};

export type PlacedOrder = { id: string; orderNumber: number; pickupAt: Date; subtotalCents: number };
