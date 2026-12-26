"use client";

import { useState } from "react";
import { aNumero, evaluar, RANGOS, textoRango, type Parametro } from "@/lib/calidad-agua";
import { numeroEs, VALORES_LECTURA } from "@/lib/lecturas";

export type ValoresLectura = Partial<Record<Parametro, string>>;

/**
 * Lecturas del agua: se toca la fila y se elige el valor de una rejilla
 * (como en Skimmer). Al elegir uno, se abre la siguiente lectura.
 */
export function Lecturas({
  parametros,
  valores,
  alCambiar,
}: {
  parametros: Parametro[];
  valores: ValoresLectura;
  alCambiar: (p: Parametro, valor: string) => void;
}) {
  const [abierta, setAbierta] = useState<Parametro | null>(() => parametros.find((p) => !valores[p]) ?? null);
  const [otro, setOtro] = useState(false);

  function elegir(p: Parametro, valor: string) {
    alCambiar(p, valor);
    setOtro(false);
    const siguiente = parametros.slice(parametros.indexOf(p) + 1).find((x) => !valores[x]);
    setAbierta(siguiente ?? null);
  }

  return (
    <ul className="grupo">
      {parametros.map((p) => {
        const valor = valores[p] ?? "";
        const estado = evaluar(p, aNumero(valor));
        const { etiqueta, unidad } = RANGOS[p];
        const abiertaEsta = abierta === p;
        return (
          <li key={p}>
            <input type="hidden" name={p} value={valor} />
            <button
              type="button"
              onClick={() => {
                setOtro(false);
                setAbierta(abiertaEsta ? null : p);
              }}
              className="fila w-full text-left active:bg-slate-50"
              aria-expanded={abiertaEsta}
            >
              <span className="flex-1">
                <span className="block text-[17px] font-medium">{etiqueta}</span>
                <span className="block text-xs text-slate-500">Ideal {textoRango(p)}</span>
              </span>
              {valor ? (
                <span
                  className={`rounded-lg px-3 py-1 text-lg font-bold ${
                    estado === "fuera" ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {valor}
                  {unidad && <span className="ml-1 text-xs font-medium">{unidad}</span>}
                </span>
              ) : (
                <span className="text-sm font-medium text-marca">Elegir</span>
              )}
            </button>
            {abiertaEsta && (
              <div className="bg-slate-50 px-4 pb-4 pt-1">
                <div className="grid grid-cols-4 gap-2">
                  {VALORES_LECTURA[p].map((n) => {
                    const texto = numeroEs(n);
                    const fuera = evaluar(p, n) === "fuera";
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => elegir(p, texto)}
                        className={`chip ${valor === texto ? "chip-activo" : fuera ? "text-red-700" : ""}`}
                      >
                        {texto}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2">
                  {otro ? (
                    <input
                      autoFocus
                      inputMode="decimal"
                      className="campo flex-1 py-2"
                      placeholder="Otro valor"
                      defaultValue={valor}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          elegir(p, e.currentTarget.value.trim());
                        }
                      }}
                      onBlur={(e) => e.currentTarget.value.trim() && alCambiar(p, e.currentTarget.value.trim())}
                    />
                  ) : (
                    <button type="button" className="chip flex-1 text-sm" onClick={() => setOtro(true)}>
                      Otro valor
                    </button>
                  )}
                  {valor && (
                    <button type="button" className="chip text-sm text-red-700" onClick={() => alCambiar(p, "")}>
                      Borrar
                    </button>
                  )}
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
