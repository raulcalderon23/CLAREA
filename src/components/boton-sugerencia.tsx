"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { enviarSugerencia } from "@/app/acciones/sugerencias";

/** Icono en la cabecera para mandar una idea o un fallo, desde cualquier pantalla. */
export function BotonSugerencia({
  className = "rounded-lg bg-white/15 px-2 py-1 text-sm",
  children = "💬",
}: {
  className?: string;
  children?: React.ReactNode;
} = {}) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | string>("");

  async function enviar() {
    setEstado("enviando");
    try {
      const r = await enviarSugerencia(texto, ruta);
      if (r.ok) {
        setEstado("ok");
        setTexto("");
      } else setEstado(r.error ?? "Error");
    } catch {
      setEstado("Sin cobertura. Prueba más tarde.");
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Enviar una sugerencia"
        onClick={() => {
          setAbierto(true);
          setEstado("");
        }}
        className={className}
      >
        {children}
      </button>
      {abierto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 text-slate-900 sm:items-center" onClick={() => setAbierto(false)}>
          <div className="tarjeta w-full max-w-md space-y-3" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold">💬 ¿Qué mejorarías?</h2>
            {estado === "ok" ? (
              <>
                <p className="text-slate-700">¡Gracias! Lo leemos todo.</p>
                <button type="button" className="boton w-full" onClick={() => setAbierto(false)}>Cerrar</button>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-600">Una idea, algo que no funciona o que te lía. Cuanto más concreto, mejor.</p>
                <textarea className="campo" rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
                {estado && estado !== "enviando" && <p className="text-sm text-red-600">{estado}</p>}
                <div className="flex gap-2">
                  <button type="button" className="boton-secundario flex-1" onClick={() => setAbierto(false)}>Cancelar</button>
                  <button type="button" className="boton flex-1" disabled={!texto.trim() || estado === "enviando"} onClick={enviar}>
                    {estado === "enviando" ? "Enviando…" : "Enviar"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
