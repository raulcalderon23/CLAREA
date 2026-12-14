"use client";

import type { Companero } from "@/lib/datos";

/** Desplegable de técnicos que guarda al cambiarlo (sin botón extra). */
export function SelectorTecnico({
  accion,
  campos,
  tecnicoId,
  equipo,
  etiqueta = "Técnico",
}: {
  accion: (form: FormData) => Promise<void>;
  campos: Record<string, string>;
  tecnicoId: string | null;
  equipo: Companero[];
  etiqueta?: string;
}) {
  return (
    <form action={accion}>
      {Object.entries(campos).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <select
        aria-label={etiqueta}
        name="tecnico_id"
        defaultValue={tecnicoId ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className={`campo py-2 text-sm ${tecnicoId ? "" : "border-amber-400 bg-amber-50"}`}
      >
        <option value="">— Sin asignar —</option>
        {equipo.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nombre}
            {p.rol === "admin" ? " (gestión)" : ""}
          </option>
        ))}
      </select>
    </form>
  );
}
