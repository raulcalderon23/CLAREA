"use client";

import { useEffect } from "react";

/**
 * Pide al service worker que guarde estas páginas (la ruta del día y sus
 * visitas) para poder abrirlas después sin cobertura.
 */
export function PrecargarRuta({ urls }: { urls: string[] }) {
  const clave = urls.join("|");
  useEffect(() => {
    if (!navigator.onLine || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.active?.postMessage({ tipo: "precargar", urls: clave.split("|") }))
      .catch(() => {});
  }, [clave]);
  return null;
}
