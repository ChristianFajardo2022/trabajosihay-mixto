// components/ui/Breadcrumbs.jsx
"use client";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Home,
  Briefcase,
  Users,
  Settings,
  BarChart3,
  User,
  Building,
} from "lucide-react";
import PropTypes from "prop-types";

// Mapeo de rutas a etiquetas y íconos
const routeMap = {
  dashboard: { label: "Dashboard", icon: Home },
  empresa: { label: "Empresa", icon: Building },
  empleos: { label: "Empleos", icon: Briefcase },
  candidatos: { label: "Candidatos", icon: Users },
  configuracion: { label: "Configuración", icon: Settings },
  reportes: { label: "Reportes", icon: BarChart3 },
  perfil: { label: "Perfil", icon: User },
  "super-admin": { label: "Super Admin", icon: Settings },
  // Puedes agregar más rutas aquí
};

// Hook para generar breadcrumbs automáticamente desde la URL
export function useAutoBreadcrumbs(customLabels = {}) {
  const pathname = usePathname();

  return React.useMemo(() => {
    if (!pathname) return [];

    let segments = pathname.split("/").filter(Boolean);
    
    // Omitir "empresa" si viene después de "dashboard" 
    // Esto unifica /dashboard/empresa/empleos -> /dashboard/empleos
    if (segments.length >= 2 && segments[0] === "dashboard" && segments[1] === "empresa") {
      segments = [segments[0], ...segments.slice(2)]; // Saltar "empresa"
    }

    const breadcrumbs = [];

    segments.forEach((segment, index) => {
      // Construir la ruta acumulativa - pero mantenemos las rutas originales para navegación
      let href;
      if (index === 0) {
        href = "/" + segment;
      } else if (index === 1 && segments[0] === "dashboard") {
        // Si es el segundo elemento después de dashboard, incluir "empresa" en la URL real
        const originalSegments = pathname.split("/").filter(Boolean);
        if (originalSegments[1] === "empresa") {
          href = "/" + originalSegments.slice(0, index + 2).join("/");
        } else {
          href = "/" + segments.slice(0, index + 1).join("/");
        }
      } else {
        // Para elementos posteriores, reconstruir la ruta original
        const originalSegments = pathname.split("/").filter(Boolean);
        const segmentIndexInOriginal = originalSegments.findIndex((seg, idx) => {
          if (segments[0] === "dashboard" && originalSegments[1] === "empresa") {
            // Ajustar índice considerando que omitimos "empresa"
            return idx === (index === 0 ? 0 : index + 1);
          }
          return idx === index;
        });
        
        if (segmentIndexInOriginal !== -1) {
          href = "/" + originalSegments.slice(0, segmentIndexInOriginal + 1).join("/");
        } else {
          href = "/" + segments.slice(0, index + 1).join("/");
        }
      }

      // Obtener etiqueta personalizada o del mapa de rutas
      const customLabel = customLabels[segment];
      const routeInfo = routeMap[segment];

      let label = customLabel || routeInfo?.label || segment;
      let icon = routeInfo?.icon;

      // Capitalizar si no hay mapeo específico
      if (!customLabel && !routeInfo) {
        label = segment.charAt(0).toUpperCase() + segment.slice(1);
      }

      // Solo el primer elemento puede tener ícono
      const itemIcon = index === 0 ? icon : undefined;

      breadcrumbs.push({
        label,
        href,
        icon: itemIcon,
      });
    });

    return breadcrumbs;
  }, [pathname, customLabels]);
}

export function Breadcrumbs({
  items = [],
  showBackButton = true,
  className = "",
}) {
  if (!items.length) return null;

  // El último item es el actual (no clickeable)
  const currentItem = items[items.length - 1];
  const previousItems = items.slice(0, -1);
  const backUrl =
    previousItems.length > 0
      ? previousItems[previousItems.length - 1].href
      : null;

  return (
    <nav
      className={`flex items-center gap-2 mb-6 ${className}`}
      aria-label="Breadcrumb"
    >
      {/* Botón de retroceso */}
      {showBackButton && backUrl && (
        <Link
          href={backUrl}
          className="flex items-center opacity-60 hover:opacity-100 transition"
        >
          <ChevronLeft className="h-4 w-4 text-foregroundLight" />
        </Link>
      )}

      {/* Breadcrumb trail */}
      <div className="flex items-center gap-1 min-w-0 flex-1">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const isFirst = index === 0;

          return (
            <React.Fragment key={item.href || index}>
              {/* Separador */}
              {index > 0 && <span className="mx-1">/</span>}

              {/* Item del breadcrumb */}
              <div className="flex items-center gap-1 min-w-0">
                {isFirst && item.icon && (
                  <item.icon className="h-4 w-4 text-foregroundLigth/40 flex-shrink-0" />
                )}

                {isLast ? (
                  // Elemento actual (no clickeable)
                  <span
                    className="text-sm font-medium text-foregroundLigth truncate max-w-xs"
                    title={item.label}
                  >
                    {item.label}
                  </span>
                ) : (
                  // Elementos anteriores (clickeables)
                  <Link
                    href={item.href}
                    className="text-sm text-foregroundLigth/40 hover:text-foregroundLight transition-colors duration-200 truncate max-w-[150px] sm:max-w-[200px]"
                    title={item.label}
                  >
                    {item.label}
                  </Link>
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );
}

// Componente que genera breadcrumbs automáticamente desde la URL
export function AutoBreadcrumbs({
  customLabels = {},
  showBackButton = true,
  className = "",
  overrideLastItem = null, // Para sobrescribir el último elemento
}) {
  const autoBreadcrumbs = useAutoBreadcrumbs(customLabels);

  // Si hay override para el último item, lo aplicamos
  const finalBreadcrumbs = overrideLastItem
    ? [
        ...autoBreadcrumbs.slice(0, -1),
        {
          ...autoBreadcrumbs[autoBreadcrumbs.length - 1],
          label: overrideLastItem,
          href: null, // El último item nunca debe ser clickeable
        },
      ]
    : autoBreadcrumbs.map((item, index) => ({
        ...item,
        href: index === autoBreadcrumbs.length - 1 ? null : item.href, // El último no es clickeable
      }));

  return (
    <Breadcrumbs
      items={finalBreadcrumbs}
      showBackButton={showBackButton}
      className={className}
    />
  );
}

// Componente específico para job breadcrumbs (mantener compatibilidad)
export function JobBreadcrumbs({ jobTitle, className = "" }) {
  return (
    <AutoBreadcrumbs
      overrideLastItem={jobTitle || "Oferta"}
      showBackButton={true}
      className={className}
    />
  );
}

Breadcrumbs.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      href: PropTypes.string,
      icon: PropTypes.elementType,
    })
  ).isRequired,
  showBackButton: PropTypes.bool,
  className: PropTypes.string,
};

AutoBreadcrumbs.propTypes = {
  customLabels: PropTypes.object,
  showBackButton: PropTypes.bool,
  className: PropTypes.string,
  overrideLastItem: PropTypes.string,
};

JobBreadcrumbs.propTypes = {
  jobTitle: PropTypes.string,
  className: PropTypes.string,
};

export default AutoBreadcrumbs;
