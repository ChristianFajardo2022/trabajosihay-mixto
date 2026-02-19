import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "@/lib/firebase/clientApp";

function safeName(name = "archivo") {
  return String(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w.-]+/g, "_")
    .slice(0, 80);
}

export async function uploadJobApplicationFile({
  jobId,
  candidatoId,
  questionId,
  file,
}) {
  if (!file) throw new Error("Archivo no valido.");
  if (!jobId || !candidatoId || !questionId) {
    throw new Error("Faltan datos para subir el archivo.");
  }

  const ext = file.name?.split(".").pop() || "bin";
  const clean = safeName(file.name || `adjunto.${ext}`);
  const path = `job-applications/${jobId}/${candidatoId}/${questionId}_${Date.now()}_${clean}`;
  const fileRef = ref(storage, path);

  await uploadBytes(fileRef, file, {
    contentType: file.type || "application/octet-stream",
  });

  const url = await getDownloadURL(fileRef);
  return {
    url,
    path,
    name: clean,
    size: file.size || null,
    type: file.type || null,
  };
}

