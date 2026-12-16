"use client";

import { useActionState } from "react";
import { NOMBRE_SERVICIO, SERVICIOS_EMPRESA, type ServicioEmpresa } from "@/lib/servicios";
import { guardarServicios } from "./acciones";

const EXPLICACION: Record<ServicioEmpresa, string> = {
  piscinas: "Lecturas del agua, dosis, registro sanitario y Guía del agua.",
  jardineria: "Jardines con césped, setos y riego, y su checklist y productos.",
};

export function FormularioServicios({ actuales }: { actuales: ServicioEmpresa[] }) {
  const [estado, enviar, enviando] = useActionState(guardarServicios, undefined);
  return (
    <form action={enviar} className="tarjeta space-y-3">
      <div>
        <h2 className="text-lg font-semibold">Servicios de la empresa</h2>
        <p className="text-sm text-slate-600">
          Lo que no hagas no aparece en la app, ni en la tuya ni en la de los técnicos.
        </p>
      </div>
      {SERVICIOS_EMPRESA.map((s) => (
        <label key={s} className="flex items-start gap-3 rounded-lg p-2 has-checked:bg-slate-50">
          <input
            type="checkbox"
            name="servicios"
            value={s}
            defaultChecked={actuales.includes(s)}
            className="mt-0.5 h-6 w-6 shrink-0 accent-slate-900"
          />
          <span>
            <span className="font-semibold">
              {s === "piscinas" ? "💧" : "🌿"} {NOMBRE_SERVICIO[s]}
            </span>
            <span className="block text-sm text-slate-600">{EXPLICACION[s]}</span>
          </span>
        </label>
      ))}
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado && !estado.error && !enviando && <p className="text-sm text-emerald-700">✓ Guardado</p>}
      <button className="boton w-full bg-slate-900" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
