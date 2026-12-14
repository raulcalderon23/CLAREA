-- Clarea · conector para asistentes de IA (MCP: Claude, ChatGPT…)
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.
-- El jefe crea una "clave de conexión" en la app. Solo se guarda su huella
-- (hash SHA-256), nunca la clave en sí. El servidor de la app la comprueba
-- con la clave secreta de Supabase y solo deja tocar datos de esa empresa.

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

-- Solo el jefe ve, crea y borra las claves de su empresa (y crea solo las suyas).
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
