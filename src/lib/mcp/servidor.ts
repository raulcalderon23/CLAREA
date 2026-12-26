import "server-only";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { evaluar, type Parametro } from "@/lib/calidad-agua";
import { hoyEnEspana } from "@/lib/datos";
import { esFechaValida, esHoraValida, horaCorta, lunesDe, sumarDias } from "@/lib/fechas";
import type { ContextoMcp } from "./contexto";

/*
 * Herramientas del conector de Clarea para asistentes de IA.
 * IMPORTANTE: el cliente de base de datos se salta RLS, así que TODAS las
 * consultas llevan .eq("empresa_id", ctx.empresaId) y todas las altas
 * ponen empresa_id: ctx.empresaId.
 */

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Formato AAAA-MM-DD");
const hora = z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM");
const id = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "Id no válido");

type Respuesta = { content: { type: "text"; text: string }[]; isError?: boolean };
const ok = (datos: unknown): Respuesta => ({
  content: [{ type: "text", text: typeof datos === "string" ? datos : JSON.stringify(datos, null, 2) }],
});
const fallo = (mensaje: string): Respuesta => ({ content: [{ type: "text", text: mensaje }], isError: true });

type VisitaFila = {
  id: string;
  fecha: string;
  hora: string | null;
  estado: string;
  notas: string | null;
  tecnico_id: string | null;
  tecnico: { nombre: string } | null;
  piscinas: {
    id: string;
    nombre: string;
    direccion: string | null;
    clientes: { id: string; nombre: string; direccion: string | null; municipio: string | null } | null;
  } | null;
};
const COLUMNAS_VISITA =
  "id, fecha, hora, estado, notas, tecnico_id, tecnico:perfiles(nombre), piscinas(id, nombre, direccion, clientes(id, nombre, direccion, municipio))";

const visitaParaIA = (v: VisitaFila) => ({
  visita_id: v.id,
  fecha: v.fecha,
  hora: v.hora ? horaCorta(v.hora) : null,
  estado: v.estado,
  cliente: v.piscinas?.clientes?.nombre ?? null,
  piscina: v.piscinas?.nombre ?? null,
  piscina_id: v.piscinas?.id ?? null,
  direccion:
    v.piscinas?.direccion ||
    [v.piscinas?.clientes?.direccion, v.piscinas?.clientes?.municipio].filter(Boolean).join(", ") ||
    null,
  tecnico: v.tecnico?.nombre ?? null,
  tecnico_id: v.tecnico_id,
  notas: v.notas,
});

export function crearServidorMcp(ctx: ContextoMcp) {
  const { db, empresaId } = ctx;
  const servidor = new McpServer(
    { name: "clarea", version: "0.1.0" },
    {
      instructions:
        `Clarea es la app de mantenimiento de piscinas de la empresa "${ctx.empresa}". ` +
        `Estás conectado como ${ctx.nombre} (app de gestión). Las fechas son de España (Europe/Madrid), formato AAAA-MM-DD; hoy es ${hoyEnEspana()}. ` +
        "Antes de cambiar algo, busca los ids con ver_agenda, buscar_clientes o ver_equipo. " +
        "Confirma con la persona antes de hacer cambios en bloque.",
    },
  );

  /** Busca un técnico por id o por nombre (sin distinguir mayúsculas ni tildes). */
  async function resolverTecnico(valor: string): Promise<{ id: string; nombre: string } | string> {
    const { data } = await db.from("perfiles").select("id, nombre").eq("empresa_id", empresaId);
    const personas = data ?? [];
    const exacto = personas.find((p) => p.id === valor);
    if (exacto) return exacto;
    const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
    const buscado = norm(valor);
    const iguales = personas.filter((p) => norm(p.nombre) === buscado);
    const parecidos = iguales.length ? iguales : personas.filter((p) => norm(p.nombre).includes(buscado));
    if (parecidos.length === 1) return parecidos[0];
    if (parecidos.length > 1) return `Hay varias personas que encajan con "${valor}": ${parecidos.map((p) => p.nombre).join(", ")}.`;
    return `No hay nadie en el equipo llamado "${valor}". Equipo: ${personas.map((p) => p.nombre).join(", ")}.`;
  }

  servidor.registerTool(
    "ver_agenda",
    {
      title: "Ver la agenda de visitas",
      description:
        "Lista las visitas entre dos fechas (máximo 31 días), con cliente, piscina, dirección, técnico, hora y estado (pendiente, hecha, no_realizada). Sin fechas, devuelve las de hoy.",
      inputSchema: {
        desde: fecha.optional().describe("Primer día (AAAA-MM-DD). Por defecto, hoy."),
        hasta: fecha.optional().describe("Último día (AAAA-MM-DD). Por defecto, igual que desde."),
        tecnico: z.string().optional().describe("Nombre o id del técnico para ver solo sus visitas."),
        solo_sin_asignar: z.boolean().optional().describe("true para ver solo las visitas sin técnico."),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ desde, hasta, tecnico, solo_sin_asignar }) => {
      const inicio = desde && esFechaValida(desde) ? desde : hoyEnEspana();
      const fin = hasta && esFechaValida(hasta) ? hasta : inicio;
      if (fin < inicio) return fallo("La fecha 'hasta' es anterior a 'desde'.");
      if (sumarDias(inicio, 31) < fin) return fallo("Como mucho 31 días de una vez.");
      let consulta = db
        .from("visitas")
        .select(COLUMNAS_VISITA)
        .eq("empresa_id", empresaId)
        .gte("fecha", inicio)
        .lte("fecha", fin)
        .order("fecha")
        .order("hora", { nullsFirst: false })
        .order("orden");
      if (tecnico) {
        const t = await resolverTecnico(tecnico);
        if (typeof t === "string") return fallo(t);
        consulta = consulta.eq("tecnico_id", t.id);
      }
      if (solo_sin_asignar) consulta = consulta.is("tecnico_id", null);
      const { data, error } = await consulta.returns<VisitaFila[]>();
      if (error) return fallo("No se pudo leer la agenda: " + error.message);
      return ok({ desde: inicio, hasta: fin, total: data.length, visitas: data.map(visitaParaIA) });
    },
  );

  servidor.registerTool(
    "ver_visita",
    {
      title: "Ver una visita",
      description: "Detalle de una visita: datos, notas del técnico, mediciones del agua y productos echados.",
      inputSchema: { visita_id: id },
      annotations: { readOnlyHint: true },
    },
    async ({ visita_id }) => {
      const { data: v } = await db
        .from("visitas")
        .select(COLUMNAS_VISITA + ", tareas, fin")
        .eq("empresa_id", empresaId)
        .eq("id", visita_id)
        .maybeSingle<VisitaFila & { tareas: string[]; fin: string | null }>();
      if (!v) return fallo("No existe esa visita.");
      const [{ data: mediciones }, { data: productos }] = await Promise.all([
        db
          .from("mediciones")
          .select("medido_en, ph, cloro_libre, cloro_combinado, bromo_total, temperatura, turbidez, transparencia_ok, acido_isocianurico, redox, observaciones")
          .eq("empresa_id", empresaId)
          .eq("visita_id", visita_id),
        db.from("productos_aplicados").select("producto, cantidad, unidad").eq("empresa_id", empresaId).eq("visita_id", visita_id),
      ]);
      return ok({ ...visitaParaIA(v), tareas: v.tareas, terminada_en: v.fin, mediciones, productos });
    },
  );

  servidor.registerTool(
    "buscar_clientes",
    {
      title: "Buscar clientes",
      description: "Busca clientes por nombre o municipio y devuelve sus datos de contacto y sus piscinas (con piscina_id).",
      inputSchema: {
        texto: z.string().optional().describe("Parte del nombre o del municipio. Vacío = todos (máximo 50)."),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ texto }) => {
      let consulta = db
        .from("clientes")
        .select("id, nombre, tipo, telefono, email, direccion, municipio, notas, piscinas(id, nombre, uso, volumen_m3, desinfeccion, direccion, activa)")
        .eq("empresa_id", empresaId)
        .eq("activo", true)
        .order("nombre")
        .limit(50);
      const limpio = texto?.replace(/[%,()*]/g, " ").trim();
      if (limpio) consulta = consulta.or(`nombre.ilike.%${limpio}%,municipio.ilike.%${limpio}%`);
      const { data, error } = await consulta;
      if (error) return fallo("No se pudo buscar: " + error.message);
      return ok({
        total: data.length,
        clientes: data.map(({ id: cliente_id, piscinas, ...resto }) => ({
          cliente_id,
          ...resto,
          piscinas: (piscinas ?? []).map(({ id: piscina_id, ...p }) => ({ piscina_id, ...p })),
        })),
      });
    },
  );

  servidor.registerTool(
    "ver_equipo",
    {
      title: "Ver el equipo",
      description: "Personas del equipo (gestión y técnicos) con su id y las visitas que tienen esta semana.",
      annotations: { readOnlyHint: true },
    },
    async () => {
      const lunes = lunesDe(hoyEnEspana());
      const [{ data: personas }, { data: semana }] = await Promise.all([
        db.from("perfiles").select("id, nombre, rol").eq("empresa_id", empresaId).order("nombre"),
        db
          .from("visitas")
          .select("tecnico_id, estado")
          .eq("empresa_id", empresaId)
          .gte("fecha", lunes)
          .lte("fecha", sumarDias(lunes, 6)),
      ]);
      return ok(
        (personas ?? []).map((p) => {
          const suyas = (semana ?? []).filter((v) => v.tecnico_id === p.id);
          return {
            tecnico_id: p.id,
            nombre: p.nombre,
            rol: p.rol === "admin" ? "gestión" : "técnico",
            visitas_esta_semana: suyas.length,
            pendientes_esta_semana: suyas.filter((v) => v.estado === "pendiente").length,
          };
        }),
      );
    },
  );

  servidor.registerTool(
    "asignar_visita",
    {
      title: "Asignar o mover una visita",
      description:
        "Cambia el técnico de una visita y, si se indica, el día y la hora. Para dejarla sin técnico usa tecnico = \"\". Solo visitas pendientes.",
      inputSchema: {
        visita_id: id,
        tecnico: z.string().optional().describe("Nombre o id del técnico. \"\" = sin asignar. Sin indicar = no cambia."),
        fecha: fecha.optional().describe("Nuevo día (AAAA-MM-DD)."),
        hora: z.union([hora, z.literal("")]).optional().describe("Nueva hora (HH:MM). \"\" = sin hora."),
      },
      annotations: { destructiveHint: false, idempotentHint: true },
    },
    async (args) => {
      const { data: v } = await db
        .from("visitas")
        .select("id, estado")
        .eq("empresa_id", empresaId)
        .eq("id", args.visita_id)
        .maybeSingle();
      if (!v) return fallo("No existe esa visita.");
      if (v.estado !== "pendiente") return fallo("Esa visita ya está hecha o cerrada; no se cambia.");
      const cambios: Record<string, string | null> = {};
      let quien = "sin cambiar";
      if (args.tecnico !== undefined) {
        if (args.tecnico.trim() === "") {
          cambios.tecnico_id = null;
          quien = "sin asignar";
        } else {
          const t = await resolverTecnico(args.tecnico);
          if (typeof t === "string") return fallo(t);
          cambios.tecnico_id = t.id;
          quien = t.nombre;
        }
      }
      if (args.fecha) {
        if (!esFechaValida(args.fecha)) return fallo("Fecha no válida.");
        cambios.fecha = args.fecha;
      }
      if (args.hora !== undefined) cambios.hora = esHoraValida(args.hora) ? args.hora : null;
      if (!Object.keys(cambios).length) return fallo("No has indicado ningún cambio.");
      const { error } = await db.from("visitas").update(cambios).eq("empresa_id", empresaId).eq("id", args.visita_id);
      if (error) return fallo("No se pudo cambiar: " + error.message);
      return ok({ hecho: true, visita_id: args.visita_id, tecnico: quien, ...cambios });
    },
  );

  servidor.registerTool(
    "programar_visita",
    {
      title: "Programar una visita",
      description: "Crea una visita suelta a una piscina un día concreto, con técnico y hora opcionales.",
      inputSchema: {
        piscina_id: id,
        fecha: fecha,
        hora: hora.optional(),
        tecnico: z.string().optional().describe("Nombre o id del técnico. Sin indicar = sin asignar."),
      },
      annotations: { destructiveHint: false },
    },
    async (args) => {
      if (!esFechaValida(args.fecha)) return fallo("Fecha no válida.");
      const { data: piscina } = await db
        .from("piscinas")
        .select("id, nombre, clientes(nombre)")
        .eq("empresa_id", empresaId)
        .eq("id", args.piscina_id)
        .maybeSingle<{ id: string; nombre: string; clientes: { nombre: string } | null }>();
      if (!piscina) return fallo("No existe esa piscina. Búscala con buscar_clientes.");
      let tecnico: { id: string; nombre: string } | null = null;
      if (args.tecnico?.trim()) {
        const t = await resolverTecnico(args.tecnico);
        if (typeof t === "string") return fallo(t);
        tecnico = t;
      }
      const { data, error } = await db
        .from("visitas")
        .insert({
          empresa_id: empresaId,
          piscina_id: piscina.id,
          tecnico_id: tecnico?.id ?? null,
          fecha: args.fecha,
          hora: args.hora && esHoraValida(args.hora) ? args.hora : null,
          orden: 999,
        })
        .select("id")
        .single();
      if (error) return fallo("No se pudo programar: " + error.message);
      return ok({
        hecho: true,
        visita_id: data.id,
        cliente: piscina.clientes?.nombre,
        piscina: piscina.nombre,
        fecha: args.fecha,
        hora: args.hora ?? null,
        tecnico: tecnico?.nombre ?? "sin asignar",
      });
    },
  );

  servidor.registerTool(
    "crear_cliente",
    {
      title: "Dar de alta un cliente",
      description:
        "Crea un cliente con sus piscinas. Antes, comprueba con buscar_clientes que no exista ya. Si no se dan piscinas, se crea una llamada \"Piscina\".",
      inputSchema: {
        nombre: z.string().min(1).max(120),
        tipo: z.enum(["particular", "comunidad", "hotel", "otro"]).optional(),
        telefono: z.string().max(40).optional(),
        email: z.string().email().optional(),
        direccion: z.string().max(200).optional(),
        municipio: z.string().max(80).optional(),
        codigo_postal: z.string().max(10).optional(),
        notas: z.string().max(1000).optional(),
        piscinas: z
          .array(
            z.object({
              nombre: z.string().max(80).optional(),
              uso: z.enum(["privada", "colectiva"]).optional().describe("colectiva = comunidades, hoteles, gimnasios…"),
              volumen_m3: z.number().positive().max(100000).optional(),
              desinfeccion: z.enum(["cloro", "salino", "bromo", "otro"]).optional(),
              direccion: z.string().max(200).optional().describe("Solo si es distinta de la del cliente."),
            }),
          )
          .max(20)
          .optional(),
      },
      annotations: { destructiveHint: false },
    },
    async ({ piscinas, ...cliente }) => {
      const { data, error } = await db
        .from("clientes")
        .insert({ empresa_id: empresaId, ...cliente })
        .select("id")
        .single();
      if (error) return fallo("No se pudo crear el cliente: " + error.message);
      const lista = piscinas?.length ? piscinas : [{}];
      const { data: creadas, error: errorP } = await db
        .from("piscinas")
        .insert(
          lista.map((p) => ({
            empresa_id: empresaId,
            cliente_id: data.id,
            nombre: p.nombre?.trim() || "Piscina",
            uso: p.uso ?? (cliente.tipo === "comunidad" || cliente.tipo === "hotel" ? "colectiva" : "privada"),
            volumen_m3: p.volumen_m3 ?? null,
            desinfeccion: p.desinfeccion ?? "cloro",
            direccion: p.direccion ?? null,
          })),
        )
        .select("id, nombre");
      if (errorP) return fallo(`Cliente creado (${data.id}), pero fallaron las piscinas: ${errorP.message}`);
      return ok({ hecho: true, cliente_id: data.id, nombre: cliente.nombre, piscinas: creadas });
    },
  );

  servidor.registerTool(
    "resumen_registro_sanitario",
    {
      title: "Resumen del registro sanitario",
      description:
        "Para un mes, cuántos controles del agua tiene cada piscina y cuántos se salen del rango legal (RD 742/2013). Por defecto, solo piscinas de uso colectivo.",
      inputSchema: {
        mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional().describe("AAAA-MM. Por defecto, el mes actual."),
        todas: z.boolean().optional().describe("true para incluir también las privadas."),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ mes, todas }) => {
      const elMes = mes ?? hoyEnEspana().slice(0, 7);
      const desde = `${elMes}-01`;
      const [a, m] = elMes.split("-").map(Number);
      const siguiente = new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 10);
      let consulta = db
        .from("piscinas")
        .select("id, nombre, uso, clientes!inner(nombre, activo)")
        .eq("empresa_id", empresaId)
        .eq("activa", true)
        .eq("clientes.activo", true);
      if (!todas) consulta = consulta.eq("uso", "colectiva");
      const [{ data: piscinas }, { data: mediciones }] = await Promise.all([
        consulta.returns<{ id: string; nombre: string; uso: string; clientes: { nombre: string } | null }[]>(),
        db
          .from("mediciones")
          .select("piscina_id, medido_en, ph, cloro_libre, cloro_combinado, temperatura, turbidez")
          .eq("empresa_id", empresaId)
          .gte("medido_en", `${sumarDias(desde, -1)}T00:00:00Z`)
          .lt("medido_en", `${sumarDias(siguiente, 1)}T00:00:00Z`),
      ]);
      const dia = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date(iso));
      const params: Parametro[] = ["ph", "cloro_libre", "cloro_combinado", "temperatura", "turbidez"];
      const delMes = (mediciones ?? []).filter((x) => dia(x.medido_en).startsWith(elMes));
      return ok({
        mes: elMes,
        piscinas: (piscinas ?? []).map((p) => {
          const suyas = delMes.filter((x) => x.piscina_id === p.id);
          return {
            cliente: p.clientes?.nombre,
            piscina: p.nombre,
            piscina_id: p.id,
            uso: p.uso,
            controles: suyas.length,
            fuera_de_rango: suyas.filter((x) =>
              params.some((k) => evaluar(k, x[k as keyof typeof x] as number | null) === "fuera"),
            ).length,
          };
        }),
      });
    },
  );

  return servidor;
}
