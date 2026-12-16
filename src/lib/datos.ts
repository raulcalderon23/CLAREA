import "server-only";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { leerServicios, tiposDeEmpresa } from "@/lib/servicios";

export type Perfil = {
  id: string;
  nombre: string;
  rol: "admin" | "tecnico";
  empresa_id: string;
  empresas: { nombre: string } | null;
};

/**
 * Devuelve el usuario con su perfil y empresa. Si no hay sesión manda al
 * login; si aún no tiene empresa, a la pantalla de bienvenida.
 */
export async function usuarioActual() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: perfil, error } = await supabase
    .from("perfiles")
    .select("id, nombre, rol, empresa_id, empresas(nombre)")
    .eq("id", data.claims.sub)
    .maybeSingle<Perfil>();

  // Un error de la base de datos no significa "sin empresa": mejor avisar
  // que mandar otra vez a la pantalla de alta.
  if (error) throw new Error("No se pudo leer tu perfil: " + error.message);
  if (!perfil) redirect("/bienvenida");
  return { supabase, perfil };
}

/** Fecha de hoy en España, formato AAAA-MM-DD. */
export function hoyEnEspana() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

/** Para la app del jefe: si no es jefe, a su programa. */
export async function jefeActual() {
  const datos = await usuarioActual();
  if (datos.perfil.rol !== "admin") redirect("/programa/hoy");
  return datos;
}

export type Companero = { id: string; nombre: string; rol: "admin" | "tecnico" };

/** Todas las personas de la empresa (jefes y técnicos), por nombre. */
export async function equipo(supabase: Awaited<ReturnType<typeof usuarioActual>>["supabase"]) {
  const { data } = await supabase.from("perfiles").select("id, nombre, rol").order("nombre").returns<Companero[]>();
  return data ?? [];
}

/**
 * Servicios activos de la empresa (piscinas, jardinería o los dos) y los
 * tipos de sitio que puede dar de alta. Sin la migración 0013, solo piscinas.
 */
export async function serviciosEmpresa(supabase: Awaited<ReturnType<typeof usuarioActual>>["supabase"]) {
  const { data, error } = await supabase.from("empresas").select("servicios").maybeSingle<{ servicios: unknown }>();
  const servicios = leerServicios(error ? null : data?.servicios);
  return { servicios, tipos: tiposDeEmpresa(servicios), migrada: !error };
}
