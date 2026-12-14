import Link from "next/link";
import { notFound } from "next/navigation";
import { BotonImprimir } from "@/components/boton-imprimir";
import { Migas } from "@/components/migas";
import { diaEnMadrid, mesVecino, SELECT_REGISTRO, TablaRegistro, type MedicionRegistro } from "@/components/tabla-registro";
import { hoyEnEspana, jefeActual } from "@/lib/datos";
import { formatear, sumarDias } from "@/lib/fechas";

export const metadata = { title: "Registro sanitario" };

/** Libro de registro de controles del agua de una piscina, por meses. */
export default async function Registro({ params, searchParams }: PageProps<"/jefe/clientes/[id]/piscinas/[piscinaId]/registro">) {
  const { id, piscinaId } = await params;
  const { mes: pedido } = await searchParams;
  const { supabase, perfil } = await jefeActual();
  const hoy = hoyEnEspana();
  const mes = typeof pedido === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(pedido) ? pedido : hoy.slice(0, 7);
  const desde = `${mes}-01`;
  const hasta = `${mesVecino(mes, 1)}-01`;

  const { data: piscina } = await supabase
    .from("piscinas")
    .select("nombre, uso, volumen_m3, desinfeccion, direccion, clientes(nombre, direccion, municipio)")
    .eq("id", piscinaId)
    .eq("cliente_id", id)
    .maybeSingle<{
      nombre: string;
      uso: string;
      volumen_m3: number | null;
      desinfeccion: string;
      direccion: string | null;
      clientes: { nombre: string; direccion: string | null; municipio: string | null } | null;
    }>();
  if (!piscina) notFound();

  // Las horas se guardan en UTC; el margen de un día evita perder los bordes del mes.
  const { data: mediciones, error } = await supabase
    .from("mediciones")
    .select(SELECT_REGISTRO)
    .eq("piscina_id", piscinaId)
    .gte("medido_en", `${sumarDias(desde, -1)}T00:00:00Z`)
    .lt("medido_en", `${sumarDias(hasta, 1)}T00:00:00Z`)
    .order("medido_en")
    .returns<MedicionRegistro[]>();

  const filas = (mediciones ?? []).filter((m) => diaEnMadrid(m.medido_en).startsWith(mes));
  const cli = piscina.clientes;
  const direccion = piscina.direccion || [cli?.direccion, cli?.municipio].filter(Boolean).join(", ");

  return (
    <>
      <div className="print:hidden">
        <Migas
          items={[
            { texto: "Clientes", href: "/jefe/clientes" },
            { texto: cli?.nombre ?? "Cliente", href: `/jefe/clientes/${id}` },
            { texto: piscina.nombre, href: `/jefe/clientes/${id}/piscinas/${piscinaId}` },
            { texto: "Registro" },
          ]}
        />
      </div>

      <div className="flex items-center justify-between gap-2 print:hidden">
        <Link href={`?mes=${mesVecino(mes, -1)}`} className="boton-secundario px-3 py-2" aria-label="Mes anterior">
          ‹
        </Link>
        <p className="font-semibold capitalize">{formatear(desde, { month: "long", year: "numeric" })}</p>
        <Link href={`?mes=${mesVecino(mes, 1)}`} className="boton-secundario px-3 py-2" aria-label="Mes siguiente">
          ›
        </Link>
      </div>

      <article className="tarjeta space-y-3 print:shadow-none print:ring-0">
        <header>
          <p className="text-xs uppercase tracking-wide text-slate-500">{perfil.empresas?.nombre}</p>
          <h1 className="text-xl font-bold">Registro de controles del agua</h1>
          <p className="text-sm">
            <strong>{cli?.nombre}</strong> · {piscina.nombre}
            {direccion ? ` · ${direccion}` : ""}
          </p>
          <p className="text-sm capitalize text-slate-600">
            {formatear(desde, { month: "long", year: "numeric" })} · uso {piscina.uso} · {piscina.desinfeccion}
            {piscina.volumen_m3 ? ` · ${piscina.volumen_m3} m³` : ""}
          </p>
        </header>

        {error && <p className="text-red-600">No se pudo cargar el registro: {error.message}</p>}

        {filas.length === 0 ? (
          <p className="text-slate-600">No hay mediciones este mes.</p>
        ) : (
          <TablaRegistro filas={filas} />
        )}
        <p className="text-xs text-slate-500">
          Valores de referencia del Real Decreto 742/2013. ⚠ = fuera de rango. Generado con Clarea el{" "}
          {formatear(hoy, { day: "numeric", month: "long", year: "numeric" })}.
        </p>
      </article>

      <BotonImprimir />
    </>
  );
}
