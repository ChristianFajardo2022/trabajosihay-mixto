// components/recruiting/ProfileSidebar.jsx
"use client";
import React, { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { AnimatePresence, motion } from "framer-motion";
import Scorecard from "@/components/recruiting/Scorecard";
import { normalizeCandidateProfile } from "@/components/recruiting/utils"; // o "@/lib/recruiting/utils.js"
import { SectionCard } from "../ui/SectionCard";
import { Avatar } from "@/components/ui/Avatar";
import { X } from "lucide-react";

function Header({ normalizedCV, selected }) {
  const displayName =
    normalizedCV.name || selected?.candidateName || selected?.candidateId || "—";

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
        <div className="text-xs opacity-60">
          {[normalizedCV.location.city, normalizedCV.location.region, normalizedCV.location.country]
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
  selected,          // aplicación original seleccionada
  profile,           // perfil extra (si no viene en snapshot)
  profileLoading,    // bool
  scoreRows,         // array para Scorecard
  onChangeScoreRows, // setter para Scorecard
  qById = {},        // mapa id->pregunta
  onRequestDecision, // (suggestion) => void
  interview = null,  // datos de interview desde el job
  initialTab = "profile", // tab inicial: "profile" o "interview"
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const normalizedCV = useMemo(() => {
    const base = selected?.candidateSnapshot || profile || {};
    const fallbackName = selected?.candidateName ?? selected?.candidateId ?? null;
    return normalizeCandidateProfile(base, fallbackName);
  }, [selected?.candidateSnapshot, profile, selected?.candidateName, selected?.candidateId]);

  // Componente Interview
  const InterviewContent = () => {
    if (!interview || !selected?.candidateId) {
      return (
        <div className="opacity-70 text-sm p-4">
          No hay datos de entrevista disponibles para este candidato.
        </div>
      );
    }

    const candidateInterview = interview[selected.candidateId];
    if (!candidateInterview) {
      return (
        <div className="opacity-70 text-sm p-4">
          Este candidato no ha completado la entrevista.
        </div>
      );
    }

    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold">Datos de la Entrevista</h3>
          <span className="text-xs bg-blue-500/20 px-2 py-1 rounded">
            Completada: {new Date(candidateInterview.createdAt?.seconds * 1000 || candidateInterview.createdAt).toLocaleDateString()}
          </span>
        </div>

        {candidateInterview.evaluation && (
          <div className="bg-white/5 rounded-lg p-4">
            <h4 className="text-sm font-medium mb-2">Evaluación</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm opacity-70">Puntuación:</span>
                <span className="text-sm font-medium">{candidateInterview.evaluation.score || "—"}</span>
              </div>
              {candidateInterview.evaluation.feedback && (
                <div>
                  <span className="text-sm opacity-70">Retroalimentación:</span>
                  <p className="text-sm mt-1 whitespace-pre-wrap">{candidateInterview.evaluation.feedback}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {candidateInterview.interview && Array.isArray(candidateInterview.interview) && (
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Preguntas y Respuestas</h4>
            {candidateInterview.interview.map((item, index) => (
              <div key={index} className="bg-white/5 rounded-lg p-4">
                <div className="mb-2">
                  <span className="text-xs opacity-70">Pregunta {index + 1}:</span>
                  <p className="text-sm mt-1">{item.question || "—"}</p>
                </div>
                <div>
                  <span className="text-xs opacity-70">Respuesta:</span>
                  <p className="text-sm mt-1 whitespace-pre-wrap bg-white/5 p-2 rounded">
                    {item.answer || "Sin respuesta"}
                  </p>
                </div>
                {item.type && (
                  <div className="mt-2">
                    <span className="text-xs bg-gray-500/20 px-2 py-1 rounded">{item.type}</span>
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
    const weighted =
      Math.round(
        (scoreRows ?? []).reduce(
          (acc, r) => acc + (Number(r.weight) ?? 0) * ((Number(r.score) ?? 0) / 100),
          0
        ) * 100
      ) || 0;

    onRequestDecision?.({
      status: weighted >= 75 ? "SHORTLISTED" : weighted >= 55 ? "IN_REVIEW" : "REJECTED",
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
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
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
            <SectionCard className="border-white/10 rounded-2xl shadow-2xl">
              {/* Header modal */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <h3 className="text-base font-semibold">
                  {activeTab === "profile" ? "Perfil del postulante" : "Entrevista"}
                </h3>
                <button onClick={onClose} title="Cerrar">
                  <X />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-white/10">
                <button
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === "profile"
                      ? "text-emerald-400 border-b-2 border-emerald-400"
                      : "text-gray-400 hover:text-gray-300"
                  }`}
                  onClick={() => setActiveTab("profile")}
                >
                  Perfil
                </button>
                <button
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === "interview"
                      ? "text-emerald-400 border-b-2 border-emerald-400"
                      : "text-gray-400 hover:text-gray-300"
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
                  <div className="p-4">{/* Contenido del perfil */}
                  <>
                    <Header normalizedCV={normalizedCV} selected={selected} />

                    {/* Botón de decisión rápida */}
                    <div className="mt-3">
                      <button
                        className="text-xs px-3 py-1.5 rounded border border-emerald-400/50 hover:bg-emerald-500/10"
                        onClick={handleDecision}
                      >
                        Tomar decisión
                      </button>
                    </div>

                    {/* Sobre mí */}
                    {normalizedCV.about && (
                      <section className="mt-4">
                        <h3 className="text-sm font-semibold mb-1">Acerca de</h3>
                        <p className="text-sm opacity-90 whitespace-pre-wrap">
                          {normalizedCV.about}
                        </p>
                      </section>
                    )}

                    {/* Habilidades */}
                    {!!normalizedCV.skills.length && (
                      <section className="mt-4">
                        <h3 className="text-sm font-semibold mb-1">Habilidades</h3>
                        <div className="flex flex-wrap gap-2">
                          {normalizedCV.skills.map((s) => (
                            <span
                              key={s}
                              className="rounded-md border border-white/15 px-2 py-1 text-xs"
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
                        <h3 className="text-sm font-semibold mb-2">Experiencia</h3>
                        <ul className="space-y-2">
                          {normalizedCV.experience.map((e, i) => (
                            <li key={i} className="text-sm">
                              <div className="font-medium">{e.title ?? "—"}</div>
                              <div className="opacity-70">
                                {[e.company, e.location].filter(Boolean).join(" · ")}
                                {e.startDate || e.endDate
                                  ? ` · ${e.startDate ?? "?"} – ${e.endDate ?? "Actual"}`
                                  : ""}
                                {e.employmentType ? ` · ${e.employmentType}` : ""}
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
                        <h3 className="text-sm font-semibold mb-2">Educación</h3>
                        <ul className="space-y-2">
                          {normalizedCV.education.map((ed, i) => (
                            <li key={i} className="text-sm">
                              <div className="font-medium">{ed.degree ?? "—"}</div>
                              <div className="opacity-70">
                                {[ed.school, ed.fieldOfStudy].filter(Boolean).join(" · ")}
                                {ed.startDate || ed.endDate
                                  ? ` · ${ed.startDate ?? "?"} – ${ed.endDate ?? "Actual"}`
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
                        <h3 className="text-sm font-semibold mb-2">Certificaciones</h3>
                        <ul className="list-disc pl-5 text-sm space-y-1">
                          {normalizedCV.certifications.map((c, i) => (
                            <li key={i}>
                              <span className="font-medium">{c.name ?? "—"}</span>
                              {c.authority ? ` · ${c.authority}` : ""}
                              {c.licenseNumber ? ` · Lic: ${c.licenseNumber}` : ""}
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
                              {l.name} {l.proficiency ? `· ${String(l.proficiency).toUpperCase()}` : ""}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    {/* Respuestas al cuestionario */}
                    {!!(selected?.answers?.length || 0) && (
                      <section className="mt-6">
                        <h3 className="text-sm font-semibold mb-2">Respuestas al cuestionario</h3>
                        <ul className="space-y-2 text-sm">
                          {selected.answers.map((a, i) => (
                            <li key={i}>
                              <div className="opacity-70">
                                {qById[String(a.questionId)] ?? `Pregunta ${i + 1}`}
                              </div>
                              <div className="opacity-95">
                                {Array.isArray(a.value) ? a.value.join(", ") : String(a.value ?? "—")}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                    {/* Scorecard (deja descomentado si lo necesitas)
                    <div className="mt-6">
                      <Scorecard
                        rows={scoreRows}
                        onChange={onChangeScoreRows}
                        onRecommend={(rows) => {
                          const weighted =
                            Math.round(
                              rows.reduce(
                                (acc, r) =>
                                  acc + (Number(r.weight) ?? 0) * ((Number(r.score) ?? 0) / 100),
                                0
                              ) * 100
                            ) || 0;
                          const rec =
                            weighted >= 75
                              ? "SHORTLISTED"
                              : weighted >= 55
                              ? "IN_REVIEW"
                              : "REJECTED";
                          console.log(`Recomendación: ${rec} (score ${weighted})`);
                        }}
                      />
                    </div>
                    */}
                  </div>
                )}
              </div>
            </SectionCard>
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
};
