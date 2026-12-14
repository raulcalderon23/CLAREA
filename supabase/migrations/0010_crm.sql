-- Clarea · CRM de la app de gestión: clientes potenciales, seguimiento y recordatorios
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.

create table if not exists public.crm_contactos (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references public.empresas (id) on delete cascade,
  nombre          text not null check (char_length(nombre) between 1 and 200),
  organizacion    text check (char_length(organizacion) <= 200),   -- comunidad, hotel, empresa…
  telefono        text check (char_length(telefono) <= 60),
  email           text check (char_length(email) <= 200),
  municipio       text check (char_length(municipio) <= 120),
  piscinas        text check (char_length(piscinas) <= 50),         -- cuántas (texto libre)
  origen          text not null default 'manual' check (origen in ('manual', 'web', 'recomendacion', 'llamada', 'otro')),
  estado          text not null default 'nuevo'
                  check (estado in ('nuevo', 'contactado', 'en_prueba', 'cliente', 'perdido')),
  proxima_accion  text check (char_length(proxima_accion) <= 300),  -- p. ej. "Llamar para enseñar la demo"
  proxima_fecha   date,
  responsable_id  uuid references public.perfiles (id) on delete set null,
  cliente_id      uuid references public.clientes (id) on delete set null,  -- si se convirtió en cliente
  solicitud_id    uuid unique,                                       -- si vino del formulario de la web
  notas           text check (char_length(notas) <= 4000),
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now()
);
create index if not exists crm_contactos_empresa on public.crm_contactos (empresa_id, estado);
create index if not exists crm_contactos_fecha on public.crm_contactos (empresa_id, proxima_fecha);

-- Historial: notas, llamadas, emails, visitas…
create table if not exists public.crm_notas (
  id           uuid primary key default gen_random_uuid(),
  empresa_id   uuid not null references public.empresas (id) on delete cascade,
  contacto_id  uuid not null references public.crm_contactos (id) on delete cascade,
  tipo         text not null default 'nota' check (tipo in ('nota', 'llamada', 'email', 'whatsapp', 'visita', 'estado')),
  texto        text not null check (char_length(texto) between 1 and 4000),
  autor_id     uuid references public.perfiles (id) on delete set null,
  creado_en    timestamptz not null default now()
);
create index if not exists crm_notas_contacto on public.crm_notas (contacto_id, creado_en);

alter table public.crm_contactos enable row level security;
alter table public.crm_notas enable row level security;

-- Solo la gente con la app de gestión (admin) de cada empresa.
drop policy if exists "gestión" on public.crm_contactos;
create policy "gestión" on public.crm_contactos
  for all using (empresa_id = public.mi_empresa_id() and public.soy_admin())
  with check (empresa_id = public.mi_empresa_id() and public.soy_admin());
drop policy if exists "gestión" on public.crm_notas;
create policy "gestión" on public.crm_notas
  for all using (empresa_id = public.mi_empresa_id() and public.soy_admin())
  with check (empresa_id = public.mi_empresa_id() and public.soy_admin());

grant select, insert, update, delete on public.crm_contactos, public.crm_notas to authenticated;
revoke all on public.crm_contactos, public.crm_notas from anon;

-- ---------------------------------------------------------------
-- Solicitudes del piloto (web de Clarea) → CRM de la empresa dueña de Clarea
-- ---------------------------------------------------------------
-- Qué empresa recibe las solicitudes. Nadie puede leerla ni cambiarla desde la app.
create table if not exists public.plataforma (
  id                   boolean primary key default true check (id),   -- una sola fila
  empresa_solicitudes  uuid references public.empresas (id) on delete set null
);
insert into public.plataforma (id) values (true) on conflict do nothing;
alter table public.plataforma enable row level security;
revoke all on public.plataforma from anon, authenticated;

create or replace function public.solicitud_a_crm()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  destino uuid;
begin
  select empresa_solicitudes into destino from public.plataforma where id;
  if destino is null then
    return new;
  end if;
  insert into public.crm_contactos
    (empresa_id, nombre, organizacion, telefono, email, municipio, piscinas, origen, estado,
     proxima_accion, proxima_fecha, solicitud_id, notas, creado_en)
  values
    (destino, new.nombre, new.empresa,
     case when new.contacto like '%@%' then null else new.contacto end,
     case when new.contacto like '%@%' then new.contacto else null end,
     new.municipio, new.piscinas, 'web', 'nuevo',
     'Contactar: pidió probar Clarea', (new.creado_en at time zone 'Europe/Madrid')::date,
     new.id, new.mensaje, new.creado_en)
  on conflict (solicitud_id) do nothing;
  return new;
end;
$$;
revoke all on function public.solicitud_a_crm() from public, anon, authenticated;

drop trigger if exists solicitud_a_crm on public.solicitudes_piloto;
create trigger solicitud_a_crm after insert on public.solicitudes_piloto
  for each row execute function public.solicitud_a_crm();

-- Elige la empresa que recibe las solicitudes (la tuya) y trae las que ya había.
-- Se ejecuta UNA vez desde el SQL Editor de Supabase (no desde la app):
--   select public.recibir_solicitudes_en('tu-email@ejemplo.com');
create or replace function public.recibir_solicitudes_en(email_usuario text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  destino uuid;
  traidas int;
begin
  select p.empresa_id into destino
  from public.perfiles p join auth.users u on u.id = p.id
  where lower(u.email) = lower(trim(email_usuario)) and p.rol = 'admin';
  if destino is null then
    raise exception 'No hay ninguna persona con la app de gestión con ese email';
  end if;
  update public.plataforma set empresa_solicitudes = destino where id;
  insert into public.crm_contactos
    (empresa_id, nombre, organizacion, telefono, email, municipio, piscinas, origen, estado,
     proxima_accion, proxima_fecha, solicitud_id, notas, creado_en)
  select destino, s.nombre, s.empresa,
     case when s.contacto like '%@%' then null else s.contacto end,
     case when s.contacto like '%@%' then s.contacto else null end,
     s.municipio, s.piscinas, 'web', 'nuevo',
     'Contactar: pidió probar Clarea', (s.creado_en at time zone 'Europe/Madrid')::date,
     s.id, s.mensaje, s.creado_en
  from public.solicitudes_piloto s
  on conflict (solicitud_id) do nothing;
  get diagnostics traidas = row_count;
  return 'Listo: las solicitudes llegarán a tu CRM. Traídas ahora: ' || traidas;
end;
$$;
-- Solo desde el SQL Editor (como administrador de la base de datos), nunca desde la app.
revoke all on function public.recibir_solicitudes_en(text) from public, anon, authenticated;
