"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ordenarRuta } from "@/app/(app)/programa/acciones";
import type { Punto } from "@/lib/geo";

/** Dónde está el móvil ahora (si lo permite); si no, null. */
function ubicacionActual(): Promise<Punto | null> {
  return new Promise((resolver) => {
    if (!("geolocation" in navigator)) return resolver(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolver({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolver(null),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 5 * 60_000 },
    );
  });
}

export function BotonOrdenarRuta({
  fecha,
  usarUbicacion,
  tecnicoId,
  compacto = false,
}: {
  fecha: string;
  usarUbicacion: boolean;
  tecnicoId?: string;
  compacto?: boolean;
}) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [ocupado, empezar] = useTransition();

  function ordenar() {
    if (!navigator.onLine) {
      setMensaje({ ok: false, texto: "Necesitas cobertura para ordenar la ruta." });
      return;
    }
    empezar(async () => {
      setMensaje(null);
      const origen = usarUbicacion ? await ubicacionActual() : null;
      const r = await ordenarRuta(fecha, origen, tecnicoId);
      setMensaje({ ok: r.ok, texto: r.mensaje });
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={ordenar}
        disabled={ocupado}
        className={
          compacto
            ? "boton-secundario px-3 py-1.5 text-sm text-slate-900 ring-slate-300 disabled:opacity-60"
            : "boton w-full disabled:opacity-60"
        }
      >
        {ocupado ? "Calculando…" : "🧭 Ordenar por cercanía"}
      </button>
      {mensaje && (
        <p className={`text-sm ${mensaje.ok ? "text-slate-600" : "text-red-600"}`} role="status">
          {mensaje.texto}
        </p>
      )}
    </div>
  );
}
