-- =====================================================================
-- DEVELOPMENT ONLY: three fictional demo businesses so the app has something to show.
-- Run in the SQL Editor after 0001_initial_schema.sql.
-- BEFORE REAL USERS: delete them (see docs/SETUP-AND-ONBOARDING.md) and add real businesses.
-- =====================================================================
do $$
declare
  v_abuelas uuid;
  v_sunrise uuid;
  v_wok     uuid;
begin
  if exists (select 1 from public.businesses) then
    raise notice 'Seed skipped: businesses already exist.';
    return;
  end if;

  insert into public.businesses (slug, name, cuisine, description, latitude, longitude, prep_minutes, is_active)
  values ('abuelas', 'Abuela''s Kitchen', 'Mexican', 'Slow-cooked Mexican classics.', 34.0407, -118.2468, 20, true)
  returning id into v_abuelas;

  insert into public.businesses (slug, name, cuisine, description, latitude, longitude, prep_minutes, is_active)
  values ('sunrise', 'Sunrise Bakery', 'Bakery', 'Fresh pastries and coffee, baked every morning.', 34.0736, -118.2400, 15, true)
  returning id into v_sunrise;

  insert into public.businesses (slug, name, cuisine, description, latitude, longitude, prep_minutes, is_active)
  values ('goldenwok', 'Golden Wok', 'Chinese', 'Wok-fired noodles, rice, and dumplings.', 34.0625, -118.2381, 25, true)
  returning id into v_wok;

  -- Hours (minutes after midnight). Abuela's is closed Mondays (day 1) to show closed days.
  insert into public.business_hours (business_id, day_of_week, open_minute, close_minute)
  select v_abuelas, d, 660, 1200 from generate_series(0, 6) d where d <> 1;
  insert into public.business_hours (business_id, day_of_week, open_minute, close_minute)
  select v_sunrise, d, 420, 900 from generate_series(0, 6) d;
  insert into public.business_hours (business_id, day_of_week, open_minute, close_minute)
  select v_wok, d, 660, 1260 from generate_series(0, 6) d;

  insert into public.menu_items (business_id, category, name, description, price_cents, sort_order) values
    (v_abuelas, 'Mains',  'Carnitas tacos',      'Three slow-braised pork tacos with onion and cilantro.', 1250, 1),
    (v_abuelas, 'Mains',  'Chicken enchiladas',  'Corn tortillas, salsa verde, queso fresco.',             1400, 2),
    (v_abuelas, 'Drinks', 'Horchata',            'House-made rice and cinnamon drink.',                     400, 3),
    (v_abuelas, 'Drinks', 'Jamaica agua fresca', 'Chilled hibiscus tea.',                                   400, 4),
    (v_sunrise, 'Pastries', 'Butter croissant',  'Baked fresh every morning.',                              375, 1),
    (v_sunrise, 'Pastries', 'Guava pastelito',   'Flaky pastry with guava and cream cheese.',               350, 2),
    (v_sunrise, 'Coffee',   'Latte',             'Double shot with steamed milk.',                          475, 3),
    (v_sunrise, 'Coffee',   'Cold brew',         'Steeped for 18 hours.',                                   450, 4),
    (v_wok, 'Mains', 'Kung pao chicken',         'Peanuts, chili, and scallion over rice.',                1350, 1),
    (v_wok, 'Mains', 'Beef chow fun',            'Wide rice noodles, wok-charred beef.',                   1450, 2),
    (v_wok, 'Sides', 'Pork dumplings (6)',       'Pan-fried with ginger soy dip.',                          800, 3),
    (v_wok, 'Sides', 'Hot and sour soup',        'Tofu, mushroom, and bamboo shoots.',                      550, 4);
end $$;
