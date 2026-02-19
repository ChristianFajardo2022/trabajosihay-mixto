// /lib/firestore/jobs.js
import { db, auth } from "@/lib/firebase/clientApp";
import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  deleteDoc,
  startAfter,
  writeBatch,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { slugify } from "@/lib/utils/slug/slugify";
import { tokens } from "@/lib/utils/search/tokens";
import { updateProfile } from "firebase/auth";

function isMissingIndexError(error) {
  const code = String(error?.code || "");
  const msg = String(error?.message || "");
  return code.includes("failed-precondition") || msg.includes("requires an index");
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts?.seconds === "number") return ts.seconds * 1000;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

function sortByPostedAtDesc(rows) {
  return [...rows].sort((a, b) => toMillis(b?.postedAt) - toMillis(a?.postedAt));
}

async function fetchOpenJobsFallback(maxFetch = 200) {
  const snap = await getDocs(
    query(
      collection(db, "jobs"),
      where("visibilityStatus", "==", "OPEN"),
      limit(maxFetch)
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Crea slug unico con job_slugs/{slug} como reserva */
async function reserveSlug(base) {
  let slug = slugify(base);
  if (!slug) slug = Math.random().toString(36).slice(2, 8);
  let trySlug = slug;
  let n = 0;

  while (n < 5) {
    const ref = doc(db, "job_slugs", trySlug);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { jobId: null, createdAt: serverTimestamp() });
      return { slug: trySlug, ref };
    }
    n += 1;
    trySlug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  }
  throw new Error("No fue posible generar un slug unico.");
}

function cleanQuestions(arr) {
  return (arr ?? [])
    .filter(Boolean)
    .map((q) => ({
      id: q.id ?? Math.random().toString(36).slice(2, 10),
      type: q.type ?? "TEXT",
      question: q.question ?? "",
      required: !!q.required,
      options: Array.isArray(q.options) ? q.options.filter(Boolean) : [],
      knockout: !!q.knockout,
      expectedAnswer: q.expectedAnswer ?? null,
    }));
}

function cleanFormSections(arr) {
  return (arr ?? [])
    .filter(Boolean)
    .map((s, idx) => ({
      id: String(s.id ?? `s_${idx + 1}`),
      nombre: String(s.nombre ?? s.title ?? "").trim() || `Seccion ${idx + 1}`,
      descripcion: String(s.descripcion ?? s.description ?? "").trim(),
      orden: Number.isFinite(Number(s.orden)) ? Number(s.orden) : idx,
    }));
}

function cleanFormQuestions(arr) {
  const allowedTypes = new Set([
    "short_text",
    "paragraph",
    "multiple_choice",
    "checkbox",
    "dropdown",
    "date",
    "number",
    "file",
  ]);

  return (arr ?? [])
    .filter(Boolean)
    .map((q, idx) => {
      const type = String(q.tipo ?? q.type ?? "short_text").toLowerCase();
      return {
        id: String(q.id ?? `q_${idx + 1}`),
        sectionId: q.sectionId ? String(q.sectionId) : null,
        tipo: allowedTypes.has(type) ? type : "short_text",
        etiqueta: String(q.etiqueta ?? q.label ?? q.question ?? "").trim(),
        ayuda: String(q.ayuda ?? q.helpText ?? "").trim(),
        obligatoria: !!q.obligatoria || !!q.required,
        opciones: Array.isArray(q.opciones)
          ? q.opciones.filter(Boolean).map((o) => String(o))
          : Array.isArray(q.options)
          ? q.options.filter(Boolean).map((o) => String(o))
          : [],
      };
    })
    .filter((q) => q.etiqueta);
}

export async function createJob({ employer, data }) {
  const { uid, displayName, companyName } = employer;
  const tipoCreacion = data.tipoCreacion === "form" ? "form" : "ia";
  const title = data.title ?? data.titulo ?? "";
  const description = data.description ?? data.descripcion ?? "";
  const validThrough = data.validThrough ?? data.vigencia ?? null;

  const { slug: reservedSlug, ref: slugRef } = await reserveSlug(title);
  const docRef = doc(collection(db, "jobs"));

  const job = {
    title,
    titulo: title,
    companyId: uid,
    empresaId: uid,
    companyName: companyName ?? displayName ?? null,
    workplaceType: data.workplaceType ?? "ON_SITE",
    employmentType: data.employmentType ?? "FULL_TIME",
    seniorityLevel: data.seniorityLevel ?? "ASSOCIATE",
    location: data.location ?? { city: null, region: null, countryCode: null },
    description,
    descripcion: description,
    jobFunctions: data.jobFunctions ?? [],
    industries: data.industries ?? [],
    skills: data.skills ?? [],
    benefits: data.benefits ?? [],
    salary: data.salary ?? {
      currency: "USD",
      min: null,
      max: null,
      period: "YEAR",
    },
    visibilityStatus: data.visibilityStatus ?? "OPEN",
    postedAt: serverTimestamp(),
    validThrough,
    vigencia: validThrough,
    slug: reservedSlug,
    keywords: [
      ...tokens(title),
      ...tokens(companyName ?? displayName ?? ""),
      ...tokens(
        [...(data.skills ?? []), ...(data.jobFunctions ?? [])].join(" ")
      ),
    ],
    applicationsCount: 0,
    tipoCreacion,
    encabezado:
      tipoCreacion === "form"
        ? {
            tituloForm:
              String(data.encabezado?.tituloForm ?? data.title ?? "").trim() ||
              title,
            descripcionForm: String(
              data.encabezado?.descripcionForm ?? data.description ?? ""
            ).trim(),
          }
        : null,
    estructuraFormulario:
      tipoCreacion === "form"
        ? {
            secciones: cleanFormSections(data.estructuraFormulario?.secciones),
            preguntas: cleanFormQuestions(data.estructuraFormulario?.preguntas),
          }
        : null,
    screeningQuestions:
      tipoCreacion === "ia" ? cleanQuestions(data.screeningQuestions) : [],
  };

  await setDoc(docRef, job, { merge: true });
  await setDoc(
    slugRef,
    { jobId: docRef.id, createdAt: serverTimestamp() },
    { merge: true }
  );

  return { id: docRef.id, ...job };
}

export async function updateJob(jobId, data) {
  const ref = doc(db, "jobs", jobId);
  const tipoCreacion = data.tipoCreacion
    ? data.tipoCreacion === "form"
      ? "form"
      : "ia"
    : null;

  const payload = {
    ...(data.title && { title: data.title }),
    ...(data.title && { titulo: data.title }),
    ...(data.description && { description: data.description }),
    ...(data.description && { descripcion: data.description }),
    ...(data.workplaceType && { workplaceType: data.workplaceType }),
    ...(data.employmentType && { employmentType: data.employmentType }),
    ...(data.seniorityLevel && { seniorityLevel: data.seniorityLevel }),
    ...(data.location && { location: data.location }),
    ...(Array.isArray(data.skills) && { skills: data.skills }),
    ...(Array.isArray(data.jobFunctions) && {
      jobFunctions: data.jobFunctions,
    }),
    ...(Array.isArray(data.industries) && { industries: data.industries }),
    ...(Array.isArray(data.benefits) && { benefits: data.benefits }),
    ...(data.salary && { salary: data.salary }),
    ...(data.validThrough !== undefined && { validThrough: data.validThrough }),
    ...(data.validThrough !== undefined && { vigencia: data.validThrough }),
    ...(tipoCreacion && { tipoCreacion }),
    ...(data.encabezado !== undefined && {
      encabezado: data.encabezado
        ? {
            tituloForm: String(data.encabezado.tituloForm ?? "").trim(),
            descripcionForm: String(
              data.encabezado.descripcionForm ?? ""
            ).trim(),
          }
        : null,
    }),
    ...(data.estructuraFormulario !== undefined && {
      estructuraFormulario: data.estructuraFormulario
        ? {
            secciones: cleanFormSections(data.estructuraFormulario.secciones),
            preguntas: cleanFormQuestions(data.estructuraFormulario.preguntas),
          }
        : null,
    }),
    ...(data.screeningQuestions && {
      screeningQuestions: cleanQuestions(data.screeningQuestions),
    }),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, payload, { merge: true });
}

/** Elimina un job:
 *  - borra todas las applications
 *  - borra /jobs/{jobId}
 *  - libera slug en /job_slugs/{slug}
 */
export async function deleteJob(jobId) {
  const jobRef = doc(db, "jobs", jobId);
  const jobSnap = await getDoc(jobRef);
  if (!jobSnap.exists()) return;

  const data = jobSnap.data();
  const slug = data?.slug || null;

  await deleteSubcollection(jobRef, "applications");
  await deleteDoc(jobRef);

  if (slug) {
    await deleteDoc(doc(db, "job_slugs", slug));
  }
}

async function deleteSubcollection(parentRef, subcollectionName, batchSize = 300) {
  let last = null;

  while (true) {
    const q = last
      ? query(
          collection(parentRef, subcollectionName),
          orderBy("__name__"),
          startAfter(last),
          limit(batchSize)
        )
      : query(
          collection(parentRef, subcollectionName),
          orderBy("__name__"),
          limit(batchSize)
        );

    const snap = await getDocs(q);
    if (snap.empty) break;

    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();

    last = snap.docs[snap.docs.length - 1];
  }
}

export async function getJobBySlug(slug) {
  const m = await getDoc(doc(db, "job_slugs", slug));
  if (!m.exists()) return null;
  const jobId = m.data().jobId;
  if (!jobId) return null;
  const snap = await getDoc(doc(db, "jobs", jobId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function listJobs({
  qText = "",
  countryCode = null,
  employmentType = null,
  workplaceType = null,
  limitN = 20,
} = {}) {
  const col = collection(db, "jobs");
  const qs = [];

  if (countryCode) qs.push(where("location.countryCode", "==", countryCode));
  if (employmentType) qs.push(where("employmentType", "==", employmentType));
  if (workplaceType) qs.push(where("workplaceType", "==", workplaceType));
  qs.push(where("visibilityStatus", "==", "OPEN"));

  const toks = tokens(qText);
  let qRef = query(col, ...qs, orderBy("postedAt", "desc"), limit(limitN));
  if (toks.length) {
    qRef = query(
      col,
      ...qs,
      where("keywords", "array-contains-any", toks),
      orderBy("postedAt", "desc"),
      limit(limitN)
    );
  }

  try {
    const snap = await getDocs(qRef);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    if (!isMissingIndexError(error)) throw error;

    console.warn(
      "[listJobs] Falta indice compuesto en Firestore. Usando fallback temporal local."
    );

    const rows = await fetchOpenJobsFallback(Math.max(limitN * 6, 200));
    const filtered = rows.filter((j) => {
      if (countryCode && j?.location?.countryCode !== countryCode) return false;
      if (employmentType && j?.employmentType !== employmentType) return false;
      if (workplaceType && j?.workplaceType !== workplaceType) return false;
      if (!toks.length) return true;

      const kws = Array.isArray(j?.keywords) ? j.keywords : [];
      return toks.some((t) => kws.includes(t));
    });

    return sortByPostedAtDesc(filtered).slice(0, limitN);
  }
}

export async function listRecentJobs({ excludeJobId = null, limitN = 15 } = {}) {
  try {
    const snap = await getDocs(
      query(
        collection(db, "jobs"),
        where("visibilityStatus", "==", "OPEN"),
        orderBy("postedAt", "desc"),
        limit(limitN)
      )
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((j) => j.id !== excludeJobId);
  } catch (error) {
    if (!isMissingIndexError(error)) throw error;

    console.warn(
      "[listRecentJobs] Falta indice compuesto en Firestore. Usando fallback temporal local."
    );
    const rows = await fetchOpenJobsFallback(Math.max(limitN * 4, 120));
    return sortByPostedAtDesc(rows)
      .filter((j) => j.id !== excludeJobId)
      .slice(0, limitN);
  }
}

export async function checkIfAlreadyApplied({ jobId, userId }) {
  if (!jobId || !userId) {
    console.error("JobId y UserId son requeridos para la verificacion.");
    return false;
  }

  const applicationsRef = collection(db, `jobs/${jobId}/applications`);
  const q = query(applicationsRef, where("candidateId", "==", userId), limit(1));

  try {
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  } catch (error) {
    console.error("Error al verificar la aplicacion:", error);
    return false;
  }
}

export async function getMyApplicationForJob(jobId, candidateId) {
  const appsCol = collection(db, `jobs/${jobId}/applications`);
  const snap = await getDocs(
    query(appsCol, where("candidateId", "==", candidateId), limit(1))
  );
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

export async function applyToJob({
  jobId,
  candidate,
  interviewHistory,
  overallScore = 0,
}) {
  try {
    if (!jobId) throw new Error("jobId requerido");
    if (!candidate?.uid) throw new Error("candidate.uid requerido");

    const uid = String(candidate.uid);
    const interviewData = interviewHistory || [];

    const [userSnap, pubSnap] = await Promise.all([
      getDoc(doc(db, "users", uid)),
      getDoc(doc(db, "candidatos_publico", uid)),
    ]);
    const u = userSnap.exists() ? userSnap.data() : {};
    const p = pubSnap.exists() ? pubSnap.data() : {};

    const candidateName =
      candidate.displayName ||
      u?.displayName ||
      [p?.firstName, p?.lastName].filter(Boolean).join(" ").trim() ||
      p?.vanityName ||
      u?.email ||
      null;

    const appRef = doc(collection(db, `jobs/${jobId}/applications`));
    const application = {
      candidateId: uid,
      candidateName,
      interview: interviewData,
      status: "APPLIED",
      aiScore: overallScore,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(appRef, application);
    await updateDoc(doc(db, "jobs", jobId), {
      applicationsCount: increment(1),
    });

    return {
      success: true,
      applicationId: appRef.id,
      message: "Aplicacion enviada exitosamente",
    };
  } catch (error) {
    console.error("Error en applyToJob:", error);
    return {
      success: false,
      error: error.message || "Error al crear la aplicacion",
    };
  }
}

export async function createFormApplication({
  jobId,
  candidatoId,
  respuestas = [],
}) {
  if (!jobId) throw new Error("jobId es requerido.");
  if (!candidatoId) throw new Error("candidatoId es requerido.");

  const existing = await getDocs(
    query(
      collection(db, "jobApplications"),
      where("jobId", "==", jobId),
      where("candidatoId", "==", candidatoId),
      limit(1)
    )
  );

  if (!existing.empty) {
    throw new Error("Ya existe una postulacion para esta oferta.");
  }

  const appRef = doc(collection(db, "jobApplications"));
  const payload = {
    jobId,
    candidatoId,
    respuestas: Array.isArray(respuestas) ? respuestas : [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(appRef, payload, { merge: true });
  return { id: appRef.id, ...payload };
}

export async function listMyApplications(candidateId) {
  const cg = collectionGroup(db, "applications");
  const snap = await getDocs(
    query(
      cg,
      where("candidateId", "==", candidateId),
      orderBy("createdAt", "desc"),
      limit(200)
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listApplicants(jobId) {
  const snap = await getDocs(
    query(
      collection(db, `jobs/${jobId}/applications`),
      orderBy("createdAt", "desc")
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function updateApplicationStatus(jobId, applicationId, nextStatus) {
  await updateDoc(doc(db, `jobs/${jobId}/applications/${applicationId}`), {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });
}

export const savePhotoImmediately = async (
  url,
  usrRef,
  pubRef,
  uid,
  setPubField,
  setProfile
) => {
  if (!uid) return;
  setPubField("profilePictureUrl", url);

  try {
    const batch = writeBatch(db);
    batch.set(
      usrRef,
      { photoURL: url, updatedAt: serverTimestamp() },
      { merge: true }
    );
    batch.set(
      pubRef,
      { profilePictureUrl: url, updatedAt: serverTimestamp() },
      { merge: true }
    );
    await batch.commit();

    if (auth.currentUser && auth.currentUser.photoURL !== url) {
      await updateProfile(auth.currentUser, { photoURL: url });
    }

    setProfile((prev) => ({ ...prev, photoURL: url }));
  } catch (e) {
    console.error("Error guardando avatar:", e);
  }
};
