-- Clarea · ubicación de las piscinas (para ordenar la ruta por cercanía)
-- Se puede pegar otra vez sin problema.
-- La app busca las coordenadas a partir de la dirección (OpenStreetMap)
-- la primera vez que hacen falta, o el técnico las guarda con el GPS del
-- móvil estando en la piscina. geo_direccion recuerda qué dirección se usó:
-- si cambia la dirección, se vuelven a buscar.

alter table public.piscinas
  add column if not exists latitud double precision,
  add column if not exists longitud double precision,
  add column if not exists geo_direccion text;
