"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { Modal } from "@/components/ui/Modal";
import { submitFormJobApplicationController } from "@/lib/jobs/controllers/jobController";
import { uploadJobApplicationFile } from "@/lib/storage/uploadJobApplicationFile";

function emptyByType(type) {
  if (type === "checkbox") return [];
  if (type === "file") return null;
  return "";
}

export function FormJobApplyPanel({ job }) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const sections = useMemo(
    () => job?.estructuraFormulario?.secciones ?? [],
    [job?.estructuraFormulario?.secciones]
  );
  const questions = useMemo(
    () => job?.estructuraFormulario?.preguntas ?? [],
    [job?.estructuraFormulario?.preguntas]
  );
  const baseTitle = String(job?.titulo || job?.title || "Formulario de postulacion").trim();
  const baseDescription = String(
    job?.descripcion || job?.description || "Completa la informacion solicitada para postularte."
  ).trim();
  const requiredCount = questions.filter((q) => !!q.obligatoria).length;

  useEffect(() => {
    const seed = {};
    questions.forEach((q) => {
      seed[q.id] = emptyByType(q.tipo);
    });
    setAnswers(seed);
  }, [questions]);

  const setValue = (id, value) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const validate = () => {
    for (const q of questions) {
      if (!q.obligatoria) continue;
      const v = answers[q.id];
      if (q.tipo === "checkbox") {
        if (!Array.isArray(v) || v.length === 0) {
          return `La pregunta "${q.etiqueta}" es obligatoria.`;
        }
      } else if (q.tipo === "file") {
        if (!v) return `Debes adjuntar archivo en "${q.etiqueta}".`;
      } else if (v == null || String(v).trim() === "") {
        return `La pregunta "${q.etiqueta}" es obligatoria.`;
      }
    }
    return "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setOk("");

    if (!user?.uid) {
      setError("Debes iniciar sesion para postularte.");
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSubmitting(true);
      const respuestas = [];

      for (const q of questions) {
        let value = answers[q.id];

        if (q.tipo === "file" && value) {
          value = await uploadJobApplicationFile({
            jobId: job.id,
            candidatoId: user.uid,
            questionId: q.id,
            file: value,
          });
        }

        respuestas.push({
          questionId: q.id,
          label: q.etiqueta,
          type: q.tipo,
          value: value ?? null,
        });
      }

      await submitFormJobApplicationController({
        jobId: job.id,
        candidatoId: user.uid,
        respuestas,
      });

      setOk("Postulacion enviada correctamente.");
      setTimeout(() => {
        setOpen(false);
      }, 900);
    } catch (err) {
      console.error("[submitFormJobApplicationController]", err);
      setError(err?.message || "No fue posible enviar la postulacion.");
    } finally {
      setSubmitting(false);
    }
  };

  const grouped = sections.map((s) => ({
    ...s,
    preguntas: questions.filter((q) => q.sectionId === s.id),
  }));

  const uncategorized = questions.filter(
    (q) => !q.sectionId || !sections.find((s) => s.id === q.sectionId)
  );
  if (uncategorized.length) {
    grouped.push({
      id: "general",
      nombre: "Seccion general",
      descripcion: "",
      preguntas: uncategorized,
    });
  }

  const groupedWithQuestions = grouped.filter((g) => g.preguntas.length > 0);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-[#1a73e8] px-4 py-2 font-semibold text-white transition hover:bg-[#1765cc]"
      >
        Aplicar
      </button>

      <Modal isOpen={open} closeModal={() => setOpen(false)} iconClose>
        <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[#dadce0] bg-[#f1f3f4] text-[#202124] shadow-xl dark:border-white/10 dark:bg-[#1f1f1f] dark:text-[#e8eaed]">
          <div className="max-h-[88vh] overflow-y-auto p-4 md:p-6">
            <div className="mb-4 overflow-hidden rounded-2xl border border-[#dadce0] bg-white shadow-sm dark:border-white/10 dark:bg-[#2d2f31]">
              <div className="h-2 bg-[#1a73e8]" />
              <div className="px-5 py-5">
                <h2 className="text-2xl font-semibold">{baseTitle}</h2>
                <p className="mt-2 text-sm text-[#5f6368] dark:text-[#bdc1c6]">
                  {baseDescription}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#5f6368] dark:text-[#bdc1c6]">
                  <span className="rounded-full border border-[#dadce0] px-2 py-1 dark:border-white/20">
                    {questions.length} preguntas
                  </span>
                  <span className="rounded-full border border-[#dadce0] px-2 py-1 dark:border-white/20">
                    {requiredCount} obligatorias
                  </span>
                </div>
              </div>
            </div>

            {!user?.uid && (
              <div className="mb-4 rounded-xl border border-[#fbbc04]/50 bg-[#fef7e0] px-4 py-3 text-sm text-[#5f4300] dark:border-[#8a6d1d] dark:bg-[#3b3015] dark:text-[#fce8b2]">
                Debes iniciar sesion para enviar esta postulacion.{" "}
                <Link
                  href={`/auth/login?redirect=${encodeURIComponent(pathname || "/empleos")}`}
                  className="font-semibold underline"
                >
                  Iniciar sesion
                </Link>
              </div>
            )}

            {groupedWithQuestions.length === 0 ? (
              <div className="rounded-xl border border-[#dadce0] bg-white px-5 py-6 text-sm text-[#5f6368] dark:border-white/10 dark:bg-[#2d2f31] dark:text-[#bdc1c6]">
                Esta oferta no tiene preguntas configuradas.
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                {groupedWithQuestions.map((section, sectionIdx) => (
                  <section
                    key={section.id}
                    className="overflow-hidden rounded-xl border border-[#dadce0] bg-white shadow-sm dark:border-white/10 dark:bg-[#2d2f31]"
                  >
                    <div className="h-1 bg-[#1a73e8]/90" />
                    <div className="px-5 py-4">
                      <div className="mb-4">
                        <h3 className="text-lg font-semibold">
                          {section.nombre || `Seccion ${sectionIdx + 1}`}
                        </h3>
                        {section.descripcion && (
                          <p className="mt-1 text-sm text-[#5f6368] dark:text-[#bdc1c6]">
                            {section.descripcion}
                          </p>
                        )}
                      </div>
                      <div className="space-y-4">
                        {section.preguntas.map((q, qIdx) => (
                          <QuestionField
                            key={q.id}
                            index={qIdx + 1}
                            question={q}
                            value={answers[q.id]}
                            onChange={(val) => setValue(q.id, val)}
                          />
                        ))}
                      </div>
                    </div>
                  </section>
                ))}

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#ea4335]/40 bg-[#fce8e6] px-4 py-3 text-sm text-[#a50e0e] dark:border-[#ea4335]/30 dark:bg-[#3a1a1a] dark:text-[#f4b8b5]">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                {ok && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#34a853]/40 bg-[#e6f4ea] px-4 py-3 text-sm text-[#0d652d] dark:border-[#34a853]/30 dark:bg-[#1f3a2a] dark:text-[#b8e2c2]">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                    <span>{ok}</span>
                  </div>
                )}

                <div className="sticky bottom-0 z-10 rounded-xl border border-[#dadce0] bg-white/95 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-[#2d2f31]/95">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[#5f6368] dark:text-[#bdc1c6]">
                      Los campos con <span className="text-[#d93025]">*</span> son obligatorios.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting || !user?.uid}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1a73e8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1765cc] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting && <Loader2 size={14} className="animate-spin" />}
                      {submitting ? "Enviando..." : "Enviar aplicacion"}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}

function QuestionField({ question, value, onChange, index }) {
  const required = !!question.obligatoria;
  const options = Array.isArray(question.opciones) ? question.opciones : [];

  return (
    <div className="rounded-lg border border-[#dadce0] bg-[#fcfcfc] p-4 dark:border-white/15 dark:bg-[#27292b]">
      <label className="mb-2 block text-sm font-medium">
        <span className="mr-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e8f0fe] px-1 text-[11px] font-semibold text-[#1a73e8] dark:bg-[#16365e] dark:text-[#8ab4f8]">
          {index}
        </span>
        {question.etiqueta}
        {required && <span className="ml-1 text-[#d93025]">*</span>}
      </label>
      {question.ayuda && (
        <p className="mb-3 text-xs text-[#5f6368] dark:text-[#bdc1c6]">{question.ayuda}</p>
      )}

      {question.tipo === "short_text" && (
        <input
          className="w-full rounded-md border border-[#dadce0] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/20 dark:border-white/20 dark:bg-[#1f1f1f]"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tu respuesta"
        />
      )}

      {question.tipo === "paragraph" && (
        <textarea
          rows={5}
          className="w-full rounded-md border border-[#dadce0] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/20 dark:border-white/20 dark:bg-[#1f1f1f]"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tu respuesta"
        />
      )}

      {question.tipo === "number" && (
        <input
          type="number"
          className="w-full rounded-md border border-[#dadce0] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/20 dark:border-white/20 dark:bg-[#1f1f1f]"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ingresa un numero"
        />
      )}

      {question.tipo === "date" && (
        <input
          type="date"
          className="w-full rounded-md border border-[#dadce0] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/20 dark:border-white/20 dark:bg-[#1f1f1f]"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {question.tipo === "multiple_choice" && (
        <div className="space-y-1.5">
          {options.length === 0 && (
            <p className="text-xs text-[#5f6368] dark:text-[#bdc1c6]">Sin opciones configuradas.</p>
          )}
          {options.map((opt, optIdx) => (
            <label
              key={`${question.id}_${optIdx}`}
              className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm transition hover:bg-[#f1f3f4] dark:hover:bg-white/5"
            >
              <input
                type="radio"
                name={question.id}
                checked={value === opt}
                onChange={() => onChange(opt)}
                className="h-4 w-4 accent-[#1a73e8]"
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      )}

      {question.tipo === "dropdown" && (
        <select
          className="w-full rounded-md border border-[#dadce0] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/20 dark:border-white/20 dark:bg-[#1f1f1f]"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Selecciona una opcion</option>
          {options.map((opt, optIdx) => (
            <option key={`${question.id}_${optIdx}`} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {question.tipo === "checkbox" && (
        <div className="space-y-1.5">
          {options.length === 0 && (
            <p className="text-xs text-[#5f6368] dark:text-[#bdc1c6]">Sin opciones configuradas.</p>
          )}
          {options.map((opt, optIdx) => {
            const checked = Array.isArray(value) && value.includes(opt);
            return (
              <label
                key={`${question.id}_${optIdx}`}
                className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm transition hover:bg-[#f1f3f4] dark:hover:bg-white/5"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    const current = Array.isArray(value) ? value : [];
                    if (e.target.checked) onChange(Array.from(new Set([...current, opt])));
                    else onChange(current.filter((x) => x !== opt));
                  }}
                  className="h-4 w-4 rounded accent-[#1a73e8]"
                />
                <span>{opt}</span>
              </label>
            );
          })}
        </div>
      )}

      {question.tipo === "file" && (
        <label className="flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-[#1a73e8]/40 bg-[#e8f0fe]/45 px-3 py-3 text-sm text-[#174ea6] transition hover:bg-[#e8f0fe] dark:border-[#8ab4f8]/40 dark:bg-[#16365e]/30 dark:text-[#8ab4f8] dark:hover:bg-[#16365e]/45">
          <FileUp size={16} />
          <span className="truncate">{value?.name || "Seleccionar archivo"}</span>
          <input
            type="file"
            className="hidden"
            onChange={(e) => onChange(e.target.files?.[0] || null)}
          />
        </label>
      )}
    </div>
  );
}
