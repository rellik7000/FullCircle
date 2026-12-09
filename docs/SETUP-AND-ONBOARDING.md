# Full Circle: setup, onboarding and launch checklist

This file is the "operations manual" for the project. Keep it up to date.

## 1. One-time Supabase setup (per environment)

Use TWO Supabase projects: one for development (safe to break) and one for production (real people).

1. Dashboard > SQL Editor > New query > paste `supabase/migrations/0001_initial_schema.sql` > Run.
2. Development project only: run `supabase/seed.sql` to get three demo businesses.
3. Dashboard > Authentication: decide whether "Confirm email" is on. ON for production, OFF is fine for development.
4. Put the project's URL and publishable key in `.env` (or `src/lib/supabase.ts`). Never use the secret key in the app.

Every future database change is a NEW numbered file (`0002_...sql`). Never edit a migration that has
already been run on production. Run the same file on development first, then production.

## 2. Onboarding a real business (done by you, in the SQL Editor)

1. The owner downloads the app and creates an account with their email.
2. Find their id: `select id, email from auth.users where email = 'owner@example.com';`
3. Create the business (hidden from the app until step 6):

```sql
insert into public.businesses
  (owner_id, slug, name, cuisine, description, address, latitude, longitude, timezone, prep_minutes)
values
  ('OWNER-ID', 'casa-example', 'Casa Example', 'Mexican', 'Short description.',
   '123 Main St', 34.0522, -118.2437, 'America/Los_Angeles', 20)
returning id;
```

   - `slug`: lowercase letters, numbers and dashes only; must be unique.
   - `timezone`: the business's own IANA timezone. Pickup hours are checked in THIS timezone.
   - Get latitude and longitude by right-clicking the place in Google Maps.

4. Opening hours: `day_of_week` 0 = Sunday ... 6 = Saturday. Minutes after midnight (660 = 11:00, 1200 = 20:00).
   Leave a day out to mean closed.

```sql
insert into public.business_hours (business_id, day_of_week, open_minute, close_minute)
select 'BUSINESS-ID', d, 660, 1200 from generate_series(0, 6) d where d <> 1;  -- closed Mondays
```

5. Menu. Prices are whole cents ($12.50 = 1250):

```sql
insert into public.menu_items (business_id, category, name, description, price_cents, sort_order) values
  ('BUSINESS-ID', 'Mains', 'Carnitas tacos', 'Three tacos with onion and cilantro.', 1250, 1);
```

6. Go live: `update public.businesses set is_active = true where id = 'BUSINESS-ID';`
   To hide a business again, set it to false.

The owner then signs in, opens Account > "Open incoming orders", and keeps that screen open during service.

## 3. Before real users: remove the demo data

```sql
delete from public.orders  where business_id in (select id from public.businesses where owner_id is null);
delete from public.businesses where owner_id is null;   -- hours and menu items go with them
```

## 4. Test checklist (use two phones or two accounts)

- Customer: sign up, browse, add items, pick a time, place an order. Order appears in Orders tab as "Waiting for confirmation".
- Owner: incoming orders shows it within ~10 seconds. Accept > Start preparing > Mark ready > Mark picked up. Customer sees each change within ~20 seconds.
- Customer cancels a pending order. Customer cannot cancel after the owner accepts.
- Owner pauses orders: customers see "not taking orders" and cannot check out.
- Try a closed day and a time outside opening hours: no slots are shown, and the server also refuses.
- Turn on the authenticator app for an account, sign out, sign in: the 6-digit code step appears.

## 5. What is still needed before a public launch

Roughly in order of importance:

1. Payments (Stripe) or an explicit "pay at pickup" policy that you and the businesses accept. Today the app records orders; it does not take money.
2. Push notifications: owners must be told about new orders when the app is closed; customers when an order is ready. (Today the owner screen only refreshes while it is open.)
3. Menu and hours editor for owners (today you edit them in SQL).
4. Photo upload (Supabase Storage) so businesses can add their own pictures.
5. Legal and store requirements: privacy policy, terms, in-app account deletion (App Store requires it for apps with accounts; check the current review guidelines), allergen/food-safety wording agreed with each business.
6. Error monitoring (for example Sentry), a support email, and a way to reach a business when an order has a problem.
7. Developer accounts and builds: Apple Developer Program, Google Play Console, and EAS Build/Submit.
8. Backups and a tested recovery plan for the production database.
