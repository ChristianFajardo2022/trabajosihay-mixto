// /lib/recruiting/utils.js

export function fmtTS(ts) {
  if (!ts) return "—";
  try {
    const d =
      typeof ts.toDate === "function"
        ? ts.toDate()
        : typeof ts === "number"
        ? new Date(ts)
        : new Date(ts);
    return d.toLocaleDateString();
  } catch {
    return "—";
  }
}

export function serializeValue(v) {
  if (!v && v !== 0) return v;
  if (typeof v === "object") {
    if (v?.seconds !== undefined && v?.nanoseconds !== undefined) {
      try {
        return new Date(v.seconds * 1000 + Math.floor(v.nanoseconds / 1e6)).toISOString();
      } catch {
        return null;
      }
    }
    if (Array.isArray(v)) return v.map(serializeValue);
    const out = {};
    for (const k of Object.keys(v)) out[k] = serializeValue(v[k]);
    return out;
  }
  return v;
}

export function sanitizeJobForServer(job) {
  if (!job) return job;
  return serializeValue(job);
}

export const STATUS_OPTIONS = [
  { value: "APPLIED", label: "Aplicado" },
  { value: "IN_REVIEW", label: "En revisión" },
  { value: "SHORTLISTED", label: "Preseleccionado" },
  { value: "REJECTED", label: "Rechazado" },
  { value: "HIRED", label: "Contratado" },
];

// helpers de perfil
export const pick = (...vals) =>
  vals.find((v) => v !== undefined && v !== null && v !== "") ?? null;

export function splitSkills(sk) {
  if (!sk) return [];
  const raw = Array.isArray(sk) ? sk : [sk];
  return raw
    .flatMap((x) => String(x).split(/[,\|;·]/g))
    .map((s) => s.trim())
    .filter(Boolean);
}

export function calculateExperienceYears(positions = []) {
  if (!Array.isArray(positions) || positions.length === 0) {
    return 0;
  }

  const currentYear = new Date().getFullYear();
  let totalMonths = 0;

  positions.forEach(position => {
    const startYear = parseInt(position.startYear) || null;
    const endYear = parseInt(position.endYear) || currentYear; // Si no hay endYear, usar año actual (trabajo actual)

    if (startYear && startYear > 0) {
      // Calcular la diferencia en años y convertir a meses
      const yearsDiff = endYear - startYear;
      totalMonths += yearsDiff * 12;
    }
  });

  // Convertir meses a años y redondear a 1 decimal
  const totalYears = totalMonths / 12;
  return Math.round(totalYears * 10) / 10; // Redondear a 1 decimal
}

export function normalizeCandidateProfile(raw = {}, fallbackName = null, fallbackId = null) {
  // Si raw es null o undefined, usar objeto vacío
  if (!raw) {
    raw = {};
  }

  const name =
    pick(
      raw.name,
      raw.fullName,
      `${raw.firstName ?? ""} ${raw.lastName ?? ""}`.trim()
    ) || fallbackName || fallbackId || "Usuario sin nombre";

  const headline = pick(raw.headline, raw.localizedHeadline, raw.profile?.headline);

  const photo = pick(raw.profilePictureUrl, raw.avatar, raw.profile?.profilePictureUrl);

  const city = pick(raw.city, raw.location?.city, raw.profile?.city);
  const country = pick(
    raw.country,
    raw.location?.country,
    raw.countryCode,
    raw.profile?.country
  );
  const region = pick(
    raw.region,
    raw.location?.geographicArea,
    raw.profile?.region
  );

  const about = pick(raw.summary, raw.about, raw.profile?.about);
  const skills = splitSkills(raw.skills);

  const experience = (
    Array.isArray(raw.positions)
      ? raw.positions
      : Array.isArray(raw.experience)
      ? raw.experience
      : []
  ).map((e) => ({
    title: pick(e.title, e.cargo),
    company: pick(e.companyName, e.company, e.organizacion),
    employmentType: pick(e.employmentType),
    location: pick(e.location),
    startDate: pick(e.startDate, e.from),
    endDate: pick(e.endDate, e.to),
    description: pick(e.description, e.resumen),
  }));

  const education = (
    Array.isArray(raw.educations)
      ? raw.educations
      : Array.isArray(raw.education)
      ? raw.education
      : []
  ).map((ed) => ({
    degree: pick(ed.degreeName, ed.degree, ed.titulo),
    fieldOfStudy: pick(ed.fieldOfStudy),
    school: pick(ed.schoolName, ed.school, ed.institucion),
    startDate: pick(ed.startDate, ed.from),
    endDate: pick(ed.endDate, ed.to),
  }));

  const certifications = (raw.certifications || []).map((c) => ({
    name: pick(c.name, c.titulo),
    authority: pick(c.authority, c.emitidoPor),
    licenseNumber: pick(c.licenseNumber, c.licencia),
    url: pick(c.url),
  }));

  const languages = (raw.languages || []).map((l) => ({
    name: pick(l.name),
    proficiency: pick(l.proficiency, l.level),
  }));

  // Calcular años de experiencia desde positions
  const experienceYears = calculateExperienceYears(raw.positions);

  return {
    name: name || "Usuario sin nombre",
    headline: headline || null,
    photo: photo || null,
    location: { city: city || null, region: region || null, country: country || null },
    about: about || null,
    skills,
    experience,
    education,
    certifications,
    languages,
    experienceYears, // Agregar los años de experiencia calculados
  };
}
