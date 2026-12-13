"use client";

import { useState, useTransition } from "react";
import { guardarUbicacionPiscina } from "@/app/(app)/programa/acciones";

/** Guarda la ubicación de la piscina con el GPS, estando en ella. */
export function BotonUbicacionPiscina({ piscinaId }: { piscinaId: string }) {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [ocupado, empezar] = useTransition();

  function guardar() {
    if (!("geolocation" in navigator)) return setMensaje("Este móvil no da la ubicación.");
    navigator.geolocation.getCurrentPosition(
      (p) =>
        empezar(async () => {
          const r = await guardarUbicacionPiscina(piscinaId, {
            lat: p.coords.latitude,
            lng: p.coords.longitude,
          });
          setMensaje(r.mensaje);
        }),
      () => setMensaje("No se pudo leer la ubicación. Revisa el permiso de ubicación."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="text-center">
      <button type="button" onClick={guardar} disabled={ocupado} className="text-sm text-marca underline">
        📍 Guardar ubicación de esta piscina (estoy aquí)
      </button>
      {mensaje && <p className="text-xs text-slate-600">{mensaje}</p>}
    </div>
  );
}
