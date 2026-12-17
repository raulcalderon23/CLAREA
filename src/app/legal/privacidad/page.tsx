import { ACTUALIZADO, TITULAR } from "@/lib/legal";

export const metadata = { title: "Privacidad" };

export default function Privacidad() {
  return (
    <>
      <h1>Política de privacidad</h1>
      <h2>Quién trata tus datos</h2>
      <p>
        {TITULAR.nombre} (NIF {TITULAR.nif}, {TITULAR.domicilio}). Para cualquier tema de privacidad:{" "}
        {TITULAR.email}.
      </p>
      <h2>Qué datos y para qué</h2>
      <ul>
        <li>
          <strong>Solicitud de piloto</strong> (nombre, empresa, contacto, zona, mensaje): para contactarte sobre la
          prueba. Base legal: tu consentimiento. Se borran si no hay piloto en 12 meses o cuando lo pidas.
        </li>
        <li>
          <strong>Cuenta de usuario</strong> (email, nombre, empresa): para darte acceso a la app. Base legal: la
          relación contractual. Se guardan mientras la cuenta exista.
        </li>
        <li>
          <strong>Datos que la empresa mete en la app</strong> (sus clientes, piscinas, visitas, mediciones, fotos, y lo que sus clientes envían con el formulario de alta):
          Clarea los trata <em>por cuenta de la empresa</em>, como encargado del tratamiento (art. 28 RGPD), solo para
          prestar el servicio. La empresa es la responsable de esos datos ante sus clientes.
        </li>
      </ul>
      <h2>Con quién se comparten</h2>
      <p>No se venden ni se ceden. Para funcionar, Clarea usa estos proveedores (encargados del tratamiento):</p>
      <ul>
        <li>Supabase: base de datos y archivos, en servidores de la Unión Europea.</li>
        <li>Vercel: alojamiento de la web.</li>
        <li>Resend: envío de los informes por email.</li>
        <li>Anthropic: funciones de IA (solo los datos de la función que se usa, p. ej. la foto de la tira).</li>
        <li>OpenStreetMap (Nominatim): convertir direcciones en coordenadas para ordenar rutas.</li>
      </ul>
      <p>
        Algunos de ellos pueden tratar datos fuera del Espacio Económico Europeo con las garantías del RGPD
        (cláusulas contractuales tipo o el Marco de Privacidad de Datos UE-EE. UU.).
      </p>
      <p>
        Si el responsable de una empresa conecta Clarea con un asistente de IA (Claude, ChatGPT…), los datos que ese
        asistente consulte se envían a su proveedor, elegido y contratado por la empresa, que responde de ese uso.
        La conexión se puede quitar en cualquier momento desde la app.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a{" "}
        {TITULAR.email}. Si no te atendemos bien, puedes reclamar ante la Agencia Española de Protección de Datos
        (aepd.es).
      </p>
      <h2>Cookies</h2>
      <p>Solo se usan las cookies necesarias para mantener la sesión iniciada. No hay cookies de publicidad ni de analítica.</p>
      <p className="text-xs text-slate-500">Actualizado el {ACTUALIZADO}.</p>
    </>
  );
}
