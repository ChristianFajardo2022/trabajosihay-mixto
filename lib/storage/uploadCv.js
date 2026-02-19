// lib/storage/uploadCv.js
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "@/lib/firebase/clientApp";

/**
 * Sube un PDF a Storage bajo candidaturas del usuario.
 * @param {string} uid
 * @param {File} file (PDF)
 * @returns {{ url: string|null, path: string|null }}
 */
export async function uploadCvToStorage(uid, file) {
  if (!uid || !file) return { url: null, path: null };
  const ts = Date.now();
  const path = `candidatos/${uid}/cv/cv_${ts}.pdf`; // Ruta donde se almacena el archivo
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, { contentType: "application/pdf" });
  const url = await getDownloadURL(storageRef); // Obtener URL pública del archivo
  return { url, path }; // Devolver URL y ruta
}
