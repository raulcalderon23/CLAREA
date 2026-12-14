-- Clarea · pilotos: solicitudes desde la web y sugerencias desde la app
-- Se puede pegar otra vez sin problema.
-- Las dos tablas solo se escriben desde la app; se leen en Supabase
-- (Table Editor), no desde la app.

-- Empresas que piden probar Clarea desde la página de presentación
-- (sin cuenta, por eso puede escribir el rol anon; nadie puede leer).
create table if not exists public.solicitudes_piloto (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null check (char_length(nombre) between 1 and 200),
  empresa     text check (char_length(empresa) <= 200),
  contacto    text not null check (char_length(contacto) between 3 and 200),
  municipio   text check (char_length(municipio) <= 200),
  piscinas    text check (char_length(piscinas) <= 50),
  mensaje     text check (char_length(mensaje) <= 2000),
  creado_en   timestamptz not null default now()
);
alter table public.solicitudes_piloto enable row level security;
drop policy if exists "cualquiera envía" on public.solicitudes_piloto;
create policy "cualquiera envía" on public.solicitudes_piloto
  for insert to anon, authenticated with check (true);
revoke all on public.solicitudes_piloto from anon, authenticated;
grant insert on public.solicitudes_piloto to anon, authenticated;

-- Sugerencias y fallos que mandan jefes y técnicos desde la app.
create table if not exists public.sugerencias (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  perfil_id   uuid references public.perfiles (id) on delete set null,
  texto       text not null check (char_length(texto) between 1 and 4000),
  pagina      text check (char_length(pagina) <= 300),
  creado_en   timestamptz not null default now()
);
alter table public.sugerencias enable row level security;
drop policy if exists "crear" on public.sugerencias;
create policy "crear" on public.sugerencias
  for insert with check (empresa_id = public.mi_empresa_id() and perfil_id = auth.uid());
revoke all on public.sugerencias from anon, authenticated;
grant insert on public.sugerencias to authenticated;
