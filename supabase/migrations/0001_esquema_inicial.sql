-- Clarea · esquema inicial (MVP piscinas)
-- Se pega entero en Supabase > SQL Editor > New query > Run.
-- Cada empresa solo ve sus propios datos (Row Level Security).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- Empresas y usuarios
-- ---------------------------------------------------------------
create table public.empresas (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  cif         text,
  email       text,
  telefono    text,
  creado_en   timestamptz not null default now()
);

create type public.rol_usuario as enum ('admin', 'tecnico');

-- Un perfil por usuario de Supabase Auth, ligado a una empresa.
create table public.perfiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  nombre      text not null,
  rol         public.rol_usuario not null default 'tecnico',
  creado_en   timestamptz not null default now()
);
create index on public.perfiles (empresa_id);

-- ---------------------------------------------------------------
-- Clientes y piscinas
-- ---------------------------------------------------------------
create table public.clientes (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references public.empresas (id) on delete cascade,
  nombre         text not null,
  tipo           text not null default 'particular'
                 check (tipo in ('particular', 'comunidad', 'hotel', 'otro')),
  email          text,
  telefono       text,
  direccion      text,
  municipio      text,
  codigo_postal  text,
  notas          text,
  activo         boolean not null default true,
  creado_en      timestamptz not null default now()
);
create index on public.clientes (empresa_id);

create table public.piscinas (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references public.empresas (id) on delete cascade,
  cliente_id         uuid not null references public.clientes (id) on delete cascade,
  nombre             text not null default 'Piscina',
  direccion          text,            -- si es distinta de la del cliente
  -- 'colectiva' = comunidades, hoteles, etc. Le aplica el RD 742/2013
  -- y necesita registro sanitario.
  uso                text not null default 'privada'
                     check (uso in ('privada', 'colectiva')),
  volumen_m3         numeric(8, 2),
  desinfeccion       text not null default 'cloro'
                     check (desinfeccion in ('cloro', 'salino', 'bromo', 'otro')),
  cubierta           boolean not null default false,
  latitud            double precision,
  longitud           double precision,
  notas              text,
  activa             boolean not null default true,
  creado_en          timestamptz not null default now()
);
create index on public.piscinas (empresa_id);
create index on public.piscinas (cliente_id);

-- ---------------------------------------------------------------
-- Visitas (la ruta del día sale de aquí)
-- ---------------------------------------------------------------
-- Los ids pueden venir generados desde el móvil para poder crear
-- registros sin cobertura y sincronizarlos después.
create table public.visitas (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references public.empresas (id) on delete cascade,
  piscina_id          uuid not null references public.piscinas (id) on delete cascade,
  tecnico_id          uuid references public.perfiles (id) on delete set null,
  fecha               date not null default current_date,
  orden               integer not null default 0,
  estado              text not null default 'pendiente'
                      check (estado in ('pendiente', 'hecha', 'no_realizada')),
  inicio              timestamptz,
  fin                 timestamptz,
  -- Tareas hechas, p. ej. ["limpieza_fondo", "skimmers", "contralavado"]
  tareas              jsonb not null default '[]'::jsonb,
  notas               text,
  informe_enviado_en  timestamptz,
  actualizado_en      timestamptz not null default now(),
  creado_en           timestamptz not null default now()
);
create index on public.visitas (empresa_id, fecha);
create index on public.visitas (tecnico_id, fecha);
create index on public.visitas (piscina_id);

-- Mediciones del agua. Forman el registro sanitario de cada piscina.
-- visita_id es opcional: el socorrista o el cliente también pueden
-- apuntar controles sin visita.
create table public.mediciones (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references public.empresas (id) on delete cascade,
  piscina_id          uuid not null references public.piscinas (id) on delete cascade,
  visita_id           uuid references public.visitas (id) on delete set null,
  medido_en           timestamptz not null default now(),
  medido_por          uuid references public.perfiles (id) on delete set null,
  ph                  numeric(4, 2),
  cloro_libre         numeric(5, 2),   -- mg/l
  cloro_combinado     numeric(5, 2),   -- mg/l
  bromo_total         numeric(5, 2),   -- mg/l
  temperatura         numeric(4, 1),   -- ºC
  turbidez            numeric(5, 2),   -- UNF
  transparencia_ok    boolean,         -- se ve el fondo
  acido_isocianurico  numeric(6, 2),   -- mg/l
  redox               integer,         -- mV
  observaciones       text,
  creado_en           timestamptz not null default now()
);
create index on public.mediciones (piscina_id, medido_en desc);
create index on public.mediciones (visita_id);

create table public.productos_aplicados (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  visita_id   uuid not null references public.visitas (id) on delete cascade,
  producto    text not null,
  cantidad    numeric(8, 2),
  unidad      text,                   -- kg, l, pastillas...
  creado_en   timestamptz not null default now()
);
create index on public.productos_aplicados (visita_id);

create table public.fotos_visita (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  visita_id   uuid not null references public.visitas (id) on delete cascade,
  ruta        text not null,          -- ruta en el bucket 'fotos'
  creado_en   timestamptz not null default now()
);
create index on public.fotos_visita (visita_id);

-- ---------------------------------------------------------------
-- Funciones de ayuda
-- ---------------------------------------------------------------
create or replace function public.mi_empresa_id()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select empresa_id from public.perfiles where id = auth.uid()
$$;

create or replace function public.soy_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles where id = auth.uid() and rol = 'admin'
  )
$$;

-- Alta de empresa: la llama un usuario recién registrado sin perfil.
-- Crea la empresa y le hace admin.
create or replace function public.crear_empresa(nombre_empresa text, nombre_usuario text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nueva uuid;
begin
  if auth.uid() is null then
    raise exception 'Hay que iniciar sesión';
  end if;
  if exists (select 1 from public.perfiles where id = auth.uid()) then
    raise exception 'Este usuario ya pertenece a una empresa';
  end if;

  insert into public.empresas (nombre) values (nombre_empresa) returning id into nueva;
  insert into public.perfiles (id, empresa_id, nombre, rol)
  values (auth.uid(), nueva, nombre_usuario, 'admin');
  return nueva;
end;
$$;

-- Mantener actualizado_en en visitas (útil para sincronizar).
create or replace function public.tocar_actualizado_en()
returns trigger language plpgsql as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$;

create trigger visitas_actualizado_en
before update on public.visitas
for each row execute function public.tocar_actualizado_en();

-- ---------------------------------------------------------------
-- Seguridad por empresa (RLS)
-- ---------------------------------------------------------------
alter table public.empresas            enable row level security;
alter table public.perfiles            enable row level security;
alter table public.clientes            enable row level security;
alter table public.piscinas            enable row level security;
alter table public.visitas             enable row level security;
alter table public.mediciones          enable row level security;
alter table public.productos_aplicados enable row level security;
alter table public.fotos_visita        enable row level security;

create policy "ver mi empresa" on public.empresas
  for select using (id = public.mi_empresa_id());
create policy "admin edita mi empresa" on public.empresas
  for update using (id = public.mi_empresa_id() and public.soy_admin());

create policy "ver compañeros" on public.perfiles
  for select using (empresa_id = public.mi_empresa_id());
create policy "admin gestiona perfiles" on public.perfiles
  for all using (empresa_id = public.mi_empresa_id() and public.soy_admin())
  with check (empresa_id = public.mi_empresa_id() and public.soy_admin());

-- Todos los miembros leen y escriben los datos de su empresa;
-- solo el admin borra.
do $$
declare
  t text;
begin
  foreach t in array array['clientes', 'piscinas', 'visitas', 'mediciones',
                           'productos_aplicados', 'fotos_visita']
  loop
    execute format(
      'create policy "leer" on public.%I for select using (empresa_id = public.mi_empresa_id())', t);
    execute format(
      'create policy "crear" on public.%I for insert with check (empresa_id = public.mi_empresa_id())', t);
    execute format(
      'create policy "editar" on public.%I for update using (empresa_id = public.mi_empresa_id()) with check (empresa_id = public.mi_empresa_id())', t);
    execute format(
      'create policy "borrar" on public.%I for delete using (empresa_id = public.mi_empresa_id() and public.soy_admin())', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------
-- Fotos: bucket privado, una carpeta por empresa (empresa_id/...)
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', false)
on conflict (id) do nothing;

create policy "fotos: leer las de mi empresa" on storage.objects
  for select using (
    bucket_id = 'fotos' and (storage.foldername(name))[1] = public.mi_empresa_id()::text
  );
create policy "fotos: subir a mi empresa" on storage.objects
  for insert with check (
    bucket_id = 'fotos' and (storage.foldername(name))[1] = public.mi_empresa_id()::text
  );
create policy "fotos: admin borra" on storage.objects
  for delete using (
    bucket_id = 'fotos' and (storage.foldername(name))[1] = public.mi_empresa_id()::text
    and public.soy_admin()
  );
