// lib/errors/firebaseErrors.js

// Extrae "auth/..." desde e.message si e.code no viene
function extractAuthCode(e) {
  if (e?.code) return e.code;
  const msg = String(e?.message || "");
  const m = msg.match(/auth\/[a-z\-]+/i);
  return m ? m[0] : null;
}

export function mapFirebaseMessage(code, fallbackMsg) {
  const map = {
    "auth/popup-closed-by-user": "Cerraste la ventana de Google antes de finalizar.",
    "auth/popup-blocked": "El navegador bloqueó el popup. Habilítalo o usa modo contraseña.",
    "auth/cancelled-popup-request": "Ya había un popup abierto. Intenta de nuevo.",
    "auth/network-request-failed": "Problema de red. Verifica tu conexión e inténtalo de nuevo.",
    "auth/too-many-requests": "Demasiados intentos. Espera un momento e inténtalo nuevamente.",
    "auth/internal-error": "Ocurrió un error interno. Intenta de nuevo en unos segundos.",
    "auth/unauthorized-domain": "Dominio no autorizado para OAuth (Firebase Console → Auth → Settings → Authorized domains).",
    "auth/invalid-credential": "Credencial inválida. Verifica correo y contraseña.",
    "auth/account-exists-with-different-credential": "Ya existe una cuenta con otro método de acceso para este correo.",
    "auth/email-already-in-use": "Este correo ya está registrado.",
    "auth/invalid-email": "El correo no es válido.",
    "auth/user-disabled": "La cuenta está deshabilitada.",
    "auth/user-not-found": "No existe una cuenta con este correo.",
    "auth/wrong-password": "Contraseña incorrecta.",
    "auth/weak-password": "La contraseña es muy débil. Usa al menos 6 caracteres.",
  };
  if (!code) return fallbackMsg || "Ocurrió un error de autenticación.";
  return map[code] || fallbackMsg || "Ocurrió un error de autenticación.";
}

/**
 * Devuelve un Error con:
 *  - .code (siempre que se pueda extraer)
 *  - .message ya mapeado para UI
 *  - .original con el error crudo
 */
export function normalizeFirebaseError(e, fallbackMsg) {
  const code = extractAuthCode(e);
  const msg = mapFirebaseMessage(code, e?.message || fallbackMsg);
  const err = new Error(msg);
  err.code = code || null;
  err.original = e;
  return err;
}
