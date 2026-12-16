"use client";

import { useState } from "react";
import { CamposJardin } from "@/components/campos-jardin";
import { CamposPiscina } from "@/components/campos-piscina";
import { SITIOS, type TipoSitio } from "@/lib/servicios";

/**
 * Campos para dar de alta una piscina o un jardín. Si la empresa hace las
 * dos cosas, arriba se elige cuál (sin perder lo ya escrito en el formulario).
 */
export function CamposSitioNuevo({ tipos, completo = false }: { tipos: TipoSitio[]; completo?: boolean }) {
  const [tipo, setTipo] = useState<TipoSitio>(tipos[0] ?? "piscina");
  return (
    <>
      {tipos.length > 1 && (
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Qué es">
          {tipos.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={t === tipo}
              onClick={() => setTipo(t)}
              className={`rounded-xl px-3 py-3 text-center font-semibold ring-1 ${
                t === tipo ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300"
              }`}
            >
              {SITIOS[t].icono} {SITIOS[t].nombre}
            </button>
          ))}
        </div>
      )}
      {tipo === "jardin" ? <CamposJardin completo={completo} /> : <CamposPiscina completo={completo} />}
    </>
  );
}
