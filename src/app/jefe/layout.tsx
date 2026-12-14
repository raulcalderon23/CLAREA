import Link from "next/link";
import { connection } from "next/server";
import { BotonSugerencia } from "@/components/boton-sugerencia";
import { AvisoConfiguracion } from "@/components/aviso-configuracion";
import { NavegacionJefe } from "@/components/navegacion-jefe";
import { supabaseConfigurado } from "@/lib/config";
import { jefeActual } from "@/lib/datos";

export const metadata = { title: { template: "%s · Jefe · Clarea", default: "Jefe" } };

/** App del jefe: solo para el rol admin. Separada de la del técnico. */
export default async function LayoutJefe({ children }: LayoutProps<"/jefe">) {
  await connection();
  if (!supabaseConfigurado) return <AvisoConfiguracion />;
  const { perfil } = await jefeActual();

  return (
    <div className="flex flex-1 flex-col pb-20">
      <header className="sticky top-0 z-10 bg-slate-900 pt-[env(safe-area-inset-top)] text-white print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div>
            <p className="text-lg font-bold leading-tight">Clarea · Jefe</p>
            <p className="text-xs opacity-80">{perfil.empresas?.nombre}</p>
          </div>
          <div className="flex items-center gap-3">
            <BotonSugerencia />
            <Link href="/programa/hoy" className="rounded-lg bg-white/15 px-2 py-1 text-sm font-medium">
              App técnico
            </Link>
            <form action="/auth/salir" method="post">
              <button className="text-sm opacity-90">Salir</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">{children}</main>
      <NavegacionJefe />
    </div>
  );
}
