"use client";

import { useEffect, useState } from "react";
import { alCambiarCola, visitaEnCola } from "@/lib/cola-local";

/** Marca una visita que se cerró sin cobertura y aún no se ha enviado. */
export function EstadoLocalVisita({ id }: { id: string }) {
  const [enCola, setEnCola] = useState(false);
  useEffect(() => {
    const mirar = () => visitaEnCola(id).then(setEnCola);
    mirar();
    return alCambiarCola(mirar);
  }, [id]);
  if (!enCola) return null;
  return (
    <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
      ⏳ Cerrada en el móvil. Se enviará al volver la cobertura.
    </p>
  );
}
