-- Clarea · visitas que se repiten (fase 4)
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.
-- Un "plan" dice: esta piscina se visita cada semana / cada 2 semanas /
-- cada mes, con este técnico y a esta hora. La app crea las visitas de
-- los próximos meses a partir de los planes (generar_visitas).

create table if not exists public.planes_visita (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  piscina_id  uuid not null references public.piscinas (id) on delete cascade,
  tecnico_id  uuid references public.perfiles (id) on delete set null,
  frecuencia  text not null check (frecuencia in ('semanal', 'quincenal', 'mensual')),
  hora        time,
  desde       date not null default current_date,
  hasta       date,
  activo      boolean not null default true,
  creado_en   timestamptz not null default now()
);
create index if not exists planes_visita_piscina on public.planes_visita (piscina_id);
create index if not exists planes_visita_tecnico on public.planes_visita (tecnico_id) where activo;

alter table public.planes_visita enable row level security;

drop policy if exists "leer" on public.planes_visita;
create policy "leer" on public.planes_visita
  for select using (empresa_id = public.mi_empresa_id());
drop policy if exists "crear" on public.planes_visita;
create policy "crear" on public.planes_visita
  for insert with check (empresa_id = public.mi_empresa_id());
drop policy if exists "editar" on public.planes_visita;
create policy "editar" on public.planes_visita
  for update using (empresa_id = public.mi_empresa_id())
  with check (empresa_id = public.mi_empresa_id());
drop policy if exists "borrar" on public.planes_visita;
create policy "borrar" on public.planes_visita
  for delete using (empresa_id = public.mi_empresa_id() and public.soy_admin());

grant select, insert, update, delete on public.planes_visita to authenticated;
revoke all on public.planes_visita from anon;

-- Cada visita sabe de qué plan sale y qué día le tocaba según el plan.
-- Si el técnico la cambia de día, fecha_plan no cambia y no se vuelve a crear.
alter table public.visitas
  add column if not exists plan_id uuid references public.planes_visita (id) on delete set null,
  add column if not exists fecha_plan date;

create unique index if not exists visitas_plan_fecha
  on public.visitas (plan_id, fecha_plan) where plan_id is not null;

-- Crea las visitas que falten de mis planes activos hasta la fecha dada
-- (como mucho 4 meses por delante). Se puede llamar muchas veces: no duplica.
create or replace function public.generar_visitas(hasta date)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  limite date := least(hasta, current_date + 120);
  plan record;
  dia date;
  paso integer;
  k integer;
  creadas integer := 0;
  n integer;
begin
  for plan in
    select * from public.planes_visita p
    where p.activo
      and p.empresa_id = public.mi_empresa_id()
      and p.tecnico_id = auth.uid()
  loop
    k := 0;
    if plan.frecuencia = 'mensual' then
      -- Saltar los meses que ya pasaron.
      while (plan.desde + make_interval(months => k))::date < current_date loop
        k := k + 1;
      end loop;
    else
      paso := case plan.frecuencia when 'semanal' then 7 else 14 end;
      if plan.desde < current_date then
        k := ceil((current_date - plan.desde)::numeric / paso)::integer;
      end if;
    end if;

    loop
      if plan.frecuencia = 'mensual' then
        dia := (plan.desde + make_interval(months => k))::date;
      else
        dia := plan.desde + k * paso;
      end if;
      exit when dia > limite or (plan.hasta is not null and dia > plan.hasta);

      insert into public.visitas
        (empresa_id, piscina_id, tecnico_id, fecha, hora, plan_id, fecha_plan)
      values
        (plan.empresa_id, plan.piscina_id, plan.tecnico_id, dia, plan.hora, plan.id, dia)
      on conflict (plan_id, fecha_plan) where plan_id is not null do nothing;
      get diagnostics n = row_count;
      creadas := creadas + n;
      k := k + 1;
    end loop;
  end loop;
  return creadas;
end;
$$;

-- Dejar de repetir: desactiva el plan y borra sus visitas futuras que
-- sigan pendientes (las hechas se quedan). Solo el técnico del plan o el jefe.
create or replace function public.quitar_plan(plan uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.planes_visita p
  set activo = false, hasta = current_date - 1
  where p.id = plan
    and p.empresa_id = public.mi_empresa_id()
    and (p.tecnico_id = auth.uid() or public.soy_admin());
  if not found then
    raise exception 'plan no encontrado';
  end if;

  delete from public.visitas v
  where v.plan_id = plan
    and v.estado = 'pendiente'
    and v.fecha >= current_date;
end;
$$;

revoke execute on function public.generar_visitas(date), public.quitar_plan(uuid)
  from public, anon;
grant execute on function public.generar_visitas(date), public.quitar_plan(uuid)
  to authenticated;
