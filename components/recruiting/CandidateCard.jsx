// components/recruiting/CandidateCard.jsx
"use client";
import Link from "next/link";
import React from "react";
import PropTypes from "prop-types";
import { updateApplicationStatus } from "@/lib/firestore/jobs";
import { Avatar } from "@/components/ui/Avatar";
import { SectionCard } from "@/components/ui/SectionCard";
import { EyeIcon, MessagesSquare } from "lucide-react";
import { InterviewButton } from "../ui/InterviewButton";
import { DropdownSelect } from "@/components/ui/DropdownSelect";

export default function CandidateCard({
  candidate,
  onClick,
  onChangeStatus,
  jobId,
}) {
  if (!candidate) return null;

  const {
    id,
    name,
    headline,
    city,
    expYears,
    aiScore,
    skills = [],
    status = "APPLIED",
    avatar, // URL foto
    linkedInProfile,
  } = candidate;

  // Opciones para el select de estado
  const statusOptions = [
    { value: "APPLIED", label: "Aplicado" },
    { value: "IN_REVIEW", label: "En revisión" },
    { value: "SHORTLISTED", label: "Preseleccionado" },
    { value: "REJECTED", label: "Rechazado" },
    { value: "HIRED", label: "Contratado" },
  ];

  const handleStatusChange = async (newStatus) => {
    try {
      await updateApplicationStatus(jobId, id, newStatus);
      onChangeStatus && onChangeStatus(id, newStatus);
    } catch (error) {
      console.error("Error al cambiar el estado de la aplicación:", error);
    }
  };

  return (
    <SectionCard>
      <div className="flex items-start gap-3">
        {/* Avatar con fallback a iniciales */}
        <div className="h-12 w-12 rounded-full overflow-hidden border border-foregroundLigth/10 shrink-0">
          <Avatar
            profile={avatar || null}
            user={{ displayName: name || "—" }}
            className="h-12 w-12"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex md:flex-row flex-col items-start md:items-center md:gap-4 mb-2">
            <h3 className="font-semibold text-xl truncate">{name || "—"}</h3>
            <div className="flex-1 flex items-center justify-start gap-3">
              {aiScore != null && (
                <span
                  className={`text-xs ${
                    aiScore >= 80
                      ? "text-confirm"
                      : aiScore >= 50
                      ? "text-advertencia"
                      : "text-cancelado"
                  }`}
                >
                  {aiScore}
                </span>
              )}
              <button
                className=" text-xs group/watch hvTr"
                onClick={() => onClick && onClick(candidate)}
              >
                <EyeIcon
                  size={18}
                  className="text-ancla/70 mr-1 group-hover/watch:text-ancla transition-all duration-200"
                />
              </button>
              {linkedInProfile && (
                <Link
                  href={linkedInProfile ? linkedInProfile : "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-3.5 group/in hvTr"
                >
                  <img
                    className="opacity-70 group-hover/in:opacity-100 transition-all duration-200"
                    src="/iconos/linkedin.svg"
                    alt=""
                  />
                </Link>
              )}
            </div>
          </div>

          <div className="text-xs opacity-70 truncate">{headline || "—"}</div>
          <div className="text-xs opacity-70 truncate">
            {city ? `${city}` : ""}
          </div>
          <div className="text-xs opacity-70">
            {expYears
              ? `${expYears} años de experiencia`
              : "Sin experiencia registrada"}
          </div>
          {/* {skills.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {skills.slice(0, 6).map((s) => (
                <span
                  key={s}
                  className="text-[10px] px-2 py-0.5 rounded border border-foregroundLigth/15"
                >
                  {s}
                </span>
              ))}
              {skills.length > 6 && (
                <span className="text-[10px] opacity-70">
                  +{skills.length - 6}
                </span>
              )}
            </div>
          )} */}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <InterviewButton
            handleClick={() => onClick && onClick(candidate, "interview")}
          />
          <div className="min-w-[140px]">
            <DropdownSelect
              options={statusOptions}
              value={status}
              onChange={handleStatusChange}
              className="text-xs"
            />
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

CandidateCard.propTypes = {
  candidate: PropTypes.object,
  onClick: PropTypes.func,
  onChangeStatus: PropTypes.func,
  onMessage: PropTypes.func,
  jobId: PropTypes.string.isRequired, // ✅ Agregar jobId como prop requerida
};
