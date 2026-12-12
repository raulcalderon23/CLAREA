"use client";

import { useActionState } from "react";
import { crearEmpresa } from "./acciones";

export function FormularioEmpresa() {
  const [estado, accion, enviando] = useActionState(crearEmpresa, undefined);
  return (
    <form action={accion} className="tarjeta space-y-4">
      <div>
        <label className="etiqueta" htmlFor="empresa">Nombre de tu empresa</label>
        <input className="campo" id="empresa" name="empresa" placeholder="Piscinas Levante S.L." required />
      </div>
      <div>
        <label className="etiqueta" htmlFor="nombre">Tu nombre</label>
        <input className="campo" id="nombre" name="nombre" autoComplete="name" required />
      </div>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Creando…" : "Empezar"}
      </button>
    </form>
  );
}
