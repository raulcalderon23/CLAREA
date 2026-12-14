"use client";

import { useActionState, useState } from "react";
import { crearClave } from "./acciones";

/** Formulario para crear una clave y enseñar la dirección del conector una sola vez. */
export function NuevaClave({ origen }: { origen: string }) {
  const [estado, accion, enviando] = useActionState(crearClave, undefined);
  const [copiado, setCopiado] = useState(false);
  const direccion = estado?.clave ? `${origen}/api/mcp/${estado.clave}` : null;

  return (
    <div className="space-y-3">
      <form action={accion} className="flex gap-2">
        <input
          className="campo flex-1"
          name="nombre"
          placeholder="Para qué es (p. ej. Claude del móvil)"
          aria-label="Nombre de la conexión"
          maxLength={60}
        />
        <button className="boton bg-slate-900" disabled={enviando}>
          {enviando ? "Creando…" : "Crear"}
        </button>
      </form>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {direccion && (
        <div className="space-y-2 rounded-xl bg-amber-50 p-3 ring-1 ring-amber-300">
          <p className="text-sm font-semibold">
            Copia esta dirección ahora: por seguridad no se vuelve a mostrar. Quien la tenga puede ver y cambiar los
            datos de tu empresa, así que no la compartas.
          </p>
          <p className="break-all rounded-lg bg-white p-2 font-mono text-xs">{direccion}</p>
          <button
            type="button"
            className="boton-secundario w-full py-2"
            onClick={async () => {
              await navigator.clipboard.writeText(direccion);
              setCopiado(true);
            }}
          >
            {copiado ? "✅ Copiada" : "📋 Copiar dirección"}
          </button>
        </div>
      )}
    </div>
  );
}
