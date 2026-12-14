"use server";

import { z } from "zod";
import { RANGOS } from "@/lib/calidad-agua";
import { usuarioActual } from "@/lib/datos";
import { pedirDatos, type RespuestaIA } from "@/lib/ia";
import { PRODUCTOS_FRECUENTES, UNIDADES } from "@/lib/piscinas";

const numeroONulo = z.number().nullable();

const EsquemaTira = z.object({
  se_ve_tira: z.boolean().describe("true si en la foto hay una tira reactiva o un kit de medición legible"),
  ph: numeroONulo,
  cloro_libre: numeroONulo.describe("mg/l"),
  cloro_combinado: numeroONulo.describe("mg/l"),
  bromo_total: numeroONulo.describe("mg/l"),
  acido_isocianurico: numeroONulo.describe("mg/l (estabilizante, CYA)"),
  nota: z.string().describe("Una frase corta para el técnico: qué has leído y si hay dudas"),
});
export type LecturaTira = z.infer<typeof EsquemaTira>;

/** Lee una foto de la tira reactiva o del kit y devuelve las mediciones. */
export async function leerTira(fotoBase64: string): Promise<RespuestaIA<LecturaTira>> {
  await usuarioActual(); // solo con sesión
  if (!fotoBase64 || fotoBase64.length > 6_000_000) {
    return { ok: false, error: "La foto no es válida o es demasiado grande." };
  }
  return pedirDatos(
    EsquemaTira,
    `Eres un técnico experto en mantenimiento de piscinas en España. Te pasan una foto hecha con el móvil
de una tira reactiva (junto al bote con la escala de colores) o de un kit de medición (gotas, fotómetro).
Compara cada pastilla de color con su escala y da el valor más probable de cada parámetro.
- Si un parámetro no aparece en la tira o no se puede leer con seguridad, pon null. No inventes valores.
- Si no hay escala de colores visible, estima con la escala estándar de ese tipo de tira y dilo en la nota.
- Si la foto no es de una tira o kit, pon se_ve_tira = false y todos los valores a null.
- Usa punto decimal. La nota, en español, una sola frase.`,
    [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: fotoBase64 } },
      { type: "text", text: "Lee esta tira o kit de medición del agua de la piscina." },
    ],
    { esfuerzo: "high" },
  );
}

const EsquemaDosis = z.object({
  productos: z
    .array(
      z.object({
        producto: z.string().describe("Nombre genérico, preferiblemente de la lista dada"),
        cantidad: z.number(),
        unidad: z.enum(UNIDADES as [string, ...string[]]),
        motivo: z.string().describe("Por qué, en pocas palabras"),
      }),
    )
    .describe("Vacío si el agua está bien y no hay que echar nada"),
  aviso: z.string().describe("Consejo o precaución en una o dos frases cortas (vacío si no hace falta)"),
});
export type Dosis = z.infer<typeof EsquemaDosis>;

/** Recomienda qué producto echar y cuánto, según las mediciones y la piscina. */
export async function recomendarDosis(
  visitaId: string,
  mediciones: Record<string, number | null>,
): Promise<RespuestaIA<Dosis>> {
  const { supabase } = await usuarioActual();
  const { data: visita } = await supabase
    .from("visitas")
    .select("piscinas(volumen_m3, desinfeccion, uso, cubierta)")
    .eq("id", visitaId)
    .maybeSingle<{
      piscinas: { volumen_m3: number | null; desinfeccion: string; uso: string; cubierta: boolean } | null;
    }>();
  const piscina = visita?.piscinas;
  if (!piscina) return { ok: false, error: "No se encontró la piscina de esta visita." };
  if (!piscina.volumen_m3) {
    return { ok: false, error: "Falta el volumen de la piscina (m³). Pide en la oficina que lo pongan en la ficha." };
  }

  const valores = Object.entries(mediciones)
    .filter(([k, v]) => v != null && k in RANGOS)
    .map(([k, v]) => {
      const r = RANGOS[k as keyof typeof RANGOS];
      return `- ${r.etiqueta}: ${v} ${r.unidad} (rango legal: ${r.min ?? "-"} a ${r.max ?? "-"})`;
    });
  if (valores.length === 0) return { ok: false, error: "Primero apunta alguna medición (cloro, pH…)." };

  return pedirDatos(
    EsquemaDosis,
    `Eres un técnico experto en tratamiento de agua de piscinas en España (RD 742/2013).
Con las mediciones y los datos de la piscina, di qué productos echar ahora y cuánto, para llevar el agua
a su rango. Usa dosis habituales de productos comerciales genéricos:
- Cloro granulado (dicloro ~55-60%): ~1,5-2 g/m³ sube 1 mg/l de cloro libre.
- Minorador de pH (bisulfato sódico): ~10 g/m³ baja ~0,1 el pH. Incrementador de pH: parecido para subir.
- Cloro choque si el cloro combinado pasa de 0,6 mg/l.
Corrige primero el pH si está muy fuera, y redondea a cantidades fáciles de medir.
Si el agua está bien, no recomiendes nada. Productos preferidos: ${PRODUCTOS_FRECUENTES.join(", ")}.
En "aviso" recuerda revisar la etiqueta del producto concreto cuando haya dosis grandes, o no bañarse
hasta que baje el cloro si recomiendas choque. Todo en español, muy breve.`,
    `Piscina: ${piscina.volumen_m3} m³, ${piscina.uso === "colectiva" ? "uso colectivo" : "privada"}, ` +
      `desinfección con ${piscina.desinfeccion}${piscina.cubierta ? ", cubierta" : ""}.\nMediciones:\n${valores.join("\n")}`,
  );
}
