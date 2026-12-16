"use client";

import { useActionState } from "react";
import { crearEmpresa, unirseEquipo } from "./acciones";

export function FormularioEmpresa() {
  const [estado, accion, enviando] = useActionState(crearEmpresa, undefined);
  return (
    <form action={accion} className="tarjeta space-y-4">
      <div>
        <label className="etiqueta" htmlFor="empresa">Nombre de tu empresa</label>
        <input className="campo" id="empresa" name="empresa" placeholder="Mantenimientos Levante S.L." required />
      </div>
      <div>
        <label className="etiqueta" htmlFor="nombre">Tu nombre</label>
        <input className="campo" id="nombre" name="nombre" autoComplete="name" required />
      </div>
      <fieldset>
        <legend className="etiqueta">¿A qué os dedicáis?</legend>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 rounded-xl p-3 ring-1 ring-slate-300 has-checked:bg-slate-50 has-checked:ring-marca">
            <input type="checkbox" name="servicios" value="piscinas" defaultChecked className="h-6 w-6 accent-marca" />
            💧 Piscinas
          </label>
          <label className="flex items-center gap-2 rounded-xl p-3 ring-1 ring-slate-300 has-checked:bg-slate-50 has-checked:ring-marca">
            <input type="checkbox" name="servicios" value="jardineria" className="h-6 w-6 accent-marca" />
            🌿 Jardinería
          </label>
        </div>
      </fieldset>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Creando…" : "Crear empresa"}
      </button>
    </form>
  );
}

export function FormularioUnirse({ codigo }: { codigo?: string }) {
  const [estado, accion, enviando] = useActionState(unirseEquipo, undefined);
  return (
    <form action={accion} className="tarjeta space-y-4">
      <div>
        <label className="etiqueta" htmlFor="codigo">Código de invitación</label>
        <input
          className="campo font-mono uppercase tracking-widest"
          id="codigo"
          name="codigo"
          defaultValue={codigo}
          placeholder="ABCD2345"
          autoCapitalize="characters"
          required
        />
      </div>
      <div>
        <label className="etiqueta" htmlFor="nombre-tecnico">Tu nombre</label>
        <input className="campo" id="nombre-tecnico" name="nombre" autoComplete="name" required />
      </div>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Entrando…" : "Unirme al equipo"}
      </button>
    </form>
  );
}
