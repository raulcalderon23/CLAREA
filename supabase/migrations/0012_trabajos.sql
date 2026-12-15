-- Clarea · trabajos puntuales y presupuestos (app de gestión)
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.
--
-- Un trabajo es todo lo que no es el mantenimiento fijo: una reparación,
-- cambiar la arena del filtro, poner en marcha la piscina en primavera…
-- Recorre: presupuesto (borrador → enviado) → aceptado → visita → hecho.
-- Las líneas con precios solo las ve gestión; el técnico ve el título y
-- la descripción en su visita.

create table if not exists public.trabajos (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references public.empresas (id) on delete cascade,
  numero         integer not null,                         -- nº de presupuesto, por empresa
  piscina_id     uuid not null references public.piscinas (id) on delete cascade,
  incidencia_id  uuid references public.incidencias (id) on delete set null,  -- si salió de un aviso
  titulo         text not null check (char_length(titulo) between 1 and 200),
  descripcion    text check (char_length(descripcion) <= 4000),
  estado         text not null default 'borrador'
                 check (estado in ('borrador', 'enviado', 'aceptado', 'rechazado', 'hecho')),
  iva            numeric(4, 2) not null default 21 check (iva >= 0 and iva <= 30),
  validez_dias   integer not null default 30 check (validez_dias between 1 and 365),
  enviado_en     timestamptz,
  decidido_en    timestamptz,                              -- aceptado o rechazado
  hecho_en       timestamptz,
  creado_por     uuid references public.perfiles (id) on delete set null,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (empresa_id, numero)
);
create index if not exists trabajos_empresa on public.trabajos (empresa_id, estado, creado_en desc);
create index if not exists trabajos_piscina on public.trabajos (piscina_id);

create table if not exists public.trabajo_lineas (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  trabajo_id  uuid not null references public.trabajos (id) on delete cascade,
  orden       integer not null default 0,
  concepto    text not null check (char_length(concepto) between 1 and 300),
  cantidad    numeric(10, 2) not null default 1 check (cantidad > 0),
  precio      numeric(10, 2) not null default 0 check (precio >= 0),   -- € por unidad, sin IVA
  creado_en   timestamptz not null default now()
);
create index if not exists trabajo_lineas_trabajo on public.trabajo_lineas (trabajo_id, orden);

-- La visita en la que se hace el trabajo.
alter table public.visitas add column if not exists trabajo_id uuid references public.trabajos (id) on delete set null;
create index if not exists visitas_trabajo on public.visitas (trabajo_id);

-- Número correlativo por empresa (1, 2, 3…), puesto por la base de datos.
create or replace function public.numerar_trabajo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('trabajos:' || new.empresa_id::text));
  select coalesce(max(numero), 0) + 1 into new.numero from public.trabajos where empresa_id = new.empresa_id;
  return new;
end;
$$;
drop trigger if exists trabajos_numero on public.trabajos;
create trigger trabajos_numero before insert on public.trabajos
for each row execute function public.numerar_trabajo();

drop trigger if exists trabajos_actualizado_en on public.trabajos;
create trigger trabajos_actualizado_en before update on public.trabajos
for each row execute function public.tocar_actualizado_en();

-- Cuando el técnico cierra como hecha la visita de un trabajo, el trabajo
-- queda hecho (el técnico no puede editar trabajos, por eso va aquí).
create or replace function public.cerrar_trabajo_de_visita()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.trabajo_id is not null and new.estado = 'hecha' and old.estado is distinct from 'hecha' then
    update public.trabajos set estado = 'hecho', hecho_en = coalesce(new.fin, now())
    where id = new.trabajo_id and estado = 'aceptado';
  end if;
  return new;
end;
$$;
drop trigger if exists visitas_cierran_trabajo on public.visitas;
create trigger visitas_cierran_trabajo after update of estado on public.visitas
for each row execute function public.cerrar_trabajo_de_visita();

alter table public.trabajos enable row level security;
alter table public.trabajo_lineas enable row level security;

-- Todo el equipo lee los trabajos (el técnico ve qué hay que hacer); solo gestión los toca.
drop policy if exists "leer" on public.trabajos;
create policy "leer" on public.trabajos
  for select using (empresa_id = public.mi_empresa_id());
drop policy if exists "gestión" on public.trabajos;
create policy "gestión" on public.trabajos
  for all using (empresa_id = public.mi_empresa_id() and public.soy_admin())
  with check (empresa_id = public.mi_empresa_id() and public.soy_admin());

-- Los precios, solo gestión.
drop policy if exists "gestión" on public.trabajo_lineas;
create policy "gestión" on public.trabajo_lineas
  for all using (empresa_id = public.mi_empresa_id() and public.soy_admin())
  with check (empresa_id = public.mi_empresa_id() and public.soy_admin());

grant select, insert, update, delete on public.trabajos, public.trabajo_lineas to authenticated;
revoke all on public.trabajos, public.trabajo_lineas from anon;
revoke execute on function public.numerar_trabajo(), public.cerrar_trabajo_de_visita() from public, anon;
