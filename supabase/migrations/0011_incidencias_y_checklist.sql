-- Clarea · incidencias (el técnico avisa de un problema) y checklist por piscina
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.

-- ---------------------------------------------------------------
-- Incidencias: "la bomba hace ruido", "el cliente no abre"…
-- Las crea el técnico (también sin cobertura: el id viene del móvil)
-- y las resuelve la app de gestión.
-- ---------------------------------------------------------------
create table if not exists public.incidencias (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references public.empresas (id) on delete cascade,
  piscina_id    uuid not null references public.piscinas (id) on delete cascade,
  visita_id     uuid references public.visitas (id) on delete set null,
  creada_por    uuid references public.perfiles (id) on delete set null,
  tipo          text not null default 'otro'
                check (tipo in ('averia', 'agua', 'acceso', 'cliente', 'material', 'otro')),
  descripcion   text not null check (char_length(descripcion) between 1 and 2000),
  urgente       boolean not null default false,
  foto_ruta     text check (char_length(foto_ruta) <= 300),   -- ruta en el bucket 'fotos'
  estado        text not null default 'abierta' check (estado in ('abierta', 'resuelta')),
  resolucion    text check (char_length(resolucion) <= 2000),
  resuelta_por  uuid references public.perfiles (id) on delete set null,
  resuelta_en   timestamptz,
  creado_en     timestamptz not null default now()
);
create index if not exists incidencias_empresa on public.incidencias (empresa_id, estado, creado_en desc);
create index if not exists incidencias_piscina on public.incidencias (piscina_id, estado);

alter table public.incidencias enable row level security;

-- Todo el equipo las ve (el técnico sabe qué está pendiente en cada piscina).
drop policy if exists "leer" on public.incidencias;
create policy "leer" on public.incidencias
  for select using (empresa_id = public.mi_empresa_id());
-- Cualquiera del equipo crea, siempre a su nombre.
drop policy if exists "crear" on public.incidencias;
create policy "crear" on public.incidencias
  for insert with check (empresa_id = public.mi_empresa_id() and creada_por = auth.uid());
-- Solo gestión las resuelve, reabre o borra.
drop policy if exists "gestión edita" on public.incidencias;
create policy "gestión edita" on public.incidencias
  for update using (empresa_id = public.mi_empresa_id() and public.soy_admin())
  with check (empresa_id = public.mi_empresa_id() and public.soy_admin());
drop policy if exists "gestión borra" on public.incidencias;
create policy "gestión borra" on public.incidencias
  for delete using (empresa_id = public.mi_empresa_id() and public.soy_admin());

grant select, insert, update, delete on public.incidencias to authenticated;
revoke all on public.incidencias from anon;

-- ---------------------------------------------------------------
-- Checklist de cada piscina: qué tareas se piden y cuáles son
-- obligatorias para poder cerrar la visita como "hecha".
-- null = la lista estándar de Clarea.
-- Formato: [{"id": "limpieza_fondo", "texto": "Limpieza de fondo", "obligatoria": true}, …]
-- ---------------------------------------------------------------
alter table public.piscinas add column if not exists checklist jsonb
  check (checklist is null or (jsonb_typeof(checklist) = 'array' and jsonb_array_length(checklist) <= 40));
