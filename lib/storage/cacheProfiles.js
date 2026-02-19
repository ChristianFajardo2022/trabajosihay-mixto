// /lib/storage/cacheProfiles.js
import { db } from "../firebase/clientApp";
import { doc, setDoc } from "firebase/firestore";
import { normalizeGoogleAvatar } from "./normalizeGoogleAvatar";  
import { uploadAvatarOrLogoFromUrl } from "./uploadFromUrl";

const isGoogleHost = (url) => {
  try {
    return new URL(url).hostname.endsWith("googleusercontent.com");
  } catch {
    return false;
  }
};

/**
 * Llamar tras REGISTRO o completar rol.
 * Sube a Storage si viene de googleusercontent y guarda downloadURL.
 */
export async function cacheProfileImagesAfterSignup({
  uid,
  role,
  remotePhotoURL,
}) {
  if (!remotePhotoURL || !isGoogleHost(remotePhotoURL)) return null;

  const normalized = normalizeGoogleAvatar(remotePhotoURL, 256);
  const downloadURL = await uploadAvatarOrLogoFromUrl(normalized, {
    uid,
    kind: role === "empleador" ? "empleador" : "candidato",
  });

  const writes = [
    setDoc(doc(db, "users", uid), { photoURL: downloadURL }, { merge: true }),
  ];

  if (role === "empleador") {
    writes.push(
      setDoc(
        doc(db, "empleadores_publico", uid),
        { logoUrl: downloadURL },
        { merge: true }
      )
    );
  } else {
    writes.push(
      setDoc(
        doc(db, "candidatos_publico", uid),
        { profilePictureUrl: downloadURL },
        { merge: true }
      )
    );
  }

  await Promise.all(writes);
  return downloadURL;
}

/**
 * Backfill en LOGIN si sigues usando googleusercontent en el público.
 */
export async function backfillCacheIfNeeded({
  uid,
  role,
  currentPublicUrl,
  userPhotoURL,
}) {
  if (
    !isGoogleHost(currentPublicUrl || "") ||
    !isGoogleHost(userPhotoURL || "")
  )
    return null;
  return cacheProfileImagesAfterSignup({
    uid,
    role,
    remotePhotoURL: userPhotoURL,
  });
}
