-- Clarea · jardinería (3): lo que hacen los grandes programas de jardinería
-- (Jobber, LMN, Aspire…) y sirve en España.
-- Necesita la 0012 y la 0014. Se puede pegar otra vez sin problema.

-- Fotos de antes y después del trabajo (null = foto normal).
alter table public.fotos_visita add column if not exists momento text;
alter table public.fotos_visita drop constraint if exists fotos_visita_momento;
alter table public.fotos_visita add constraint fotos_visita_momento
  check (momento is null or momento in ('antes', 'despues'));

-- Presupuestos con extras opcionales: salen en el presupuesto, pero no
-- suman al total hasta que el cliente los acepta.
alter table public.trabajo_lineas add column if not exists opcional boolean not null default false;

-- "Proponer trabajo": el técnico ve algo que se le puede ofrecer al
-- cliente (podar un árbol, cambiar césped…) y lo manda a la oficina.
alter table public.incidencias drop constraint if exists incidencias_tipo_check;
alter table public.incidencias add constraint incidencias_tipo_check
  check (tipo in ('averia', 'agua', 'acceso', 'cliente', 'material', 'mejora', 'otro'));

-- Tiempo previsto de cada visita (minutos), para comparar con el real.
alter table public.piscinas add column if not exists minutos_previstos integer
  check (minutos_previstos is null or minutos_previstos between 5 and 600);

-- Mover visitas por lluvia: los días mueven fecha (fecha_plan no cambia,
-- así las visitas fijas no se vuelven a crear). Solo gestión.
create or replace function public.aplazar_visitas(dia date, a_dia date, servicio_sitio text default null)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  n integer;
begin
  if not public.soy_admin() then
    raise exception 'Solo gestión puede mover visitas';
  end if;
  update public.visitas v
  set fecha = a_dia, orden = 999
  from public.piscinas p
  where p.id = v.piscina_id
    and v.empresa_id = public.mi_empresa_id()
    and v.fecha = dia
    and v.estado = 'pendiente'
    and (servicio_sitio is null or p.servicio = servicio_sitio);
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on function public.aplazar_visitas(date, date, text) from public, anon;
grant execute on function public.aplazar_visitas(date, date, text) to authenticated;
