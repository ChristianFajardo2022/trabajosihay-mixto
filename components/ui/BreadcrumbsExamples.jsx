// Ejemplos de uso del componente Breadcrumbs

import { AutoBreadcrumbs, JobBreadcrumbs, Breadcrumbs, useAutoBreadcrumbs } from "@/components/ui/Breadcrumbs";

// EJEMPLO 1: Uso automático simple
// URL: /dashboard/empresa/empleos
function EjemploBasico() {
  return (
    <div>
      {/* Genera automáticamente: Dashboard > Empresa > Empleos */}
      <AutoBreadcrumbs />
    </div>
  );
}

// EJEMPLO 2: Con etiquetas personalizadas
// URL: /dashboard/empresa/empleos/abc123
function EjemploConEtiquetasPersonalizadas() {
  const customLabels = {
    'abc123': 'Mi Oferta Especial', // Reemplaza el ID con un nombre legible
    'empresa': 'Mi Empresa'
  };

  return (
    <div>
      {/* Genera: Dashboard > Mi Empresa > Empleos > Mi Oferta Especial */}
      <AutoBreadcrumbs 
        customLabels={customLabels}
      />
    </div>
  );
}

// EJEMPLO 3: Sobrescribir el último elemento
// URL: /dashboard/empresa/empleos/abc123
function EjemploSobrescribirUltimo({ jobTitle }) {
  return (
    <div>
      {/* Genera: Dashboard > Empresa > Empleos > [Título del trabajo] */}
      <AutoBreadcrumbs 
        overrideLastItem={jobTitle}
      />
    </div>
  );
}

// EJEMPLO 4: Para páginas de trabajo (wrapper específico)
function EjemploJobBreadcrumbs({ jobTitle }) {
  return (
    <div>
      {/* Equivalente al ejemplo anterior, pero más específico */}
      <JobBreadcrumbs jobTitle={jobTitle} />
    </div>
  );
}

// EJEMPLO 5: Hook personalizado para lógica compleja
function EjemploConHook({ jobData }) {
  const autoBreadcrumbs = useAutoBreadcrumbs({
    [jobData?.id]: jobData?.title
  });

  // Lógica personalizada
  const customizedBreadcrumbs = autoBreadcrumbs.map((item, index) => {
    if (index === autoBreadcrumbs.length - 1) {
      return {
        ...item,
        label: `${item.label} (${jobData?.applicationsCount || 0} candidatos)`,
        href: null
      };
    }
    return item;
  });

  return (
    <div>
      <Breadcrumbs items={customizedBreadcrumbs} />
    </div>
  );
}

// EJEMPLO 6: Breadcrumbs completamente manuales
function EjemploManual() {
  const breadcrumbItems = [
    { label: "Inicio", href: "/", icon: Home },
    { label: "Productos", href: "/productos" },
    { label: "Categoría", href: "/productos/categoria" },
    { label: "Producto Actual" } // Sin href = elemento actual
  ];

  return (
    <div>
      <Breadcrumbs 
        items={breadcrumbItems}
        showBackButton={true}
      />
    </div>
  );
}

export {
  EjemploBasico,
  EjemploConEtiquetasPersonalizadas,
  EjemploSobrescribirUltimo,
  EjemploJobBreadcrumbs,
  EjemploConHook,
  EjemploManual
};