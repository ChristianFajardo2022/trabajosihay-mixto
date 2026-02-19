import Link from "next/link";
import { useState } from "react";

export function VacantesList({ vacantes }) {
  const [openIndex, setOpenIndex] = useState(null);

  if (!Array.isArray(vacantes) || vacantes.length === 0) {
    return <div>No se encontraron vacantes.</div>;
  }

  const ET = [
    ["FULL_TIME", "Tiempo completo"],
    ["PART_TIME", "Medio tiempo"],
    ["CONTRACT", "Contrato"],
    ["TEMPORARY", "Temporal"],
    ["INTERNSHIP", "Prácticas"],
    ["VOLUNTEER", "Voluntariado"],
  ];

  const WT = [
    ["ON_SITE", "Presencial"],
    ["HYBRID", "Híbrido"],
    ["REMOTE", "Remoto"],
  ];

  const SL = [
    ["INTERN", "Prácticas"],
    ["ENTRY", "Junior"],
    ["MID_SENIOR", "semi-Senior"],
    ["SENIOR", "Senior"],
    ["DIRECTOR", "Director"],
    ["EXECUTIVE", "Ejecutivo"],
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {vacantes.map((job, idx) => (
        <div
          key={job.id}
          className="mb-4 rounded-xl border border-foreground/10 bg-backgroundLigth p-4 transition-colors hover:border-foreground/30 sm:mb-5 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href={`/empleos/${job.slug}`}
              target="_blank"
              className="flex-1"
            >
              <div className="text-base font-semibold leading-snug sm:text-lg">
                {job.title}
              </div>
              <div className="mt-1 text-xs text-foreground/60 sm:text-sm">
                {job.companyName} — {job.location?.city},{" "}
                {job.location?.countryCode}
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-foreground/60 sm:text-sm ">
                {job.employmentType && (
                  <span className="rounded-full border border-foreground/10 bg-background px-2 py-0.5">
                    {ET.find(([key]) => key === job.employmentType)?.[1] ||
                      job.employmentType}
                  </span>
                )}
                {job.workplaceType && (
                  <span className="rounded-full border border-foreground/10 bg-background px-2 py-0.5">
                    {WT.find(([key]) => key === job.workplaceType)?.[1] ||
                      job.workplaceType}
                  </span>
                )}
                {job.seniorityLevel && (
                  <span className="rounded-full border border-foreground/10 bg-background px-2 py-0.5">
                    {SL.find(([key]) => key === job.seniorityLevel)?.[1] ||
                      job.seniorityLevel}
                  </span>
                )}
              </div>
            </Link>

            <div className="rounded-xl border border-foreground/10 bg-background px-4 py-3 text-center sm:min-w-[110px] sm:text-right">
              <div className="text-[11px] uppercase tracking-wide text-foreground/60">
                Inscritos
              </div>
              <div className="mt-1 text-2xl font-semibold leading-none sm:text-3xl">
                {job.applicationsCount ?? 0}
              </div>
            </div>

            {/* <button
              className="text-blue-600 underline text-sm"
              onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
            >
              {openIndex === idx ? "Ocultar detalles" : "Ver detalles"}
            </button> */}
          </div>
          {openIndex === idx && (
            <div className="mt-3 text-xs text-foreground/60 sm:text-sm">
              <div>
                <strong>Descripción:</strong> {job.description}
              </div>
              <div>
                <strong>Habilidades:</strong> {job.skills?.join(", ")}
              </div>
              <div>
                <strong>Beneficios:</strong> {job.benefits?.join(", ")}
              </div>
              <div>
                <strong>Salario:</strong> {job.salary?.min} - {job.salary?.max}{" "}
                {job.salary?.currency} / {job.salary?.period}
              </div>
              <div>
                <strong>Publicado:</strong>{" "}
                {job.postedAt?._seconds
                  ? new Date(job.postedAt._seconds * 1000).toLocaleDateString()
                  : ""}
              </div>
              <div>
                <strong>Vacantes ID:</strong> {job.id}
              </div>
              {/* Puedes agregar más campos si lo deseas */}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
