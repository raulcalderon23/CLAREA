-- Clarea · conector para asistentes de IA (MCP): tabla de claves y permisos
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.
-- Basta con pegar este archivo: incluye también lo de la 0009.
--
-- El conector no tiene sesión de usuario: entra con la clave secreta de
-- Supabase (rol service_role). Los proyectos nuevos de Supabase no dan a ese
-- rol acceso a las tablas creadas por SQL, así que aquí se le da el mínimo:
-- leer, crear clientes/piscinas/visitas y cambiar visitas. Nunca borrar.

create table if not exists public.claves_mcp (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  perfil_id   uuid not null references public.perfiles (id) on delete cascade,
  nombre      text not null default 'Asistente' check (char_length(nombre) <= 60),
  huella      text not null unique,          -- sha256 de la clave, en hexadecimal
  inicio      text not null,                 -- primeros caracteres, para reconocerla
  ultimo_uso  timestamptz,
  creado_en   timestamptz not null default now()
);
create index if not exists claves_mcp_empresa on public.claves_mcp (empresa_id);

alter table public.claves_mcp enable row level security;

-- Solo gestión ve, crea y borra las claves de su empresa (y crea solo las suyas).
drop policy if exists "jefe ve" on public.claves_mcp;
create policy "jefe ve" on public.claves_mcp
  for select using (empresa_id = public.mi_empresa_id() and public.soy_admin());
drop policy if exists "jefe crea" on public.claves_mcp;
create policy "jefe crea" on public.claves_mcp
  for insert with check (
    empresa_id = public.mi_empresa_id() and public.soy_admin() and perfil_id = auth.uid()
  );
drop policy if exists "jefe borra" on public.claves_mcp;
create policy "jefe borra" on public.claves_mcp
  for delete using (empresa_id = public.mi_empresa_id() and public.soy_admin());

grant select, insert, delete on public.claves_mcp to authenticated;
revoke all on public.claves_mcp from anon;

-- Permisos del conector.
grant usage on schema public to service_role;
grant select, update on public.claves_mcp to service_role;
grant select on
  public.empresas,
  public.perfiles,
  public.clientes,
  public.piscinas,
  public.visitas,
  public.mediciones,
  public.productos_aplicados
to service_role;
grant insert on public.clientes, public.piscinas, public.visitas to service_role;
grant update on public.visitas to service_role;
