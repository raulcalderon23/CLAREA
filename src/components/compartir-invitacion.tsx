"use client";

import { useState } from "react";

/** Botones para mandar un enlace (WhatsApp o copiar). Por defecto, el de invitación al equipo. */
export function CompartirInvitacion({ enlace, codigo, mensaje }: { enlace: string; codigo?: string; mensaje?: string }) {
  const [copiado, setCopiado] = useState(false);
  const texto =
    mensaje ?? `Te invito a Clarea para ver tus visitas. Abre este enlace y crea tu cuenta: ${enlace} (código ${codigo})`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copia el enlace:", enlace);
    }
  }

  return (
    <div className="flex gap-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
        target="_blank"
        rel="noreferrer"
        className="boton flex-1 bg-emerald-600 py-2 text-sm"
      >
        WhatsApp
      </a>
      <button type="button" onClick={copiar} className="boton-secundario flex-1 py-2 text-sm">
        {copiado ? "✓ Copiado" : "Copiar enlace"}
      </button>
    </div>
  );
}
