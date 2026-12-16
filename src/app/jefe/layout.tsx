import Link from "next/link";
import { connection } from "next/server";
import { BotonSugerencia } from "@/components/boton-sugerencia";
import { AvisoConfiguracion } from "@/components/aviso-configuracion";
import { MenuLateralJefe, NavegacionJefe } from "@/components/navegacion-jefe";
import { supabaseConfigurado } from "@/lib/config";
import { jefeActual, serviciosEmpresa } from "@/lib/datos";

export const metadata = { title: { template: "%s · Gestión · Clarea", default: "Gestión" } };

/** App de gestión: solo para el rol admin. Separada de la del técnico. */
export default async function LayoutJefe({ children }: LayoutProps<"/jefe">) {
  await connection();
  if (!supabaseConfigurado) return <AvisoConfiguracion />;
  const { supabase, perfil } = await jefeActual();
  const { servicios } = await serviciosEmpresa(supabase);

  return (
    <div className="flex flex-1 flex-col pb-20 lg:pb-0">
      <header className="sticky top-0 z-10 bg-slate-900 pt-[env(safe-area-inset-top)] text-white print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 lg:max-w-6xl lg:px-6">
          <div>
            <p className="text-lg font-bold leading-tight">Clarea · Gestión</p>
            <p className="text-xs opacity-80">{perfil.empresas?.nombre}</p>
          </div>
          <div className="flex items-center gap-3">
            <BotonSugerencia />
            <Link href="/programa/hoy" className="rounded-lg bg-white/15 px-2 py-1 text-sm font-medium lg:hidden">
              App técnico
            </Link>
            <form action="/auth/salir" method="post">
              <button className="text-sm opacity-90">Salir</button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-3xl flex-1 gap-8 lg:max-w-6xl lg:px-6 print:max-w-none print:px-0">
        <aside className="hidden w-60 shrink-0 py-6 lg:block print:hidden">
          <MenuLateralJefe servicios={servicios} />
        </aside>
        <main className="w-full min-w-0 flex-1 space-y-4 p-4 lg:px-0 lg:py-6">{children}</main>
      </div>
      <NavegacionJefe servicios={servicios} />
    </div>
  );
}
