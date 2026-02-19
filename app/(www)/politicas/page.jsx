// PoliticasDeUso.jsx

import React from "react";

export function PoliticasDeUso() {
  const COMPANY_NAME = "Redactores Publicitarios SAS";
  const COMPANY_NIT = "900892065";
  const PRIMARY_COUNTRY = "Colombia";
  const REGION = "Latinoamérica";
  const UPDATED_AT = "23 de septiembre de 2025"; // Ajusta cuando actualices el documento
  const CONTACT_EMAIL = "soporte@trabajosihay.la"; // TODO: reemplazar
  const ADDRESS = "Bogotá D.C., Colombia"; // TODO: reemplazar

  return (
    <main className="mx-auto max-w-4xl py-6 leading-relaxed">
      <h1 id="politicas-uso" className="text-3xl font-bold mb-2 text-foregroundLigth">
        Políticas de Uso
      </h1>
      <p className="text-sm text-foregroundLigth/40 mb-6">
        Última actualización: { UPDATED_AT }
      </p>

      <p className="mb-4">
        Estas Políticas de Uso (los "<strong>Términos</strong>") regulan el acceso y
        utilización de la plataforma de { COMPANY_NAME } (NIT { COMPANY_NIT }), una aplicación
        de <strong>ofertas de trabajo</strong> y <strong>aplicantes</strong> que emplea
        <strong> inteligencia artificial</strong>, disponible en { REGION } y principalmente en { PRIMARY_COUNTRY }.
        Al usar la plataforma aceptas íntegramente estos Términos.
      </p>

      {/* Índice */ }
      <nav aria-label="Índice" className="mb-8">
        <ol className="list-decimal ml-6 space-y-1 text-ancla underline">
          <li> className="text-ancla underline"<a className={ "text-ancla underline" } href="#aceptacion">Aceptación y capacidad</a></li>
          <li><a href="#definiciones">Definiciones</a></li>
          <li><a href="#cuenta">Cuenta, seguridad y verificación</a></li>
          <li><a href="#ia">Uso de IA y resultados</a></li>
          <li><a href="#publicadores">Reglas para publicadores de ofertas</a></li>
          <li><a href="#aplicantes">Reglas para aplicantes</a></li>
          <li><a href="#prohibiciones">Conductas prohibidas</a></li>
          <li><a href="#propiedad">Propiedad intelectual y licencias</a></li>
          <li><a href="#terceros">Servicios de terceros</a></li>
          <li><a href="#responsabilidad">Limitación de responsabilidad</a></li>
          <li><a href="#indemnidad">Indemnidad</a></li>
          <li><a href="#suspension">Suspensión y terminación</a></li>
          <li><a href="#modificaciones">Modificaciones</a></li>
          <li><a href="#ley-aplicable">Ley aplicable y jurisdicción</a></li>
          <li><a href="#consumidor">Atención al consumidor</a></li>
          <li><a href="#contacto">Contacto</a></li>
        </ol>
      </nav>

      <section id="aceptacion" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">1. Aceptación y capacidad</h2>
        <p>
          Al crear una cuenta o usar la plataforma declaras ser mayor de edad y tener
          capacidad legal para contratar conforme a las leyes de { PRIMARY_COUNTRY }.
          Si utilizas la plataforma en nombre de una empresa, declaras estar autorizado
          para vincularla a estos Términos.
        </p>
      </section>

      <section id="definiciones" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">2. Definiciones</h2>
        <ul className="list-disc ml-6 space-y-1">
          <li><strong>Publicador</strong>: persona o entidad que publica una oferta de empleo.</li>
          <li><strong>Aplicante</strong>: persona que postula a una oferta.</li>
          <li><strong>Contenido</strong>: textos, imágenes, logos, descripciones de cargos y hojas de vida.</li>
          <li><strong>IA</strong>: funcionalidades automatizadas para clasificación, filtrado, redacción y/o coincidencia de perfiles.</li>
        </ul>
      </section>

      <section id="cuenta" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">3. Cuenta, seguridad y verificación</h2>
        <p>
          Eres responsable de la confidencialidad de tus credenciales y de toda actividad
          realizada con tu cuenta. Podemos realizar verificaciones básicas para mitigar
          fraude, suplantación y spam.
        </p>
      </section>

      <section id="ia" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">4. Uso de IA y resultados</h2>
        <ul className="list-disc ml-6 space-y-1">
          <li>La IA puede sugerir redacciones, priorizar candidatos y calcular emparejamientos.</li>
          <li>Las salidas de IA son probabilísticas y <strong>no constituyen asesoría</strong> laboral, legal ni de reclutamiento.</li>
          <li>Debes revisar críticamente los resultados antes de tomar decisiones.</li>
          <li>Prohibido introducir datos personales sensibles sin base legal o autorización válida.</li>
        </ul>
      </section>

      <section id="publicadores" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">5. Reglas para publicadores de ofertas</h2>
        <ul className="list-disc ml-6 space-y-1">
          <li>Publica ofertas reales, lícitas y con condiciones claras (cargo, funciones, ubicación, modalidad, rango salarial si aplica).</li>
          <li>No discrimines por categorías protegidas ni solicites información prohibida.</li>
          <li>No subas información de terceros sin autorización.</li>
        </ul>
      </section>

      <section id="aplicantes" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">6. Reglas para aplicantes</h2>
        <ul className="list-disc ml-6 space-y-1">
          <li>Provee información veraz, actualizada y verificable.</li>
          <li>Respeta los procesos y canales de contacto definidos por cada oferta.</li>
          <li>Evita enviar datos sensibles salvo que sean estrictamente necesarios y autorizados.</li>
        </ul>
      </section>

      <section id="prohibiciones" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">7. Conductas prohibidas</h2>
        <ul className="list-disc ml-6 space-y-1">
          <li>Suplantar identidades o empresas; realizar scraping, spamming o ingeniería inversa.</li>
          <li>Publicar contenidos ilícitos, engañosos, difamatorios o que infrinjan derechos de terceros.</li>
          <li>Usar la plataforma para actividades ajenas a la intermediación laboral lícita.</li>
        </ul>
      </section>

      <section id="propiedad" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">8. Propiedad intelectual y licencias</h2>
        <p>
          { COMPANY_NAME } y/o sus licenciantes conservan todos los derechos sobre el
          software, marcas y diseños. Nos concedes una licencia no exclusiva y gratuita
          para alojar y mostrar el Contenido que cargues, únicamente para operar la plataforma.
        </p>
      </section>

      <section id="terceros" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">9. Servicios de terceros</h2>
        <p>
          La plataforma puede integrarse con servicios de terceros (por ejemplo, analítica,
          almacenamiento o verificación). Cada servicio se rige por sus propios términos.
        </p>
      </section>

      <section id="responsabilidad" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">10. Limitación de responsabilidad</h2>
        <p>
          En la medida permitida por la ley, { COMPANY_NAME } no será responsable por daños
          indirectos, incidentales o consecuenciales derivados del uso de la plataforma.
        </p>
      </section>

      <section id="indemnidad" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">11. Indemnidad</h2>
        <p>
          Te obligas a mantener indemne a { COMPANY_NAME } frente a reclamaciones de terceros
          derivadas del uso que hagas de la plataforma o de tu Contenido.
        </p>
      </section>

      <section id="suspension" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">12. Suspensión y terminación</h2>
        <p>
          Podemos suspender o cerrar cuentas que incumplan estos Términos, la ley o que
          comprometan la seguridad del servicio.
        </p>
      </section>

      <section id="modificaciones" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">13. Modificaciones</h2>
        <p>
          Podremos actualizar estos Términos. Te notificaremos cambios materiales por los
          canales disponibles y la fecha de vigencia constará al inicio del documento.
        </p>
      </section>

      <section id="ley-aplicable" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">14. Ley aplicable y jurisdicción</h2>
        <p>
          Este documento se rige por las leyes de { PRIMARY_COUNTRY }. Cualquier controversia
          se someterá a los jueces de { ADDRESS }, salvo norma imperativa en contrario.
        </p>
      </section>

      <section id="consumidor" className="mb-6">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">15. Atención al consumidor</h2>
        <p>
          Si eres consumidor en { PRIMARY_COUNTRY }, puedes elevar peticiones, quejas o
          reclamos ante { COMPANY_NAME }. También puedes acudir a la Superintendencia de
          Industria y Comercio cuando aplique.
        </p>
      </section>

      <section id="contacto" className="mb-12">
        <h2 className="text-foregroundLigth text-xl font-semibold mb-2">16. Contacto</h2>
        <address className="not-italic">
          { COMPANY_NAME } (NIT { COMPANY_NIT })<br />
          { ADDRESS }<br />
          Email: <a className="text-ancla underline" href={ `mailto:${ CONTACT_EMAIL }` }>{ CONTACT_EMAIL }</a>
        </address>
      </section>
    </main>
  );
}

export default PoliticasDeUso;

