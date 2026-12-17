-- Clarea · alta de clientes por enlace
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.
--
-- La empresa crea un enlace (/alta/CODIGO) y lo manda por WhatsApp a sus
-- clientes. El cliente, sin cuenta, rellena sus datos y los de su piscina.
-- Llegan como "solicitud de alta" y gestión las revisa: al aceptar se crean
-- el cliente y la piscina. Nada entra solo en la lista de clientes.
--
-- "servicio" deja preparado el mismo formulario para jardinería.

-- ---------------------------------------------------------------
-- Enlaces de alta (uno activo por empresa y servicio)
-- ---------------------------------------------------------------
create table if not exists public.enlaces_alta (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  codigo      text not null unique,
  servicio    text not null default 'piscina' check (servicio in ('piscina', 'jardin')),
  activo      boolean not null default true,
  creado_por  uuid references public.perfiles (id) on delete set null,
  creado_en   timestamptz not null default now()
);
create index if not exists enlaces_alta_empresa on public.enlaces_alta (empresa_id);

alter table public.enlaces_alta enable row level security;
drop policy if exists "gestión ve" on public.enlaces_alta;
create policy "gestión ve" on public.enlaces_alta
  for select using (empresa_id = public.mi_empresa_id() and public.soy_admin());
drop policy if exists "gestión cambia" on public.enlaces_alta;
create policy "gestión cambia" on public.enlaces_alta
  for update using (empresa_id = public.mi_empresa_id() and public.soy_admin())
  with check (empresa_id = public.mi_empresa_id());

revoke all on public.enlaces_alta from anon, authenticated;
grant select, update on public.enlaces_alta to authenticated;

-- ---------------------------------------------------------------
-- Solicitudes que mandan los clientes
-- ---------------------------------------------------------------
create table if not exists public.solicitudes_alta (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references public.empresas (id) on delete cascade,
  enlace_id      uuid references public.enlaces_alta (id) on delete set null,
  servicio       text not null default 'piscina' check (servicio in ('piscina', 'jardin')),
  estado         text not null default 'pendiente'
                 check (estado in ('pendiente', 'aceptada', 'descartada')),
  nombre         text not null check (char_length(nombre) between 1 and 200),
  tipo           text not null default 'particular'
                 check (tipo in ('particular', 'comunidad', 'hotel', 'otro')),
  telefono       text check (char_length(telefono) <= 50),
  email          text check (char_length(email) <= 200),
  direccion      text check (char_length(direccion) <= 300),
  municipio      text check (char_length(municipio) <= 200),
  codigo_postal  text check (char_length(codigo_postal) <= 10),
  -- Datos de la piscina (o del jardín): volumen, medidas, tratamiento…
  detalles       jsonb not null default '{}'::jsonb
                 check (jsonb_typeof(detalles) = 'object' and pg_column_size(detalles) < 4000),
  acceso         text check (char_length(acceso) <= 1000),
  horario        text check (char_length(horario) <= 100),
  comentarios    text check (char_length(comentarios) <= 2000),
  acepto_en      timestamptz not null default now(),  -- cuándo aceptó la privacidad
  cliente_id     uuid references public.clientes (id) on delete set null,
  revisada_por   uuid references public.perfiles (id) on delete set null,
  revisada_en    timestamptz,
  creado_en      timestamptz not null default now()
);
create index if not exists solicitudes_alta_empresa on public.solicitudes_alta (empresa_id, estado);
create index if not exists solicitudes_alta_enlace on public.solicitudes_alta (enlace_id, creado_en);

alter table public.solicitudes_alta enable row level security;
-- Solo gestión las ve y las revisa. Los clientes escriben con enviar_alta().
drop policy if exists "gestión ve" on public.solicitudes_alta;
create policy "gestión ve" on public.solicitudes_alta
  for select using (empresa_id = public.mi_empresa_id() and public.soy_admin());
drop policy if exists "gestión revisa" on public.solicitudes_alta;
create policy "gestión revisa" on public.solicitudes_alta
  for update using (empresa_id = public.mi_empresa_id() and public.soy_admin())
  with check (empresa_id = public.mi_empresa_id());
drop policy if exists "gestión borra" on public.solicitudes_alta;
create policy "gestión borra" on public.solicitudes_alta
  for delete using (empresa_id = public.mi_empresa_id() and public.soy_admin());

revoke all on public.solicitudes_alta from anon, authenticated;
grant select, update, delete on public.solicitudes_alta to authenticated;

-- ---------------------------------------------------------------
-- Funciones
-- ---------------------------------------------------------------

-- Devuelve el código del enlace activo del servicio; si no hay, lo crea.
-- Con nuevo = true desactiva el anterior (por si se ha difundido de más).
create or replace function public.enlace_alta(servicio_alta text default 'piscina', nuevo boolean default false)
returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  actual text;
  codigo_nuevo text;
begin
  if not public.soy_admin() then
    raise exception 'Solo gestión puede crear enlaces de alta';
  end if;
  if servicio_alta not in ('piscina', 'jardin') then
    raise exception 'Servicio no válido';
  end if;

  if nuevo then
    update public.enlaces_alta set activo = false
    where empresa_id = public.mi_empresa_id() and servicio = servicio_alta and activo;
  else
    select codigo into actual from public.enlaces_alta
    where empresa_id = public.mi_empresa_id() and servicio = servicio_alta and activo
    order by creado_en desc limit 1;
    if actual is not null then
      return actual;
    end if;
  end if;

  loop
    codigo_nuevo := '';
    for i in 1..8 loop
      codigo_nuevo := codigo_nuevo || substr(letras, 1 + floor(random() * length(letras))::int, 1);
    end loop;
    exit when not exists (select 1 from public.enlaces_alta where codigo = codigo_nuevo)
          and not exists (select 1 from public.invitaciones where codigo = codigo_nuevo);
  end loop;

  insert into public.enlaces_alta (empresa_id, codigo, servicio, creado_por)
  values (public.mi_empresa_id(), codigo_nuevo, servicio_alta, auth.uid());
  return codigo_nuevo;
end;
$$;

-- La función de arriba es "security invoker", así que necesita poder insertar.
-- Se permite solo a gestión y solo en su empresa.
drop policy if exists "gestión crea" on public.enlaces_alta;
create policy "gestión crea" on public.enlaces_alta
  for insert with check (empresa_id = public.mi_empresa_id() and public.soy_admin());
grant insert on public.enlaces_alta to authenticated;

-- Para la página pública: a qué empresa pertenece un enlace activo.
create or replace function public.ver_enlace_alta(codigo_enlace text)
returns table (empresa text, servicio text)
language sql stable security definer set search_path = ''
as $$
  select e.nombre, l.servicio
  from public.enlaces_alta l
  join public.empresas e on e.id = l.empresa_id
  where l.codigo = upper(replace(trim(codigo_enlace), ' ', '')) and l.activo
$$;

-- El cliente (sin cuenta) manda sus datos. Valida el enlace y frena abusos.
create or replace function public.enviar_alta(codigo_enlace text, datos jsonb)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  l public.enlaces_alta;
  t text;
begin
  select * into l from public.enlaces_alta
  where codigo = upper(replace(trim(codigo_enlace), ' ', '')) and activo;
  if not found then
    raise exception 'Enlace no válido o caducado';
  end if;

  if (select count(*) from public.solicitudes_alta
      where enlace_id = l.id and creado_en > now() - interval '1 hour') >= 30 then
    raise exception 'Demasiadas solicitudes seguidas. Prueba más tarde.';
  end if;
  if (select count(*) from public.solicitudes_alta
      where empresa_id = l.empresa_id and estado = 'pendiente') >= 500 then
    raise exception 'La empresa tiene demasiadas solicitudes sin revisar.';
  end if;

  if coalesce(trim(datos ->> 'nombre'), '') = '' then
    raise exception 'Falta el nombre';
  end if;
  if coalesce(trim(datos ->> 'telefono'), '') = '' and coalesce(trim(datos ->> 'email'), '') = '' then
    raise exception 'Falta un teléfono o un email';
  end if;
  t := coalesce(datos ->> 'tipo', 'particular');
  if t not in ('particular', 'comunidad', 'hotel', 'otro') then
    t := 'otro';
  end if;

  insert into public.solicitudes_alta
    (empresa_id, enlace_id, servicio, nombre, tipo, telefono, email, direccion, municipio,
     codigo_postal, detalles, acceso, horario, comentarios)
  values
    (l.empresa_id, l.id, l.servicio,
     left(trim(datos ->> 'nombre'), 200), t,
     nullif(left(trim(datos ->> 'telefono'), 50), ''),
     nullif(left(trim(datos ->> 'email'), 200), ''),
     nullif(left(trim(datos ->> 'direccion'), 300), ''),
     nullif(left(trim(datos ->> 'municipio'), 200), ''),
     nullif(left(trim(datos ->> 'codigo_postal'), 10), ''),
     case when jsonb_typeof(datos -> 'detalles') = 'object' then datos -> 'detalles' else '{}'::jsonb end,
     nullif(left(trim(datos ->> 'acceso'), 1000), ''),
     nullif(left(trim(datos ->> 'horario'), 100), ''),
     nullif(left(trim(datos ->> 'comentarios'), 2000), ''));
  return true;
end;
$$;

revoke execute on function public.enlace_alta(text, boolean) from public, anon;
grant execute on function public.enlace_alta(text, boolean) to authenticated;
revoke execute on function public.ver_enlace_alta(text), public.enviar_alta(text, jsonb) from public;
grant execute on function public.ver_enlace_alta(text), public.enviar_alta(text, jsonb) to anon, authenticated;
