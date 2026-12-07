import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Política de tratamiento de datos personales - ArmaRedes',
};

export default function PrivacidadPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div
        role="note"
        className="mb-6 rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-900"
      >
        Plantilla genérica pendiente de revisión por el abogado de la campaña. No constituye asesoría
        legal.
      </div>

      <h1 className="text-3xl font-extrabold">Política de tratamiento de datos personales</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        En cumplimiento de la Ley 1581 de 2012, el Decreto 1377 de 2013 y demás normas concordantes.
      </p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed">
        <section>
          <h2 className="text-lg font-bold">1. Responsable del tratamiento</h2>
          <p>
            La campaña que te invitó a través de la plataforma ArmaRedes es la responsable del
            tratamiento de tus datos personales. Los datos de contacto del responsable (razón social,
            NIT, dirección y correo) deben completarse antes de publicar esta política.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold">2. Datos que recolectamos</h2>
          <p>
            Nombre completo, número de celular, tipo y número de documento, correo electrónico
            (opcional) y la actividad que registres dentro de la plataforma. No recolectamos datos
            sensibles sin tu autorización expresa.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold">3. Finalidades</h2>
          <ul className="list-disc pl-5">
            <li>Crear y administrar tu cuenta como integrante de la red.</li>
            <li>Organizar actividades, eventos y la coordinación territorial.</li>
            <li>Enviarte comunicaciones relacionadas con la campaña.</li>
            <li>Medir la participación y reconocer tu actividad (puntos, rangos e insignias).</li>
            <li>Cumplir obligaciones legales y atender requerimientos de autoridades.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold">4. Tus derechos</h2>
          <p>
            Como titular puedes conocer, actualizar y rectificar tus datos, solicitar prueba de la
            autorización, ser informado del uso que se les da, presentar quejas ante la
            Superintendencia de Industria y Comercio, revocar la autorización y solicitar la
            supresión de tus datos, salvo que exista un deber legal de conservarlos.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold">5. Cómo ejercer tus derechos</h2>
          <p>
            Escribe al canal de atención que el responsable indique (correo o línea telefónica por
            definir). Responderemos en los plazos que establece la ley.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold">6. Seguridad y conservación</h2>
          <p>
            Aplicamos medidas técnicas y administrativas razonables para proteger tu información. Tus
            datos se conservarán mientras dure la campaña y el tiempo que exija la normativa aplicable.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold">7. Vigencia</h2>
          <p>Esta política rige desde su publicación y puede ser actualizada; los cambios se informarán en la plataforma.</p>
        </section>
      </div>
    </main>
  );
}
