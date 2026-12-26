import { createHash, randomBytes } from "node:crypto";

/** Prefijo para reconocer las claves de Clarea. */
const PREFIJO = "clarea_";

/** Clave nueva al azar (32 bytes) en un formato que cabe en una URL. */
export function nuevaClave() {
  return PREFIJO + randomBytes(32).toString("base64url");
}

/** Huella de la clave: es lo único que se guarda en la base de datos. */
export function huella(clave: string) {
  return createHash("sha256").update(clave).digest("hex");
}

export function pareceClave(clave: unknown): clave is string {
  return typeof clave === "string" && clave.startsWith(PREFIJO) && /^[A-Za-z0-9_-]{40,80}$/.test(clave);
}
