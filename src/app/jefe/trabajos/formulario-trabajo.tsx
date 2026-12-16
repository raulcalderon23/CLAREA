"use client";

import { useActionState, useState } from "react";
import { aNumero } from "@/lib/calidad-agua";
import {
  euros,
  IVA_POR_DEFECTO,
  lineasPorMedida,
  MAX_LINEAS,
  totales,
  type PiscinaOpcion,
  type TarifasJardin,
} from "@/lib/trabajos";

type Accion = (estado: { error?: string } | undefined, form: FormData) => Promise<{ error?: string } | undefined>;

export type { PiscinaOpcion };

export type ValoresTrabajo = {
  piscinaId?: string | null;
  incidenciaId?: string | null;
  titulo?: string;
  descripcion?: string | null;
  iva?: number;
  validezDias?: number;
  lineas?: { concepto: string; cantidad: number; precio: number; opcional?: boolean }[];
};

type Fila = { clave: number; concepto: string; cantidad: string; precio: string; opcional?: boolean };

const aTexto = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2, useGrouping: false });
const filaVacia = (clave: number): Fila => ({ clave, concepto: "", cantidad: "1", precio: "" });

/** Alta y edición de un trabajo: para qué piscina, qué hay que hacer y las líneas del presupuesto. */
export function FormularioTrabajo({
  accion,
  piscinas,
  tarifas = { cesped_m2: null, seto_m: null },
  valores = {},
  textoBoton,
}: {
  accion: Accion;
  piscinas: PiscinaOpcion[];
  /** Tarifas de jardinería de la empresa, para las líneas por m². */
  tarifas?: TarifasJardin;
  valores?: ValoresTrabajo;
  textoBoton: string;
}) {
  const [estado, enviar, enviando] = useActionState(accion, undefined);
  const [iva, setIva] = useState(String(valores.iva ?? IVA_POR_DEFECTO));
  const [filas, setFilas] = useState<Fila[]>(() =>
    valores.lineas?.length
      ? valores.lineas.map((l, i) => ({
          clave: i,
          concepto: l.concepto,
          cantidad: aTexto(l.cantidad),
          precio: aTexto(l.precio),
          opcional: l.opcional,
        }))
      : [filaVacia(0)]
  );

  const [piscinaId, setPiscinaId] = useState(valores.piscinaId ?? "");
  const sitio = piscinas.find((p) => p.id === piscinaId);
  const porMedida = sitio ? lineasPorMedida(sitio, tarifas) : [];

  function anadirPorMedida(l: (typeof porMedida)[number]) {
    // Las líneas vacías se quitan (p. ej. la primera, sin rellenar).
    setFilas((fs) => [
      ...fs.filter((f) => f.concepto.trim() || f.precio.trim()),
      {
        clave: Math.max(0, ...fs.map((f) => f.clave)) + 1,
        concepto: l.concepto,
        cantidad: aTexto(l.cantidad),
        precio: l.precio == null ? "" : aTexto(l.precio),
      },
    ]);
  }

  const cambiar = (clave: number, campo: "concepto" | "cantidad" | "precio", valor: string) =>
    setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)));

  const lineas = filas
    .filter((f) => f.concepto.trim())
    .map((f) => ({ concepto: f.concepto, cantidad: aNumero(f.cantidad) ?? 1, precio: aNumero(f.precio) ?? 0, opcional: f.opcional }));
  const { base, cuota, total, extras } = totales(lineas, aNumero(iva) ?? 0);

  return (
    <form action={enviar} className="space-y-4">
      {valores.incidenciaId && <input type="hidden" name="incidencia_id" value={valores.incidenciaId} />}

      <section className="tarjeta space-y-3">
        <div>
          <label className="etiqueta" htmlFor="piscina_id">Cliente y sitio</label>
          <select
            className="campo"
            id="piscina_id"
            name="piscina_id"
            required
            value={piscinaId}
            onChange={(e) => setPiscinaId(e.target.value)}
          >
            <option value="" disabled>Elige…</option>
            {piscinas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.cliente} · {p.tipo === "jardin" ? "🌿 " : ""}
                {p.nombre}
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
        {porMedida.length > 0 && (
          <div className="space-y-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
            <p className="font-semibold">🌿 Por medida del jardín</p>
            <div className="flex flex-wrap gap-2">
              {porMedida.map((l) => (
                <button
                  key={l.etiqueta}
                  type="button"
                  className="rounded-full bg-white px-3 py-1 ring-1 ring-emerald-300"
                  onClick={() => anadirPorMedida(l)}
                >
                  + {l.etiqueta}: {aTexto(l.cantidad)} {l.unidad}
                  {l.precio != null ? ` × ${euros(l.precio)}` : ""}
                </button>
              ))}
            </div>
            {porMedida.some((l) => l.precio == null) && (
              <p className="text-xs">Pon tus precios por m² y por metro en Ajustes para que salgan solos.</p>
            )}
          </div>
        )}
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
            <input type="hidden" name="opcional" value={f.opcional ? "1" : ""} />
            <label className="flex items-center gap-1 text-sm text-slate-600" title="Extra que el cliente puede añadir: no suma al total">
              <input
                type="checkbox"
                checked={Boolean(f.opcional)}
                onChange={(e) =>
                  setFilas((fs) => fs.map((x) => (x.clave === f.clave ? { ...x, opcional: e.target.checked } : x)))
                }
                className="h-5 w-5 accent-slate-900"
              />
              Opcional
            </label>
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
          {extras > 0 && (
            <div className="flex justify-between text-slate-600">
              <dt>Extras opcionales (sin IVA, no incluidos)</dt>
              <dd>{euros(extras)}</dd>
            </div>
          )}
        </dl>
      </section>

      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full bg-slate-900" disabled={enviando}>
        {enviando ? "Guardando…" : textoBoton}
      </button>
    </form>
  );
}
