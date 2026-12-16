"use client";

import { useActionState } from "react";
import type { DatosJardineria } from "@/lib/datos";
import { guardarJardineria } from "./acciones";

const aTexto = (n: number | null) => (n == null ? "" : n.toLocaleString("es-ES", { maximumFractionDigits: 3, useGrouping: false }));

/** Tarifas de jardinería (para presupuestar por m²) y nº ROPO. */
export function FormularioJardineria({ datos }: { datos: DatosJardineria }) {
  const [estado, enviar, enviando] = useActionState(guardarJardineria, undefined);
  return (
    <form action={enviar} className="tarjeta space-y-3">
      <div>
        <h2 className="text-lg font-semibold">🌿 Jardinería</h2>
        <p className="text-sm text-slate-600">
          Las tarifas rellenan solas los presupuestos de un jardín con sus m² de césped y metros de seto.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="tarifa_cesped_m2">Siega (€/m² sin IVA)</label>
          <input
            className="campo"
            id="tarifa_cesped_m2"
            name="tarifa_cesped_m2"
            inputMode="decimal"
            placeholder="0,08"
            defaultValue={aTexto(datos.tarifa_cesped_m2)}
          />
        </div>
        <div>
          <label className="etiqueta" htmlFor="tarifa_seto_m">Setos (€/m sin IVA)</label>
          <input
            className="campo"
            id="tarifa_seto_m"
            name="tarifa_seto_m"
            inputMode="decimal"
            placeholder="1,50"
            defaultValue={aTexto(datos.tarifa_seto_m)}
          />
        </div>
      </div>
      <div>
        <label className="etiqueta" htmlFor="ropo">Nº ROPO de la empresa (tratamientos)</label>
        <input className="campo" id="ropo" name="ropo" maxLength={40} defaultValue={datos.ropo ?? ""} />
        <p className="mt-1 text-xs text-slate-500">
          Sale en el registro de tratamientos fitosanitarios. El carné de cada aplicador se pone en Equipo.
        </p>
      </div>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado && !estado.error && !enviando && <p className="text-sm text-emerald-700">✓ Guardado</p>}
      <button className="boton w-full bg-slate-900" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
