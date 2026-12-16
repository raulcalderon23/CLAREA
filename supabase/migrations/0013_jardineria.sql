-- Clarea · jardinería
-- Se puede pegar otra vez sin problema: no borra datos ni falla si ya existe.
--
-- Piscinas y jardinería se venden como dos productos, pero es la misma app:
-- cada empresa activa los servicios que hace y no ve nada del otro.
-- Un jardín se guarda en la misma tabla que las piscinas (es "un sitio
-- donde se hace mantenimiento" de un cliente), con servicio = 'jardin'.
-- Así visitas, planes fijos, rutas, reparto, fotos, trabajos e informes
-- sirven para los dos sin duplicar nada.

-- ---------------------------------------------------------------
-- Servicios que ofrece cada empresa
-- ---------------------------------------------------------------
alter table public.empresas add column if not exists servicios text[] not null default array['piscinas'];

alter table public.empresas drop constraint if exists empresas_servicios_validos;
alter table public.empresas add constraint empresas_servicios_validos
  check (cardinality(servicios) between 1 and 2 and servicios <@ array['piscinas', 'jardineria']);

-- ---------------------------------------------------------------
-- Piscina o jardín
-- ---------------------------------------------------------------
alter table public.piscinas add column if not exists servicio text not null default 'piscina';

alter table public.piscinas drop constraint if exists piscinas_servicio_valido;
alter table public.piscinas add constraint piscinas_servicio_valido
  check (servicio in ('piscina', 'jardin'));

-- Datos propios del jardín (en las piscinas quedan vacíos).
alter table public.piscinas add column if not exists superficie_m2 numeric(10, 2)
  check (superficie_m2 is null or superficie_m2 >= 0);
alter table public.piscinas add column if not exists setos_m numeric(8, 1)      -- metros lineales de seto
  check (setos_m is null or setos_m >= 0);
alter table public.piscinas add column if not exists riego text
  check (riego is null or riego in ('manual', 'automatico', 'goteo', 'ninguno'));

create index if not exists piscinas_servicio on public.piscinas (empresa_id, servicio);
