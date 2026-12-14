/**
 * Datos del titular de Clarea para los textos legales.
 * ⚠️ Rellenar antes de abrir los pilotos (o poner las variables en Vercel).
 */
export const TITULAR = {
  nombre: process.env.LEGAL_TITULAR ?? "[NOMBRE Y APELLIDOS O EMPRESA]",
  nif: process.env.LEGAL_NIF ?? "[NIF]",
  domicilio: process.env.LEGAL_DOMICILIO ?? "[DIRECCIÓN POSTAL]",
  email: process.env.LEGAL_EMAIL ?? "[EMAIL DE CONTACTO]",
};
export const ACTUALIZADO = "14 de diciembre de 2026";
