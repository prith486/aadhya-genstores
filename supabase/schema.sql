-- Adhya Fancy & General Store — Supabase Schema, Storage Bucket & RLS Policies
-- Run once in Supabase Dashboard -> SQL Editor.
-- Prerequisite: Enable Firebase Third-Party Auth in Supabase:
--   Authentication -> Sign In / Providers -> Add Provider -> Firebase
--   Project ID: gen-lang-client-0036685721

-- 1. Authorized store admins (synced with your owner/staff Gmail list)
create table if not exists public.store_admins (
  email text primary key check (email = lower(email) and position('@' in email) > 1),
  role text not null default 'staff' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);

-- Seed primary and co-owner accounts
insert into public.store_admins (email, role)
values
  ('mailmind46@gmail.com', 'owner'),
  ('prithvisherikar59@gmail.com', 'owner')
on conflict (email) do update set role = excluded.role;

-- 2. Live storefront products table (shared price, stock & uploaded photo URL)
create table if not exists public.products (
  id integer primary key,
  sku text unique not null,
  name text not null,
  category text not null default '',
  mrp numeric(10, 2) not null default 0 check (mrp >= 0),
  price numeric(10, 2) not null default 0 check (price >= 0),
  price_on_request boolean not null default true,
  in_stock boolean not null default true,
  available_stock integer not null default 0 check (available_stock >= 0),
  notes text,
  image_url text,
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_sku on public.products (sku);
create index if not exists idx_products_category on public.products (category);

-- Automatically refresh updated_at on every update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 3. Explicit table grants (works even with auto-grant disabled)
grant usage on schema public to anon, authenticated;
grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;
grant select on table public.store_admins to authenticated;
grant insert, update, delete on table public.store_admins to authenticated;

-- 4. Helper functions verifying Firebase JWT email + email_verified claim
create or replace function public.is_store_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.store_admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
      and coalesce((auth.jwt() ->> 'email_verified')::boolean, false) = true
  );
$$;

create or replace function public.is_store_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.store_admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
      and a.role = 'owner'
      and coalesce((auth.jwt() ->> 'email_verified')::boolean, false) = true
  );
$$;

-- 5. Enable Row Level Security (RLS)
alter table public.store_admins enable row level security;
alter table public.products enable row level security;

-- store_admins policies: only verified admins can read; only verified owners can modify
drop policy if exists "Admins can read allowlist" on public.store_admins;
create policy "Admins can read allowlist"
  on public.store_admins for select
  to authenticated
  using (public.is_store_admin());

drop policy if exists "Owners manage allowlist" on public.store_admins;
create policy "Owners manage allowlist"
  on public.store_admins for all
  to authenticated
  using (public.is_store_owner())
  with check (public.is_store_owner());

-- products policies: public read-only; verified admins can insert/update/delete
drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
  on public.products for insert
  to authenticated
  with check (public.is_store_admin());

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
  on public.products for update
  to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products for delete
  to authenticated
  using (public.is_store_admin());

-- 6. Public storage bucket for compressed WebP product photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  2097152, -- 2 MB hard bucket cap (app compresses photos to <= 150 KB WebP)
  array['image/webp', 'image/jpeg', 'image/png', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- storage.objects policies for product-images bucket
drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_store_admin());

drop policy if exists "Admins can replace product images" on storage.objects;
create policy "Admins can replace product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_store_admin())
  with check (bucket_id = 'product-images' and public.is_store_admin());

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_store_admin());
