// components/single-job/JobApplicationBar.jsx
"use client"; // 👈 Esto es lo más importante. Convierte este componente en uno de cliente.

import dynamic from "next/dynamic";
import { ApplicationButton } from "@/components/single-job/ApplicationButton"; // Asegúrate de que esta ruta sea correcta

// Cargamos el componente 'Stars' dinámicamente aquí, dentro de un componente de cliente.
const Stars = dynamic(
  () => import("@/components/animations/iaStart").then((mod) => mod.Stars),
  {
    ssr: false,
    loading: () => <div className="w-6 h-6" />,
  }
);

// Función para formatear fechas, traída desde la página principal.
function fmtDate(msOrNull) {
  if (!msOrNull) return null;
  try {
    const d =
      typeof msOrNull === "number" ? new Date(msOrNull) : new Date(msOrNull);
    return d.toLocaleDateString();
  } catch {
    return null;
  }
}

// El JSX de la barra inferior ahora vive en este componente.
export const JobApplicationBar = ({ job }) => {
  const style = {
    normalCase: "normal-case first-letter:uppercase",
  };

  // helper (ponlo arriba del componente o en utils)
  const truncateWords = (str = "", n = 6) => {
    const words = str.trim().split(/\s+/);
    return words.length <= n ? str : words.slice(0, n).join(" ") + "…";
  };

  // dentro del componente
  const fullTitle = job?.title || "";
  const shortTitle = truncateWords(fullTitle, 6);

  return (
    <section
      className={`fixed bottom-0 w-full h-18 overflow-hidden left-[calc(50%-2px)] -translate-x-1/2 customGlass border-t border-foreground/10`}
    >
      <div className="h-full md:max-w-4xl w-full mx-auto px-4 md:px-0">
        <div className="size-full flex justify-between md:gap-42 items-center">
          <div className="flex justify-center items-start flex-col gap-2">
            <h6 className={`text-sm md:text-lg font-bold`}>
              <span className="text-start">{shortTitle}</span>
            </h6>
            <span className="text-xs opacity-60 w-full text-start">
              {`Oferta cierra el ${fmtDate(job.validThrough)}`}
            </span>
          </div>

          <div className="w-fit flex flex-col items-end">
            <ApplicationButton />
          </div>
        </div>
      </div>
    </section>
  );
};
