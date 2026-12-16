import { RIEGOS, type Riego } from "@/lib/jardines";
import { SITIOS, type TipoSitio } from "@/lib/servicios";

export type SitioResumen = {
  nombre: string;
  servicio: TipoSitio;
  uso: "privada" | "colectiva" | string;
  desinfeccion: string;
  volumen_m3: number | null;
  superficie_m2: number | null;
  setos_m: number | null;
  riego: Riego | null;
};

/** Columnas que necesita SitioEnLista. */
export const COLUMNAS_SITIO = "id, nombre, servicio, uso, desinfeccion, volumen_m3, superficie_m2, setos_m, riego";

/** Nombre y resumen de una piscina o un jardín, para las listas. */
export function SitioEnLista({ sitio }: { sitio: SitioResumen }) {
  return (
    <div>
      <p className="font-semibold">
        {SITIOS[sitio.servicio].icono} {sitio.nombre}
      </p>
      <p className="text-sm text-slate-600">
        {sitio.servicio === "jardin" ? (
          <>
            {sitio.superficie_m2 ? `${sitio.superficie_m2.toLocaleString("es-ES")} m² de césped` : "Jardín"}
            {sitio.setos_m ? ` · ${sitio.setos_m.toLocaleString("es-ES")} m de seto` : ""}
            {sitio.riego ? ` · Riego ${RIEGOS[sitio.riego].toLowerCase()}` : ""}
          </>
        ) : (
          <>
            {sitio.uso === "colectiva" ? "Uso colectivo" : "Privada"} · {sitio.desinfeccion}
            {sitio.volumen_m3 ? ` · ${sitio.volumen_m3} m³` : ""}
          </>
        )}
      </p>
    </div>
  );
}
