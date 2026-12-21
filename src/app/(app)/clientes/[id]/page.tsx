import Link from "next/link";
import { notFound } from "next/navigation";
import { IconoFlecha, IconoMapa, IconoTelefono } from "@/components/iconos";
import { BarraSuperior } from "@/components/tecnico/barra-superior";
import { usuarioActual } from "@/lib/datos";
import { formatear, horaCorta } from "@/lib/fechas";
import { numeroEs } from "@/lib/lecturas";
import { FRECUENCIAS, type Frecuencia } from "@/lib/planes";
import { enlaceComoLlegar } from "@/lib/visitas";

export const metadata = { title: "Cliente" };

type Piscina = { id: string; nombre: string; uso: string; desinfeccion: string; volumen_m3: number | null };

/** Ficha del cliente: contacto, piscinas y visitas fijas. */
export default async function FichaCliente({ params }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const { supabase } = await usuarioActual();
  const { data: cliente } = await supabase
    .from("clientes")
    .select("id, nombre, tipo, email, telefono, direccion, municipio, notas, piscinas(id, nombre, uso, desinfeccion, volumen_m3)")
    .eq("id", id)
    .maybeSingle();
  if (!cliente) notFound();
  const piscinas = (cliente.piscinas ?? []) as Piscina[];

  const { data: planes } = piscinas.length
    ? await supabase
        .from("planes_visita")
        .select("id, piscina_id, frecuencia, hora, desde, tecnico:perfiles(nombre)")
        .in("piscina_id", piscinas.map((p) => p.id))
        .eq("activo", true)
        .order("creado_en")
        .returns<
          { id: string; piscina_id: string; frecuencia: Frecuencia; hora: string | null; desde: string; tecnico: { nombre: string } | null }[]
        >()
    : { data: [] };
  const direccion = [cliente.direccion, cliente.municipio].filter(Boolean).join(", ");

  return (
    <>
      <BarraSuperior titulo={cliente.nombre} subtitulo={cliente.tipo} atras={{ href: "/clientes", texto: "Clientes" }} />
      <main className="mx-auto w-full max-w-xl pb-6">
        <h2 className="titulo-seccion">Contacto</h2>
        <div className="grupo">
          {direccion && (
            <a href={enlaceComoLlegar(direccion)} target="_blank" rel="noreferrer" className="fila active:bg-slate-50">
              <IconoMapa className="h-6 w-6 shrink-0 text-marca" />
              <span className="flex-1 text-[15px]">{direccion}</span>
              <span className="text-sm font-semibold text-marca">Cómo llegar</span>
            </a>
          )}
          {cliente.telefono && (
            <a href={`tel:${cliente.telefono}`} className="fila active:bg-slate-50">
              <IconoTelefono className="h-6 w-6 shrink-0 text-marca" />
              <span className="flex-1 text-[15px]">{cliente.telefono}</span>
              <span className="text-sm font-semibold text-marca">Llamar</span>
            </a>
          )}
          {cliente.email && <p className="fila text-[15px]">{cliente.email}</p>}
          {cliente.notas && <p className="bg-amber-50 px-4 py-3 text-[15px] text-amber-900">{cliente.notas}</p>}
          {!direccion && !cliente.telefono && !cliente.email && !cliente.notas && (
            <p className="fila text-slate-500">Sin datos de contacto.</p>
          )}
        </div>

        <h2 className="titulo-seccion">Piscinas</h2>
        <ul className="grupo">
          {piscinas.map((p) => (
            <li key={p.id}>
              <Link href={`/clientes/${cliente.id}/piscinas/${p.id}`} className="fila active:bg-slate-50">
                <span className="flex-1">
                  <span className="block text-[17px] font-medium">{p.nombre}</span>
                  <span className="block text-sm capitalize text-slate-500">
                    {p.uso === "colectiva" ? "Uso colectivo" : "Privada"} · {p.desinfeccion}
                    {p.volumen_m3 ? ` · ${numeroEs(p.volumen_m3 * 1000)} l` : ""}
                  </span>
                </span>
                <span className="text-sm font-semibold text-marca">Historial</span>
                <IconoFlecha className="h-5 w-5 text-slate-300" />
              </Link>
            </li>
          ))}
          {piscinas.length === 0 && <li className="fila text-slate-500">Sin piscinas.</li>}
        </ul>

        {planes && planes.length > 0 && (
          <>
            <h2 className="titulo-seccion">Visitas fijas</h2>
            <ul className="grupo">
              {planes.map((plan) => (
                <li key={plan.id} className="fila">
                  <span className="flex-1">
                    <span className="block text-[15px] font-medium">
                      {FRECUENCIAS[plan.frecuencia]}
                      {plan.hora ? ` · ${horaCorta(plan.hora)}` : ""}
                    </span>
                    <span className="block text-sm text-slate-500">
                      {piscinas.length > 1 ? `${piscinas.find((p) => p.id === plan.piscina_id)?.nombre} · ` : ""}
                      {plan.tecnico?.nombre ?? "Sin técnico"} · desde el{" "}
                      {formatear(plan.desde, { day: "numeric", month: "short" })}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}
