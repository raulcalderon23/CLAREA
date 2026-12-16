"use client";

import { useActionState, useState } from "react";
import { MAX_TAREAS, type TareaChecklist } from "@/lib/checklist";

type Accion = (estado: { error?: string } | undefined, form: FormData) => Promise<{ error?: string } | undefined>;

/**
 * El jefe elige las tareas de una piscina: quita las que no tocan, añade las
 * suyas y marca las obligatorias. Se envía como JSON en el campo "checklist".
 */
export function EditorChecklist({
  inicial,
  estandar,
  accion,
}: {
  inicial: TareaChecklist[];
  /** Lista estándar de Clarea para este tipo (piscina o jardín). */
  estandar: TareaChecklist[];
  accion: Accion;
}) {
  const idsEstandar = new Set(estandar.map((t) => t.id));
  const [tareas, setTareas] = useState(inicial);
  const [nueva, setNueva] = useState("");
  const [estado, enviar, enviando] = useActionState(accion, undefined);
  const [sinGuardar, setSinGuardar] = useState(false);

  const cambiar = (lista: TareaChecklist[]) => {
    setTareas(lista);
    setSinGuardar(true);
  };
  const quitadas = estandar.filter((t) => !tareas.some((x) => x.id === t.id));

  function anadir(texto: string) {
    const limpio = texto.trim().slice(0, 120);
    if (!limpio || tareas.some((t) => t.id === limpio || t.texto === limpio) || tareas.length >= MAX_TAREAS) return;
    // Las tareas propias usan su texto como id (ver lib/checklist.ts).
    cambiar([...tareas, { id: limpio, texto: limpio, obligatoria: false }]);
    setNueva("");
  }

  function mover(i: number, paso: -1 | 1) {
    const j = i + paso;
    if (j < 0 || j >= tareas.length) return;
    const copia = [...tareas];
    [copia[i], copia[j]] = [copia[j], copia[i]];
    cambiar(copia);
  }

  return (
    <form
      action={(f) => {
        setSinGuardar(false);
        enviar(f);
      }}
      className="tarjeta space-y-3"
    >
      <div>
        <h2 className="text-lg font-semibold">✅ Checklist de la visita</h2>
        <p className="text-sm text-slate-600">
          Lo que el técnico marca en cada visita. Las obligatorias hay que marcarlas para poder cerrarla como hecha.
        </p>
      </div>
      <input type="hidden" name="checklist" value={JSON.stringify(tareas)} />

      <ul className="divide-y divide-slate-100">
        {tareas.map((t, i) => (
          <li key={t.id} className="flex items-center gap-2 py-2">
            <div className="flex flex-col text-slate-400">
              <button type="button" aria-label="Subir" onClick={() => mover(i, -1)} className="px-1 leading-none">
                ▲
              </button>
              <button type="button" aria-label="Bajar" onClick={() => mover(i, 1)} className="px-1 leading-none">
                ▼
              </button>
            </div>
            <span className="min-w-0 flex-1">
              {t.texto}
              {!idsEstandar.has(t.id) && <span className="ml-2 text-xs text-slate-500">propia</span>}
            </span>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={t.obligatoria}
                onChange={(e) =>
                  cambiar(tareas.map((x) => (x.id === t.id ? { ...x, obligatoria: e.target.checked } : x)))
                }
                className="h-5 w-5 accent-marca"
              />
              Obligatoria
            </label>
            <button
              type="button"
              aria-label={`Quitar ${t.texto}`}
              className="px-2 text-slate-400"
              onClick={() => cambiar(tareas.filter((x) => x.id !== t.id))}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      {quitadas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {quitadas.map((t) => (
            <button
              key={t.id}
              type="button"
              className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
              onClick={() => cambiar([...tareas, t])}
            >
              + {t.texto}
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          className="campo flex-1"
          value={nueva}
          maxLength={120}
          placeholder="Nueva tarea propia"
          onChange={(e) => setNueva(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              anadir(nueva);
            }
          }}
        />
        <button type="button" className="boton-secundario px-4" onClick={() => anadir(nueva)}>
          Añadir
        </button>
      </div>

      <button type="button" className="text-sm text-slate-600 underline" onClick={() => cambiar(estandar)}>
        Volver a la lista estándar
      </button>

      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado && !estado.error && !sinGuardar && !enviando && <p className="text-sm text-emerald-700">✓ Checklist guardada</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar checklist"}
      </button>
    </form>
  );
}
