-- Run this in Supabase SQL editor once.

-- === PERSONAL FOOD DATABASE ===
-- Teach it once, reuse forever. This is the core of CalorieBro.
create table foods (
  id uuid primary key default gen_random_uuid(),
  name text not null,                    -- canonical: "dal tadka"
  aliases text[] default '{}',           -- ["dal", "tadka dal", "maa ki dal"]
  unit text not null,                    -- "katori","roti","cup","piece","g","ml","tsp","tbsp","glass","pack"
  unit_qty numeric not null default 1,   -- macros are per this many units
  kcal numeric not null,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  fiber numeric not null default 0,
  is_seed boolean default false,
  times_used int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index foods_name_idx on foods (lower(name));
create index foods_used_idx on foods (times_used desc);

-- === MEALS LOGGED ===
create table meals (
  id uuid primary key default gen_random_uuid(),
  logged_at timestamptz not null default now(),
  meal_type text check (meal_type in ('breakfast','lunch','snack','dinner','other')),
  photo_url text,                        -- optional visual diary
  items jsonb not null,                  -- [{food_id, name, qty, unit, kcal, p, c, f, fiber}]
  total_kcal numeric not null,
  total_p numeric not null,
  total_c numeric not null,
  total_f numeric not null,
  total_fiber numeric not null,
  raw_input text,
  note text,
  created_at timestamptz default now()
);

create index meals_logged_at_idx on meals (logged_at desc);

-- === GOALS (solo use) ===
create table daily_goals (
  id int primary key default 1,
  kcal numeric default 2200,
  protein numeric default 130,
  carbs numeric default 250,
  fat numeric default 70,
  fiber numeric default 35,
  email text,
  updated_at timestamptz default now()
);

insert into daily_goals (id, email) values (1, 'your-email@example.com')
on conflict (id) do nothing;

-- === OPTIONAL TRACKERS ===
create table weights (
  id uuid primary key default gen_random_uuid(),
  kg numeric not null,
  logged_at date not null default current_date
);

create table water_log (
  logged_on date primary key default current_date,
  glasses int default 0
);

-- === SEED COMMON INDIAN FOODS ===
-- Starter DB so day 1 isn't painful. All values per unit shown.
-- Edit freely — your ghar ki dal ≠ hotel dal.
insert into foods (name, aliases, unit, unit_qty, kcal, protein, carbs, fat, fiber, is_seed) values
  ('roti', array['chapati','phulka'], 'roti', 1, 104, 3.1, 18, 2.5, 2.7, true),
  ('paratha plain', array['paratha'], 'piece', 1, 180, 4, 24, 7, 2.5, true),
  ('aloo paratha', array['alu paratha'], 'piece', 1, 280, 6, 36, 12, 3.5, true),
  ('rice cooked', array['chawal','plain rice','steamed rice'], 'cup', 1, 205, 4.3, 45, 0.4, 0.6, true),
  ('jeera rice', array[]::text[], 'cup', 1, 230, 4.5, 44, 4, 0.8, true),
  ('dal tadka', array['dal','tadka dal','yellow dal'], 'katori', 1, 150, 9, 20, 4, 6, true),
  ('rajma', array['rajma curry'], 'katori', 1, 200, 11, 28, 5, 8, true),
  ('chole', array['chana masala','chickpea curry'], 'katori', 1, 210, 10, 28, 7, 8, true),
  ('paneer sabzi', array['paneer curry','paneer butter masala'], 'katori', 1, 280, 14, 10, 22, 2, true),
  ('mixed veg sabzi', array['sabzi','veg curry'], 'katori', 1, 120, 3, 12, 7, 4, true),
  ('curd', array['dahi','yogurt'], 'katori', 1, 90, 5, 6, 5, 0, true),
  ('raita', array[]::text[], 'katori', 1, 80, 4, 7, 4, 0.5, true),
  ('ghee', array[]::text[], 'tsp', 1, 45, 0, 0, 5, 0, true),
  ('oil', array['cooking oil','refined oil'], 'tsp', 1, 40, 0, 0, 4.5, 0, true),
  ('milk', array['doodh'], 'glass', 1, 150, 8, 12, 8, 0, true),
  ('tea with milk sugar', array['chai','milk tea'], 'cup', 1, 80, 2, 10, 3, 0, true),
  ('coffee with milk sugar', array['milk coffee'], 'cup', 1, 90, 3, 11, 3.5, 0, true),
  ('egg boiled', array['boiled egg','egg'], 'piece', 1, 78, 6.3, 0.6, 5.3, 0, true),
  ('egg omelette 2 eggs', array['omelette','2 egg omelette'], 'piece', 1, 220, 13, 1, 17, 0, true),
  ('banana', array['kela'], 'piece', 1, 105, 1.3, 27, 0.4, 3.1, true),
  ('apple', array['seb'], 'piece', 1, 95, 0.5, 25, 0.3, 4.4, true),
  ('almonds', array['badam'], 'piece', 10, 70, 2.6, 2.6, 6, 1.5, true),
  ('idli', array[]::text[], 'piece', 1, 58, 2, 12, 0.4, 0.8, true),
  ('dosa plain', array['dosa'], 'piece', 1, 170, 4, 28, 5, 1.2, true),
  ('poha', array[]::text[], 'katori', 1, 180, 4, 28, 6, 2, true),
  ('upma', array[]::text[], 'katori', 1, 200, 5, 30, 7, 2, true),
  ('maggi', array['noodles','maggi noodles'], 'pack', 1, 320, 7, 42, 13, 2, true),
  ('samosa', array[]::text[], 'piece', 1, 260, 4, 30, 14, 2, true),
  ('pani puri', array['golgappa','puchka'], 'piece', 6, 150, 3, 25, 4, 2, true),
  ('water', array['paani'], 'glass', 1, 0, 0, 0, 0, 0, true);
