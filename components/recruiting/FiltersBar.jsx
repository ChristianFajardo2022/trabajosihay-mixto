// components/recruiting/FiltersBar.jsx
"use client";
import React from "react";
import PropTypes from "prop-types";
import { SectionCard } from "@/components/ui/SectionCard";
import { DropdownSelect } from "@/components/ui/DropdownSelect";
import { Buscador } from "../ui/Buscador";

export default function FiltersBar({
  value,
  onChange,
  skillsUniverse = [],
  cities = [],
}) {
  const set = (patch) => onChange({ ...value, ...patch });

  const toggleSkill = (skill) => {
    const curr = new Set(value.hasSkills || []);
    if (curr.has(skill)) curr.delete(skill);
    else curr.add(skill);
    set({ hasSkills: Array.from(curr) });
  };

  // Opciones para los selects
  const cityOptions = [
    { value: "", label: "Todas" },
    ...cities.map((city) => ({ value: city, label: city })),
  ];

  const statusOptions = [
    { value: "", label: "Todos" },
    { value: "APPLIED", label: "Aplicado" },
    { value: "IN_REVIEW", label: "En revisión" },
    { value: "SHORTLISTED", label: "Preseleccionado" },
    { value: "REJECTED", label: "Rechazado" },
    { value: "HIRED", label: "Contratado" },
  ];

  const sortOptions = [
    { value: "none", label: "Sin ordenar" },
    { value: "aiScore", label: "AI Score" },
    { value: "experience", label: "Experiencia" },
    { value: "recent", label: "Más recientes" },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        <div className="md:col-span-2">
          <label className="text-xs opacity-70">Buscar</label>
          <Buscador
            handleSearch={(value) => set({ query: value })}
            searchTerm={value.query}
          />
        </div>

        {/* <div>
          <label className="text-xs opacity-70 mb-1 block">Ciudad</label>
          <DropdownSelect
            options={cityOptions}
            value={value.city || ""}
            onChange={(selectedValue) => set({ city: selectedValue || null })}
            placeholder="Todas las ciudades"
            className="text-xs"
          />
        </div> */}

        <div>
          <label className="text-xs opacity-70">
            Experiencia mínima (años)
          </label>
          <input
            type="number"
            min={0}
            className="input-search text-xs"
            placeholder="1"
            value={value.minExp ?? ""}
            onChange={(e) =>
              set({
                minExp: e.target.value === "" ? null : Number(e.target.value),
              })
            }
          />
        </div>

        <div>
          <label className="text-xs opacity-70 mb-1 block">Estado</label>
          <DropdownSelect
            options={statusOptions}
            value={value.status || ""}
            onChange={(selectedValue) => set({ status: selectedValue || null })}
            placeholder="Todos los estados"
            className="text-xs"
          />
        </div>

        <div>
          <label className="text-xs opacity-70 mb-1 block">Ordenar por</label>
          <DropdownSelect
            options={sortOptions}
            value={value.sortBy || "aiScore"}
            onChange={(selectedValue) => set({ sortBy: selectedValue })}
            placeholder="Seleccionar orden"
            className="text-xs"
          />
        </div>
      </div>
    </div>
  );
}

FiltersBar.propTypes = {
  value: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  skillsUniverse: PropTypes.array,
  cities: PropTypes.array,
};
