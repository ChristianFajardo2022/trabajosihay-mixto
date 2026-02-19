import React, { useState, useMemo } from "react";
import PropTypes from "prop-types";
import { SectionCard } from "../ui/SectionCard";
import { Inter } from "next/font/google";
import { InterviewButton } from "../ui/InterviewButton";
import { DropdownSelect } from "../ui/DropdownSelect";
import Link from "next/link";
import { EyeIcon } from "lucide-react";

const STATUS_OPTIONS = [
  { value: "APPLIED", label: "Aplicado" },
  { value: "IN_REVIEW", label: "En revisión" },
  { value: "SHORTLISTED", label: "Preseleccionado" },
  { value: "REJECTED", label: "Rechazado" },
  { value: "HIRED", label: "Contratado" },
];

export default function CandidateList({
  items = [],
  checkedIds,
  onToggleCheck,
  onOpenCompare,
  onRowClick,
  onChangeStatus,
  jobId, // ✅ Recibir jobId
  initialCollapsedCount = 4, // cuantos mostrar colapsado
  expandedMaxClass = "max-h-[30rem]", // alto aprox. para ~10 filas
}) {
  const [expanded, setExpanded] = useState(false);

  const visibleItems = useMemo(
    () => (expanded ? items : items.slice(0, initialCollapsedCount)),
    [expanded, items, initialCollapsedCount]
  );

  // “Seleccionar todos” sobre lo visible
  const allCheckedVisible =
    visibleItems.length > 0 &&
    visibleItems.every((it) => checkedIds && checkedIds.has(it.id));

  const toggleAllVisible = () => {
    if (!checkedIds) return;
    const setAll = !allCheckedVisible;
    visibleItems.forEach((it) => onToggleCheck(it.id, setAll));
  };

  return (
    <div className="mt-4">
      {/* Header */}
      <div className="bg-foregroundLigth/5 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* <input
            type="checkbox"
            checked={allCheckedVisible}
            onChange={toggleAllVisible}
          /> */}
          <span className="text-sm">
            {checkedIds ? checkedIds.size : 0} de {items.length}{" "}
            {checkedIds && checkedIds.size > 0 ? "Candidatos" : ""}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {items.length > initialCollapsedCount && (
            <button
              type="button"
              className="text-xs px-3 py-1 rounded border border-foreground hover:bg-foregroundLigth/10"
              onClick={() => setExpanded((e) => !e)}
            >
              {expanded
                ? "Ver menos"
                : `Ver más (${items.length - initialCollapsedCount})`}
            </button>
          )}

          <button
            className="text-xs px-3 py-1 rounded border border-foreground hover:bg-foregroundLigth/10"
            onClick={onOpenCompare}
            disabled={!checkedIds || checkedIds.size < 2}
          >
            Comparar ({checkedIds ? checkedIds.size : 0})
          </button>
        </div>
      </div>

      {/* Lista */}
      <div className={`divide-y divide-foregroundLigth/10`}>
        {visibleItems.map((c) => (
          <div
            key={c.id}
            className="px-4 py-3 flex flex-col md:flex-row items-center gap-4 hover:bg-foregroundLigth/5"
          >
            <div className="max-lg:w-full flex flex-1 items-center justify-between gap-3 min-w-0">
              <input
                type="checkbox"
                checked={checkedIds ? checkedIds.has(c.id) : false}
                onChange={(e) => onToggleCheck(c.id, e.target.checked)}
              />
              <div
                className="flex-1 flex flex-col min-w-0 cursor-pointer"
                onClick={() => onRowClick && onRowClick(c)}
              >
                <h3 className="font-medium truncate">{c.name}</h3>

                <div className="text-xs opacity-70 truncate">{c.headline}</div>

                <div className="text-xs opacity-70 truncate">
                  {c.expYears != null ? `${c.expYears} años exp.` : ""}
                </div>
              </div>
            </div>

            <div className="max-lg:w-full shrink-0 flex items-center max-lg:flex-row-reverse max-lg:justify-between gap-2">
              {c.aiScore != null && (
                <span
                  className={`text-xs ${
                    c.aiScore >= 80
                      ? "text-confirm"
                      : c.aiScore >= 50
                      ? "text-advertencia"
                      : "text-cancelado"
                  }
                  `}
                >
                  {c.aiScore}
                </span>
              )}
              {c.linkedInProfile && (
                <Link
                  href={c.linkedInProfile ? c.linkedInProfile : "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-3.5 group/in hvTr"
                  onClick={(e) => e.stopPropagation()}
                >
                  <img
                    className="opacity-70 group-hover/in:opacity-100 transition-all duration-200"
                    src="/iconos/linkedin.svg"
                    alt=""
                  />
                </Link>
              )}
              <button
                className="text-xs group/watch hvTr p-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onRowClick && onRowClick(c, "profile");
                }}
                title="Ver perfil"
              >
                <EyeIcon
                  size={16}
                  className="text-ancla/70 group-hover/watch:text-ancla transition-all duration-200"
                />
              </button>

              <InterviewButton
                handleClick={(e) => {
                  e.stopPropagation();
                  onRowClick && onRowClick(c, "interview");
                }}
              />

              <div className="md:min-w-[140px] min-w-[100px]">
                <DropdownSelect
                  options={STATUS_OPTIONS}
                  value={c.status || "APPLIED"}
                  onChange={(selectedValue) =>
                    onChangeStatus && onChangeStatus(c.id, selectedValue)
                  }
                  className="text-xs"
                />
              </div>
            </div>
          </div>
        ))}

        {visibleItems.length === 0 && (
          <div className="px-4 py-6 text-sm opacity-70">
            No hay candidatos para mostrar.
          </div>
        )}
      </div>
    </div>
  );
}

CandidateList.propTypes = {
  items: PropTypes.array,
  checkedIds: PropTypes.object, // Set
  onToggleCheck: PropTypes.func,
  onOpenCompare: PropTypes.func,
  onRowClick: PropTypes.func,
  onChangeStatus: PropTypes.func,
  initialCollapsedCount: PropTypes.number,
  expandedMaxClass: PropTypes.string,
};
