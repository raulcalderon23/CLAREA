"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { alCambiarCola, leerCola } from "@/lib/cola-local";
import { sincronizar } from "@/lib/sincronizar";

function suscribirRed(aviso: () => void) {
  window.addEventListener("online", aviso);
  window.addEventListener("offline", aviso);
  return () => {
    window.removeEventListener("online", aviso);
    window.removeEventListener("offline", aviso);
  };
}

/**
 * Aviso en la cabecera: sin cobertura, cuántas cosas quedan por enviar,
 * y se encarga de enviarlas en cuanto vuelve la señal.
 */
export function EstadoSincronizacion() {
  const router = useRouter();
  const enLinea = useSyncExternalStore(suscribirRed, () => navigator.onLine, () => true);
  const [pendientes, setPendientes] = useState(0);
  const [conError, setConError] = useState(0);

  useEffect(() => {
    let vivo = true;
    const contar = async () => {
      const cola = await leerCola();
      if (!vivo) return;
      setPendientes(cola.length);
      setConError(cola.filter(([, e]) => e.error).length);
    };
    const enviar = async () => {
      const antes = (await leerCola()).length;
      await sincronizar();
      await contar();
      if (antes > 0 && (await leerCola()).length < antes) router.refresh();
    };
    contar();
    enviar();
    const quitarCola = alCambiarCola(contar);
    window.addEventListener("online", enviar);
    const reloj = setInterval(enviar, 30_000);
    return () => {
      vivo = false;
      quitarCola();
      window.removeEventListener("online", enviar);
      clearInterval(reloj);
    };
  }, [router]);

  if (enLinea && pendientes === 0) return null;

  return (
    <button
      type="button"
      onClick={() => sincronizar()}
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        conError > 0 ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"
      }`}
    >
      {!enLinea && "📶 Sin cobertura"}
      {!enLinea && pendientes > 0 && " · "}
      {pendientes > 0 && `⏳ ${pendientes} por enviar`}
      {conError > 0 && " (revisar)"}
    </button>
  );
}
