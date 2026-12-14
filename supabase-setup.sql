-- Jalankan seluruh SQL ini di Supabase Dashboard > SQL Editor.
-- Buat akun admin lebih dulu di Authentication > Users (Add user).
-- Setelah itu salin UUID user admin ke bagian INSERT paling bawah.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('FLP','FLM','Tools','Plugins','Samples')),
  description text not null default '',
  size text not null default '',
  image_url text,
  download_url text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.products enable row level security;

-- Pengunjung boleh melihat produk aktif saja.
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products" on public.products
for select to anon, authenticated using (is_active = true);

-- Admin yang terdaftar dapat melihat semua produk.
drop policy if exists "Admins can read all products" on public.products;
create policy "Admins can read all products" on public.products
for select to authenticated using (
  exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
);

-- Hanya admin terdaftar yang dapat menambah, mengubah, menghapus produk.
drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products" on public.products
for insert to authenticated with check (
  exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
);
drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products" on public.products
for update to authenticated using (
  exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
) with check (
  exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
);
drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products" on public.products
for delete to authenticated using (
  exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
);

-- User login hanya boleh membaca baris admin miliknya sendiri.
drop policy if exists "Admins can read own admin row" on public.admin_users;
create policy "Admins can read own admin row" on public.admin_users
for select to authenticated using (user_id = (select auth.uid()));

-- Setelah membuat user admin di Authentication > Users, jalankan:
-- insert into public.admin_users (user_id) values ('GANTI_DENGAN_UUID_USER_ADMIN');
-- Jangan membuat policy INSERT/UPDATE admin_users untuk publik.
