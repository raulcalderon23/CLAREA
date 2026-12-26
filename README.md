# Clarea

App para empresas pequeñas de mantenimiento de piscinas en España: clientes y piscinas,
ruta del día de cada técnico, registro de la visita (cloro, pH, fotos), informe por email al
cliente y registro sanitario. Es una web instalable en el móvil (PWA).

**Tecnología:** Next.js 16 · Supabase (base de datos y usuarios, región UE) · Vercel (hosting) ·
Resend (emails). Todo en planes gratuitos para empezar.

## Plan por fases (4-6 semanas)

| Fase | Qué incluye | Estado |
|---|---|---|
| 0 · Base | Proyecto, login, alta de empresa, esquema de datos con seguridad por empresa, app instalable, pantallas de ruta y clientes | ✅ Hecho |
| 1 · Visita | Formulario de visita: mediciones con aviso si están fuera de rango, tareas, productos, fotos, marcar como hecha con nota; vista semanal | ✅ Hecho |
| 2 · Sin cobertura | Guardar visitas y fotos en el móvil sin conexión y enviarlas al volver la cobertura; precargar la ruta del día | ✅ Hecho |
| 3 · Informes y registro | Informe por email al cliente (Resend) tras cada visita; libro de registro sanitario por piscina, descargable en PDF | ✅ Hecho |
| 4 · Equipo y ruta ✅ | App del jefe (`/jefe`: panel del día, asignar, invitar técnicos por enlace), visitas fijas, ruta ordenada por cercanía | Semana 4-5 |
| 5 · Pilotos | Pulir con 3-5 empresas reales, corregir lo que salga, dominio propio | Semana 5-6 |

Fuera de la primera versión: cobros SEPA, Verifactu, optimización automática de rutas,
jardinería, IA.

## Puesta en marcha (una sola vez)

### 1. Supabase (base de datos)
1. Crea una cuenta en <https://supabase.com> y un proyecto nuevo. En **Region** elige una de
   Europa (por ejemplo *Frankfurt* o *Paris*).
2. Ve a **SQL Editor → New query**, pega el contenido de
   [`supabase/migrations/0001_esquema_inicial.sql`](supabase/migrations/0001_esquema_inicial.sql) y pulsa **Run**.
   Repite lo mismo con cada archivo siguiente de esa carpeta, en orden (`0002_permisos.sql`, …).
3. Ve a **Project Settings → API** y copia la **Project URL** y la **publishable key**.

### 2. Vercel (publicar la web)
1. Crea una cuenta en <https://vercel.com> entrando con GitHub.
2. **Add New → Project**, elige el repositorio `CLAREA`.
3. En **Environment Variables** añade las dos variables de [`.env.example`](.env.example) con los
   valores de Supabase y pulsa **Deploy**.
4. En Supabase, **Authentication → URL Configuration**, pon la dirección que te dé Vercel
   como *Site URL*.

### 3. Resend (informes por email)
1. Crea una cuenta en <https://resend.com> y, en **API Keys**, crea una clave.
2. En Vercel → Settings → Environment Variables añade `RESEND_API_KEY` (la clave) y
   `EMAIL_REMITENTE`, por ejemplo `Clarea <informes@tudominio.es>`, y vuelve a desplegar.
3. Para enviar a cualquier cliente, Resend pide verificar un dominio tuyo (**Domains**).
   Mientras tanto puedes usar `Clarea <onboarding@resend.dev>`, que solo entrega a tu propio email.

### 4. IA (opcional)
1. Crea una cuenta en <https://console.anthropic.com>, añade un método de pago con un poco de saldo
   (Billing) y, en **API Keys**, crea una clave.
2. En Vercel → Settings → Environment Variables añade `ANTHROPIC_API_KEY` con esa clave y vuelve a desplegar.
3. Activa: foto de la tira → mediciones y "¿Qué echo?" (técnico), y alta rápida de clientes (jefe).

### 5. Conector para asistentes de IA (opcional, gratis)
Permite gestionar Clarea hablando con Claude, ChatGPT u otro asistente compatible con MCP.
1. Pega `supabase/migrations/0017_conector_ia_permisos.sql` en Supabase → SQL Editor (incluye la 0009).
2. En Supabase → Project Settings → API Keys → **Secret keys**, copia la clave secreta (`sb_secret_…`).
3. En Vercel → Settings → Environment Variables añade `SUPABASE_SECRET_KEY` con ese valor y vuelve a desplegar.
   No la pongas nunca en el código ni la mandes a nadie.
4. En la web de la oficina: Ajustes → **Asistente de IA** → Crear, y pega la dirección en tu asistente.

Dirección: `https://<tu-web>/api/mcp/<clave>` (o `https://<tu-web>/api/mcp` con `Authorization: Bearer <clave>`).
Herramientas: ver_agenda, ver_visita, buscar_clientes, ver_equipo, asignar_visita, programar_visita,
crear_cliente, resumen_registro_sanitario. No puede borrar nada.

La migración `0010_crm.sql` es de una función retirada; sigue en la carpeta para no romper el historial y no
hace falta pegarla.

### 6. Incidencias y checklist por piscina
1. Pega `supabase/migrations/0011_incidencias_y_checklist.sql` en Supabase → SQL Editor.
2. Técnico: en la visita o en la ficha de la piscina, **⚠️ Avisar de un problema** (tipo, frase, foto,
   urgente). Funciona sin cobertura: se envía sola al volver la señal.
3. Gestión: **⚠️ Incidencias** (menú lateral, o el aviso del Panel en el móvil) para resolverlas.
4. Gestión: en Clientes → piscina, **✅ Checklist de la visita**: quitar o añadir tareas y marcar las
   obligatorias. Sin la migración, todo sigue funcionando con la lista estándar.

### 7. Trabajos, presupuestos y material
1. Pega `supabase/migrations/0012_trabajos.sql` en Supabase → SQL Editor (antes, la 0011).
2. Gestión → **🔧 Trabajos**: presupuesto con líneas e IVA → PDF o email al cliente → aceptado →
   programar la visita. Cuando el técnico la cierra como hecha, el trabajo queda hecho solo.
   Desde una incidencia, **💶 Hacer presupuesto** lo rellena.
3. Gestión → **📦 Material**: lo que piden los técnicos ("Falta material") y lo gastado en 7/30/90 días.

### 8. Probar en tu ordenador (opcional)
```bash
npm install
cp .env.example .env.local   # y rellena los valores
npm run dev                  # abre http://localhost:3000
```

## Estructura

- `src/app/(app)/` pantallas con sesión: `hoy`, `clientes`, `visitas`, `registro`
- `src/app/login`, `src/app/bienvenida` entrada y alta de empresa
- `src/lib/calidad-agua.ts` valores de referencia del RD 742/2013
- `src/lib/langelier.ts` índice de Langelier (calculadora en la Guía del agua)
- `src/lib/checklist.ts` checklist de tareas por piscina (estándar, propias y obligatorias)
- `src/lib/trabajos.ts` trabajos y presupuestos (estados, totales con IVA); `presupuesto-email.ts` el email
- `src/lib/material.ts` suma del material gastado
- `src/lib/incidencias.ts` avisos del técnico a la oficina (tipos, validación; `*-servidor.ts` lee de la BD)
- `src/lib/supabase/` conexión con Supabase
- `public/sw.js` service worker (funcionamiento sin cobertura)
- `supabase/migrations/` cambios de la base de datos, en orden
