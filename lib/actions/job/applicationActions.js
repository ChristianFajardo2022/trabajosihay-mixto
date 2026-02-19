"use server";

import { adminDb } from "@/lib/firebase/adminApp";
import { FieldValue } from "firebase-admin/firestore";

// --- util: limpia undefined en profundidad (arrays/objetos) ---
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

/**
 * Función mejorada para limpiar, excluyendo FieldValue.serverTimestamp()
 */
const clean = (v) => {
  if (v === undefined) return null; // nunca escribimos undefined
  
  // *** CORRECCIÓN CLAVE: Excluir objetos FieldValue ***
  // FieldValue objects (like serverTimestamp, increment, arrayUnion) have an internal _methodName
  if (isObj(v) && v._methodName) {
      return v; // Devolver el FieldValue sin limpiarlo
  }

  if (Array.isArray(v)) return v.map(clean);
  
  if (isObj(v)) {
    const out = {};
    for (const [k, val] of Object.entries(v)) {
      const c = clean(val);
      if (c !== undefined) out[k] = c; // omitimos claves realmente undefined
    }
    return out;
  }
  return v;
};

/**
 * Crea la aplicación final guardando solo la referencia al usuario.
 * Los datos del perfil se obtendrán dinámicamente cuando se necesiten.
 *
 * @param {Object} params
 * @param {string} params.jobId - ID de la vacante
 * @param {string} params.userId - ID del usuario que aplica
 * @param {Array} params.interviewHistory - Historial de preguntas y respuestas
 */
export async function createFinalApplication({
  jobId,
  userId,
  interviewHistory = [],
}) {
  if (!jobId || !userId) {
    throw new Error("Faltan jobId o userId para crear la aplicación.");
  }

  try {
    // Referencias de Firestore
    const jobRef = adminDb.collection("jobs").doc(jobId);
    const applicationRef = adminDb
      .collection(`jobs/${jobId}/applications`)
      .doc(userId);

    // Verificar si ya aplicó (usando el userId como ID del documento)
    const existingApp = await applicationRef.get();
    if (existingApp.exists) {
      return {
        success: false,
        error: "Ya has aplicado a esta vacante anteriormente.",
        applicationId: applicationRef.id,
      };
    }

    // Batch para operaciones atómicas
    const batch = adminDb.batch();

    // Crear la aplicación (SOLO guardamos referencias y datos inmutables)
    batch.set(
      applicationRef,
      clean({
        // Referencias (lo único que guardamos del usuario)
        candidateId: userId,

        // Datos de la entrevista (inmutables, específicos de esta aplicación)
        interview: Array.isArray(interviewHistory) ? interviewHistory : [],

        // Metadata de la aplicación
        status: "APPLIED",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
    );

    // Incrementar contador de aplicaciones en el job
    batch.update(jobRef, {
      applicationsCount: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Ejecutar todas las operaciones
    await batch.commit();

    return {
      success: true,
      applicationId: applicationRef.id,
      message: "Aplicación enviada exitosamente",
    };
  } catch (error) {
    console.error("Error en createFinalApplication:", error);
    return {
      success: false,
      error: error.message || "Error al crear la aplicación",
    };
  }
}

/**
 * Obtiene los datos actualizados de un candidato para mostrar en la aplicación.
 * Esta función se llama cuando el empleador quiere ver los detalles del candidato.
 *
 * @param {string} userId - ID del usuario candidato
 * @returns {Object} Datos actualizados del perfil público
 */
export async function getCandidateDataForApplication(userId) {
  if (!userId) {
    throw new Error("userId es requerido");
  }

  try {
    const userPublicProfileRef = adminDb
      .collection("candidatos_publico")
      .doc(userId);
    const userAuthRef = adminDb.collection("users").doc(userId);

    const [pubSnap, authSnap] = await Promise.all([
      userPublicProfileRef.get(),
      userAuthRef.get(),
    ]);

    const p = pubSnap.exists ? pubSnap.data() : {};
    const a = authSnap.exists ? authSnap.data() : {};

    // Construir nombre completo (con paréntesis correctos)
    const fullName =
      p.fullName ??
      ([p.firstName, p.lastName].filter(Boolean).join(" ").trim() ||
        a.displayName ||
        a.email ||
        "Candidato");

    const headline = p.localizedHeadline ?? p.headline ?? null;

    const skills = Array.isArray(p.skills) ? p.skills : [];

    // Retornar datos actualizados
    return clean({
      uid: userId,
      name: fullName,
      headline,
      profilePictureUrl: p.profilePictureUrl ?? a.photoURL ?? null,
      location: p.location ?? null,
      skills,
      positions: p.positions ?? [],
      educations: p.educations ?? [],
      certifications: p.certifications ?? [],
      summary: p.summary ?? null,
      email: a.email ?? null,
      phone: p.phone ?? null,
      cvUrl: p.cvUrl ?? null,
    });
  } catch (error) {
    console.error("Error en getCandidateDataForApplication:", error);
    throw error;
  }
}