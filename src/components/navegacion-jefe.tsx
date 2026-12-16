"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ServicioEmpresa } from "@/lib/servicios";

// App de gestión: separada de la del técnico (otra barra, otro color).
// En el móvil no caben todas: las que llevan movil: false se abren desde Inicio.
const ENLACES = [
  { href: "/jefe", texto: "Inicio", icono: "🏠" },
  { href: "/jefe/incidencias", texto: "Incidencias", icono: "⚠️", movil: false },
  { href: "/jefe/material", texto: "Material", icono: "📦", movil: false },
  { href: "/jefe/asignar", texto: "Asignar", icono: "🗂️" },
  { href: "/jefe/clientes", texto: "Clientes", icono: "👥" },
  { href: "/jefe/trabajos", texto: "Trabajos", icono: "🔧" },
  // El registro sanitario es solo de piscinas.
  { href: "/jefe/registro", texto: "Registro", icono: "📋", servicio: "piscinas" },
  { href: "/jefe/fitosanitarios", texto: "Fitosanitarios", icono: "☣️", movil: false, servicio: "jardineria" },
  { href: "/jefe/equipo", texto: "Equipo", icono: "👷" },
  { href: "/jefe/ajustes", texto: "Ajustes", icono: "⚙️", movil: false },
];

const enlacesDe = (servicios: ServicioEmpresa[]) =>
  ENLACES.filter((e) => !("servicio" in e) || servicios.includes(e.servicio as ServicioEmpresa));

function useActivo() {
  const ruta = usePathname();
  return (href: string) =>
    href === "/jefe"
      ? ruta === "/jefe" || ruta.startsWith("/jefe/visitas")
      : ruta.startsWith(href);
}

/** Móvil y tableta: barra inferior, pensada para el pulgar. */
export function NavegacionJefe({ servicios }: { servicios: ServicioEmpresa[] }) {
  const activo = useActivo();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] print:hidden lg:hidden">
      <ul className="mx-auto flex max-w-3xl">
        {enlacesDe(servicios).filter((e) => e.movil !== false).map((e) => (
          <li key={e.href} className="flex-1">
            <Link
              href={e.href}
              className={`flex flex-col items-center py-2 text-xs font-medium ${activo(e.href) ? "text-slate-900" : "text-slate-500"}`}
            >
              <span className="text-xl" aria-hidden>{e.icono}</span>
              {e.texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Ordenador: menú lateral a la izquierda. */
export function MenuLateralJefe({ servicios }: { servicios: ServicioEmpresa[] }) {
  const activo = useActivo();
  return (
    <nav aria-label="Menú de gestión" className="sticky top-20 space-y-1">
      {enlacesDe(servicios).map((e) => (
        <Link
          key={e.href}
          href={e.href}
          className={`flex items-center gap-3 rounded-xl px-4 py-3 font-medium ${
            activo(e.href) ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-200"
          }`}
        >
          <span className="text-xl" aria-hidden>{e.icono}</span>
          {e.texto}
        </Link>
      ))}
      <hr className="my-3 border-slate-200" />
      <Link href="/programa/hoy" className="flex items-center gap-3 rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-200">
        <span aria-hidden>📱</span> App del técnico
      </Link>
    </nav>
  );
}
