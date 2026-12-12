@AGENTS.md

# Clarea: notas para trabajar en este repo

- La interfaz y el código propio están en español (nombres de variables, tablas y textos).
- El usuario final es un técnico de piscinas con el móvil en la mano: botones grandes, poco texto.
- Cada tabla de datos lleva `empresa_id` y RLS por empresa (`mi_empresa_id()`); cualquier tabla
  nueva debe seguir el mismo patrón en una migración nueva en `supabase/migrations/`.
- Comprobar con `npm run lint` y `npm run build` antes de subir.
