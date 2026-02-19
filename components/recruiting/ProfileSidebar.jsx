// components/recruiting/ProfileSidebar.jsx
"use client";
import React, { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { AnimatePresence, motion } from "framer-motion";
import Scorecard from "@/components/recruiting/Scorecard";
import { normalizeCandidateProfile } from "@/components/recruiting/utils"; // o "@/lib/recruiting/utils.js"
import { SectionCard } from "../ui/SectionCard";
import { Avatar } from "@/components/ui/Avatar";
import { X } from "lucide-react";
import { CardComun } from "../ui/CardComun";

function Header({ normalizedCV, selected }) {
  const displayName =
    normalizedCV.name ||
    selected?.candidateName ||
    selected?.candidateId ||
    "—";

  return (
    <div className="flex items-start gap-3">
      {/* Avatar con el mismo patrón que CandidateCard */}
      <div className="h-12 w-12 rounded-full overflow-hidden border border-white/10 shrink-0">
        <Avatar
          profile={normalizedCV.photo || null}
          user={{ displayName }}
          className="h-12 w-12"
        />
      </div>

      <div className="min-w-0">
        <div className="font-semibold leading-tight">{displayName}</div>
        <div className="text-xs opacity-70">
          {normalizedCV.headline || selected?.candidateHeadline || "—"}
        </div>
        <div className="text-xs opacity-70">
          {normalizedCV.experienceYears
            ? `${normalizedCV.experienceYears} años de experiencia`
            : "Sin experiencia registrada"}
        </div>
        <div className="text-xs opacity-60">
          {[
            normalizedCV.location.city,
            normalizedCV.location.region,
            normalizedCV.location.country,
          ]
            .filter(Boolean)
            .join(", ")}
        </div>
      </div>
    </div>
  );
}

export default function ProfileSidebar({
  open,
  onClose,
  selected, // aplicación original seleccionada
  profile, // perfil extra (si no viene en snapshot)
  profileLoading, // bool
  scoreRows, // array para Scorecard
  onChangeScoreRows, // setter para Scorecard
  qById = {}, // mapa id->pregunta
  onRequestDecision, // (suggestion) => void
  interview = null, // datos de interview desde el job
  initialTab = "profile", // tab inicial: "profile" o "interview"
}) {
  const [activeTab, setActiveTab] = useState("profile");

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const normalizedCV = useMemo(() => {
    return normalizeCandidateProfile(
      selected?.candidateSnapshot || profile,
      selected?.candidateName,
      selected?.candidateId
    );
  }, [
    selected?.candidateSnapshot,
    profile,
    selected?.candidateName,
    selected?.candidateId,
  ]);

  // Componente Interview
  const InterviewContent = () => {
    if (!interview || !Array.isArray(interview) || !selected?.candidateId) {
      return (
        <div className="opacity-70 text-sm p-4">
          No hay datos de entrevista disponibles para este candidato.
        </div>
      );
    }

    // Buscar la aplicación del candidato en el array de apps
    const candidateApplication = interview.find(
      (app) => app.candidateId === selected.candidateId
    );

    if (!candidateApplication || !candidateApplication.interview) {
      return (
        <div className="opacity-70 text-sm p-4">
          Este candidato no ha completado la entrevista.
        </div>
      );
    }

    const interviewData = candidateApplication.interview;

    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold">Datos de la Entrevista</h3>
          <span className="text-xs bg-blue-500/20 px-2 py-1 rounded">
            Completada:{" "}
            {candidateApplication.createdAt
              ? new Date(
                  candidateApplication.createdAt?.seconds * 1000 ||
                    candidateApplication.createdAt
                ).toLocaleDateString()
              : "Fecha no disponible"}
          </span>
        </div>

        {/* Mostrar todas las preguntas y respuestas del array */}
        {Array.isArray(interviewData) && interviewData.length > 0 && (
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Preguntas y Respuestas</h4>
            {interviewData.map((item, index) => (
              <div key={index} className="bg-white/5 rounded-lg p-4">
                <div className="mb-3">
                  <span className="text-xs opacity-70">
                    Pregunta {index + 1}:
                  </span>
                  <p className="text-sm mt-1">{item.question || "—"}</p>
                </div>
                <div className="mb-3">
                  <span className="text-xs opacity-70">Respuesta:</span>
                  <p className="text-sm mt-1 whitespace-pre-wrap bg-white/5 p-2 rounded">
                    {item.answer || "Sin respuesta"}
                  </p>
                </div>
                {/* Mostrar evaluación si existe */}
                {item.evaluation && (
                  <div className="mt-3 bg-emerald-500/10 p-3 rounded border border-emerald-500/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-emerald-400">
                        Evaluación
                      </span>
                      {item.evaluation.score && (
                        <span className="text-xs bg-emerald-500/20 px-2 py-1 rounded font-medium">
                          Score: {item.evaluation.score}
                        </span>
                      )}
                    </div>
                    {item.evaluation.feedback && (
                      <p className="text-xs opacity-90 whitespace-pre-wrap">
                        {item.evaluation.feedback}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Handler "Tomar decisión"
  const handleDecision = () => {
    const ai = selected?.aiScore ?? null;
    if (ai != null) {
      onRequestDecision?.({
        status: ai >= 75 ? "SHORTLISTED" : ai >= 55 ? "IN_REVIEW" : "REJECTED",
        reason: `Sugerido por AI score (${ai}).`,
      });
      return;
    }

    // Fallback a scorecard
    const weighted =
      Math.round(
        scoreRows.reduce(
          (acc, r) =>
            acc + (Number(r.weight) ?? 0) * ((Number(r.score) ?? 0) / 100),
          0
        ) * 100
      ) || 0;
    onRequestDecision?.({
      status:
        weighted >= 75
          ? "SHORTLISTED"
          : weighted >= 55
          ? "IN_REVIEW"
          : "REJECTED",
      reason: `Sugerido por scorecard (${weighted}).`,
    });
  };

  return (
    <AnimatePresence mode="wait">
      {open && (
        <motion.div
          key="profile-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 w-full h-full flex items-center justify-center"
        >
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-background backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Contenedor animado del modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ type: "tween", duration: 0.16 }}
            className="relative w-full max-w-3xl mx-auto p-6"
          >
            <CardComun>
              {/* Header modal */}
              <div className="flex w-full items-center justify-between px-4 py-3 border-b border-foregroundLigth/10">
                <h3 className="text-base font-semibold">
                  {activeTab === "profile"
                    ? "Perfil del postulante"
                    : "Entrevista"}
                </h3>
                <button onClick={onClose} title="Cerrar">
                  <X />
                </button>
              </div>

              {/* Tabs */}
              <div className="w-full flex justify-center gap-18 border-b border-foregroundLigth/10">
                <button
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === "profile"
                      ? "text-confirm border-b-2 border-confirm"
                      : "text-foregroundLigth/40 hover:text-foregroundLigth/30"
                  }`}
                  onClick={() => setActiveTab("profile")}
                >
                  Perfil
                </button>
                <button
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === "interview"
                      ? "text-confirm border-b-2 border-confirm"
                      : "text-foregroundLigth/40 hover:text-foregroundLigth/30"
                  }`}
                  onClick={() => setActiveTab("interview")}
                >
                  Entrevista
                </button>
              </div>

              {/* Body */}
              <div className="max-h-[75vh] overflow-y-auto">
                {!selected ? (
                  <div className="opacity-70 text-sm p-4">
                    Selecciona un postulante para ver su información.
                  </div>
                ) : profileLoading ? (
                  <div className="opacity-70 text-sm p-4">Cargando perfil…</div>
                ) : activeTab === "interview" ? (
                  <InterviewContent />
                ) : (
                  <div className="p-4">
                    <Header normalizedCV={normalizedCV} selected={selected} />

                    {/* Botón de decisión rápida */}
                    <div className="mt-3">
                      <button
                        className="text-xs px-3 py-1.5 rounded border border-confirm/50 hover:bg-confirm/10"
                        onClick={handleDecision}
                      >
                        Tomar decisión
                      </button>
                    </div>

                    {/* Sobre mí */}
                    {normalizedCV.about && (
                      <section className="mt-4">
                        <h3 className="text-sm font-semibold mb-1">
                          Acerca de
                        </h3>
                        <p className="text-sm opacity-90 whitespace-pre-wrap">
                          {normalizedCV.about}
                        </p>
                      </section>
                    )}

                    {/* Habilidades */}
                    {!!normalizedCV.skills.length && (
                      <section className="mt-4">
                        <h3 className="text-sm font-semibold mb-1">
                          Habilidades
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {normalizedCV.skills.map((s) => (
                            <span
                              key={s}
                              className="rounded-md border border-foregroundLigth/15 px-2 py-1 text-xs"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Experiencia */}
                    {!!normalizedCV.experience.length && (
                      <section className="mt-4">
                        <h3 className="text-sm font-semibold mb-2">
                          Experiencia
                        </h3>
                        <ul className="space-y-2">
                          {normalizedCV.experience.map((e, i) => (
                            <li key={i} className="text-sm">
                              <div className="font-medium">
                                {e.title ?? "—"}
                              </div>
                              <div className="opacity-70">
                                {[e.company, e.location]
                                  .filter(Boolean)
                                  .join(" · ")}
                                {e.startDate || e.endDate
                                  ? ` · ${e.startDate ?? "?"} – ${
                                      e.endDate ?? "Actual"
                                    }`
                                  : ""}
                                {e.employmentType
                                  ? ` · ${e.employmentType}`
                                  : ""}
                              </div>
                              {e.description && (
                                <div className="opacity-90 whitespace-pre-wrap">
                                  {e.description}
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    {/* Educación */}
                    {!!normalizedCV.education.length && (
                      <section className="mt-4">
                        <h3 className="text-sm font-semibold mb-2">
                          Educación
                        </h3>
                        <ul className="space-y-2">
                          {normalizedCV.education.map((ed, i) => (
                            <li key={i} className="text-sm">
                              <div className="font-medium">
                                {ed.degree ?? "—"}
                              </div>
                              <div className="opacity-70">
                                {[ed.school, ed.fieldOfStudy]
                                  .filter(Boolean)
                                  .join(" · ")}
                                {ed.startDate || ed.endDate
                                  ? ` · ${ed.startDate ?? "?"} – ${
                                      ed.endDate ?? "Actual"
                                    }`
                                  : ""}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    {/* Certificaciones */}
                    {!!normalizedCV.certifications.length && (
                      <section className="mt-4">
                        <h3 className="text-sm font-semibold mb-2">
                          Certificaciones
                        </h3>
                        <ul className="list-disc pl-5 text-sm space-y-1">
                          {normalizedCV.certifications.map((c, i) => (
                            <li key={i}>
                              <span className="font-medium">
                                {c.name ?? "—"}
                              </span>
                              {c.authority ? ` · ${c.authority}` : ""}
                              {c.licenseNumber
                                ? ` · Lic: ${c.licenseNumber}`
                                : ""}
                              {c.url ? (
                                <>
                                  {" · "}
                                  <a
                                    className="underline"
                                    href={c.url}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    enlace
                                  </a>
                                </>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    {/* Idiomas */}
                    {!!normalizedCV.languages.length && (
                      <section className="mt-4">
                        <h3 className="text-sm font-semibold mb-2">Idiomas</h3>
                        <ul className="text-sm space-y-1">
                          {normalizedCV.languages.map((l, i) => (
                            <li key={i}>
                              {l.name}{" "}
                              {l.proficiency
                                ? `· ${String(l.proficiency).toUpperCase()}`
                                : ""}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                )}
              </div>
            </CardComun>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

ProfileSidebar.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  selected: PropTypes.object,
  profile: PropTypes.object,
  profileLoading: PropTypes.bool,
  scoreRows: PropTypes.array.isRequired,
  onChangeScoreRows: PropTypes.func.isRequired,
  qById: PropTypes.object,
  onRequestDecision: PropTypes.func, // recibe { status, reason }
  interview: PropTypes.object, // datos de interview
  initialTab: PropTypes.string, // "profile" o "interview"
};
