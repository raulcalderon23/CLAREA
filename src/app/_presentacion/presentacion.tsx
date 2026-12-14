import Link from "next/link";
import { FormularioPiloto } from "./formulario";

const VENTAJAS = [
  { icono: "🗓️", titulo: "La ruta de cada técnico, en su móvil", texto: "Visitas de hoy, de la semana y del mes. Las fijas se programan solas." },
  { icono: "💧", titulo: "Mediciones con el rango legal", texto: "pH y cloro en verde o rojo según el RD 742/2013. Registro sanitario en PDF." },
  { icono: "📶", titulo: "Funciona sin cobertura", texto: "En el chalet sin señal se guarda en el móvil y se envía al volver." },
  { icono: "✉️", titulo: "Informe al cliente", texto: "Al terminar, el cliente recibe un email con lo que se hizo y las fotos." },
  { icono: "📊", titulo: "La oficina lo ve todo", texto: "Qué está hecho, notas de los técnicos y reparto de visitas por cercanía." },
  { icono: "✨", titulo: "IA que ahorra tiempo", texto: "Foto de la tira y rellena las mediciones. Pega tu Excel y crea los clientes." },
];

/** Página pública: qué es Clarea y pedir un piloto. */
export function Presentacion() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-4">
        <p className="text-2xl font-bold text-marca">Clarea</p>
        <Link href="/login" className="boton-secundario px-4 py-2 text-sm">Entrar</Link>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-10 px-4 pb-12">
        <section className="space-y-4 pt-6 text-center">
          <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
            Tu empresa de piscinas,
            <br />
            <span className="text-marca">sin papeles ni WhatsApps</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-600">
            Rutas, visitas, mediciones e informes en una app sencilla para el técnico y para la oficina. Hecha en España,
            pensada para empresas pequeñas.
          </p>
          <a href="#piloto" className="boton px-6">Quiero probarlo gratis</a>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {VENTAJAS.map((v) => (
            <div key={v.titulo} className="tarjeta space-y-1">
              <p className="text-2xl" aria-hidden>{v.icono}</p>
              <h2 className="font-semibold">{v.titulo}</h2>
              <p className="text-sm text-slate-600">{v.texto}</p>
            </div>
          ))}
        </section>

        <section id="piloto" className="mx-auto max-w-xl scroll-mt-6 space-y-3">
          <h2 className="text-center text-2xl font-bold">Prueba piloto gratis</h2>
          <p className="text-center text-slate-600">
            Buscamos unas pocas empresas para usarla esta temporada, gratis, a cambio de contarnos qué mejorar.
          </p>
          <FormularioPiloto />
        </section>
      </main>

      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <Link href="/legal/aviso-legal" className="underline">Aviso legal</Link> ·{" "}
        <Link href="/legal/privacidad" className="underline">Privacidad</Link>
      </footer>
    </div>
  );
}
