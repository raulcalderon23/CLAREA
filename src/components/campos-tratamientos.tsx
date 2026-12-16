"use client";

import { useState } from "react";
import { UNIDADES_FITO, type TratamientoCierre } from "@/lib/fitosanitarios";

type Fila = TratamientoCierre & { clave: number };

const vacia = (): Fila => ({
  clave: Date.now(),
  producto: "",
  num_registro: "",
  plaga: "",
  dosis: "",
  cantidad: "",
  unidad: "l",
  superficie_m2: "",
  plazo_reentrada_h: "",
});

/**
 * Tratamientos fitosanitarios de la visita de un jardín. Van al registro
 * obligatorio; los campos se mandan como fito_* repetidos.
 */
export function CamposTratamientos({
  iniciales,
  carne,
  superficie,
}: {
  iniciales: TratamientoCierre[];
  /** Nº de carné del técnico (null si gestión no lo ha puesto). */
  carne: string | null;
  /** m² del jardín, para proponerlos como superficie tratada. */
  superficie: number | null;
}) {
  const [filas, setFilas] = useState<Fila[]>(iniciales.map((t, i) => ({ ...t, clave: i })));
  const cambiar = (clave: number, campo: keyof TratamientoCierre, valor: string) =>
    setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)));

  return (
    <section className="tarjeta space-y-3">
      <div>
        <h2 className="text-lg font-semibold">☣️ Tratamientos fitosanitarios</h2>
        <p className="text-sm text-slate-600">Solo si has aplicado herbicida, insecticida o fungicida. Va al registro obligatorio.</p>
      </div>
      {filas.map((f) => (
        <div key={f.clave} className="space-y-2 border-b border-slate-100 pb-3">
          <div className="flex gap-2">
            <input
              className="campo flex-1"
              name="fito_producto"
              placeholder="Producto (nombre comercial)"
              maxLength={200}
              value={f.producto}
              onChange={(e) => cambiar(f.clave, "producto", e.target.value)}
            />
            <button
              type="button"
              aria-label="Quitar tratamiento"
              className="px-2 text-slate-400"
              onClick={() => setFilas((fs) => fs.filter((x) => x.clave !== f.clave))}
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              className="campo"
              name="fito_num_registro"
              placeholder="Nº registro (etiqueta)"
              maxLength={40}
              value={f.num_registro}
              onChange={(e) => cambiar(f.clave, "num_registro", e.target.value)}
            />
            <input
              className="campo"
              name="fito_plaga"
              placeholder="Plaga o motivo"
              maxLength={200}
              value={f.plaga}
              onChange={(e) => cambiar(f.clave, "plaga", e.target.value)}
            />
            <input
              className="campo"
              name="fito_dosis"
              placeholder="Dosis (p. ej. 2 ml/l)"
              maxLength={60}
              value={f.dosis}
              onChange={(e) => cambiar(f.clave, "dosis", e.target.value)}
            />
            <div className="flex gap-2">
              <input
                className="campo min-w-0 flex-1"
                name="fito_cantidad"
                inputMode="decimal"
                placeholder="Total"
                value={f.cantidad}
                onChange={(e) => cambiar(f.clave, "cantidad", e.target.value)}
              />
              <select
                className="campo w-20 px-2"
                name="fito_unidad"
                value={f.unidad}
                onChange={(e) => cambiar(f.clave, "unidad", e.target.value)}
              >
                {UNIDADES_FITO.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </div>
            <input
              className="campo"
              name="fito_superficie_m2"
              inputMode="decimal"
              placeholder="m² tratados"
              value={f.superficie_m2}
              onChange={(e) => cambiar(f.clave, "superficie_m2", e.target.value)}
            />
            <input
              className="campo"
              name="fito_plazo_reentrada_h"
              inputMode="numeric"
              placeholder="No entrar (horas)"
              value={f.plazo_reentrada_h}
              onChange={(e) => cambiar(f.clave, "plazo_reentrada_h", e.target.value)}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        className="text-sm text-marca underline"
        onClick={() =>
          setFilas((fs) => [...fs, { ...vacia(), superficie_m2: superficie ? String(superficie).replace(".", ",") : "" }])
        }
      >
        + Añadir tratamiento
      </button>
      {filas.length > 0 && !carne && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          ⚠️ No tienes apuntado tu carné de aplicador. Pídeselo a la oficina para que salga en el registro.
        </p>
      )}
    </section>
  );
}
