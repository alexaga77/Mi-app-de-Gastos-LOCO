-- Los gastos rápidos precargados usan ids fijos "<perfil>-qs-<n>" para no duplicarse entre dispositivos
alter table public.shortcuts alter column id drop default;
alter table public.shortcuts alter column id type text using id::text;
alter table public.shortcuts alter column id set default gen_random_uuid()::text;
