-- Clarea · jardinería (2): visitas de verano e invierno, tarifas por m²
-- y registro de tratamientos fitosanitarios.
-- Necesita la 0013. Se puede pegar otra vez sin problema.

-- ---------------------------------------------------------------
-- Visitas fijas con otra frecuencia en invierno
-- Verano = abril a septiembre; invierno = octubre a marzo.
-- frecuencia_invierno null = la misma todo el año.
-- 'pausa' = en invierno no hay visitas (vuelven el 1 de abril).
-- ---------------------------------------------------------------
alter table public.planes_visita add column if not exists frecuencia_invierno text;
alter table public.planes_visita drop constraint if exists planes_visita_frecuencia_invierno;
alter table public.planes_visita add constraint planes_visita_frecuencia_invierno
  check (frecuencia_invierno is null or frecuencia_invierno in ('semanal', 'quincenal', 'mensual', 'pausa'));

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
  f text;
  creadas integer := 0;
  n integer;
begin
  for plan in
    select * from public.planes_visita p
    where p.activo
      and p.empresa_id = public.mi_empresa_id()
      and p.tecnico_id = auth.uid()
  loop
    if plan.frecuencia_invierno is null then
      -- Igual todo el año (como antes de la 0014).
      k := 0;
      if plan.frecuencia = 'mensual' then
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
    else
      -- Cambia con la temporada: se recorre desde el principio del plan,
      -- así los días salen siempre iguales y no se duplican.
      dia := plan.desde;
      loop
        exit when dia > limite or (plan.hasta is not null and dia > plan.hasta);
        f := case when extract(month from dia) between 4 and 9
                  then plan.frecuencia else plan.frecuencia_invierno end;

        if f = 'pausa' then
          -- Saltar al 1 de abril siguiente, al mismo día de la semana que el plan.
          dia := make_date(extract(year from dia)::integer + (case when extract(month from dia) >= 10 then 1 else 0 end), 4, 1);
          dia := dia + ((extract(dow from plan.desde)::integer - extract(dow from dia)::integer + 7) % 7);
          continue;
        end if;

        if dia >= current_date then
          insert into public.visitas
            (empresa_id, piscina_id, tecnico_id, fecha, hora, plan_id, fecha_plan)
          values
            (plan.empresa_id, plan.piscina_id, plan.tecnico_id, dia, plan.hora, plan.id, dia)
          on conflict (plan_id, fecha_plan) where plan_id is not null do nothing;
          get diagnostics n = row_count;
          creadas := creadas + n;
        end if;

        dia := case f
                 when 'semanal' then dia + 7
                 when 'quincenal' then dia + 14
                 else (dia + interval '1 month')::date
               end;
      end loop;
    end if;
  end loop;
  return creadas;
end;
$$;

revoke execute on function public.generar_visitas(date) from public, anon;
grant execute on function public.generar_visitas(date) to authenticated;

-- ---------------------------------------------------------------
-- Tarifas de jardinería (para presupuestar por m²) y nº ROPO de la empresa
-- ---------------------------------------------------------------
alter table public.empresas add column if not exists tarifa_cesped_m2 numeric(8, 3)
  check (tarifa_cesped_m2 is null or tarifa_cesped_m2 >= 0);
alter table public.empresas add column if not exists tarifa_seto_m numeric(8, 3)
  check (tarifa_seto_m is null or tarifa_seto_m >= 0);
alter table public.empresas add column if not exists ropo text
  check (ropo is null or char_length(ropo) <= 40);

-- Nº de carné de aplicador de fitosanitarios de cada persona (lo pone gestión).
alter table public.perfiles add column if not exists carne_fito text
  check (carne_fito is null or char_length(carne_fito) <= 40);

-- ---------------------------------------------------------------
-- Registro de tratamientos fitosanitarios (RD 1311/2012)
-- Se copia el nombre y el carné del aplicador del momento: el registro
-- no cambia aunque luego la persona deje la empresa.
-- ---------------------------------------------------------------
create table if not exists public.tratamientos_fito (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references public.empresas (id) on delete cascade,
  piscina_id         uuid not null references public.piscinas (id) on delete cascade,  -- el jardín
  visita_id          uuid references public.visitas (id) on delete set null,
  aplicado_en        timestamptz not null default now(),
  aplicador_id       uuid references public.perfiles (id) on delete set null,
  aplicador_nombre   text check (char_length(aplicador_nombre) <= 120),
  carne_numero       text check (char_length(carne_numero) <= 40),
  producto           text not null check (char_length(producto) between 1 and 200),
  num_registro       text check (char_length(num_registro) <= 40),   -- nº de registro del producto (MAPA)
  plaga              text check (char_length(plaga) <= 200),          -- plaga o motivo
  dosis              text check (char_length(dosis) <= 60),           -- p. ej. "2 ml/l"
  cantidad           numeric(10, 3) check (cantidad is null or cantidad >= 0),
  unidad             text check (char_length(unidad) <= 20),
  superficie_m2      numeric(10, 2) check (superficie_m2 is null or superficie_m2 >= 0),
  plazo_reentrada_h  integer check (plazo_reentrada_h is null or plazo_reentrada_h between 0 and 720),
  creado_en          timestamptz not null default now()
);
create index if not exists tratamientos_fito_empresa on public.tratamientos_fito (empresa_id, aplicado_en desc);
create index if not exists tratamientos_fito_piscina on public.tratamientos_fito (piscina_id, aplicado_en desc);
create index if not exists tratamientos_fito_visita on public.tratamientos_fito (visita_id);

alter table public.tratamientos_fito enable row level security;

drop policy if exists "leer" on public.tratamientos_fito;
create policy "leer" on public.tratamientos_fito
  for select using (empresa_id = public.mi_empresa_id());
-- Cada uno apunta sus propios tratamientos.
drop policy if exists "crear" on public.tratamientos_fito;
create policy "crear" on public.tratamientos_fito
  for insert with check (empresa_id = public.mi_empresa_id() and aplicador_id = auth.uid());
-- Al corregir una visita se reemplazan: lo puede hacer quien los apuntó o gestión.
drop policy if exists "borrar" on public.tratamientos_fito;
create policy "borrar" on public.tratamientos_fito
  for delete using (empresa_id = public.mi_empresa_id() and (aplicador_id = auth.uid() or public.soy_admin()));

grant select, insert, delete on public.tratamientos_fito to authenticated;
revoke all on public.tratamientos_fito from anon;
