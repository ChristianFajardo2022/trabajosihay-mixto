function TratamientoDeDatos() {
  const COMPANY_NAME = "Redactores Publicitarios SAS";
  const COMPANY_NIT = "900892065";
  const UPDATED_AT = "23 de septiembre de 2025"; // Ajusta cuando actualices el documento
  const CONTACT_EMAIL = "soporte@trabajosihay.la"; // TODO: reemplazar
  const ADDRESS = "Bogotá D.C., Colombia"; // TODO: reemplazar

  return (
    <main className="mx-auto max-w-4xl py-6 leading-relaxed">
      <h1 id="tratamiento-datos" className="text-3xl font-bold mb-2 text-foregroundLigth">
        Política de Tratamiento de Datos Personales
      </h1>
      <p className="text-sm text-foregroundLigth/40 mb-6">Última actualización: { UPDATED_AT }</p>

      {/* Índice */ }
      <nav aria-label="Índice" className="mb-8">
        <ol className="list-decimal ml-6 space-y-1">
          <li><a className={ "text-ancla underline" } href="#responsable">Responsable del tratamiento</a></li>
          <li><a className={ "text-ancla underline" } href="#alcance">Ámbito y alcance</a></li>
          <li><a className={ "text-ancla underline" } href="#categorias">Categorías de datos</a></li>
          <li><a className={ "text-ancla underline" } href="#finalidades">Finalidades</a></li>
          <li><a className={ "text-ancla underline" } href="#base-legal">Base legal y autorización</a></li>
          <li><a className={ "text-ancla underline" } href="#derechos">Derechos de los titulares</a></li>
          <li><a className={ "text-ancla underline" } href="#procedimiento">Procedimiento para ejercer derechos</a></li>
          <li><a className={ "text-ancla underline" } href="#transferencias">Transferencias y transmisiones internacionales</a></li>
          <li><a className={ "text-ancla underline" } href="#seguridad">Seguridad de la información</a></li>
          <li><a className={ "text-ancla underline" } href="#retencion">Conservación y supresión</a></li>
          <li><a className={ "text-ancla underline" } href="#menores">Tratamiento de datos de menores</a></li>
          <li><a className={ "text-ancla underline" } href="#cookies">Cookies y tecnologías similares</a></li>
          <li><a className={ "text-ancla underline" } href="#cambios">Cambios en la política</a></li>
          <li><a className={ "text-ancla underline" } href="#contacto-dp">Canales de contacto</a></li>
        </ol>
      </nav>

      <section id="responsable" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">1. Responsable del tratamiento</h2>
        <p>
          <strong>{ COMPANY_NAME }</strong>, identificada con NIT <strong>{ COMPANY_NIT }</strong>,
          con domicilio en { ADDRESS }, actúa como Responsable del tratamiento de datos personales
          recolectados a través de su plataforma de ofertas y aplicantes de trabajo que emplea
          inteligencia artificial.
        </p>
      </section>

      <section id="alcance" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">2. Ámbito y alcance</h2>
        <p>
          Esta política aplica al tratamiento de datos de usuarios, aplicantes, publicadores,
          aliados y visitantes en <strong>Colombia</strong> y, cuando corresponda, en otros
          países de Latinoamérica donde operamos, atendiendo las normas locales sin
          desconocer el marco colombiano.
        </p>
      </section>

      <section id="categorias" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">3. Categorías de datos</h2>
        <ul className="list-disc ml-6 space-y-1">
          <li>Identificación y contacto: nombre, documento, correo, teléfono.</li>
          <li>Datos laborales y académicos: hoja de vida, experiencia, educación, certificaciones.</li>
          <li>Uso del servicio: actividad, interacciones, clics, búsquedas, preferencia de ubicaciones.</li>
          <li>Datos técnicos: IP, identificadores de dispositivo, navegador.</li>
          <li>Datos sensibles (eventuales): solo con autorización expresa y finalidad legítima.</li>
        </ul>
      </section>

      <section id="finalidades" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">4. Finalidades</h2>
        <ul className="list-disc ml-6 space-y-1">
          <li>Intermediar entre ofertas y aplicantes; gestión de perfiles, postulaciones y procesos de selección.</li>
          <li>Operación, mantenimiento, seguridad y mejora de la plataforma.</li>
          <li>Funciones de <strong>IA</strong> para clasificación, recomendación y emparejamiento de perfiles y vacantes.</li>
          <li>Comunicaciones transaccionales y de servicio; encuestas de calidad.</li>
          <li>Atención de PQRS y cumplimiento de obligaciones legales.</li>
          <li>Estadísticas y analítica, incluyendo anonimización o seudonimización cuando proceda.</li>
          <li>Marketing con autorización previa y revocable.</li>
        </ul>
      </section>

      <section id="base-legal" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">5. Base legal y autorización</h2>
        <p>
          El tratamiento se rige por la <strong>Ley 1581 de 2012</strong>, el <strong>Decreto 1377 de 2013</strong>
          y demás normas colombianas aplicables. Obtenemos tu autorización previa, expresa e informada
          mediante mecanismos físicos, electrónicos o conductas inequívocas cuando la ley lo permite.
          Podrás <a className={ "text-ancla underline" } id="revocar-autorizacion" href="#contacto-dp">revocar</a> tu autorización en cualquier momento, salvo obligaciones legales o contractuales.
        </p>
      </section>

      <section id="derechos" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">6. Derechos de los titulares</h2>
        <ul className="list-disc ml-6 space-y-1">
          <li>Acceder, conocer, actualizar y rectificar tus datos.</li>
          <li>Solicitar prueba de la autorización otorgada.</li>
          <li>Ser informado sobre el uso dado a tus datos.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).</li>
          <li>Revocar la autorización y/o solicitar supresión cuando sea procedente.</li>
        </ul>
      </section>

      <section id="procedimiento" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">7. Procedimiento para ejercer derechos</h2>
        <p>
          Para ejercer tus derechos envía tu solicitud a nuestros canales de contacto,
          indicando tu nombre completo, documento de identidad, descripción clara de la
          petición y los soportes pertinentes. Responderemos dentro de los plazos legales.
        </p>
      </section>

      <section id="transferencias" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">8. Transferencias y transmisiones internacionales</h2>
        <p>
          Cuando usemos proveedores ubicados fuera de Colombia, celebraremos acuerdos de
          transmisión o transferencia de datos y adoptaremos medidas que garanticen un
          nivel adecuado de protección, conforme a la regulación colombiana.
        </p>
      </section>

      <section id="seguridad" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">9. Seguridad de la información</h2>
        <p>
          Implementamos controles administrativos, técnicos y físicos razonables para
          proteger los datos contra acceso no autorizado, pérdida o alteración. Ningún
          sistema es infalible; en caso de incidentes, seguiremos los protocolos de
          notificación aplicables.
        </p>
      </section>

      <section id="retencion" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">10. Conservación y supresión</h2>
        <p>
          Conservamos los datos por el tiempo necesario para las finalidades informadas y
          conforme a normas de prescripción, contabilidad o reporte. Cuando no sean
          necesarios y no exista obligación de conservación, serán suprimidos o anonimizados.
        </p>
      </section>

      <section id="menores" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">11. Tratamiento de datos de menores</h2>
        <p>
          El servicio está dirigido a mayores de edad. Si excepcionalmente se tratan datos
          de adolescentes permitidos por la ley, se requerirá autorización de sus
          representantes y se privilegiará la protección de sus derechos.
        </p>
      </section>

      <section id="cookies" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">12. Cookies y tecnologías similares</h2>
        <p>
          Utilizamos cookies para funcionalidades esenciales, medición y mejora del
          servicio. Puedes gestionar preferencias desde tu navegador o centro de
          consentimiento cuando esté disponible.
        </p>
      </section>

      <section id="cambios" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">13. Cambios en la política</h2>
        <p>
          Podremos modificar esta Política. Los cambios materiales serán comunicados por los
          canales disponibles. La fecha de vigencia se muestra al inicio.
        </p>
      </section>

      <section id="contacto-dp" className="mb-12">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">14. Canales de contacto del Responsable</h2>
        <address className="not-italic">
          { COMPANY_NAME } (NIT { COMPANY_NIT })<br />
          { ADDRESS }<br />
          Email: <a className={ "text-ancla underline" } id="canal-habeas-data" href={ `mailto:${ CONTACT_EMAIL }` }>{ CONTACT_EMAIL }</a>
        </address>
        <p className="mt-2 text-sm text-foregroundLigth/40">
          También puedes acudir a la Superintendencia de Industria y Comercio (SIC) cuando corresponda.
        </p>
      </section>
    </main>
  );
}

export const metadata = { title: "Políticas – {Redactores Publicitarios SAS}" };

export default TratamientoDeDatos;
