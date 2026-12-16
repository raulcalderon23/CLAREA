import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatear } from "@/lib/fechas";
import { informeConfigurado } from "@/lib/informe";
import {
  codigoTrabajo,
  COLUMNAS_TRABAJO,
  euros,
  normalizarTrabajo,
  totales,
  type Trabajo,
} from "@/lib/trabajos";

type Empresa = { nombre: string; cif: string | null; email: string | null; telefono: string | null };

const esc = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** El presupuesto como email HTML (estilos en línea para que se vea en cualquier correo). */
export function htmlPresupuesto(t: Trabajo, empresa: Empresa) {
  const { base, cuota, total, extras } = totales(t.trabajo_lineas, t.iva);
  const celda = "padding:8px;border-top:1px solid #e2e8f0";
  const filas = t.trabajo_lineas
    .map(
      (l) => `<tr${l.opcional ? ' style="color:#64748b"' : ""}><td style="${celda}">${l.opcional ? "<strong>Opcional:</strong> " : ""}${esc(l.concepto)}</td>
<td style="${celda};text-align:right">${l.cantidad.toLocaleString("es-ES")}</td>
<td style="${celda};text-align:right">${euros(l.precio)}</td>
<td style="${celda};text-align:right">${euros(l.cantidad * l.precio)}</td></tr>`
    )
    .join("");
  const cliente = t.piscinas?.clientes?.nombre ?? "";
  const contacto = [empresa.telefono, empresa.email].filter(Boolean).map((x) => esc(x!)).join(" · ");

  return `<!doctype html><html lang="es"><body style="margin:0;background:#f4f8fa;font-family:Arial,sans-serif;color:#0f2530">
<div style="max-width:600px;margin:0 auto;padding:24px">
<div style="background:#0e7490;color:#fff;border-radius:16px 16px 0 0;padding:20px">
<div style="font-size:13px;opacity:.85">${esc(empresa.nombre)}${empresa.cif ? ` · CIF ${esc(empresa.cif)}` : ""}</div>
<div style="font-size:22px;font-weight:700">Presupuesto ${codigoTrabajo(t.numero)}</div>
</div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:20px">
<p style="margin:0 0 4px"><strong>${esc(cliente)}</strong> · ${esc(t.piscinas?.nombre ?? "")}</p>
<p style="margin:0;color:#475569">Fecha: ${formatear(t.creado_en.slice(0, 10), { day: "numeric", month: "long", year: "numeric" })} · Válido ${t.validez_dias} días</p>
<h2 style="font-size:18px;margin:20px 0 4px">${esc(t.titulo)}</h2>
${t.descripcion ? `<p style="white-space:pre-line;font-size:14px">${esc(t.descripcion)}</p>` : ""}
${
  filas
    ? `<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px">
<tr style="color:#64748b;font-size:12px"><td style="padding:8px">Concepto</td><td style="padding:8px;text-align:right">Cant.</td><td style="padding:8px;text-align:right">Precio</td><td style="padding:8px;text-align:right">Importe</td></tr>
${filas}
<tr><td colspan="3" style="${celda};text-align:right">Base imponible</td><td style="${celda};text-align:right">${euros(base)}</td></tr>
<tr><td colspan="3" style="padding:8px;text-align:right">IVA ${t.iva.toLocaleString("es-ES")} %</td><td style="padding:8px;text-align:right">${euros(cuota)}</td></tr>
<tr><td colspan="3" style="padding:8px;text-align:right;font-weight:700">Total</td><td style="padding:8px;text-align:right;font-weight:700;font-size:16px">${euros(total)}</td></tr>
${extras > 0 ? `<tr><td colspan="3" style="padding:8px;text-align:right;color:#64748b">Extras opcionales (sin IVA, no incluidos)</td><td style="padding:8px;text-align:right;color:#64748b">${euros(extras)}</td></tr>` : ""}
</table>`
    : ""
}
<p style="margin-top:24px;font-size:14px">Para aceptarlo${extras > 0 ? " (dinos qué extras quieres)" : ""}, responde a este email${empresa.telefono ? ` o llama al ${esc(empresa.telefono)}` : ""}.</p>
${contacto ? `<p style="font-size:13px;color:#475569">${esc(empresa.nombre)} · ${contacto}</p>` : ""}
</div>
<p style="text-align:center;font-size:11px;color:#94a3b8">Enviado con Clarea</p>
</div></body></html>`;
}

/** Envía el presupuesto al email del cliente y, si era borrador, lo marca como enviado. */
export async function enviarPresupuesto(
  supabase: SupabaseClient,
  id: string
): Promise<{ ok?: true; error?: string; omitido?: string }> {
  if (!informeConfigurado()) return { omitido: "El envío de emails aún no está configurado (Resend)." };

  const [{ data: crudo, error }, { data: empresa }] = await Promise.all([
    supabase.from("trabajos").select(COLUMNAS_TRABAJO).eq("id", id).single<Trabajo>(),
    supabase.from("empresas").select("nombre, cif, email, telefono").single<Empresa>(),
  ]);
  if (error || !crudo) return { error: "No se encontró el presupuesto." };
  if (!empresa) return { error: "No se pudo leer tu empresa." };
  const t = normalizarTrabajo(crudo);
  const email = t.piscinas?.clientes?.email;
  if (!email) return { omitido: "El cliente no tiene email. Añádelo en su ficha o descarga el PDF." };
  if (t.trabajo_lineas.length === 0) return { error: "Añade al menos una línea con precio antes de enviarlo." };

  const respuesta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_REMITENTE,
      to: [email],
      reply_to: empresa.email ?? undefined,
      subject: `Presupuesto ${codigoTrabajo(t.numero)} · ${t.titulo}`,
      html: htmlPresupuesto(t, empresa),
    }),
  });
  if (!respuesta.ok) {
    const texto = await respuesta.text().catch(() => "");
    return { error: `No se pudo enviar el email (${respuesta.status}). ${texto.slice(0, 200)}` };
  }

  await supabase.from("trabajos").update({ enviado_en: new Date().toISOString() }).eq("id", id);
  await supabase.from("trabajos").update({ estado: "enviado" }).eq("id", id).eq("estado", "borrador");
  return { ok: true };
}
