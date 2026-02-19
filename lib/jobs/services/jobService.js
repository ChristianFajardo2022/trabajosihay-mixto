const IA = "ia";
const FORM = "form";

export const JOB_CREATION_TYPES = {
  IA,
  FORM,
};

const toArray = (v) => {
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    return v
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
};

const normalizeQuestionType = (type) => {
  const t = String(type || "short_text").toLowerCase();
  if (
    t === "short_text" ||
    t === "paragraph" ||
    t === "multiple_choice" ||
    t === "checkbox" ||
    t === "dropdown" ||
    t === "date" ||
    t === "number" ||
    t === "file"
  ) {
    return t;
  }
  return "short_text";
};

const normalizeQuestions = (questions = []) =>
  (Array.isArray(questions) ? questions : [])
    .filter(Boolean)
    .map((q, idx) => ({
      id: String(q.id || `q_${idx + 1}`),
      sectionId: q.sectionId ? String(q.sectionId) : null,
      tipo: normalizeQuestionType(q.tipo || q.type),
      etiqueta: String(q.etiqueta || q.label || q.question || "").trim(),
      ayuda: String(q.ayuda || q.helpText || "").trim(),
      obligatoria: !!q.obligatoria || !!q.required,
      opciones: Array.isArray(q.opciones)
        ? q.opciones.filter(Boolean).map((o) => String(o))
        : Array.isArray(q.options)
        ? q.options.filter(Boolean).map((o) => String(o))
        : [],
    }))
    .filter((q) => q.etiqueta);

const normalizeSections = (sections = []) =>
  (Array.isArray(sections) ? sections : [])
    .filter(Boolean)
    .map((s, idx) => ({
      id: String(s.id || `s_${idx + 1}`),
      nombre: String(s.nombre || s.title || "").trim() || `Seccion ${idx + 1}`,
      descripcion: String(s.descripcion || s.description || "").trim(),
      orden: Number.isFinite(Number(s.orden)) ? Number(s.orden) : idx,
    }));

export function buildIaJobPayload(formState = {}) {
  return {
    tipoCreacion: IA,
    title: String(formState.title || "").trim(),
    description: String(formState.description || "").trim(),
    employmentType: formState.employmentType || "FULL_TIME",
    workplaceType: formState.workplaceType || "ON_SITE",
    seniorityLevel: formState.seniorityLevel || "ASSOCIATE",
    location: {
      city: formState.location?.city || null,
      region: formState.location?.region || null,
      countryCode: formState.location?.countryCode || null,
    },
    skills: toArray(formState.skills),
    jobFunctions: toArray(formState.jobFunctions),
    industries: toArray(formState.industries),
    benefits: toArray(formState.benefits),
    salary: {
      currency: formState.salary?.currency || formState.salaryCurrency || "COP",
      min:
        formState.salary?.min ??
        (formState.salaryMin === "" || formState.salaryMin == null
          ? null
          : Number(formState.salaryMin)),
      max:
        formState.salary?.max ??
        (formState.salaryMax === "" || formState.salaryMax == null
          ? null
          : Number(formState.salaryMax)),
      period: formState.salary?.period || formState.salaryPeriod || "YEAR",
    },
    validThrough: formState.validThrough || null,
    screeningQuestions: Array.isArray(formState.screeningQuestions)
      ? formState.screeningQuestions
      : [],
    encabezado: null,
    estructuraFormulario: null,
  };
}

export function buildFormJobPayload(formState = {}) {
  const titulo = String(formState.titulo || formState.title || "").trim();
  const descripcion = String(
    formState.descripcion || formState.description || ""
  ).trim();
  const vigencia = String(formState.vigencia || formState.validThrough || "");

  return {
    tipoCreacion: FORM,
    title: titulo,
    description: descripcion,
    validThrough: vigencia || null,
    employmentType: formState.employmentType || "FULL_TIME",
    workplaceType: formState.workplaceType || "ON_SITE",
    seniorityLevel: formState.seniorityLevel || "ASSOCIATE",
    location: {
      city: formState.location?.city || null,
      region: formState.location?.region || null,
      countryCode: formState.location?.countryCode || null,
    },
    salary: {
      currency: "COP",
      min: null,
      max: null,
      period: "YEAR",
    },
    skills: [],
    jobFunctions: [],
    industries: [],
    benefits: [],
    screeningQuestions: [],
    encabezado: {
      // El encabezado se deriva de los campos base del sistema para evitar redundancia.
      tituloForm: titulo,
      descripcionForm: descripcion,
    },
    estructuraFormulario: {
      secciones: normalizeSections(formState.estructuraFormulario?.secciones),
      preguntas: normalizeQuestions(formState.estructuraFormulario?.preguntas),
    },
  };
}

export function validateIaPayload(payload) {
  if (!payload.title) {
    throw new Error("El titulo de la oferta es obligatorio.");
  }
}

export function validateFormPayload(payload) {
  if (!payload.title) {
    throw new Error("El campo titulo es obligatorio.");
  }
  if (!payload.description) {
    throw new Error("El campo descripcion es obligatorio.");
  }
  if (!payload.validThrough) {
    throw new Error("El campo vigencia es obligatorio.");
  }
}

export function buildFormApplicationPayload({
  jobId,
  candidatoId,
  respuestas = [],
}) {
  if (!jobId) throw new Error("jobId es requerido.");
  if (!candidatoId) throw new Error("candidatoId es requerido.");
  if (!Array.isArray(respuestas)) {
    throw new Error("respuestas debe ser un arreglo.");
  }

  return {
    jobId,
    candidatoId,
    respuestas: respuestas
      .filter(Boolean)
      .map((r) => ({
        questionId: String(r.questionId || ""),
        label: String(r.label || ""),
        type: normalizeQuestionType(r.type),
        value: r.value ?? null,
      }))
      .filter((r) => r.questionId),
  };
}
