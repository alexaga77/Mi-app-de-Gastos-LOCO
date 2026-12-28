-- Ingresos: tablas propias, separadas de los gastos. Solo añade; no toca nada de lo que ya existe.
-- Ids de texto porque las categorías por defecto usan ids fijos "<perfil>-ic-<n>" (no se duplican entre dispositivos)

create table public.income_categories (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profile_id uuid not null,
  parent_id text,
  name text not null,
  icon text,
  color text,
  position integer not null default 0,
  archived boolean not null default false,
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

create table public.incomes (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profile_id uuid not null,
  category_id text,
  date date not null,
  amount_cents integer not null check (amount_cents >= 0),
  note text not null default '',
  tags text[] not null default '{}',
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

create table public.income_shortcuts (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profile_id uuid not null,
  name text not null,
  category_id text,
  amount_cents integer check (amount_cents >= 0),
  note text not null default '',
  tags text[] not null default '{}',
  position integer not null default 0,
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp()
);

-- Mismo trato que las tablas de gastos (0001): trigger, índice de sincronización, RLS y permisos
do $$
declare t text;
begin
  foreach t in array array['income_categories', 'incomes', 'income_shortcuts'] loop
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
    execute format('create index %I on public.%I (user_id, updated_at, id)', t || '_sync_idx', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "solo mis filas" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
  end loop;
end $$;
