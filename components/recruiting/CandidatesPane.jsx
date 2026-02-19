import React from "react";
import FiltersBar from "@/components/recruiting/FiltersBar";
import CandidateList from "@/components/recruiting/CandidateList";
import CandidateCard from "@/components/recruiting/CandidateCard";
import { SectionCard } from "../ui/SectionCard";

export default function CandidatesPane({
  filters,
  setFilters,
  skillsUniverse,
  cities,
  filtered,
  apps,
  topByAI,
  checked,
  jobId, // ✅ Recibir jobId
  toggleCheck,
  onOpenCompare,
  onRowClick,
  onChangeStatus,
}) {
  return (
    <div className="flex flex-col ">
      {/* Destacados por IA */}
      {topByAI.length > 0 && (
        <div className="my-4">
          <div className="text-lg md:text-2xl font-semibold mb-4">
            Destacados por IA
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {topByAI.map((c) => (
              <CandidateCard
                key={c.id}
                candidate={c} // ✅ Candidato sin modificar
                jobId={jobId} // ✅ Pasar jobId como prop separada
                onClick={(candidate, tab = "profile") => {
                  const original = apps.find((a) => a.id === c.id);
                  if (original) onRowClick(original, tab);
                }}
                onChangeStatus={onChangeStatus}
              />
            ))}
          </div>
        </div>
      )}

      {/* Filtros + Lista */}
      <SectionCard className="mt-4 space-y-3" title={"Lista de candidatos"}>
        <FiltersBar
          value={filters}
          onChange={setFilters}
          skillsUniverse={skillsUniverse}
          cities={cities}
        />
        {filtered.length === 0 ? (
          <div className="p-4 text-sm opacity-70 border border-foreground rounded-lg">
            No hay resultados con los filtros actuales.
          </div>
        ) : (
          <>
            <CandidateList
              items={filtered}
              checkedIds={checked}
              onToggleCheck={toggleCheck}
              onOpenCompare={onOpenCompare}
              onRowClick={(c, tab) => onRowClick(c, tab)} // ✅ Pasar el tab correctamente
              onChangeStatus={onChangeStatus}
              jobId={jobId} // ✅ Pasar jobId a CandidateList
            />
          </>
        )}
      </SectionCard>
    </div>
  );
}
