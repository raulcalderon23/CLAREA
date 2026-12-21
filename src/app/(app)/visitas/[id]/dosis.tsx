"use client";

import { useRef, useState } from "react";
import { CANTIDADES_DOSIS, numeroEs, UNIDAD_PRODUCTO } from "@/lib/lecturas";
import { PRODUCTOS_FRECUENTES, UNIDADES } from "@/lib/piscinas";

export type LineaDosis = { clave: number; producto: string; cantidad: string; unidad: string };

/**
 * Dosis (productos echados): se toca el producto y luego la cantidad.
 * Cada línea viaja en el formulario como producto/cantidad/unidad.
 */
export function Dosis({
  lineas,
  alCambiar,
}: {
  lineas: LineaDosis[];
  alCambiar: (lineas: LineaDosis[]) => void;
}) {
  const [producto, setProducto] = useState<string | null>(null);
  const [unidad, setUnidad] = useState("kg");
  const [escribiendo, setEscribiendo] = useState(false);
  const siguienteClave = useRef(10_000);

  function elegirProducto(p: string) {
    setProducto(p);
    setUnidad(UNIDAD_PRODUCTO[p] ?? "kg");
  }

  function anadir(cantidad: string) {
    if (!producto?.trim()) return;
    alCambiar([...lineas, { clave: siguienteClave.current++, producto: producto.trim(), cantidad, unidad }]);
    setProducto(null);
    setEscribiendo(false);
  }

  return (
    <div className="grupo">
      {lineas.map((l) => (
        <div key={l.clave} className="fila">
          <input type="hidden" name="producto" value={l.producto} />
          <input type="hidden" name="cantidad" value={l.cantidad} />
          <input type="hidden" name="unidad" value={l.unidad} />
          <p className="flex-1 text-[17px] font-medium">{l.producto}</p>
          <p className="text-lg font-bold">
            {l.cantidad} <span className="text-sm font-medium text-slate-500">{l.unidad}</span>
          </p>
          <button
            type="button"
            aria-label={`Quitar ${l.producto}`}
            className="-mr-2 px-2 py-2 text-slate-400"
            onClick={() => alCambiar(lineas.filter((x) => x.clave !== l.clave))}
          >
            ✕
          </button>
        </div>
      ))}

      {producto === null ? (
        <div className="px-4 py-3">
          <p className="mb-2 text-sm text-slate-500">{lineas.length ? "Añadir otro producto" : "¿Qué has echado?"}</p>
          <div className="grid grid-cols-2 gap-2">
            {PRODUCTOS_FRECUENTES.map((p) => (
              <button key={p} type="button" className="chip text-left text-[15px]" onClick={() => elegirProducto(p)}>
                {p}
              </button>
            ))}
            <button type="button" className="chip text-[15px] text-marca" onClick={() => elegirProducto("")}>
              Otro…
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 bg-slate-50 px-4 py-3">
          {PRODUCTOS_FRECUENTES.includes(producto) ? (
            <p className="text-[17px] font-semibold">{producto}</p>
          ) : (
            <input
              autoFocus
              className="campo py-2"
              placeholder="Nombre del producto"
              value={producto}
              onChange={(e) => setProducto(e.target.value)}
            />
          )}
          <div className="flex gap-1.5 overflow-x-auto">
            {UNIDADES.map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnidad(u)}
                className={`chip min-w-0 text-sm ${unidad === u ? "chip-activo" : ""}`}
              >
                {u}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(CANTIDADES_DOSIS[unidad] ?? []).map((n) => (
              <button key={n} type="button" className="chip" onClick={() => anadir(numeroEs(n))}>
                {numeroEs(n)}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {escribiendo ? (
              <input
                autoFocus
                inputMode="decimal"
                className="campo flex-1 py-2"
                placeholder={`Cantidad en ${unidad}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (e.currentTarget.value.trim()) anadir(e.currentTarget.value.trim());
                  }
                }}
                onBlur={(e) => e.currentTarget.value.trim() && anadir(e.currentTarget.value.trim())}
              />
            ) : (
              <button type="button" className="chip flex-1 text-sm" onClick={() => setEscribiendo(true)}>
                Otra cantidad
              </button>
            )}
            <button type="button" className="chip text-sm" onClick={() => setProducto(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
