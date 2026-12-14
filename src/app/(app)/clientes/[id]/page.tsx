import Link from "next/link";
import { Migas } from "@/components/migas";
import { notFound } from "next/navigation";
import { usuarioActual } from "@/lib/datos";
import { formatear, horaCorta } from "@/lib/fechas";
import { FRECUENCIAS, type Frecuencia } from "@/lib/planes";

export const metadata = { title: "Cliente" };

type Piscina = {
  id: string;
  nombre: string;
  uso: "privada" | "colectiva";
  desinfeccion: string;
  volumen_m3: number | null;
};

export default async function FichaCliente({ params }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const { supabase, perfil } = await usuarioActual();
  const { data: cliente } = await supabase
    .from("clientes")
    .select("id, nombre, tipo, email, telefono, direccion, municipio, notas, piscinas(id, nombre, uso, desinfeccion, volumen_m3)")
    .eq("id", id)
    .maybeSingle();
  if (!cliente) notFound();

  const piscinas = (cliente.piscinas ?? []) as Piscina[];

  // Visitas fijas (que se repiten) de este técnico en las piscinas del cliente.
  // Si aún no existe la tabla (falta la migración 0005), no se muestran.
  const { data: planes } = piscinas.length
    ? await supabase
        .from("planes_visita")
        .select("id, piscina_id, frecuencia, hora, desde")
        .in("piscina_id", piscinas.map((p) => p.id))
        .eq("tecnico_id", perfil.id)
        .eq("activo", true)
        .order("creado_en")
        .returns<{ id: string; piscina_id: string; frecuencia: Frecuencia; hora: string | null; desde: string }[]>()
    : { data: [] };
  const nombrePiscina = (pid: string) => piscinas.find((p) => p.id === pid)?.nombre ?? "";
  const direccion = [cliente.direccion, cliente.municipio].filter(Boolean).join(", ");

  return (
    <>
      <Migas items={[{ texto: "Programa", href: "/programa/hoy" }, { texto: cliente.nombre }]} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{cliente.nombre}</h1>
          <p className="capitalize text-slate-600">{cliente.tipo}</p>
        </div>
      </div>

      <div className="tarjeta space-y-1 text-sm">
        {direccion && (
          <p>
            📍{" "}
            <a className="text-marca underline" href={`https://maps.google.com/?q=${encodeURIComponent(direccion)}`}>
              {direccion}
            </a>
          </p>
        )}
        {cliente.telefono && (
          <p>
            📞 <a className="text-marca underline" href={`tel:${cliente.telefono}`}>{cliente.telefono}</a>
          </p>
        )}
        {cliente.email && <p>✉️ {cliente.email}</p>}
        {cliente.notas && <p className="pt-2 text-slate-600">{cliente.notas}</p>}
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Piscinas</h2>
      </div>
      <ul className="space-y-2">
        {piscinas.map((p) => (
          <li key={p.id}>
            <Link href={`/clientes/${cliente.id}/piscinas/${p.id}`} className="tarjeta flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{p.nombre}</p>
              <p className="text-sm text-slate-600">
                {p.uso === "colectiva" ? "Uso colectivo" : "Privada"} · {p.desinfeccion}
                {p.volumen_m3 ? ` · ${p.volumen_m3} m³` : ""}
              </p>
            </div>
            <span className="text-sm text-marca">›</span>
            </Link>
          </li>
        ))}
      </ul>

      {planes && planes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Visitas fijas</h2>
          <ul className="space-y-2">
            {planes.map((plan) => (
              <li key={plan.id} className="tarjeta flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    🔁 {FRECUENCIAS[plan.frecuencia]}
                    {plan.hora ? ` · ${horaCorta(plan.hora)}` : ""}
                  </p>
                  <p className="text-sm text-slate-600">
                    {piscinas.length > 1 ? `${nombrePiscina(plan.piscina_id)} · ` : ""}
                    desde el {formatear(plan.desde, { weekday: "long", day: "numeric", month: "short" })}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

    </>
  );
}
