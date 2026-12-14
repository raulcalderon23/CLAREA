import Link from "next/link";
import { borrarEjemplo, cargarEjemplo } from "@/app/jefe/ejemplo";

/** Guía para empezar (solo se ve hasta que esté todo hecho). */
export function PrimerosPasos({
  clientes,
  equipo,
  planes,
  hayEjemplo,
}: {
  clientes: number;
  equipo: number;
  planes: number;
  hayEjemplo: boolean;
}) {
  const pasos = [
    { hecho: clientes > 0, texto: "Añade tus clientes", href: "/jefe/clientes/importar", ayuda: "Pega tu Excel o lista de WhatsApp, o añádelos uno a uno." },
    { hecho: equipo > 1, texto: "Invita a tus técnicos", href: "/jefe/equipo", ayuda: "Les llega un enlace por WhatsApp. Si trabajas solo, sáltalo." },
    { hecho: planes > 0, texto: "Programa las visitas fijas", href: "/jefe/clientes", ayuda: "En la ficha de cada cliente, con “Repetir cada semana”." },
  ];
  const pendientes = pasos.filter((p) => !p.hecho).length;
  if (pendientes === 0 && !hayEjemplo) return null;

  return (
    <section className="tarjeta space-y-3">
      <h2 className="text-lg font-semibold">🚀 Primeros pasos</h2>
      <ol className="space-y-2">
        {pasos.map((p, i) => (
          <li key={p.texto}>
            <Link href={p.href} className="flex items-start gap-3">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  p.hecho ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-700"
                }`}
              >
                {p.hecho ? "✓" : i + 1}
              </span>
              <span>
                <span className={`font-medium ${p.hecho ? "text-slate-400 line-through" : ""}`}>{p.texto}</span>
                {!p.hecho && <span className="block text-sm text-slate-600">{p.ayuda}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="text-sm text-slate-600">
        📱 En el móvil: abre esta web, pulsa Compartir (iPhone) o ⋮ (Android) y “Añadir a pantalla de inicio”.
      </p>
      {clientes === 0 && (
        <form action={cargarEjemplo}>
          <button className="boton-secundario w-full text-slate-900 ring-slate-300">
            👀 Probar con 3 clientes de ejemplo
          </button>
        </form>
      )}
      {hayEjemplo && (
        <form action={borrarEjemplo}>
          <button className="w-full text-sm text-slate-600 underline">Borrar los clientes de ejemplo</button>
        </form>
      )}
    </section>
  );
}
