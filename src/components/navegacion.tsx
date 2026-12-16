"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ServicioEmpresa } from "@/lib/servicios";

// App del técnico (la de gestión tiene su propia navegación).
const ENLACES = [
  { href: "/programa/hoy", activo: "/programa", texto: "Programa", icono: "🗓️" },
  { href: "/guia", activo: "/guia", texto: "Guía del agua", icono: "💧", servicio: "piscinas" },
];

/** Barra inferior, pensada para usar con el pulgar. */
export function Navegacion({ servicios }: { servicios: ServicioEmpresa[] }) {
  const ruta = usePathname();
  const enlaces = ENLACES.filter((e) => !("servicio" in e) || servicios.includes(e.servicio as ServicioEmpresa));
  return (
    <nav className="fixed inset-x-0 print:hidden bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-xl">
        {enlaces.map((e) => {
          const activo =
            ruta.startsWith(e.activo) ||
            (e.activo === "/programa" && (ruta.startsWith("/visitas") || ruta.startsWith("/clientes")));
          return (
            <li key={e.href} className="flex-1">
              <Link
                href={e.href}
                className={`flex flex-col items-center py-2 text-xs font-medium ${activo ? "text-marca" : "text-slate-500"}`}
              >
                <span className="text-xl" aria-hidden>{e.icono}</span>
                {e.texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
