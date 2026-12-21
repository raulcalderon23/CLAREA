import Link from "next/link";
import { BotonSugerencia } from "@/components/boton-sugerencia";
import { IconoFlecha } from "@/components/iconos";
import { BarraSuperior } from "@/components/tecnico/barra-superior";
import { usuarioActual } from "@/lib/datos";

export const metadata = { title: "Más" };

/** Todo lo que no es la ruta del día: herramientas, cuenta y salir. */
export default async function Mas() {
  const { perfil } = await usuarioActual();
  return (
    <>
      <BarraSuperior titulo="Más" />
      <main className="mx-auto w-full max-w-xl pb-6">
        <div className="flex items-center gap-3 px-4 py-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-marca text-lg font-bold text-white">
            {perfil.nombre.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="text-lg font-semibold">{perfil.nombre}</p>
            <p className="text-sm text-slate-500">
              {perfil.empresas?.nombre} · {perfil.rol === "admin" ? "Gestión" : "Técnico"}
            </p>
          </div>
        </div>

        <h2 className="titulo-seccion pt-0">Herramientas</h2>
        <div className="grupo">
          <Fila href="/guia" texto="Guía del agua" detalle="Valores legales, qué hacer y calculadora LSI" />
        </div>

        {perfil.rol === "admin" && (
          <>
            <h2 className="titulo-seccion">Oficina</h2>
            <div className="grupo">
              <Fila href="/jefe" texto="App de gestión" detalle="Clientes, rutas, trabajos y equipo" />
            </div>
          </>
        )}

        <h2 className="titulo-seccion">Cuenta</h2>
        <div className="grupo">
          <BotonSugerencia className="fila w-full text-left text-[17px] font-medium active:bg-slate-50">
            Enviar una sugerencia
          </BotonSugerencia>
          <form action="/auth/salir" method="post">
            <button className="fila w-full text-left text-[17px] font-medium text-red-600 active:bg-slate-50">
              Cerrar sesión
            </button>
          </form>
        </div>
      </main>
    </>
  );
}

function Fila({ href, texto, detalle }: { href: string; texto: string; detalle?: string }) {
  return (
    <Link href={href} className="fila active:bg-slate-50">
      <span className="flex-1">
        <span className="block text-[17px] font-medium">{texto}</span>
        {detalle && <span className="block text-sm text-slate-500">{detalle}</span>}
      </span>
      <IconoFlecha className="h-5 w-5 text-slate-300" />
    </Link>
  );
}
