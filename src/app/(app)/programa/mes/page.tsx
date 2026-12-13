import Link from "next/link";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { generarVisitas } from "@/lib/planes";
import { formatear, lunesDe, sumarDias } from "@/lib/fechas";

export const metadata = { title: "Programa · mes" };

const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

/** Mes en formato AAAA-MM; si no es válido, el mes actual. */
function mesValido(m: unknown, hoy: string) {
  return typeof m === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : hoy.slice(0, 7);
}

function mesVecino(mes: string, delta: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export default async function Mes({ searchParams }: PageProps<"/programa/mes">) {
  const { mes: pedido } = await searchParams;
  const { supabase, perfil } = await usuarioActual();
  const hoy = hoyEnEspana();
  await generarVisitas(supabase, hoy);
  const mes = mesValido(pedido, hoy);
  const primero = `${mes}-01`;
  const ultimo = sumarDias(`${mesVecino(mes, 1)}-01`, -1);

  const { data: visitas, error } = await supabase
    .from("visitas")
    .select("fecha, estado")
    .eq("tecnico_id", perfil.id)
    .gte("fecha", primero)
    .lte("fecha", ultimo)
    .returns<{ fecha: string; estado: string }[]>();

  const porDia = new Map<string, { total: number; pendientes: number }>();
  for (const v of visitas ?? []) {
    const d = porDia.get(v.fecha) ?? { total: 0, pendientes: 0 };
    d.total++;
    if (v.estado === "pendiente") d.pendientes++;
    porDia.set(v.fecha, d);
  }

  // Cuadrícula de lunes a domingo que cubre todo el mes.
  const inicio = lunesDe(primero);
  const fin = sumarDias(lunesDe(ultimo), 6);
  const celdas: string[] = [];
  for (let d = inicio; d <= fin; d = sumarDias(d, 1)) celdas.push(d);

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Link href={`/programa/mes?mes=${mesVecino(mes, -1)}`} className="boton-secundario px-3 py-2" aria-label="Mes anterior">
          ‹
        </Link>
        <div className="text-center">
          <h1 className="text-xl font-bold capitalize">{formatear(primero, { month: "long", year: "numeric" })}</h1>
          <p className="text-sm text-slate-600">{visitas?.length ?? 0} visitas</p>
        </div>
        <Link href={`/programa/mes?mes=${mesVecino(mes, 1)}`} className="boton-secundario px-3 py-2" aria-label="Mes siguiente">
          ›
        </Link>
      </div>
      {mes !== hoy.slice(0, 7) && (
        <Link href="/programa/mes" className="block text-center text-sm text-marca underline">
          Volver a este mes
        </Link>
      )}

      {error && <p className="text-red-600">No se pudo cargar el mes: {error.message}</p>}

      <div className="tarjeta p-2">
        <div className="grid grid-cols-7 pb-1 text-center text-xs font-semibold text-slate-500">
          {DIAS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {celdas.map((dia) => {
            const fuera = !dia.startsWith(mes);
            const datos = porDia.get(dia);
            const esHoy = dia === hoy;
            return (
              <Link
                key={dia}
                href={`/programa/hoy?fecha=${dia}`}
                className={`flex aspect-square flex-col items-center justify-center rounded-lg text-sm ${
                  esHoy ? "bg-marca font-bold text-white" : fuera ? "text-slate-300" : "text-slate-800 active:bg-slate-100"
                }`}
              >
                {Number(dia.slice(8))}
                {datos && (
                  <span
                    className={`mt-0.5 min-w-5 rounded-full px-1 text-[10px] font-semibold leading-4 ${
                      esHoy
                        ? "bg-white text-marca"
                        : datos.pendientes > 0
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {datos.total}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
      <p className="text-center text-xs text-slate-500">
        <span className="rounded-full bg-amber-100 px-1.5 text-amber-800">n</span> con visitas pendientes ·{" "}
        <span className="rounded-full bg-emerald-100 px-1.5 text-emerald-800">n</span> todas terminadas
      </p>
    </>
  );
}
