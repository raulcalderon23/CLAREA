-- Clarea · app del jefe: invitar técnicos al equipo
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.
-- El jefe crea un código de invitación y lo manda por WhatsApp como enlace.
-- El técnico se registra, pega el código (o abre el enlace) y entra en la
-- empresa con rol técnico. Cada código sirve para una persona y caduca.

create table if not exists public.invitaciones (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas (id) on delete cascade,
  codigo      text not null unique,
  rol         public.rol_usuario not null default 'tecnico',
  nombre      text,              -- para quién es (solo para que el jefe se aclare)
  creada_por  uuid references public.perfiles (id) on delete set null,
  caduca_en   timestamptz not null default now() + interval '14 days',
  usada_por   uuid references public.perfiles (id) on delete set null,
  usada_en    timestamptz,
  creado_en   timestamptz not null default now()
);
create index if not exists invitaciones_empresa on public.invitaciones (empresa_id);

alter table public.invitaciones enable row level security;

-- Solo el jefe ve y gestiona las invitaciones de su empresa.
drop policy if exists "jefe ve" on public.invitaciones;
create policy "jefe ve" on public.invitaciones
  for select using (empresa_id = public.mi_empresa_id() and public.soy_admin());
drop policy if exists "jefe crea" on public.invitaciones;
create policy "jefe crea" on public.invitaciones
  for insert with check (empresa_id = public.mi_empresa_id() and public.soy_admin());
drop policy if exists "jefe borra" on public.invitaciones;
create policy "jefe borra" on public.invitaciones
  for delete using (empresa_id = public.mi_empresa_id() and public.soy_admin());

grant select, insert, delete on public.invitaciones to authenticated;
revoke all on public.invitaciones from anon;

-- Crea una invitación con un código corto fácil de dictar (sin 0/O, 1/I).
create or replace function public.crear_invitacion(para text default null)
returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  nuevo text;
begin
  if not public.soy_admin() then
    raise exception 'Solo el jefe puede invitar';
  end if;
  loop
    nuevo := '';
    for i in 1..8 loop
      nuevo := nuevo || substr(letras, 1 + floor(random() * length(letras))::int, 1);
    end loop;
    exit when not exists (select 1 from public.invitaciones where codigo = nuevo);
  end loop;
  insert into public.invitaciones (empresa_id, codigo, nombre, creada_por)
  values (public.mi_empresa_id(), nuevo, nullif(trim(para), ''), auth.uid());
  return nuevo;
end;
$$;

-- El técnico se une con el código (el usuario aún no tiene empresa).
create or replace function public.unirse_empresa(codigo_invitacion text, nombre_usuario text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  inv public.invitaciones;
begin
  if auth.uid() is null then
    raise exception 'Hay que iniciar sesión';
  end if;
  if exists (select 1 from public.perfiles where id = auth.uid()) then
    raise exception 'Este usuario ya pertenece a una empresa';
  end if;
  if coalesce(trim(nombre_usuario), '') = '' then
    raise exception 'Falta tu nombre';
  end if;

  select * into inv from public.invitaciones
  where codigo = upper(replace(trim(codigo_invitacion), ' ', ''))
  for update;
  if not found or inv.usada_por is not null or inv.caduca_en < now() then
    raise exception 'Código no válido o caducado';
  end if;

  insert into public.perfiles (id, empresa_id, nombre, rol)
  values (auth.uid(), inv.empresa_id, trim(nombre_usuario), inv.rol);
  update public.invitaciones set usada_por = auth.uid(), usada_en = now() where id = inv.id;
  return inv.empresa_id;
end;
$$;

revoke execute on function public.crear_invitacion(text), public.unirse_empresa(text, text)
  from public, anon;
grant execute on function public.crear_invitacion(text), public.unirse_empresa(text, text)
  to authenticated;

-- El jefe también genera las visitas fijas de todo el equipo
-- (el técnico, solo las suyas).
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
  jefe boolean := public.soy_admin();
begin
  for plan in
    select * from public.planes_visita p
    where p.activo
      and p.empresa_id = public.mi_empresa_id()
      and (p.tecnico_id = auth.uid() or jefe)
  loop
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
  end loop;
  return creadas;
end;
$$;
