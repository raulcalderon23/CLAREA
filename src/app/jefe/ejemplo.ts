"use server";

import { revalidatePath } from "next/cache";
import { hoyEnEspana, jefeActual, serviciosEmpresa } from "@/lib/datos";
import { generarVisitas } from "@/lib/planes";

const MARCA = " (ejemplo)";

const CLIENTES = [
  {
    nombre: "Comunidad Los Pinos",
    tipo: "comunidad",
    telefono: "600 000 001",
    direccion: "Calle Mayor 1",
    municipio: "Dénia",
    piscina: { nombre: "Piscina comunitaria", uso: "colectiva", desinfeccion: "cloro", volumen_m3: 180 },
    jardin: { servicio: "jardin", nombre: "Zonas verdes", superficie_m2: 900, riego: "automatico" },
    frecuencia: "semanal",
    hora: "09:00",
  },
  {
    nombre: "Hotel Mar Azul",
    tipo: "hotel",
    telefono: "600 000 002",
    direccion: "Avenida del Puerto 10",
    municipio: "Xàbia",
    piscina: { nombre: "Piscina exterior", uso: "colectiva", desinfeccion: "salino", volumen_m3: 250 },
    jardin: { servicio: "jardin", nombre: "Jardín del hotel", superficie_m2: 1500, riego: "automatico" },
    frecuencia: "semanal",
    hora: "11:30",
  },
  {
    nombre: "Chalet Familia García",
    tipo: "particular",
    telefono: "600 000 003",
    direccion: "Partida Benimaquia 5",
    municipio: "Dénia",
    piscina: { nombre: "Piscina", uso: "privada", desinfeccion: "cloro", volumen_m3: 45 },
    jardin: { servicio: "jardin", nombre: "Jardín", superficie_m2: 200, riego: "goteo" },
    frecuencia: "quincenal",
    hora: null,
  },
] as const;

/** Crea 3 clientes de ejemplo (con piscina o jardín) con visitas fijas para el jefe, para ver la app con datos. */
export async function cargarEjemplo() {
  const { supabase, perfil } = await jefeActual();
  const hoy = hoyEnEspana();
  // Empresa solo de jardinería: los ejemplos llevan jardín en vez de piscina.
  const conPiscinas = (await serviciosEmpresa(supabase)).servicios.includes("piscinas");
  for (const c of CLIENTES) {
    const { data: cliente, error } = await supabase
      .from("clientes")
      .insert({
        empresa_id: perfil.empresa_id,
        nombre: c.nombre + MARCA,
        tipo: c.tipo,
        telefono: c.telefono,
        direccion: c.direccion,
        municipio: c.municipio,
        notas: "Cliente de ejemplo: bórralo cuando quieras desde el Panel.",
      })
      .select("id")
      .single();
    if (error || !cliente) throw new Error("No se pudo crear el ejemplo: " + error?.message);
    const { data: piscina, error: e2 } = await supabase
      .from("piscinas")
      .insert({ empresa_id: perfil.empresa_id, cliente_id: cliente.id, ...(conPiscinas ? c.piscina : c.jardin) })
      .select("id")
      .single();
    if (e2 || !piscina) throw new Error("No se pudo crear el ejemplo: " + e2?.message);
    await supabase.from("planes_visita").insert({
      empresa_id: perfil.empresa_id,
      piscina_id: piscina.id,
      tecnico_id: perfil.id,
      frecuencia: c.frecuencia,
      hora: c.hora,
      desde: hoy,
    });
  }
  await generarVisitas(supabase, hoy);
  revalidatePath("/", "layout");
}

/** Borra los clientes de ejemplo (y con ellos sus piscinas, visitas y planes). */
export async function borrarEjemplo() {
  const { supabase } = await jefeActual();
  const { error } = await supabase.from("clientes").delete().like("nombre", `%${MARCA}`);
  if (error) throw new Error("No se pudo borrar el ejemplo: " + error.message);
  revalidatePath("/", "layout");
}
