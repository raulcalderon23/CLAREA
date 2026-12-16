"use client";

/**
 * Cola de cambios guardados en el móvil mientras no hay cobertura.
 * Vive en IndexedDB, así que sobrevive a cerrar la app o apagar el móvil.
 */
import { createStore, del, entries, get, set } from "idb-keyval";
import type { CierreVisita } from "@/lib/cierre-visita";
import type { NuevaIncidencia } from "@/lib/incidencias";

export type ElementoCola =
  | { tipo: "visita"; cierre: CierreVisita; intentos: number; error?: string }
  | {
      tipo: "foto";
      id: string;
      empresaId: string;
      visitaId: string;
      blob: Blob;
      /** Antes o después del trabajo (jardines). Las fotos viejas de la cola no lo traen. */
      momento?: "antes" | "despues" | null;
      intentos: number;
      error?: string;
    }
  | { tipo: "incidencia"; incidencia: NuevaIncidencia; foto: Blob | null; intentos: number; error?: string };

const EVENTO = "clarea-cola";
let almacen: ReturnType<typeof createStore> | null = null;
const db = () => (almacen ??= createStore("clarea", "cola"));

const avisar = () => window.dispatchEvent(new Event(EVENTO));

export async function guardarVisitaEnCola(cierre: CierreVisita) {
  await set(`visita:${cierre.id}`, { tipo: "visita", cierre, intentos: 0 } satisfies ElementoCola, db());
  avisar();
}

export async function guardarFotoEnCola(foto: {
  id: string;
  empresaId: string;
  visitaId: string;
  blob: Blob;
  momento?: "antes" | "despues" | null;
}) {
  await set(`foto:${foto.id}`, { tipo: "foto", ...foto, intentos: 0 } satisfies ElementoCola, db());
  avisar();
}

export async function guardarIncidenciaEnCola(incidencia: NuevaIncidencia, foto: Blob | null) {
  await set(`incidencia:${incidencia.id}`, { tipo: "incidencia", incidencia, foto, intentos: 0 } satisfies ElementoCola, db());
  avisar();
}

export async function leerCola(): Promise<[string, ElementoCola][]> {
  return (await entries(db())) as [string, ElementoCola][];
}

export async function visitaEnCola(id: string): Promise<boolean> {
  return (await get(`visita:${id}`, db())) !== undefined;
}

export async function quitarDeCola(clave: string) {
  await del(clave, db());
  avisar();
}

export async function anotarFallo(clave: string, elemento: ElementoCola, error: string) {
  await set(clave, { ...elemento, intentos: elemento.intentos + 1, error }, db());
  avisar();
}

/** Ejecuta fn cada vez que cambia la cola (en esta pestaña). */
export function alCambiarCola(fn: () => void) {
  window.addEventListener(EVENTO, fn);
  return () => window.removeEventListener(EVENTO, fn);
}

/** true si el error es de red (sin cobertura), no un error de la app. */
export function esErrorDeRed(e: unknown) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true;
  return e instanceof TypeError || (e instanceof Error && /fetch|network|Failed|Load failed/i.test(e.message));
}
