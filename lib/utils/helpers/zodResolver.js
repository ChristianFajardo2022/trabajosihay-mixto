import { z } from "zod";// lib/utils/zodResolver.js

export const customZodResolver = (schema) => async (values, _ctx, options) => {
  const parsed = await schema.safeParseAsync(values);
  if (parsed.success) {
    return { values: parsed.data, errors: {} };
  }

  const names = Array.isArray(options?.names) ? options.names : null;

  const toPathStr = (pathArr) =>
    pathArr.map((p) => (typeof p === "number" ? String(p) : p)).join(".");

  // Recolecta el primer mensaje por path único
  const byPath = new Map();
  for (const issue of parsed.error.issues) {
    const pstr = toPathStr(issue.path); // ej: "educations.0.schoolName"
    // Si trigger(names) viene con hojas, filtramos por coincidencia exacta
    if (names && !names.includes(pstr)) continue;
    if (!byPath.has(pstr)) byPath.set(pstr, issue.message || "Campo inválido");
  }

  // Construye estructura anidada para RHF: { educations: [{ schoolName: {type, message} }] }
  const errors = {};
  const setNested = (target, pathArr, leafMessage) => {
    let curr = target;
    for (let i = 0; i < pathArr.length; i++) {
      const key = pathArr[i];
      const isLast = i === pathArr.length - 1;
      const next = pathArr[i + 1];

      if (isLast) {
        if (Array.isArray(curr)) {
          if (curr[key] == null) curr[key] = {};
          curr[key] = { type: "validation", message: leafMessage };
        } else {
          curr[key] = { type: "validation", message: leafMessage };
        }
      } else {
        const shouldBeArray = typeof next === "number";
        if (Array.isArray(curr)) {
          if (curr[key] == null) curr[key] = shouldBeArray ? [] : {};
          curr = curr[key];
        } else {
          if (curr[key] == null) curr[key] = shouldBeArray ? [] : {};
          curr = curr[key];
        }
      }
    }
  };

  for (const [pstr, msg] of byPath.entries()) {
    const parts = pstr.split(".").map((seg) => {
      const n = Number(seg);
      return Number.isInteger(n) && String(n) === seg ? n : seg;
    });
    setNested(errors, parts, msg);
  }

  return { values: {}, errors };
};

// ---------- Schemas ----------
const educationSchema = z
  .object({
    schoolName: z.string().min(3, "El nombre de la institución es requerido."),
    degreeName: z.string().min(3, "El nombre del título es requerido."),
    fieldOfStudy: z.string().optional(),
    startYear: z.coerce
      .number()
      .min(1950)
      .max(new Date().getFullYear() + 5),
    endYear: z.coerce.number().min(1950).optional().or(z.literal("")),
  })
  .refine((d) => !d.endYear || d.endYear >= d.startYear, {
    path: ["endYear"],
    message: "El año de fin no puede ser anterior al de inicio.",
  });

const positionSchema = z
  .object({
    title: z.string().min(3, "El cargo es requerido."),
    companyName: z.string().min(2, "El nombre de la empresa es requerido."),
    description: z.string().max(2000).optional(),
    startYear: z.coerce.number().min(1950).max(new Date().getFullYear()),
    endYear: z.coerce.number().min(1950).optional().or(z.literal("")),
  })
  .refine((d) => !d.endYear || d.endYear >= d.startYear, {
    path: ["endYear"],
    message: "El año de fin no puede ser anterior al de inicio.",
  });

const certificationSchema = z.object({
  name: z.string().optional(),
  authority: z.string().optional().or(z.literal("")),
  url: z.string().url("URL inválida").optional().or(z.literal("")),
});

const languageItem = z.object({
  language: z.string().min(1, "Selecciona un idioma."),
  level: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"], {
    required_error: "Selecciona un nivel.",
  }),
});

// languages es OPCIONAL y por defecto []
const languagesSchema = z.array(languageItem).optional().default([]);

const cvSchemaBase = z.object({
  firstName: z
    .string()
    .min(4, "Tus nombres deben tener al menos 4 caracteres."),
  lastName: z
    .string()
    .min(4, "Tus apellidos deben tener al menos 4 caracteres."),
  headline: z.string().min(10, "El titular debe tener al menos 10 caracteres."),
  summary: z.string().min(50, "El resumen debe tener al menos 50 caracteres."),
  city: z.string().min(2, "La ciudad es requerida."),
  country: z.string().min(2, "El país es requerido."),
  // Validaciones específicas de último paso
  phone: z
    .string()
    .optional()
    .or(z.literal(""))
    .superRefine((val, ctx) => {
      if (val && val !== "" && val.replace(/\D/g, "").length < 7) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Teléfono inválido (mín. 7 dígitos)",
        });
      }
    }),
  linkedinUrl: z
    .string()
    .optional()
    .or(z.literal(""))
    .superRefine((val, ctx) => {
      if (val && val !== "") {
        try {
          new URL(val);
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "URL de LinkedIn inválida",
          });
        }
      }
    }),
  educations: z.array(educationSchema).min(1, "Agrega al menos una formación."),
  positions: z.array(positionSchema).min(1, "Agrega al menos una experiencia."),
  certifications: z.array(certificationSchema),
  languages: languagesSchema,
  skills: z.string().optional(),
  // Campo virtual para PDF (lo llenamos desde el uploader)
  cvFile: z.string().optional(),
});

// Reglas cruzadas: al menos uno entre teléfono o LinkedIn
export const cvSchema = cvSchemaBase.superRefine((d, ctx) => {
  const hasPhone = !!(d.phone && d.phone.trim() !== "");
  const hasLinkedIn = !!(d.linkedinUrl && d.linkedinUrl.trim() !== "");
  if (!hasPhone && !hasLinkedIn) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Indica al menos un medio de contacto (teléfono o LinkedIn).",
      path: ["phone"],
    });
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Indica al menos un medio de contacto (teléfono o LinkedIn).",
      path: ["linkedinUrl"],
    });
  }
});