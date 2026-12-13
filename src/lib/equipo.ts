/** Cookie donde se guarda el código de invitación mientras el técnico se registra. */
export const COOKIE_INVITACION = "clarea_invitacion";

export const esCodigo = (c: string | undefined | null): c is string =>
  !!c && /^[A-Z0-9]{6,12}$/.test(c);

export const normalizarCodigo = (c: string) => c.trim().toUpperCase().replace(/\s+/g, "");
