// /lib/storage/uploadFromUrl.js
import { storage, auth } from "../firebase/clientApp";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

const mimeToExt = (type) => {
  if (!type) return "jpg";
  const t = type.toLowerCase();
  if (t.includes("png")) return "png";
  if (t.includes("webp")) return "webp";
  if (t.includes("jpeg") || t.includes("jpg")) return "jpg";
  return "jpg";
};

/**
 * Sube una imagen remota (avatar/logo) a Storage con nombre {uid}.{ext}
 * @param {string} remoteUrl - URL remota (p.ej. googleusercontent)
 * @param {{ uid: string, kind: 'empleador'|'candidato' }} opts
 * @returns {Promise<string>} downloadURL
 */
export async function uploadAvatarOrLogoFromUrl(remoteUrl, { uid, kind }) {
  if (!auth.currentUser) throw new Error("No autenticado.");
  if (auth.currentUser.uid !== uid)
    throw new Error("UID no coincide con usuario logueado.");

  const res = await fetch(remoteUrl, {
    referrerPolicy: "no-referrer",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Fetch remoto falló: ${res.status}`);

  const blob = await res.blob();
  const ext = mimeToExt(blob.type);

  const path =
    kind === "empleador"
      ? `public/logos/${uid}.${ext}`
      : `public/avatars/${uid}.${ext}`;

  const r = ref(storage, path);
  await uploadBytes(r, blob, {
    contentType: blob.type || "image/jpeg",
    cacheControl: "public, max-age=31536000, immutable",
  });

  return await getDownloadURL(r);
}
