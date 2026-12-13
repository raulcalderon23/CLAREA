-- Clarea · hora de cada visita (opcional; si no hay hora se usa el orden)
alter table public.visitas add column if not exists hora time;
