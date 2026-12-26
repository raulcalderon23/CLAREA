"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  IconoAsistente,
  IconoAviso,
  IconoCaja,
  IconoClientes,
  IconoEquipo,
  IconoInforme,
  IconoInicio,
  IconoMenu,
  IconoMovil,
  IconoRuta,
  IconoTrabajos,
} from "@/components/iconos";

// Menú de la web de la oficina, en el orden del de Skimmer.
const SECCIONES = [
  {
    enlaces: [
      { href: "/jefe", texto: "Inicio", Icono: IconoInicio },
      { href: "/jefe/asignar", texto: "Rutas", Icono: IconoRuta },
      { href: "/jefe/clientes", texto: "Clientes", Icono: IconoClientes },
      { href: "/jefe/trabajos", texto: "Órdenes de trabajo", Icono: IconoTrabajos },
    ],
  },
  {
    titulo: "Seguimiento",
    enlaces: [
      { href: "/jefe/incidencias", texto: "Incidencias", Icono: IconoAviso },
      { href: "/jefe/material", texto: "Material", Icono: IconoCaja },
      { href: "/jefe/registro", texto: "Registro sanitario", Icono: IconoInforme },
    ],
  },
  {
    titulo: "Ajustes",
    enlaces: [
      { href: "/jefe/equipo", texto: "Equipo", Icono: IconoEquipo },
      { href: "/jefe/conector", texto: "Asistente de IA", Icono: IconoAsistente },
    ],
  },
];

const TODOS = SECCIONES.flatMap((s) => s.enlaces);

function useActivo() {
  const ruta = usePathname();
  return (href: string) =>
    href === "/jefe" ? ruta === "/jefe" || ruta.startsWith("/jefe/visitas") : ruta.startsWith(href);
}

/** Título de la sección en la que estás (para la barra de arriba). */
export function TituloSeccion() {
  const activo = useActivo();
  return <>{TODOS.find((e) => activo(e.href))?.texto ?? "Gestión"}</>;
}

function Menu({ alElegir }: { alElegir?: () => void }) {
  const activo = useActivo();
  return (
    <nav aria-label="Menú de gestión" className="flex flex-1 flex-col gap-4 px-3 py-4">
      {SECCIONES.map((s, i) => (
        <div key={i}>
          {s.titulo && <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{s.titulo}</p>}
          <ul className="space-y-0.5">
            {s.enlaces.map(({ href, texto, Icono }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={alElegir}
                  aria-current={activo(href) ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] font-medium ${
                    activo(href) ? "bg-marca/10 text-marca" : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icono className="h-5 w-5 shrink-0" />
                  {texto}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="mt-auto border-t border-slate-200 pt-3">
        <Link
          href="/ruta"
          onClick={alElegir}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
        >
          <IconoMovil className="h-5 w-5" /> App del técnico
        </Link>
      </div>
    </nav>
  );
}

function Marca({ empresa }: { empresa: string }) {
  return (
    <div className="flex items-center gap-2 px-6 py-4">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-marca text-lg font-black text-white">C</span>
      <div className="min-w-0">
        <p className="font-bold leading-tight">Clarea</p>
        <p className="truncate text-xs text-slate-500">{empresa}</p>
      </div>
    </div>
  );
}

/** Ordenador: barra lateral fija a la izquierda, como la web de Skimmer. */
export function MenuLateralJefe({ empresa }: { empresa: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex print:hidden">
      <Marca empresa={empresa} />
      <Menu />
    </aside>
  );
}

/** Móvil y tableta: botón de menú que abre la misma barra como cajón. */
export function BotonMenuJefe({ empresa }: { empresa: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Abrir el menú"
        onClick={() => setAbierto(true)}
        className="-ml-2 rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
      >
        <IconoMenu />
      </button>
      {abierto && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="flex w-72 flex-col bg-white shadow-xl">
            <Marca empresa={empresa} />
            <Menu alElegir={() => setAbierto(false)} />
          </div>
          <button type="button" aria-label="Cerrar el menú" className="flex-1 bg-black/30" onClick={() => setAbierto(false)} />
        </div>
      )}
    </>
  );
}
