-- Clarea · los técnicos pueden corregir mediciones y productos de una visita
-- Al volver a guardar una visita, la app sustituye sus mediciones y
-- productos. Hasta ahora solo el jefe podía borrar, así que se duplicaban.

drop policy if exists "borrar" on public.mediciones;
create policy "borrar" on public.mediciones
  for delete using (empresa_id = public.mi_empresa_id());

drop policy if exists "borrar" on public.productos_aplicados;
create policy "borrar" on public.productos_aplicados
  for delete using (empresa_id = public.mi_empresa_id());
