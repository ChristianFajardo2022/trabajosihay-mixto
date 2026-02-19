"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/clientApp";
import { useAuthStore } from "@/store/useAuthStore";
import { applyToJob } from "@/lib/firestore/jobs";

/* ---------- helpers de preguntas ---------- */
function normalizeQuestion(raw) {
  if (!raw) return null;
  let type = String(raw.type ?? "TEXT").toUpperCase().replaceAll("-", "_");
  const map = {
    SINGLE: "SINGLE_SELECT",
    RADIO: "SINGLE_SELECT",
    SELECT_ONE: "SINGLE_SELECT",
    MULTIPLE: "MULTI_SELECT",
    MULTI: "MULTI_SELECT",
    CHECKBOX: "MULTI_SELECT",
    CHECKBOXES: "MULTI_SELECT",
    BOOLEAN: "YES_NO",
    YESNO: "YES_NO",
    YES_NO: "YES_NO",
    NUMBER: "NUMBER",
    TEXT: "TEXT",
  };
  type = map[type] ?? type;

  let options = Array.isArray(raw.options)
    ? raw.options
    : Array.isArray(raw.choices)
    ? raw.choices
    : Array.isArray(raw.values)
    ? raw.values
    : [];

  options = options
    .filter(Boolean)
    .map((o) => (typeof o === "string" ? o : o?.label ?? String(o ?? "")));

  return {
    id: raw.id ?? Math.random().toString(36).slice(2, 10),
    type,
    question: raw.question ?? "",
    required: !!raw.required,
    options,
    knockout: !!raw.knockout,
    expectedAnswer: raw.expectedAnswer ?? null,
  };
}

/* ---------- validación rigurosa del perfil ---------- */
/** Devuelve { ok, missing[], pub, prv } leyendo Firestore. */
async function checkCandidateProfileCompleteness(uid) {
  const [pubSnap, prvSnap] = await Promise.all([
    getDoc(doc(db, "candidatos_publico", uid)),
    getDoc(doc(db, "candidatos_privado", uid)),
  ]);

  const pub = pubSnap.exists() ? pubSnap.data() : {};
  const prv = prvSnap.exists() ? prvSnap.data() : {};
  const missing = [];

  // Nombre (first+last) o vanityName o fullName
  const hasName =
    !!(pub.firstName && pub.lastName) ||
    !!pub.fullName ||
    !!pub.vanityName;
  if (!hasName) missing.push("nombre y apellido");

  // Titular profesional
  const hasHeadline = !!(pub.localizedHeadline || pub.headline);
  if (!hasHeadline) missing.push("titular profesional (headline)");

  // Ubicación: ciudad y país
  const city = pub?.location?.city;
  const country = pub?.location?.country || pub?.location?.countryCode;
  if (!city || !country) missing.push("ubicación (ciudad y país)");

  // Foto
  if (!pub.profilePictureUrl) missing.push("foto de perfil");

  // Skills (al menos 1)
  const skillsCount = Array.isArray(pub.skills)
    ? pub.skills.filter(Boolean).length
    : 0;
  if (skillsCount < 1) missing.push("habilidades");

  // Experiencia o Educación (al menos 1 entre ambos)
  const posCount = Array.isArray(pub.positions) ? pub.positions.length : 0;
  const eduCount = Array.isArray(pub.educations) ? pub.educations.length : 0;
  if (posCount + eduCount < 1) missing.push("experiencia o educación");

  // Teléfono en privado (opcional pero recomendado; aquí lo exigimos)
  const phones = Array.isArray(prv.phoneNumbers) ? prv.phoneNumbers.length : 0;
  if (phones < 1) missing.push("teléfono de contacto (privado)");

  // Dirección básica (opcional, puedes quitar si no la quieres exigir)
  const addr = prv.address || {};
  if (!addr.city || !addr.country)
    missing.push("dirección (ciudad y país en privado)");

  return { ok: missing.length === 0, missing, pub, prv };
}

export default function ApplyPanel({ job }) {
  const router = useRouter();
  const { user, profile } = useAuthStore();
  const isCandidato = !!user && profile?.role === "candidato";

  /* ---------- preguntas ---------- */
  const questions = useMemo(() => {
    const raw = job?.screeningQuestions;
    let list = [];
    if (Array.isArray(raw)) list = raw;
    else if (raw && typeof raw === "object") list = Object.values(raw);
    return (list || [])
      .filter(Boolean)
      .map(normalizeQuestion)
      .filter((q) => q && q.id);
  }, [job?.screeningQuestions]);

  const [answers, setAnswers] = useState({});
  useEffect(() => {
    const base = {};
    for (const q of questions) base[q.id] = q.type === "MULTI_SELECT" ? [] : "";
    setAnswers(base);
  }, [questions]);

  /* ---------- estado de validación de perfil ---------- */
  const [profileCheck, setProfileCheck] = useState({
    loading: false,
    ok: false,
    missing: [],
  });

  // Carga/valida el perfil cuando el usuario es candidato
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user?.uid || !isCandidato) {
        setProfileCheck({ loading: false, ok: false, missing: [] });
        return;
      }
      setProfileCheck((s) => ({ ...s, loading: true }));
      try {
        const res = await checkCandidateProfileCompleteness(user.uid);
        if (alive) setProfileCheck({ loading: false, ok: res.ok, missing: res.missing });
      } catch {
        if (alive) setProfileCheck({ loading: false, ok: false, missing: ["error leyendo perfil"] });
      }
    })();
    return () => {
      alive = false;
    };
  }, [user?.uid, isCandidato]);

  /* ---------- validaciones de formulario ---------- */
  const invalidRequired = useMemo(() => {
    for (const q of questions) {
      if (!q || !q.id) return true;
      if (!q.required) continue;
      const v = answers[q.id];
      if (q.type === "MULTI_SELECT") {
        if (!Array.isArray(v) || v.length === 0) return true;
      } else if (q.type === "NUMBER") {
        if (v === "" || v === null || Number.isNaN(Number(v))) return true;
      } else {
        if (v === "" || v === null || v === undefined) return true;
      }
      if (
        (q.type === "SINGLE_SELECT" || q.type === "MULTI_SELECT") &&
        (!Array.isArray(q.options) || q.options.length === 0)
      ) {
        return true;
      }
    }
    return false;
  }, [questions, answers]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [okMsg, setOkMsg] = useState("");

  /* ---------- handlers de respuestas ---------- */
  const handleText = (id, value) =>
    setAnswers((prev) => ({ ...prev, [id]: value }));
  const handleNumber = (id, value) =>
    setAnswers((prev) => ({ ...prev, [id]: value === "" ? "" : Number(value) }));
  const handleRadio = (id, value) =>
    setAnswers((prev) => ({ ...prev, [id]: value }));
  const handleCheckbox = (id, option, checked) =>
    setAnswers((prev) => {
      const curr = Array.isArray(prev[id]) ? prev[id] : [];
      const next = checked
        ? [...new Set([...curr, option])]
        : curr.filter((o) => o !== option);
      return { ...prev, [id]: next };
    });

  /* ---------- submit ---------- */
  const onSubmit = async () => {
    setErrorMsg("");
    setOkMsg("");

    if (!user) {
      setErrorMsg("Debes iniciar sesión para postularte.");
      return;
    }
    if (!isCandidato) {
      setErrorMsg("Solo los candidatos pueden postularse.");
      return;
    }

    // Revalida *ahora* por rigurosidad (evita bypass por otra pestaña)
    const latest = await checkCandidateProfileCompleteness(user.uid);
    if (!latest.ok) {
      setErrorMsg(
        `Tu perfil está incompleto. Falta: ${latest.missing.join(
          ", "
        )}. Vamos a la edición de tu hoja de vida.`
      );
      router.push("/dashboard/persona");
      return;
    }

    if (invalidRequired) {
      setErrorMsg("Responde todas las preguntas requeridas.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = questions
        .filter((q) => q && q.id)
        .map((q) => ({
          questionId: String(q.id),
          value: q.type === "NUMBER" ? Number(answers[q.id]) : answers[q.id] ?? null,
        }));

      await applyToJob({
        jobId: job.id,
        candidate: {
          uid: user.uid,
          displayName: user.displayName ?? null,
        },
        answers: payload,
      });

      setOkMsg("¡Postulación enviada!");
      router.refresh();
    } catch (e) {
      setErrorMsg(e?.message || "Error al enviar la postulación.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- render pregunta ---------- */
  const renderQuestion = (q) => {
    if (!q) return null;

    const label = (
      <label className="block text-sm mb-1">
        {q.question} {q.required ? <span className="text-red-400">*</span> : null}
      </label>
    );

    const disabled = submitting || profileCheck.loading || !profileCheck.ok;

    if (
      (q.type === "SINGLE_SELECT" || q.type === "MULTI_SELECT") &&
      (!Array.isArray(q.options) || q.options.length === 0)
    ) {
      return (
        <div key={q.id} className="opacity-80">
          {label}
          <p className="text-xs italic opacity-70">
            Esta pregunta es de selección pero no tiene opciones configuradas.
          </p>
        </div>
      );
    }

    switch (q.type) {
      case "TEXT":
        return (
          <div key={q.id}>
            {label}
            <textarea
              className="w-full rounded-md bg-white/5 border border-white/10 p-2 text-sm"
              rows={3}
              value={answers[q.id]}
              disabled={disabled}
              onChange={(e) => handleText(q.id, e.target.value)}
              placeholder="Escribe tu respuesta"
            />
          </div>
        );
      case "NUMBER":
        return (
          <div key={q.id}>
            {label}
            <input
              type="number"
              className="w-full rounded-md bg-white/5 border border-white/10 p-2 text-sm"
              value={answers[q.id]}
              disabled={disabled}
              onChange={(e) => handleNumber(q.id, e.target.value)}
              placeholder="0"
            />
          </div>
        );
      case "YES_NO":
        return (
          <div key={q.id}>
            {label}
            <div className="flex gap-4 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name={`q-${q.id}`}
                  disabled={disabled}
                  checked={answers[q.id] === "YES"}
                  onChange={() => handleRadio(q.id, "YES")}
                />
                Sí
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name={`q-${q.id}`}
                  disabled={disabled}
                  checked={answers[q.id] === "NO"}
                  onChange={() => handleRadio(q.id, "NO")}
                />
                No
              </label>
            </div>
          </div>
        );
      case "SINGLE_SELECT":
        return (
          <div key={q.id}>
            {label}
            <div className="flex flex-col gap-2 text-sm">
              {q.options.map((opt) => (
                <label key={opt} className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    disabled={disabled}
                    checked={answers[q.id] === opt}
                    onChange={() => handleRadio(q.id, opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>
        );
      case "MULTI_SELECT":
        return (
          <div key={q.id}>
            {label}
            <div className="flex flex-col gap-2 text-sm">
              {q.options.map((opt) => {
                const checked =
                  Array.isArray(answers[q.id]) && answers[q.id].includes(opt);
                return (
                  <label key={opt} className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={checked}
                      onChange={(e) => handleCheckbox(q.id, opt, e.target.checked)}
                    />
                    {opt}
                  </label>
                );
              })}
            </div>
          </div>
        );
      default:
        return (
          <div key={q.id}>
            {label}
            <textarea
              className="w-full rounded-md bg-white/5 border border-white/10 p-2 text-sm"
              rows={3}
              value={answers[q.id]}
              disabled={disabled}
              onChange={(e) => handleText(q.id, e.target.value)}
              placeholder="Escribe tu respuesta"
            />
          </div>
        );
    }
  };

  const canApply = !!user && isCandidato && profileCheck.ok && !invalidRequired;

  return (
    <section className="rounded-lg border border-white/10 p-4">
      <h2 className="text-lg font-semibold mb-3">Postularme</h2>

      {!user ? (
        <p className="text-sm opacity-80">
          Debes{" "}
          <a className="underline" href="/auth/login">
            iniciar sesión
          </a>{" "}
          para postularte.
        </p>
      ) : !isCandidato ? (
        <p className="text-sm opacity-80">
          Tu cuenta no es de candidato. Completa/cambia tu rol para postularte.
        </p>
      ) : (
        <>
          {/* Aviso de perfil incompleto */}
          {!profileCheck.loading && !profileCheck.ok && (
            <div className="mb-4 rounded-md border border-red-400/30 bg-cancelado/10 p-3 text-sm">
              <div className="font-semibold text-red-300">
                Tu perfil está incompleto
              </div>
              {profileCheck.missing.length > 0 && (
                <ul className="list-disc pl-5 mt-1 space-y-0.5 text-red-200/90">
                  {profileCheck.missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              )}
              <button
                className="mt-2 rounded bg-red-400/20 px-3 py-1 text-xs hover:bg-red-400/30"
                onClick={() => router.push("/dashboard/persona")}
              >
                Completar mi hoja de vida
              </button>
            </div>
          )}

          <div className="space-y-4">
            {questions.length === 0 ? (
              <p className="text-sm opacity-80">
                Esta oferta no tiene preguntas de filtro.
              </p>
            ) : (
              questions.map((q) => renderQuestion(q))
            )}
          </div>

          {errorMsg && <p className="mt-3 text-sm text-red-400">{errorMsg}</p>}
          {okMsg && <p className="mt-3 text-sm text-emerald-400">{okMsg}</p>}

          <div className="mt-4">
            <button
              onClick={onSubmit}
              disabled={submitting || !canApply}
              className="rounded-lg bg-white/10 px-4 py-2 text-sm hover:bg-white/15 transition disabled:opacity-50"
              title={
                !profileCheck.ok
                  ? "Debes completar tu hoja de vida antes de postularte"
                  : invalidRequired
                  ? "Responde todas las preguntas requeridas"
                  : ""
              }
            >
              {submitting ? "Enviando…" : "Enviar postulación"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
