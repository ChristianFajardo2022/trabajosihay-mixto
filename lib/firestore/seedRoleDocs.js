// lib/firestore/seedRoleDocs.js
import { db } from "../firebase/clientApp";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { ensureEmployerSlug } from "@/lib/utils/slug/slugService";
import { toVanityWithId } from "../utils/vanity";

/** Intenta partir un displayName en nombre/apellido. */
function splitName(displayName) {
  if (!displayName) return { firstName: null, lastName: null };
  const parts = displayName.trim().split(/\s+/);
  const firstName = parts.shift() || null;
  const lastName = parts.length ? parts.join(" ") : null;
  return { firstName, lastName };
}

/**
 * Crea/actualiza documentos base según rol con campos compatibles con LinkedIn.
 * role: "empleador" | "candidato"
 *
 * base: {
 *   displayName?, email?, photoURL?, companyName?
 * }
 * candidate: {
 *   firstName?, lastName?,
 *   headline?,       // cargo actual
 *   phone?,          // teléfono
 *   linkedinUrl?,    // url de LinkedIn
 *   cvUrl?,          // downloadURL del PDF en Storage
 *   cvPath?          // path en Storage
 * }
 */
export async function ensureRoleCollections(
  uid,
  role,
  base = {},
  candidate = {}
) {
  const ts = serverTimestamp();

  if (role === "empleador") {
    // === Público
    await setDoc(
      doc(db, "empleadores_publico", uid),
      {
        localizedName: base.companyName ?? base.displayName ?? null,
        vanityName: null,
        description: null,
        websiteUrl: null,
        logoUrl: base.photoURL ?? null,

        organizationType: "COMPANY",
        industries: [],
        specialties: [],

        employeeCountRange: { start: null, end: null },
        foundedOn: { year: null, month: null, day: null },

        headquarters: {
          line1: null,
          line2: null,
          city: null,
          geographicArea: null,
          postalCode: null,
          country: null,
        },
        locations: [],

        createdAt: ts,
        updatedAt: ts,
      },
      { merge: true }
    );

    await ensureEmployerSlug(
      uid,
      base.companyName ?? base.displayName ?? "empresa"
    );

    // === Privado
    await setDoc(
      doc(db, "empleadores_privado", uid),
      {
        contactEmails: base.email ? [base.email] : [],
        phoneNumbers: [],
        billingInfo: null,
        admins: [uid],
        metadata: {
          // Mover timestamp a un objeto
          createdAt: ts,
          updatedAt: ts,
        },
      },
      { merge: true }
    );

    return;
  }

  if (role === "candidato") {
    const fallback = splitName(base.displayName);
    const firstName = (candidate.firstName ?? fallback.firstName ?? "")?.trim();
    const lastName = (candidate.lastName ?? fallback.lastName ?? "")?.trim();
    const fullName =
      `${firstName || ""} ${lastName || ""}`.trim() ||
      (base.displayName ?? null);

    // === Público
    await setDoc(
      doc(db, "candidatos_publico", uid),
      {
        firstName: firstName || null,
        lastName: lastName || null,
        fullName: fullName || null, // ⬅️ NUEVO: nombre completo unido
        localizedHeadline: candidate.headline ?? null,
        phone: candidate.phone ?? null,
        profilePictureUrl: base.photoURL ?? null,
        vanityName: toVanityWithId(firstName || fullName, lastName || ""), // vanity con ID único
        linkedinUrl: candidate.linkedinUrl ?? null,
        cvUrl: candidate.cvUrl ?? null,
        cvPath: candidate.cvPath ?? null,
        createdAt: ts,
        updatedAt: ts,
        updateN8n: null
      },
      { merge: true }
    );

    // === Privado
    await setDoc(
      doc(db, "candidatos_privado", uid),
      {
        phoneNumbers: candidate.phone ? [candidate.phone] : [],
        address: { line1: null, city: null, postalCode: null, country: null },
        birthDate: { day: null, month: null, year: null },
        documents: candidate.cvUrl
          ? [{ type: "Hoja de vida", url: candidate.cvUrl }] // Eliminar uploadedAt dentro del array
          : [],
        visibility: "PUBLIC",
        createdAt: ts,
        updatedAt: ts,
      },
      { merge: true }
    );

    return;
  }

  throw new Error(`Rol desconocido: ${role}`);
}
