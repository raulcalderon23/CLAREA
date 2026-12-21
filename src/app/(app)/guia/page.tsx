import { BarraSuperior } from "@/components/tecnico/barra-superior";
import { RANGOS, textoRango, type Parametro } from "@/lib/calidad-agua";
import { CalculadoraLsi } from "./calculadora-lsi";

export const metadata = { title: "Guía del agua" };

/** Qué suele hacerse cuando un valor se sale (orientativo; manda la ficha del producto). */
const QUE_HACER: { parametro: Parametro; bajo?: string; alto?: string }[] = [
  {
    parametro: "ph",
    bajo: "Añade incrementador de pH poco a poco, con la depuradora en marcha, y vuelve a medir pasadas unas horas.",
    alto: "Añade reductor (minorador) de pH repartido por el vaso. Ajusta el pH antes que el cloro: con pH alto el cloro trabaja peor.",
  },
  {
    parametro: "cloro_libre",
    bajo: "Sube la dosis de cloro (o la producción del clorador salino). Si el agua está verde o turbia, haz una cloración de choque.",
    alto: "Deja de clorar y espera a que baje. En uso colectivo, no se debe abrir al baño por encima del máximo.",
  },
  {
    parametro: "cloro_combinado",
    alto: "Haz una supercloración (cloración al punto de ruptura) y renueva parte del agua. Suele indicar mucha carga de bañistas.",
  },
  {
    parametro: "bromo_total",
    bajo: "Revisa el dosificador de bromo y repón pastillas.",
    alto: "Reduce la dosificación y espera a que baje antes del baño.",
  },
  {
    parametro: "temperatura",
    bajo: "Solo afecta a piscinas climatizadas: revisa la climatización.",
    alto: "Con calor el cloro se gasta antes: mide más a menudo.",
  },
  {
    parametro: "turbidez",
    alto: "Revisa el filtro (contralavado), el tiempo de filtración y el pH. Si sigue turbia, usa floculante según la ficha.",
  },
  {
    parametro: "acido_isocianurico",
    alto: "Solo baja renovando agua. Pasa a cloro sin estabilizante (líquido) hasta que vuelva al rango.",
  },
  {
    parametro: "redox",
    bajo: "Normalmente falta desinfectante o el pH está alto: corrige el pH y luego el cloro.",
    alto: "Revisa la sonda y la dosificación.",
  },
];

/** Consulta rápida para el técnico: rangos legales y qué hacer si algo se sale. */
export default function Guia() {
  return (
    <>
      <BarraSuperior titulo="Guía del agua" atras={{ href: "/mas", texto: "Más" }} />
      <main className="mx-auto w-full max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">💧 Guía del agua</h1>
      <p className="text-sm text-slate-600">
        Valores del Real Decreto 742/2013 para piscinas de uso colectivo. Lo que se propone es orientativo: sigue
        siempre la ficha del producto y las normas de tu comunidad autónoma.
      </p>
      <CalculadoraLsi />
      <ul className="space-y-2">
        {QUE_HACER.map(({ parametro, bajo, alto }) => (
          <li key={parametro} className="tarjeta space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-semibold">{RANGOS[parametro].etiqueta}</p>
              <p className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-sm font-medium text-emerald-800">
                {textoRango(parametro)}
              </p>
            </div>
            {bajo && (
              <p className="text-sm">
                <span className="font-semibold text-sky-700">⬇ Bajo:</span> {bajo}
              </p>
            )}
            {alto && (
              <p className="text-sm">
                <span className="font-semibold text-red-700">⬆ Alto:</span> {alto}
              </p>
            )}
          </li>
        ))}
      </ul>
      </main>
    </>
  );
}
