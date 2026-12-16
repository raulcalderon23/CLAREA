import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { evaluar, RANGOS, type Parametro } from "@/lib/calidad-agua";
import { formatear } from "@/lib/fechas";
import { textoTarea } from "@/lib/checklist";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES } from "@/lib/piscinas";
import { cantidadTexto, type Tratamiento } from "@/lib/fitosanitarios";
import { tratamientosDeVisita } from "@/lib/checklist-servidor";

/**
 * Informe de visita por email al cliente (con Resend).
 * Necesita RESEND_API_KEY y EMAIL_REMITENTE en las variables de entorno.
 * La nota del técnico NO va en el informe: es para el jefe.
 */

export const informeConfigurado = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_REMITENTE);

type DatosInforme = {
  fecha: string;
  fin: string | null;
  tareas: string[];
  tecnico: { nombre: string } | null;
  empresas: { nombre: string; email: string | null; telefono: string | null } | null;
  piscinas: { nombre: string; servicio?: string; clientes: { nombre: string; email: string | null } | null } | null;
  mediciones: (Partial<Record<Parametro, number | null>> & { transparencia_ok: boolean | null })[];
  productos_aplicados: { producto: string; cantidad: number | null; unidad: string | null }[];
  fotos_visita: { ruta: string; creado_en: string; momento?: "antes" | "despues" | null }[];
};

const esc = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type FotoInforme = { url: string; momento?: "antes" | "despues" | null };

export function htmlInforme(d: DatosInforme, fotos: FotoInforme[], tratamientos: Tratamiento[] = []) {
  const cliente = d.piscinas?.clientes?.nombre ?? "";
  const empresa = d.empresas?.nombre ?? "Clarea";
  const dia = formatear(d.fecha, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const hora = d.fin
    ? new Date(d.fin).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })
    : null;
  const m = d.mediciones[0];
  const jardin = d.piscinas?.servicio === "jardin";

  const filas = m
    ? [...MEDICIONES_PRINCIPALES, ...MEDICIONES_EXTRA]
        .filter((p) => m[p] != null)
        .map((p) => {
          const ok = evaluar(p, m[p]) !== "fuera";
          return `<tr><td style="padding:8px;border-top:1px solid #e2e8f0">${RANGOS[p].etiqueta}</td>
<td style="padding:8px;border-top:1px solid #e2e8f0;text-align:right;font-weight:600;color:${ok ? "#047857" : "#dc2626"}">
${Number(m[p]).toLocaleString("es-ES")} ${RANGOS[p].unidad} ${ok ? "✓" : "⚠"}</td></tr>`;
        })
        .join("")
    : "";
  const tareas = d.tareas
    .map((id) => `<li>${esc(textoTarea(id))}</li>`)
    .join("");
  const productos = d.productos_aplicados
    .map(
      (p) =>
        `<li>${esc(p.producto)}${p.cantidad != null ? ` · ${Number(p.cantidad).toLocaleString("es-ES")} ${esc(p.unidad ?? "")}` : ""}</li>`
    )
    .join("");
  // Al cliente le importa qué se echó y cuándo puede volver a pisar la zona.
  const fito = tratamientos
    .map(
      (t) =>
        `<li>${esc(t.producto)}${t.plaga ? ` (${esc(t.plaga)})` : ""}${cantidadTexto(t) ? ` · ${esc(cantidadTexto(t))}` : ""}${
          t.plazo_reentrada_h ? `<br><strong style="color:#b45309">No entrar en la zona tratada hasta pasadas ${t.plazo_reentrada_h} h.</strong>` : ""
        }</li>`,
    )
    .join("");
  const img = (f: FotoInforme) =>
    `<a href="${f.url}"><img src="${f.url}" width="180" style="border-radius:8px;margin:4px" alt="Foto"></a>`;
  // Con fotos de antes y después (jardines), cada grupo con su título.
  const grupo = (titulo: string, lista: FotoInforme[]) =>
    lista.length ? `<p style="font-size:13px;font-weight:600;margin:8px 0 0">${titulo}</p><div>${lista.map(img).join("")}</div>` : "";
  const imagenes = fotos.some((f) => f.momento)
    ? grupo("Antes", fotos.filter((f) => f.momento === "antes")) +
      grupo("Después", fotos.filter((f) => f.momento === "despues")) +
      grupo("Otras", fotos.filter((f) => !f.momento))
    : fotos.length
      ? `<div>${fotos.map(img).join("")}</div>`
      : "";

  const seccion = (titulo: string, cuerpo: string) =>
    cuerpo ? `<h2 style="font-size:16px;margin:24px 0 8px">${titulo}</h2>${cuerpo}` : "";

  return `<!doctype html><html lang="es"><body style="margin:0;background:#f4f8fa;font-family:Arial,sans-serif;color:#0f2530">
<div style="max-width:560px;margin:0 auto;padding:24px">
<div style="background:${jardin ? "#15803d" : "#0e7490"};color:#fff;border-radius:16px 16px 0 0;padding:20px">
<div style="font-size:13px;opacity:.85">${esc(empresa)}</div>
<div style="font-size:22px;font-weight:700">${jardin ? "Informe de jardinería" : "Informe de mantenimiento"}</div>
</div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:20px">
<p style="margin:0 0 4px"><strong>${esc(cliente)}</strong> · ${esc(d.piscinas?.nombre ?? "")}</p>
<p style="margin:0;color:#475569">Visita del ${dia}${hora ? ` a las ${hora}` : ""}${d.tecnico ? ` · Técnico: ${esc(d.tecnico.nombre)}` : ""}</p>
${seccion("💧 Calidad del agua", filas ? `<table style="width:100%;border-collapse:collapse;font-size:14px">${filas}</table><p style="font-size:12px;color:#64748b">✓ dentro de los valores del RD 742/2013 · ⚠ fuera de rango</p>` : "")}
${seccion("✅ Trabajos realizados", tareas ? `<ul style="font-size:14px;padding-left:20px">${tareas}</ul>` : "")}
${seccion("🧪 Productos aplicados", productos ? `<ul style="font-size:14px;padding-left:20px">${productos}</ul>` : "")}
${seccion("⚠️ Tratamientos fitosanitarios", fito ? `<ul style="font-size:14px;padding-left:20px">${fito}</ul>` : "")}
${seccion("📷 Fotos", imagenes ? `${imagenes}<p style="font-size:12px;color:#64748b">Las fotos se pueden ver durante 30 días.</p>` : "")}
<p style="margin-top:28px;font-size:13px;color:#475569">¿Alguna duda? Contacta con ${esc(empresa)}${d.empresas?.telefono ? ` en el ${esc(d.empresas.telefono)}` : ""}${d.empresas?.email ? ` o en ${esc(d.empresas.email)}` : ""}.</p>
</div>
<p style="text-align:center;font-size:11px;color:#94a3b8">Enviado con Clarea</p>
</div></body></html>`;
}

/** Envía el informe de una visita al email del cliente y lo apunta. */
export async function enviarInforme(
  supabase: SupabaseClient,
  visitaId: string
): Promise<{ ok?: true; error?: string; omitido?: string }> {
  if (!informeConfigurado()) return { omitido: "El envío de emails aún no está configurado." };

  const { data: d, error } = await supabase
    .from("visitas")
    .select(
      `fecha, fin, tareas, tecnico:perfiles(nombre), empresas(nombre, email, telefono),
       piscinas(nombre, servicio, clientes(nombre, email)),
       mediciones(*), productos_aplicados(producto, cantidad, unidad), fotos_visita(*)`
    )
    .eq("id", visitaId)
    .single<DatosInforme>();
  if (error) return { error: "No se encontró la visita: " + error.message };

  const email = d.piscinas?.clientes?.email;
  if (!email) return { omitido: "El cliente no tiene email." };

  const ordenadas = [...d.fotos_visita].sort((a, b) => a.creado_en.localeCompare(b.creado_en));
  const rutas = ordenadas.map((f) => f.ruta);
  const { data: firmadas } = rutas.length
    ? await supabase.storage.from("fotos").createSignedUrls(rutas, 60 * 60 * 24 * 30)
    : { data: [] };
  const fotos: FotoInforme[] = (firmadas ?? [])
    .map((f, i) => ({ url: f.signedUrl ?? "", momento: ordenadas[i]?.momento ?? null }))
    .filter((f) => f.url);

  const respuesta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_REMITENTE,
      to: [email],
      reply_to: d.empresas?.email ?? undefined,
      subject: `${d.piscinas?.servicio === "jardin" ? "Informe de jardinería" : "Informe de mantenimiento"} · ${d.piscinas?.clientes?.nombre ?? ""} · ${formatear(d.fecha, { day: "numeric", month: "short" })}`,
      html: htmlInforme(d, fotos, d.piscinas?.servicio === "jardin" ? await tratamientosDeVisita(supabase, visitaId) : []),
    }),
  });
  if (!respuesta.ok) {
    const texto = await respuesta.text().catch(() => "");
    return { error: `No se pudo enviar el email (${respuesta.status}). ${texto.slice(0, 200)}` };
  }

  await supabase.from("visitas").update({ informe_enviado_en: new Date().toISOString() }).eq("id", visitaId);
  return { ok: true };
}
