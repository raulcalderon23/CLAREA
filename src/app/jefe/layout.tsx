import { connection } from "next/server";
import { AvisoConfiguracion } from "@/components/aviso-configuracion";
import { BotonSugerencia } from "@/components/boton-sugerencia";
import { BotonMenuJefe, MenuLateralJefe, TituloSeccion } from "@/components/navegacion-jefe";
import { supabaseConfigurado } from "@/lib/config";
import { jefeActual } from "@/lib/datos";

export const metadata = { title: { template: "%s · Gestión · Clarea", default: "Gestión" } };

/**
 * Web de la oficina (rol gestión), al estilo de la de Skimmer: barra lateral
 * a la izquierda y barra blanca arriba con el título de la sección.
 */
export default async function LayoutJefe({ children }: LayoutProps<"/jefe">) {
  await connection();
  if (!supabaseConfigurado) return <AvisoConfiguracion />;
  const { perfil } = await jefeActual();
  const empresa = perfil.empresas?.nombre ?? "";

  return (
    <div className="flex min-h-dvh flex-1 bg-fondo-app">
      <MenuLateralJefe empresa={empresa} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)] print:hidden">
          <div className="flex h-14 items-center gap-3 px-4 lg:px-8">
            <BotonMenuJefe empresa={empresa} />
            <p className="flex-1 truncate text-lg font-semibold">
              <TituloSeccion />
            </p>
            <BotonSugerencia className="rounded-lg px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100">
              Sugerencias
            </BotonSugerencia>
            <details className="relative">
              <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full bg-marca text-sm font-bold text-white">
                {perfil.nombre.charAt(0).toUpperCase()}
              </summary>
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white p-2 shadow-lg ring-1 ring-slate-200">
                <p className="px-3 py-2 text-sm">
                  <span className="block font-semibold">{perfil.nombre}</span>
                  <span className="block text-slate-500">{empresa}</span>
                </p>
                <form action="/auth/salir" method="post">
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-slate-100">
                    Cerrar sesión
                  </button>
                </form>
              </div>
            </details>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-4 p-4 lg:p-8 print:max-w-none print:p-0">{children}</main>
      </div>
    </div>
  );
}
