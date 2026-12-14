/**
 * Índice de saturación de Langelier (LSI): dice si el agua tiende a
 * "comerse" la piscina (agresiva: ataca juntas, cemento y metales) o a dejar
 * cal (incrustante: manchas blancas, filtro y clorador salino atascados).
 *
 *   LSI = pH − pHs,   pHs = (9,3 + A + B) − (C + D)
 *   A = (log10(TDS) − 1) / 10
 *   B = −13,12 · log10(T + 273) + 34,55          (T en ºC)
 *   C = log10(dureza cálcica como CaCO3) − 0,4
 *   D = log10(alcalinidad de carbonatos como CaCO3)
 *
 * En piscinas con estabilizante (ácido isocianúrico) parte de la alcalinidad
 * total es de cianurato y no cuenta: se resta aprox. un tercio del CYA.
 */
export type DatosLsi = {
  ph: number;
  temperatura: number; // ºC
  durezaCalcica: number; // mg/l CaCO3
  alcalinidad: number; // mg/l CaCO3 (alcalinidad total)
  tds?: number | null; // sólidos disueltos, mg/l (por defecto 1000; salinas ≈ 4000-5000)
  cya?: number | null; // ácido isocianúrico, mg/l
};

export type ResultadoLsi =
  | { ok: true; lsi: number; estado: "agresiva" | "equilibrada" | "incrustante"; alcalinidadCarbonatos: number }
  | { ok: false; error: string };

export const TDS_POR_DEFECTO = 1000;
/** Margen habitual: entre −0,3 y +0,3 se considera agua equilibrada. */
export const MARGEN_LSI = 0.3;

export function calcularLsi(d: DatosLsi): ResultadoLsi {
  const tds = d.tds && d.tds > 0 ? d.tds : TDS_POR_DEFECTO;
  const alcalinidadCarbonatos = d.alcalinidad - (d.cya && d.cya > 0 ? d.cya / 3 : 0);

  if (!(d.ph >= 6 && d.ph <= 9)) return { ok: false, error: "El pH tiene que estar entre 6 y 9." };
  if (!(d.temperatura >= 0 && d.temperatura <= 45)) return { ok: false, error: "La temperatura tiene que estar entre 0 y 45 ºC." };
  if (!(d.durezaCalcica > 0)) return { ok: false, error: "Falta la dureza cálcica." };
  if (!(d.alcalinidad > 0)) return { ok: false, error: "Falta la alcalinidad total." };
  if (!(alcalinidadCarbonatos > 0)) {
    return { ok: false, error: "Con tanto estabilizante no queda alcalinidad útil: revisa los valores." };
  }

  const A = (Math.log10(tds) - 1) / 10;
  const B = -13.12 * Math.log10(d.temperatura + 273.15) + 34.55;
  const C = Math.log10(d.durezaCalcica) - 0.4;
  const D = Math.log10(alcalinidadCarbonatos);
  const lsi = d.ph - (9.3 + A + B - (C + D));

  const estado = lsi < -MARGEN_LSI ? "agresiva" : lsi > MARGEN_LSI ? "incrustante" : "equilibrada";
  return { ok: true, lsi: Math.round(lsi * 100) / 100, estado, alcalinidadCarbonatos };
}
