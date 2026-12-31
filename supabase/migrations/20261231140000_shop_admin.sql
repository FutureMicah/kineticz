-- KINETIC shop admin: product catalogue + ecommerce operations.
--
-- The storefront ships with a static catalogue in src/lib/products.ts.
-- This migration adds a database overlay: rows in `products` override or
-- extend that static list (same id = override, new id = new product,
-- status 'hidden' hides it, 'draft' never shows). The admin console at
-- /admin manages products, uploaded images, discount codes, orders and
-- store settings through these tables.
--
-- Safe to run over the existing `orders` table: fulfillment columns are
-- added only if missing.

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------------------------------------------------------------- products
create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  category text not null check (category in ('Footwear', 'Clothing', 'Bags', 'Jewelry', 'Accessories')),
  gender text not null check (gender in ('Women', 'Men', 'Unisex')),
  price integer not null check (price >= 0),
  old_price integer check (old_price is null or old_price >= 0),
  rating numeric(2, 1) not null default 4.5 check (rating >= 0 and rating <= 5),
  reviews integer not null default 0 check (reviews >= 0),
  store text not null default 'KINETIC',
  sizes text[] not null default '{}',
  colors jsonb not null default '[]',
  description text not null default '',
  image_url text,
  status text not null default 'active' check (status in ('active', 'draft', 'hidden')),
  stock integer not null default 0 check (stock >= 0),
  featured boolean not null default false,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Uploaded product images (data URLs). Served publicly via /api/shop/image/$id.
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id text,
  mime text not null,
  data_url text not null,
  alt text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------- ecommerce operations
create table if not exists public.discount_codes (
  code text primary key,
  percent_off integer check (percent_off is null or (percent_off > 0 and percent_off <= 100)),
  amount_off integer check (amount_off is null or amount_off >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.shop_admin_users (
  id uuid primary key default gen_random_uuid(),
  email citext,
  display_name text,
  password_hash text not null,
  role text not null default 'admin' check (role in ('admin', 'owner')),
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id integer primary key check (id = 1),
  store_name text not null default 'KINETIC',
  contact_email text,
  announcement text,
  free_shipping_amount integer check (free_shipping_amount is null or free_shipping_amount >= 0),
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

-- Fulfillment + admin working columns on existing orders.
alter table public.orders add column if not exists fulfillment_status text not null default 'unfulfilled'
  check (fulfillment_status in ('unfulfilled', 'shipped', 'delivered', 'cancelled'));
alter table public.orders add column if not exists tracking_number text;
alter table public.orders add column if not exists tracking_url text;
alter table public.orders add column if not exists admin_note text;

-- --------------------------------------------------------------- updated_at
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch on public.store_settings;
create trigger settings_touch before update on public.store_settings
  for each row execute function public.touch_updated_at();

-- --------------------------------------------------------------------- RLS
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.discount_codes enable row level security;
alter table public.shop_admin_users enable row level security;
alter table public.store_settings enable row level security;

-- Public shopfront may read the live catalogue, uploaded images and settings.
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products
  for select using (status = 'active');

drop policy if exists product_images_public_read on public.product_images;
create policy product_images_public_read on public.product_images
  for select using (true);

drop policy if exists store_settings_public_read on public.store_settings;
create policy store_settings_public_read on public.store_settings
  for select using (true);

-- Everything else (writes, discount codes, admin users, orders) is
-- service-role only: the admin server functions run with supabaseAdmin
-- and the admin cookie, never with the anon key.
grant select on public.products to anon;
grant select on public.product_images to anon;
grant select on public.store_settings to anon;

-- ------------------------------------------------------------------ indexes
create index if not exists products_status_idx on public.products (status);
create index if not exists products_category_idx on public.products (category);
create index if not exists product_images_product_idx on public.product_images (product_id);
create index if not exists discount_codes_active_idx on public.discount_codes (active);

-- ------------------------------------------------------- screenshot receipts
-- Captures sent from the storefront (any page or button that opts in). Masked
-- in the browser before upload, read only by the admin console.
create table if not exists public.shop_screenshot_receipts (
  id text primary key,
  label text not null default 'capture',
  note text,
  page_url text,
  page_path text,
  page_title text,
  viewport text,
  order_ref text,
  masked boolean not null default true,
  masked_values integer not null default 0,
  image_mime text not null default 'image/jpeg',
  image_bytes integer not null default 0,
  image_data_url text not null,
  status text not null default 'new',
  source text,
  captured_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.shop_screenshot_receipts enable row level security;

create index if not exists shop_screenshot_receipts_created_idx
  on public.shop_screenshot_receipts (created_at desc);
create index if not exists shop_screenshot_receipts_status_idx
  on public.shop_screenshot_receipts (status);
