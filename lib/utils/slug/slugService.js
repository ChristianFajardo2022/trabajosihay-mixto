// /lib/firestore/slugService.js
import { db } from "@/lib/firebase/clientApp";
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { slugify, withSuffix } from "../slug/slugify";

/**
 * Reserva un slug para employer si no tiene. Idempotente.
 * Devuelve el slug final (p.ej. 'acme' o 'acme-2').
 */
export async function ensureEmployerSlug(uid, desiredName) {
  const base = slugify(desiredName || "empresa");
  let i = 1;

  while (true) {
    const candidate = withSuffix(base, i);
    try {
      const result = await runTransaction(db, async (tx) => {
        const idxRef = doc(db, "empresa_slugs", candidate);
        const idxSnap = await tx.get(idxRef);

        if (idxSnap.exists()) {
          const data = idxSnap.data();
          if (data.uid === uid) {
            // Ya reservado por este uid -> asegura vanityName
            const pubRef = doc(db, "empleadores_publico", uid);
            tx.set(
              pubRef,
              { vanityName: candidate, updatedAt: serverTimestamp() },
              { merge: true }
            );
            return candidate;
          }
          throw new Error("TAKEN");
        }

        // Libre -> reservar y setear vanityName
        tx.set(idxRef, { uid, createdAt: serverTimestamp() });
        const pubRef = doc(db, "empleadores_publico", uid);
        tx.set(
          pubRef,
          { vanityName: candidate, updatedAt: serverTimestamp() },
          { merge: true }
        );
        return candidate;
      });
      return result; // éxito
    } catch (e) {
      if (e.message === "TAKEN") {
        i += 1; // prueba siguiente sufijo
        continue;
      }
      // rethrow otros errores de red, permisos, etc.
      throw e;
    }
  }
}

/**
 * Cambia el slug del employer de forma atómica:
 * - Reserva el nuevo si está libre
 * - Actualiza vanityName
 * - Libera el anterior (si existía)
 */
export async function changeEmployerSlug(uid, newDesiredSlugOrName) {
  const newBase = slugify(newDesiredSlugOrName);
  let i = 1;

  while (true) {
    const newCandidate = withSuffix(newBase, i);
    try {
      const finalSlug = await runTransaction(db, async (tx) => {
        // Lee doc público actual para conocer slug viejo
        const pubRef = doc(db, "empleadores_publico", uid);
        const pubSnap = await tx.get(pubRef);
        const oldSlug = pubSnap.exists() ? pubSnap.data().vanityName : null;

        // Verifica índice del nuevo slug
        const idxNewRef = doc(db, "empresa_slugs", newCandidate);
        const idxNewSnap = await tx.get(idxNewRef);
        if (idxNewSnap.exists() && idxNewSnap.data().uid !== uid) {
          throw new Error("TAKEN");
        }

        // Reserva/actualiza nuevo índice
        tx.set(idxNewRef, { uid, createdAt: serverTimestamp() });

        // Actualiza doc público con nuevo vanityName
        tx.set(
          pubRef,
          { vanityName: newCandidate, updatedAt: serverTimestamp() },
          { merge: true }
        );

        // Libera índice viejo si existía y es distinto
        if (oldSlug && oldSlug !== newCandidate) {
          const idxOldRef = doc(db, "empresa_slugs", oldSlug);
          tx.delete(idxOldRef);
        }

        return newCandidate;
      });
      return finalSlug;
    } catch (e) {
      if (e.message === "TAKEN") {
        i += 1;
        continue;
      }
      throw e;
    }
  }
}

/** Resuelve {uid} desde un slug. */
export async function resolveEmployerUidBySlug(slug) {
  const idxRef = doc(db, "empresa_slugs", slug);
  const snap = await getDoc(idxRef);
  return snap.exists() ? snap.data().uid : null;
}
