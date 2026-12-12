-- Clarea · permisos de acceso a las tablas
-- Los proyectos nuevos de Supabase ya no dan acceso automático a las
-- tablas creadas por SQL. Sin esto, la app no puede leer el perfil
-- después del alta de empresa (vuelve a pedir el nombre de la empresa).
-- Solo los usuarios con sesión (authenticated) tienen acceso; las reglas
-- RLS siguen limitando cada empresa a sus propios datos.

grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.empresas,
  public.perfiles,
  public.clientes,
  public.piscinas,
  public.visitas,
  public.mediciones,
  public.productos_aplicados,
  public.fotos_visita
to authenticated;

revoke all on
  public.empresas,
  public.perfiles,
  public.clientes,
  public.piscinas,
  public.visitas,
  public.mediciones,
  public.productos_aplicados,
  public.fotos_visita
from anon;

-- Funciones: solo para usuarios con sesión.
revoke execute on function public.mi_empresa_id(), public.soy_admin(),
  public.crear_empresa(text, text) from public, anon;
grant execute on function public.mi_empresa_id(), public.soy_admin(),
  public.crear_empresa(text, text) to authenticated;

-- Las tablas que se creen en el futuro también quedarán accesibles.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
