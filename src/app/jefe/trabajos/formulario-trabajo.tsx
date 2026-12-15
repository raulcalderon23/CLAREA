"use client";

import { useActionState, useState } from "react";
import { aNumero } from "@/lib/calidad-agua";
import { euros, IVA_POR_DEFECTO, MAX_LINEAS, totales } from "@/lib/trabajos";

type Accion = (estado: { error?: string } | undefined, form: FormData) => Promise<{ error?: string } | undefined>;

export type PiscinaOpcion = { id: string; nombre: string; cliente: string };

export type ValoresTrabajo = {
  piscinaId?: string | null;
  incidenciaId?: string | null;
  titulo?: string;
  descripcion?: string | null;
  iva?: number;
  validezDias?: number;
  lineas?: { concepto: string; cantidad: number; precio: number }[];
};

type Fila = { clave: number; concepto: string; cantidad: string; precio: string };

const aTexto = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2, useGrouping: false });
const filaVacia = (clave: number): Fila => ({ clave, concepto: "", cantidad: "1", precio: "" });

/** Alta y edición de un trabajo: para qué piscina, qué hay que hacer y las líneas del presupuesto. */
export function FormularioTrabajo({
  accion,
  piscinas,
  valores = {},
  textoBoton,
}: {
  accion: Accion;
  piscinas: PiscinaOpcion[];
  valores?: ValoresTrabajo;
  textoBoton: string;
}) {
  const [estado, enviar, enviando] = useActionState(accion, undefined);
  const [iva, setIva] = useState(String(valores.iva ?? IVA_POR_DEFECTO));
  const [filas, setFilas] = useState<Fila[]>(() =>
    valores.lineas?.length
      ? valores.lineas.map((l, i) => ({ clave: i, concepto: l.concepto, cantidad: aTexto(l.cantidad), precio: aTexto(l.precio) }))
      : [filaVacia(0)]
  );

  const cambiar = (clave: number, campo: keyof Fila, valor: string) =>
    setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)));

  const lineas = filas
    .filter((f) => f.concepto.trim())
    .map((f) => ({ concepto: f.concepto, cantidad: aNumero(f.cantidad) ?? 1, precio: aNumero(f.precio) ?? 0 }));
  const { base, cuota, total } = totales(lineas, aNumero(iva) ?? 0);

  return (
    <form action={enviar} className="space-y-4">
      {valores.incidenciaId && <input type="hidden" name="incidencia_id" value={valores.incidenciaId} />}

      <section className="tarjeta space-y-3">
        <div>
          <label className="etiqueta" htmlFor="piscina_id">Cliente y piscina</label>
          <select className="campo" id="piscina_id" name="piscina_id" required defaultValue={valores.piscinaId ?? ""}>
            <option value="" disabled>Elige…</option>
            {piscinas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.cliente} · {p.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="etiqueta" htmlFor="titulo">Trabajo</label>
          <input
            className="campo"
            id="titulo"
            name="titulo"
            required
            maxLength={200}
            defaultValue={valores.titulo ?? ""}
            placeholder="Cambio de arena del filtro / Sustituir bomba…"
          />
        </div>
        <div>
          <label className="etiqueta" htmlFor="descripcion">Qué incluye (lo ve el cliente y el técnico)</label>
          <textarea
            className="campo"
            id="descripcion"
            name="descripcion"
            rows={3}
            maxLength={4000}
            defaultValue={valores.descripcion ?? ""}
          />
        </div>
      </section>

      <section className="tarjeta space-y-3">
        <h2 className="text-lg font-semibold">💶 Presupuesto</h2>
        {filas.map((f) => (
          <div key={f.clave} className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
            <input
              className="campo w-full"
              name="concepto"
              placeholder="Concepto (material o mano de obra)"
              maxLength={300}
              value={f.concepto}
              onChange={(e) => cambiar(f.clave, "concepto", e.target.value)}
            />
            <input
              className="campo w-24"
              name="cantidad"
              inputMode="decimal"
              aria-label="Cantidad"
              placeholder="Cant."
              value={f.cantidad}
              onChange={(e) => cambiar(f.clave, "cantidad", e.target.value)}
            />
            <input
              className="campo flex-1"
              name="precio"
              inputMode="decimal"
              aria-label="Precio por unidad sin IVA"
              placeholder="€ / unidad sin IVA"
              value={f.precio}
              onChange={(e) => cambiar(f.clave, "precio", e.target.value)}
            />
            <button
              type="button"
              aria-label="Quitar línea"
              className="px-2 text-slate-400"
              onClick={() => setFilas((fs) => (fs.length > 1 ? fs.filter((x) => x.clave !== f.clave) : [filaVacia(Date.now())]))}
            >
              ✕
            </button>
          </div>
        ))}
        {filas.length < MAX_LINEAS && (
          <button
            type="button"
            className="text-sm text-slate-700 underline"
            onClick={() => setFilas((fs) => [...fs, filaVacia(Date.now())])}
          >
            + Añadir línea
          </button>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="etiqueta" htmlFor="iva">IVA</label>
            <select className="campo" id="iva" name="iva" value={iva} onChange={(e) => setIva(e.target.value)}>
              <option value="21">21 %</option>
              <option value="10">10 %</option>
              <option value="0">Sin IVA</option>
            </select>
          </div>
          <div>
            <label className="etiqueta" htmlFor="validez_dias">Válido (días)</label>
            <input
              className="campo"
              id="validez_dias"
              name="validez_dias"
              inputMode="numeric"
              defaultValue={valores.validezDias ?? 30}
            />
          </div>
        </div>

        <dl className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
          <div className="flex justify-between">
            <dt>Base</dt>
            <dd>{euros(base)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>IVA</dt>
            <dd>{euros(cuota)}</dd>
          </div>
          <div className="flex justify-between text-base font-bold">
            <dt>Total</dt>
            <dd>{euros(total)}</dd>
          </div>
        </dl>
      </section>

      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full bg-slate-900" disabled={enviando}>
        {enviando ? "Guardando…" : textoBoton}
      </button>
    </form>
  );
}
