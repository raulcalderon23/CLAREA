"use client";

import { useActionState } from "react";
import { cerrarVisita } from "./acciones";

export function CerrarVisita({ id, notas }: { id: string; notas: string | null }) {
  const [estado, accion, enviando] = useActionState(cerrarVisita, undefined);
  return (
    <form action={accion} className="tarjeta space-y-3">
      <input type="hidden" name="id" value={id} />
      <div>
        <label className="etiqueta" htmlFor="notas">Nota para el jefe</label>
        <textarea
          className="campo"
          id="notas"
          name="notas"
          rows={3}
          defaultValue={notas ?? ""}
          placeholder="Todo bien / agua algo verde, he echado choque / no había nadie para abrir…"
        />
      </div>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button name="estado" value="hecha" className="boton w-full bg-emerald-600 py-4 text-lg active:bg-emerald-700" disabled={enviando}>
        ✓ Hecha
      </button>
      <button name="estado" value="no_realizada" className="boton-secundario w-full text-red-700 ring-red-300" disabled={enviando}>
        No se ha podido hacer
      </button>
    </form>
  );
}
