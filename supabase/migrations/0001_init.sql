-- Mis Gastos · esquema de sincronización
-- Una cuenta (auth.users) con uno o varios perfiles. La app guarda todo en local (IndexedDB)
-- y sube/baja cambios: por eso los ids los genera el cliente (UUID) y los borrados son lógicos.

-- updated_at lo pone siempre el servidor: es el cursor con el que cada dispositivo baja cambios
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

create table public.profiles (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  color text,
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

create table public.categories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profile_id uuid not null,
  parent_id uuid,
  name text not null,
  icon text,
  color text,
  position integer not null default 0,
  archived boolean not null default false,
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

create table public.expenses (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profile_id uuid not null,
  category_id uuid,
  date date not null,
  amount_cents integer not null check (amount_cents >= 0),
  note text not null default '',
  tags text[] not null default '{}',
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

create table public.budgets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profile_id uuid not null,
  category_id uuid not null,
  amount_cents integer not null check (amount_cents >= 0),
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

create table public.shortcuts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profile_id uuid not null,
  name text not null,
  category_id uuid,
  amount_cents integer check (amount_cents >= 0),
  note text not null default '',
  tags text[] not null default '{}',
  position integer not null default 0,
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

-- Mismo trato para las cinco tablas: trigger, índice de sincronización, RLS y permisos
do $$
declare t text;
begin
  foreach t in array array['profiles', 'categories', 'expenses', 'budgets', 'shortcuts'] loop
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
    execute format('create index %I on public.%I (user_id, updated_at, id)', t || '_sync_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "solo mis filas" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
  end loop;
end $$;
