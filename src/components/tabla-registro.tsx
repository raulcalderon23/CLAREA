import { evaluar, RANGOS, textoRango, type Parametro } from "@/lib/calidad-agua";

export const COLUMNAS_REGISTRO: Parametro[] = ["ph", "cloro_libre", "cloro_combinado", "temperatura", "turbidez"];

export type MedicionRegistro = Partial<Record<Parametro, number | null>> & {
  id: string;
  medido_en: string;
  transparencia_ok: boolean | null;
  observaciones: string | null;
  perfiles: { nombre: string } | null;
};

/** Columnas para `.from("mediciones").select(...)`. */
export const SELECT_REGISTRO =
  "id, medido_en, transparencia_ok, observaciones, perfiles(nombre), " + COLUMNAS_REGISTRO.join(", ");

/** Mes (AAAA-MM) vecino: -1 el anterior, +1 el siguiente. */
export function mesVecino(mes: string, delta: number) {
  const [a, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

/** Día (AAAA-MM-DD) en hora de España de un instante guardado en UTC. */
export const diaEnMadrid = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date(iso));

/** ¿Tiene algún valor fuera del rango legal? */
export const fueraDeRango = (m: MedicionRegistro) => COLUMNAS_REGISTRO.some((p) => evaluar(p, m[p]) === "fuera");

/** Tabla del libro de registro (una fila por control del agua). */
export function TablaRegistro({ filas }: { filas: MedicionRegistro[] }) {
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <thead className="text-xs text-slate-500">
          <tr>
            <th className="p-2">Fecha</th>
            {COLUMNAS_REGISTRO.map((p) => (
              <th key={p} className="p-2 text-right">
                {RANGOS[p].etiqueta}
                <span className="block font-normal">{textoRango(p)}</span>
              </th>
            ))}
            <th className="p-2">Fondo visible</th>
            <th className="p-2">Técnico</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((m) => (
            <tr key={m.id} className="border-t border-slate-100">
              <td className="whitespace-nowrap p-2">
                {new Date(m.medido_en).toLocaleString("es-ES", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Europe/Madrid",
                })}
              </td>
              {COLUMNAS_REGISTRO.map((p) => {
                const v = m[p];
                const fuera = evaluar(p, v) === "fuera";
                return (
                  <td key={p} className={`p-2 text-right ${fuera ? "font-bold text-red-600" : ""}`}>
                    {v == null ? "—" : `${Number(v).toLocaleString("es-ES")}${fuera ? " ⚠" : ""}`}
                  </td>
                );
              })}
              <td className="p-2">{m.transparencia_ok == null ? "—" : m.transparencia_ok ? "Sí" : "No"}</td>
              <td className="p-2">{m.perfiles?.nombre ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
