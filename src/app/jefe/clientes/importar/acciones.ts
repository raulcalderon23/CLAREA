"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { jefeActual, serviciosEmpresa } from "@/lib/datos";
import { pedirDatos, type RespuestaIA } from "@/lib/ia";

const EsquemaPiscina = z.object({
  nombre: z.string().describe('Nombre corto, p. ej. "Piscina", "Piscina grande", "Jacuzzi"'),
  uso: z.enum(["privada", "colectiva"]),
  desinfeccion: z.enum(["cloro", "salino", "bromo", "otro"]),
  volumen_m3: z.number().nullable(),
});

const EsquemaCliente = z.object({
  nombre: z.string(),
  tipo: z.enum(["particular", "comunidad", "hotel", "otro"]),
  telefono: z.string().nullable(),
  email: z.string().nullable(),
  direccion: z.string().nullable().describe("Calle y número"),
  municipio: z.string().nullable(),
  codigo_postal: z.string().nullable(),
  notas: z.string().nullable().describe("Lo demás que sea útil (horario, llaves, perro…), breve"),
  piscinas: z.array(EsquemaPiscina),
});

const EsquemaLista = z.object({
  clientes: z.array(EsquemaCliente),
  dudas: z.string().describe("Qué no estaba claro, en una frase (vacío si nada)"),
});

export type ClienteImportado = z.infer<typeof EsquemaCliente>;
export type ListaImportada = z.infer<typeof EsquemaLista>;

/** Saca clientes y piscinas de un texto pegado (Excel, WhatsApp, notas…). */
export async function leerClientes(texto: string): Promise<RespuestaIA<ListaImportada>> {
  await jefeActual();
  const limpio = texto.trim();
  if (!limpio) return { ok: false, error: "Pega primero la lista de clientes." };
  if (limpio.length > 60_000) return { ok: false, error: "Es demasiado texto de golpe. Pégalo en partes más pequeñas." };

  return pedirDatos(
    EsquemaLista,
    `Ayudas a una empresa de mantenimiento de piscinas en España a pasar su lista de clientes a una app.
Te pegan texto copiado de un Excel (columnas separadas por tabuladores), de WhatsApp o de unas notas.
Saca cada cliente con sus piscinas:
- Copia los datos tal cual; no inventes teléfonos, emails ni direcciones (pon null si no están).
- Una fila de cabecera de Excel no es un cliente.
- tipo: "comunidad" para comunidades de vecinos o urbanizaciones, "hotel" para hoteles, campings y
  alojamientos, "particular" para personas o chalets, "otro" si no encaja.
- uso de la piscina: "colectiva" si es de comunidad, hotel, gimnasio, etc.; si no, "privada".
- desinfeccion: "salino" si habla de sal o electrólisis, "bromo" si habla de bromo; si no, "cloro".
- volumen en m³ (si dan medidas en metros, calcula largo × ancho × profundidad media; si dan litros, divide entre 1000).
- Si un cliente no menciona piscina, ponle una: nombre "Piscina", con lo que se pueda deducir.
- Si un mismo cliente aparece varias veces, júntalo.`,
    limpio,
  );
}

/** Guarda en la base de datos los clientes que el jefe ha revisado. */
export async function guardarClientes(lista: ClienteImportado[]): Promise<{ creados: number; error?: string }> {
  const { supabase, perfil } = await jefeActual();
  const validos = z.array(EsquemaCliente).safeParse(lista);
  if (!validos.success) return { creados: 0, error: "Los datos no son válidos. Vuelve a leer el texto." };
  // Una empresa solo de jardinería: a cada cliente se le crea su jardín.
  const soloJardin = !(await serviciosEmpresa(supabase)).servicios.includes("piscinas");

  let creados = 0;
  for (const c of validos.data) {
    if (!c.nombre.trim()) continue;
    const { data: cliente, error } = await supabase
      .from("clientes")
      .insert({
        empresa_id: perfil.empresa_id,
        nombre: c.nombre.trim(),
        tipo: c.tipo,
        telefono: c.telefono,
        email: c.email,
        direccion: c.direccion,
        municipio: c.municipio,
        codigo_postal: c.codigo_postal,
        notas: c.notas,
      })
      .select("id")
      .single();
    if (error || !cliente) {
      return { creados, error: `Se pararon en "${c.nombre}": ${error?.message ?? "error"}` };
    }
    const piscinas = c.piscinas.length ? c.piscinas : [{ nombre: "Piscina", uso: "privada", desinfeccion: "cloro", volumen_m3: null }];
    const filas: Record<string, unknown>[] = soloJardin
    ? [{ empresa_id: perfil.empresa_id, cliente_id: cliente.id, servicio: "jardin", nombre: "Jardín" }]
    : piscinas.map((p) => ({
        empresa_id: perfil.empresa_id,
        cliente_id: cliente.id,
        nombre: p.nombre || "Piscina",
        uso: p.uso,
        desinfeccion: p.desinfeccion,
        volumen_m3: p.volumen_m3,
      }));
    const { error: errorPiscinas } = await supabase.from("piscinas").insert(filas);
    if (errorPiscinas) return { creados, error: `Piscinas de "${c.nombre}": ${errorPiscinas.message}` };
    creados++;
  }
  revalidatePath("/jefe/clientes");
  revalidatePath("/clientes");
  return { creados };
}
