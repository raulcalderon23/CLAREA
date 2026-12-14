"use client";

import { useState } from "react";
import { aNumero } from "@/lib/calidad-agua";
import { calcularLsi, MARGEN_LSI, TDS_POR_DEFECTO } from "@/lib/langelier";

const CAMPOS = [
  { id: "ph", etiqueta: "pH", ejemplo: "7,4" },
  { id: "temperatura", etiqueta: "Temperatura (ºC)", ejemplo: "26" },
  { id: "durezaCalcica", etiqueta: "Dureza cálcica (mg/l)", ejemplo: "250" },
  { id: "alcalinidad", etiqueta: "Alcalinidad total (mg/l)", ejemplo: "100" },
  { id: "cya", etiqueta: "Estabilizante / CYA (mg/l)", ejemplo: "30", opcional: true },
  { id: "tds", etiqueta: `Sólidos disueltos (mg/l)`, ejemplo: String(TDS_POR_DEFECTO), opcional: true },
] as const;

type Valores = Record<(typeof CAMPOS)[number]["id"], string>;

const CONSEJO = {
  agresiva:
    "Agua agresiva: ataca juntas, gresite, cemento y piezas metálicas. Sube primero la alcalinidad y después el pH; si la dureza cálcica es baja, añade incrementador de dureza.",
  equilibrada: "Agua equilibrada: ni ataca la piscina ni deja cal. Mantén los valores.",
  incrustante:
    "Agua incrustante: deja cal en paredes, filtro y célula del clorador salino. Baja el pH y, si hace falta, la alcalinidad; con dureza muy alta, renueva parte del agua.",
};

/** Calculadora del índice de Langelier: ¿el agua ataca la piscina o deja cal? */
export function CalculadoraLsi() {
  const [valores, setValores] = useState<Valores>({
    ph: "",
    temperatura: "",
    durezaCalcica: "",
    alcalinidad: "",
    cya: "",
    tds: "",
  });
  const n = (k: keyof Valores) => aNumero(valores[k]);
  const completos = n("ph") !== null && n("temperatura") !== null && n("durezaCalcica") !== null && n("alcalinidad") !== null;
  const r = completos
    ? calcularLsi({
        ph: n("ph")!,
        temperatura: n("temperatura")!,
        durezaCalcica: n("durezaCalcica")!,
        alcalinidad: n("alcalinidad")!,
        cya: n("cya"),
        tds: n("tds"),
      })
    : null;

  const colores = {
    agresiva: "bg-sky-50 text-sky-900",
    equilibrada: "bg-emerald-50 text-emerald-900",
    incrustante: "bg-amber-50 text-amber-900",
  };

  return (
    <details className="tarjeta space-y-3">
      <summary className="cursor-pointer text-lg font-semibold">⚖️ Equilibrio del agua (índice de Langelier)</summary>
      <p className="text-sm text-slate-600">
        Dice si el agua ataca la piscina o deja cal. Lo ideal es entre −{MARGEN_LSI.toLocaleString("es-ES")} y +
        {MARGEN_LSI.toLocaleString("es-ES")}.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {CAMPOS.map((c) => (
          <div key={c.id}>
            <label className="etiqueta" htmlFor={`lsi-${c.id}`}>
              {c.etiqueta}
              {"opcional" in c && <span className="font-normal text-slate-500"> (opcional)</span>}
            </label>
            <input
              id={`lsi-${c.id}`}
              className="campo"
              inputMode="decimal"
              placeholder={c.ejemplo}
              value={valores[c.id]}
              onChange={(e) => setValores((v) => ({ ...v, [c.id]: e.target.value }))}
            />
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-500">
        En piscinas salinas los sólidos disueltos suelen estar entre 4.000 y 6.000 mg/l. Si no lo sabes, se usa{" "}
        {TDS_POR_DEFECTO.toLocaleString("es-ES")}.
      </p>

      {!completos && <p className="text-sm text-slate-600">Rellena pH, temperatura, dureza y alcalinidad.</p>}
      {r && !r.ok && <p className="text-sm text-red-600">{r.error}</p>}
      {r?.ok && (
        <div className={`space-y-1 rounded-lg p-3 ${colores[r.estado]}`} aria-live="polite">
          <p className="text-2xl font-bold">
            LSI {r.lsi > 0 ? "+" : ""}
            {r.lsi.toLocaleString("es-ES", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-sm">{CONSEJO[r.estado]}</p>
        </div>
      )}
    </details>
  );
}
