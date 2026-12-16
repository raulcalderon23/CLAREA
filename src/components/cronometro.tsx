"use client";

import { useEffect, useState } from "react";
import { duracionTexto } from "@/lib/fechas";

const clave = (visitaId: string) => `clarea:inicio:${visitaId}`;

/**
 * "Empezar" la visita: apunta la hora de llegada (en el móvil, sin red) y
 * enseña el tiempo que va. Al cerrar la visita se manda en el campo "inicio"
 * y la oficina compara el tiempo real con el previsto.
 */
export function Cronometro({ visitaId, inicial }: { visitaId: string; inicial: string | null }) {
  const [inicio, setInicio] = useState<string | null>(inicial);
  const [ahora, setAhora] = useState<number | null>(null);

  useEffect(() => {
    const guardado = localStorage.getItem(clave(visitaId));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se lee del móvil al montar
    if (!inicial && guardado) setInicio(guardado);
    setAhora(Date.now());
    const t = setInterval(() => setAhora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [visitaId, inicial]);

  function empezar() {
    const iso = new Date().toISOString();
    localStorage.setItem(clave(visitaId), iso);
    setInicio(iso);
    setAhora(Date.now());
  }

  const minutos = inicio && ahora ? Math.max(0, Math.round((ahora - new Date(inicio).getTime()) / 60000)) : null;

  return (
    <section className="tarjeta flex items-center justify-between gap-3">
      <input type="hidden" name="inicio" value={inicio ?? ""} />
      {inicio ? (
        <>
          <p className="text-sm text-slate-600">
            ⏱️ Empezada a las{" "}
            {new Date(inicio).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}
          </p>
          {minutos !== null && <p className="text-lg font-semibold">{duracionTexto(minutos)}</p>}
        </>
      ) : (
        <button type="button" onClick={empezar} className="boton w-full bg-emerald-600 py-4 text-lg active:bg-emerald-700">
          ▶ Empezar visita
        </button>
      )}
    </section>
  );
}

/** Borra la hora guardada en el móvil al cerrar la visita. */
export function olvidarInicio(visitaId: string) {
  try {
    localStorage.removeItem(clave(visitaId));
  } catch {}
}
