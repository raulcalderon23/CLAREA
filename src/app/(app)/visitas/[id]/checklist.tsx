"use client";

import { useRef, useState } from "react";
import { IconoCheck } from "@/components/iconos";
import type { TareaChecklist } from "@/lib/checklist";

const UMBRAL = 70; // px que hay que deslizar para marcar

/**
 * Checklist de servicio: se desliza la tarea a la derecha (o se toca) para
 * marcarla, como en Skimmer. Las obligatorias llevan ★.
 */
export function Checklist({
  tareas,
  hechas,
  alCambiar,
}: {
  tareas: TareaChecklist[];
  hechas: string[];
  alCambiar: (hechas: string[]) => void;
}) {
  const alternar = (id: string) =>
    alCambiar(hechas.includes(id) ? hechas.filter((h) => h !== id) : [...hechas, id]);

  return (
    <ul className="grupo">
      {tareas.map((t) => (
        <FilaTarea key={t.id} tarea={t} hecha={hechas.includes(t.id)} alternar={() => alternar(t.id)} />
      ))}
    </ul>
  );
}

function FilaTarea({ tarea, hecha, alternar }: { tarea: TareaChecklist; hecha: boolean; alternar: () => void }) {
  const inicio = useRef<number | null>(null);
  const movido = useRef(false);
  const [dx, setDx] = useState(0);

  return (
    <li className="relative overflow-hidden bg-emerald-500">
      {hecha && <input type="hidden" name="tareas" value={tarea.id} />}
      <span className="absolute inset-y-0 left-4 flex items-center text-white" aria-hidden>
        <IconoCheck />
      </span>
      <button
        type="button"
        role="checkbox"
        aria-checked={hecha}
        onClick={() => {
          if (!movido.current) alternar();
          movido.current = false;
        }}
        onPointerDown={(e) => {
          inicio.current = e.clientX;
          movido.current = false;
        }}
        onPointerMove={(e) => {
          if (inicio.current === null) return;
          const d = Math.max(0, e.clientX - inicio.current);
          if (d > 8) movido.current = true;
          setDx(Math.min(d, 160));
        }}
        onPointerUp={() => {
          if (dx >= UMBRAL) alternar();
          inicio.current = null;
          setDx(0);
        }}
        onPointerCancel={() => {
          inicio.current = null;
          setDx(0);
        }}
        style={{ transform: `translateX(${dx}px)`, transition: dx ? "none" : "transform 150ms", touchAction: "pan-y" }}
        className={`fila relative w-full select-none text-left ${hecha ? "bg-slate-50" : "bg-white"}`}
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
            hecha ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"
          }`}
        >
          {hecha && <IconoCheck className="h-4 w-4" />}
        </span>
        <span className={`flex-1 text-[17px] ${hecha ? "text-slate-400 line-through" : ""}`}>{tarea.texto}</span>
        {tarea.obligatoria && (
          <span className="text-lg text-amber-500" title="Obligatoria" aria-label="Obligatoria">
            ★
          </span>
        )}
      </button>
    </li>
  );
}
