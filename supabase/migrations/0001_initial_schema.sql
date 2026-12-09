-- =====================================================================
-- Full Circle: initial database schema
-- Run once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe order: this file first, then (development only) supabase/seed.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Types
-- ---------------------------------------------------------------------
create type public.order_status as enum
  ('pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'cancelled');

-- ---------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------

-- One row per signed-up person. Supabase keeps passwords in auth.users;
-- this table holds app-level facts about them. Created automatically by a trigger below.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  phone       text,
  created_at  timestamptz not null default now()
);

-- One row per business. Whoever owns it is businesses.owner_id (no separate "role" needed).
create table public.businesses (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid references public.profiles (id) on delete set null,
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name              text not null check (char_length(name) between 1 and 80),
  cuisine           text not null check (char_length(cuisine) between 1 and 40),
  description       text check (char_length(description) <= 500),
  image_url         text,
  address           text,
  latitude          double precision check (latitude between -90 and 90),
  longitude         double precision check (longitude between -180 and 180),
  timezone          text not null default 'America/Los_Angeles',   -- IANA name, e.g. 'America/New_York'
  prep_minutes      integer not null default 20 check (prep_minutes between 0 and 240),
  is_active         boolean not null default false,  -- YOU control this (approval). Hidden from the app until true.
  accepting_orders  boolean not null default true,   -- THE OWNER controls this ("pause orders").
  created_at        timestamptz not null default now()
);
create index businesses_owner_idx on public.businesses (owner_id);

-- Opening hours: at most one row per business per weekday. No row = closed that day.
-- day_of_week: 0 = Sunday ... 6 = Saturday (same as JavaScript's getDay()).
-- Times are minutes after local midnight (660 = 11:00, 1200 = 20:00).
create table public.business_hours (
  business_id  uuid not null references public.businesses (id) on delete cascade,
  day_of_week  smallint not null check (day_of_week between 0 and 6),
  open_minute  smallint not null check (open_minute between 0 and 1439),
  close_minute smallint not null check (close_minute between 1 and 1440),
  primary key (business_id, day_of_week),
  check (close_minute > open_minute)
);

-- Money is stored as whole cents (integer) to avoid floating-point errors: $12.50 = 1250.
create table public.menu_items (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses (id) on delete cascade,
  category      text not null check (char_length(category) between 1 and 40),
  name          text not null check (char_length(name) between 1 and 100),
  description   text check (char_length(description) <= 300),
  price_cents   integer not null check (price_cents >= 0),
  image_url     text,
  is_available  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);
create index menu_items_business_idx on public.menu_items (business_id);

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    integer generated always as identity unique,   -- the short "#1042" people say out loud
  business_id     uuid not null references public.businesses (id),
  customer_id     uuid references public.profiles (id) on delete set null,  -- kept if the account is deleted
  customer_name   text not null,
  status          public.order_status not null default 'pending',
  pickup_at       timestamptz not null,
  subtotal_cents  integer not null check (subtotal_cents >= 0),
  note            text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index orders_business_idx on public.orders (business_id, created_at desc);
create index orders_customer_idx on public.orders (customer_id, created_at desc);

-- A SNAPSHOT of what was bought: name and price are copied at order time,
-- so later menu edits never change past orders.
create table public.order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  menu_item_id      uuid references public.menu_items (id) on delete set null,
  name              text not null,
  unit_price_cents  integer not null check (unit_price_cents >= 0),
  quantity          integer not null check (quantity between 1 and 50)
);
create index order_items_order_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------
-- 3. Helper functions and triggers
-- ---------------------------------------------------------------------

-- Create a profile row whenever someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill: accounts created BEFORE this migration (for example your early test accounts)
-- never ran the trigger above, so give them a profile row too.
insert into public.profiles (id, full_name)
select u.id, u.raw_user_meta_data ->> 'full_name'
from auth.users u
on conflict (id) do nothing;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- "Is the signed-in person the owner of this business?" Used by the security rules below.
create function public.is_business_owner(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.businesses b
    where b.id = p_business_id and b.owner_id = (select auth.uid())
  );
$$;


-- "Has this person finished every sign-in step they owe?"
-- True if they have no authenticator app set up, OR their session has passed the 6-digit code
-- (aal2). Used by the security rules so a stolen password alone cannot read orders or edit a business.
create function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = (select auth.uid()) and f.status = 'verified'
      );
$$;

-- ---------------------------------------------------------------------
-- 4. Placing and cancelling orders (the ONLY way to create an order)
-- ---------------------------------------------------------------------
-- The app never inserts into orders directly. It calls place_order(), which
-- re-checks everything on the server and calculates prices from the database,
-- so a modified app cannot change a price, order from a closed shop, etc.
create function public.place_order(
  p_business_id    uuid,
  p_pickup_at      timestamptz,
  p_customer_name  text,
  p_note           text,
  p_items          jsonb          -- [{ "menu_item_id": "...", "quantity": 2 }, ...]
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_name      text := btrim(coalesce(p_customer_name, ''));
  v_biz       public.businesses;
  v_local     timestamp;
  v_minute    integer;
  v_subtotal  integer;
  v_found     integer;
  v_order     public.orders;
begin
  if v_uid is null then
    raise exception 'Please sign in to place an order.' using errcode = '28000';
  end if;
  if not public.mfa_satisfied() then
    raise exception 'Please finish two-step verification to continue.' using errcode = '28000';
  end if;
  if v_name = '' or char_length(v_name) > 80 then
    raise exception 'Please enter a name for the order (80 characters or fewer).' using errcode = '22023';
  end if;
  if p_note is not null and char_length(p_note) > 300 then
    raise exception 'The note is too long (300 characters maximum).' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 40 then
    raise exception 'Your cart is empty or too large.' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where coalesce((e ->> 'quantity')::int, 0) not between 1 and 50
  ) then
    raise exception 'Each item needs a quantity between 1 and 50.' using errcode = '22023';
  end if;

  select * into v_biz from public.businesses where id = p_business_id and is_active;
  if not found then
    raise exception 'This business is not available.' using errcode = '22023';
  end if;
  if not v_biz.accepting_orders then
    raise exception 'This business is not taking orders right now.' using errcode = '22023';
  end if;

  -- Pickup time: not sooner than the prep time, not more than 7 days away.
  if p_pickup_at < now() + make_interval(mins => v_biz.prep_minutes) - interval '1 minute' then
    raise exception 'That pickup time is too soon. Please choose a later time.' using errcode = '22023';
  end if;
  if p_pickup_at > now() + interval '7 days' then
    raise exception 'Pickup time is too far ahead. Please choose a time within 7 days.' using errcode = '22023';
  end if;

  -- ...and inside opening hours, measured in the BUSINESS's local time.
  v_local  := p_pickup_at at time zone v_biz.timezone;
  v_minute := extract(hour from v_local)::int * 60 + extract(minute from v_local)::int;
  if not exists (
    select 1 from public.business_hours h
    where h.business_id = v_biz.id
      and h.day_of_week = extract(dow from v_local)::int
      and v_minute >= h.open_minute
      and v_minute <  h.close_minute
  ) then
    raise exception 'The business is closed at that time. Please choose another pickup time.' using errcode = '22023';
  end if;

  -- Price the cart from the DATABASE (never from the phone).
  select coalesce(sum(mi.price_cents * q.qty), 0), count(*)
    into v_subtotal, v_found
  from (
    select (e ->> 'menu_item_id')::uuid as item_id, (e ->> 'quantity')::int as qty
    from jsonb_array_elements(p_items) e
  ) q
  join public.menu_items mi
    on mi.id = q.item_id and mi.business_id = v_biz.id and mi.is_available;

  if v_found <> jsonb_array_length(p_items) then
    raise exception 'Some items are no longer available. Please review your cart.' using errcode = '22023';
  end if;

  insert into public.orders (business_id, customer_id, customer_name, pickup_at, subtotal_cents, note)
  values (v_biz.id, v_uid, v_name, p_pickup_at, v_subtotal, nullif(btrim(coalesce(p_note, '')), ''))
  returning * into v_order;

  insert into public.order_items (order_id, menu_item_id, name, unit_price_cents, quantity)
  select v_order.id, mi.id, mi.name, mi.price_cents, q.qty
  from (
    select (e ->> 'menu_item_id')::uuid as item_id, (e ->> 'quantity')::int as qty
    from jsonb_array_elements(p_items) e
  ) q
  join public.menu_items mi
    on mi.id = q.item_id and mi.business_id = v_biz.id and mi.is_available;

  return v_order;
end;
$$;

-- A customer may cancel their own order until the business confirms it.
create function public.cancel_order(p_order_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  if not public.mfa_satisfied() then
    raise exception 'Please finish two-step verification to continue.' using errcode = '28000';
  end if;
  update public.orders
     set status = 'cancelled'
   where id = p_order_id
     and customer_id = auth.uid()
     and status = 'pending'
  returning * into v_order;

  if not found then
    raise exception 'This order can no longer be cancelled. Please contact the business.' using errcode = '22023';
  end if;
  return v_order;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Security: Row Level Security (RLS) + privileges
-- ---------------------------------------------------------------------
-- Rule of thumb: the phone is untrusted. The database itself decides who may see
-- or change each row. Anything not explicitly allowed below is denied.

alter table public.profiles       enable row level security;
alter table public.businesses     enable row level security;
alter table public.business_hours enable row level security;
alter table public.menu_items     enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;

-- Start from nothing, then grant only what the app needs (least privilege).
revoke all on all tables in schema public from anon, authenticated;

grant select on public.businesses, public.business_hours, public.menu_items to anon, authenticated;
grant select on public.profiles, public.orders, public.order_items to authenticated;
grant insert, update, delete on public.business_hours, public.menu_items to authenticated;
-- Column-level grants: people can edit ONLY these columns (never role-like or ownership columns).
grant update (full_name, phone) on public.profiles to authenticated;
grant update (name, cuisine, description, image_url, address, latitude, longitude, prep_minutes, accepting_orders)
  on public.businesses to authenticated;
grant update (status) on public.orders to authenticated;

-- profiles: you can see and edit only your own.
create policy "Read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- businesses: everyone sees active ones; owners also see (and edit) their own.
create policy "Read active or own businesses" on public.businesses
  for select to anon, authenticated
  using (is_active or owner_id = (select auth.uid()));
create policy "Owners update their business" on public.businesses
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- business_hours and menu_items: visible when the business is; only the owner can change them.
create policy "Read hours of visible businesses" on public.business_hours
  for select to anon, authenticated
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and (b.is_active or b.owner_id = (select auth.uid()))
  ));
create policy "Owners manage hours" on public.business_hours
  for all to authenticated
  using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

create policy "Read menu of visible businesses" on public.menu_items
  for select to anon, authenticated
  using (exists (
    select 1 from public.businesses b
    where b.id = business_id and (b.is_active or b.owner_id = (select auth.uid()))
  ));
create policy "Owners manage menu" on public.menu_items
  for all to authenticated
  using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

-- orders: customers see their own; owners see their business's. No insert policy on purpose
-- (orders are created only by place_order). Owners may update the status column only.
create policy "Customers read own orders" on public.orders
  for select to authenticated using (customer_id = (select auth.uid()));
create policy "Owners read their orders" on public.orders
  for select to authenticated using (public.is_business_owner(business_id));
create policy "Owners update order status" on public.orders
  for update to authenticated
  using (public.is_business_owner(business_id)) with check (public.is_business_owner(business_id));

create policy "Read items of visible orders" on public.order_items
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id
      and (o.customer_id = (select auth.uid()) or public.is_business_owner(o.business_id))
  ));


-- Two-step verification enforced IN THE DATABASE. "Restrictive" policies are AND-ed with all the
-- rules above: even if another rule says yes, these must also say yes.
create policy "Require 2-step for profiles"    on public.profiles    as restrictive for all to authenticated
  using (public.mfa_satisfied()) with check (public.mfa_satisfied());
create policy "Require 2-step for orders"      on public.orders      as restrictive for all to authenticated
  using (public.mfa_satisfied()) with check (public.mfa_satisfied());
create policy "Require 2-step for order items" on public.order_items as restrictive for all to authenticated
  using (public.mfa_satisfied()) with check (public.mfa_satisfied());
-- Business data is public to read, so only WRITES need the second step.
create policy "Require 2-step to edit business"       on public.businesses     as restrictive for update to authenticated using (public.mfa_satisfied());
create policy "Require 2-step to add hours"           on public.business_hours as restrictive for insert to authenticated with check (public.mfa_satisfied());
create policy "Require 2-step to edit hours"          on public.business_hours as restrictive for update to authenticated using (public.mfa_satisfied());
create policy "Require 2-step to delete hours"        on public.business_hours as restrictive for delete to authenticated using (public.mfa_satisfied());
create policy "Require 2-step to add menu items"      on public.menu_items     as restrictive for insert to authenticated with check (public.mfa_satisfied());
create policy "Require 2-step to edit menu items"     on public.menu_items     as restrictive for update to authenticated using (public.mfa_satisfied());
create policy "Require 2-step to delete menu items"   on public.menu_items     as restrictive for delete to authenticated using (public.mfa_satisfied());

-- Who may call which function.
revoke all on function public.place_order(uuid, timestamptz, text, text, jsonb) from public, anon;
grant execute on function public.place_order(uuid, timestamptz, text, text, jsonb) to authenticated;
revoke all on function public.cancel_order(uuid) from public, anon;
grant execute on function public.cancel_order(uuid) to authenticated;
revoke all on function public.is_business_owner(uuid) from public, anon;
grant execute on function public.is_business_owner(uuid) to authenticated;
revoke all on function public.mfa_satisfied() from public, anon;
grant execute on function public.mfa_satisfied() to authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. Live updates (used by the owner dashboard later)
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.orders;
