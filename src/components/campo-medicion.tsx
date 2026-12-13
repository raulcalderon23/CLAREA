"use client";

import { useState } from "react";
import { aNumero, evaluar, RANGOS, textoRango, type Parametro } from "@/lib/calidad-agua";

/** Casilla para un valor del agua; se pone verde o roja según el rango legal. */
export function CampoMedicion({ parametro, inicial }: { parametro: Parametro; inicial?: number | null }) {
  const [valor, setValor] = useState(inicial?.toString().replace(".", ",") ?? "");
  const estado = evaluar(parametro, aNumero(valor));
  const { etiqueta, unidad } = RANGOS[parametro];
  const borde =
    estado === "ok" ? "border-emerald-500 bg-emerald-50" : estado === "fuera" ? "border-red-500 bg-red-50" : "";

  return (
    <div>
      <label className="etiqueta" htmlFor={parametro}>
        {etiqueta} {unidad && <span className="font-normal text-slate-500">({unidad})</span>}
      </label>
      <input
        className={`campo text-lg font-semibold ${borde}`}
        id={parametro}
        name={parametro}
        inputMode="decimal"
        autoComplete="off"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
      />
      <p className={`mt-1 text-xs ${estado === "fuera" ? "font-semibold text-red-600" : "text-slate-500"}`}>
        {estado === "fuera" ? "⚠ Fuera de rango · " : ""}
        {textoRango(parametro)}
      </p>
    </div>
  );
}
