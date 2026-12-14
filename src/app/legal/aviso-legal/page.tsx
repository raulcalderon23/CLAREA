import { ACTUALIZADO, TITULAR } from "@/lib/legal";

export const metadata = { title: "Aviso legal" };

export default function AvisoLegal() {
  return (
    <>
      <h1>Aviso legal</h1>
      <p>
        En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información (LSSI), se informa de que
        este sitio web y la aplicación Clarea son de <strong>{TITULAR.nombre}</strong>, con NIF {TITULAR.nif} y
        domicilio en {TITULAR.domicilio}. Contacto: {TITULAR.email}.
      </p>
      <h2>Uso</h2>
      <p>
        Clarea es una aplicación para empresas de mantenimiento de piscinas. Durante la fase piloto se ofrece de forma
        gratuita, tal cual, y puede cambiar o tener fallos. Quien la usa se compromete a hacerlo de buena fe y a no
        introducir datos de terceros sin base legal para ello.
      </p>
      <h2>Responsabilidad</h2>
      <p>
        Las recomendaciones de la app (rangos de calidad del agua, dosis de productos, rutas) son una ayuda y no
        sustituyen el criterio del profesional ni las instrucciones de los fabricantes de los productos.
      </p>
      <h2>Propiedad intelectual</h2>
      <p>El diseño, el código y la marca Clarea pertenecen a su titular. Los datos que introduce cada empresa son suyos.</p>
      <p className="text-xs text-slate-500">Actualizado el {ACTUALIZADO}.</p>
    </>
  );
}
